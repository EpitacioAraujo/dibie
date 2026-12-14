<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class CheckoutPaymentTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.infinitepay.handle' => 'dibie', 'services.infinitepay.api_key' => 'inchk_x']);
        $this->customer = User::factory()->create();
    }

    /** Pedido em análise de 2 canecas de R$ 45,90 do cliente. */
    private function placeOrder(): Order
    {
        $p = Product::create([
            'slug' => Product::generateSlug(), 'name' => 'Caneca', 'price_cents' => 4590, 'cat' => 'canecas', 'active' => true,
        ]);
        $code = $this->actingAs($this->customer, 'sanctum')
            ->postJson('/api/orders', OrderTotalTest::CHECKOUT + ['items' => [['slug' => $p->slug, 'qty' => 2]]])
            ->assertCreated()->json('code');

        return Order::firstWhere('code', $code);
    }

    private function actingAsTeam(): void
    {
        $admin = User::factory()->create();
        $admin->givePermissionTo(Permission::findOrCreate('orders.update', 'web'));
        $this->actingAs($admin, 'sanctum');
    }

    private function fakeInfinitePay(array $check): void
    {
        Http::fake([
            '*/links' => Http::response(['url' => 'https://checkout.infinitepay.com.br/dibie/abc']),
            '*/payment_check' => Http::response($check),
        ]);
    }

    public function test_pedido_exige_login(): void
    {
        $this->postJson('/api/orders', OrderTotalTest::CHECKOUT + ['items' => [['slug' => 'x', 'qty' => 1]]])
            ->assertUnauthorized();
    }

    public function test_cliente_so_ve_os_proprios_pedidos(): void
    {
        $order = $this->placeOrder();
        $this->assertSame('em análise', $order->status);
        $this->assertSame('Fortaleza', $order->address['city']);

        $this->getJson('/api/me/orders')->assertOk()->assertJsonCount(1);
        $this->getJson("/api/me/orders/{$order->code}")->assertOk()->assertJsonPath('status', 'em análise');

        $this->actingAs(User::factory()->create(), 'sanctum');
        $this->getJson('/api/me/orders')->assertOk()->assertJsonCount(0);
        $this->getJson("/api/me/orders/{$order->code}")->assertNotFound();
    }

    public function test_frete_fecha_total_e_gera_link(): void
    {
        $order = $this->placeOrder();
        $this->fakeInfinitePay([]);
        $this->actingAsTeam();

        $this->postJson("/api/admin/orders/{$order->id}/shipping", ['shipping_cents' => 2500])
            ->assertOk()
            ->assertJsonPath('status', 'aguardando pagamento')
            ->assertJsonPath('total_cents', 4590 * 2 + 2500)
            ->assertJsonPath('checkout_url', 'https://checkout.infinitepay.com.br/dibie/abc');

        Http::assertSent(function (Request $r) use ($order) {
            return str_ends_with($r->url(), '/links')
                && $r->hasHeader('X-Api-Key', 'inchk_x')
                && $r['order_nsu'] === $order->code
                && $r['items'][1] === ['description' => 'Frete', 'price' => 2500, 'quantity' => 1]
                && $r['options']['single_payment'] === true
                && ! isset($r['options']['assured_installments']);
        });
    }

    public function test_link_com_parcelas_sem_juros(): void
    {
        $order = $this->placeOrder();
        $this->fakeInfinitePay([]);
        $this->actingAsTeam();

        $this->postJson("/api/admin/orders/{$order->id}/shipping", ['shipping_cents' => 0, 'free_installments' => 3])->assertOk();
        $this->postJson("/api/admin/orders/{$order->id}/shipping", ['shipping_cents' => 0, 'free_installments' => 13])->assertUnprocessable();

        Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/links') && $r['options']['assured_installments'] === 3);
    }

    public function test_frete_bloqueado_depois_de_pago(): void
    {
        $order = $this->placeOrder();
        $order->update(['status' => 'pago']);
        $this->actingAsTeam();

        $this->postJson("/api/admin/orders/{$order->id}/shipping", ['shipping_cents' => 100])
            ->assertJsonValidationErrors('shipping_cents');
    }

    private function awaitingPayment(): Order
    {
        $order = $this->placeOrder();
        $this->actingAsTeam();
        $this->postJson("/api/admin/orders/{$order->id}/shipping", ['shipping_cents' => 2500])->assertOk();

        return $order->fresh();
    }

    private function webhook(Order $order)
    {
        return $this->postJson('/api/webhooks/infinitepay', [
            'order_nsu' => $order->code, 'invoice_slug' => 'inv-1', 'transaction_nsu' => 'tx-1',
            'receipt_url' => 'https://recibo.infinitepay.io/1', 'amount' => 1,
        ]);
    }

    public function test_webhook_confirmado_no_payment_check_marca_pago(): void
    {
        $this->fakeInfinitePay(['success' => true, 'paid' => true, 'amount' => 11680, 'paid_amount' => 11780, 'capture_method' => 'pix']);
        $order = $this->awaitingPayment();

        $this->webhook($order)->assertOk();
        $this->webhook($order)->assertOk(); // repetido: idempotente

        $order->refresh();
        $this->assertSame('pago', $order->status);
        $this->assertSame('pix', $order->capture_method);
        $this->assertSame(11780, $order->paid_amount_cents);
        $this->assertSame('https://recibo.infinitepay.io/1', $order->receipt_url);
        Http::assertSentCount(2); // 1 link + 1 payment_check (o repetido não consulta)
    }

    public function test_valor_diferente_do_total_nao_quita(): void
    {
        // link antigo, de antes de o frete mudar
        $this->fakeInfinitePay(['success' => true, 'paid' => true, 'amount' => 9180]);
        $order = $this->awaitingPayment();

        $this->webhook($order)->assertOk();

        $this->assertSame('aguardando pagamento', $order->fresh()->status);
    }

    public function test_nao_pago_nao_muda_nada(): void
    {
        $this->fakeInfinitePay(['success' => true, 'paid' => false, 'amount' => 11680]);
        $order = $this->awaitingPayment();

        $this->actingAs($this->customer, 'sanctum')
            ->postJson("/api/me/orders/{$order->code}/confirm", ['slug' => 'inv-1', 'transaction_nsu' => 'tx-1'])
            ->assertOk()
            ->assertJsonPath('status', 'aguardando pagamento');
    }

    public function test_retorno_do_cliente_confirma(): void
    {
        $this->fakeInfinitePay(['success' => true, 'paid' => true, 'amount' => 11680, 'capture_method' => 'credit_card']);
        $order = $this->awaitingPayment();

        $this->actingAs($this->customer, 'sanctum')
            ->postJson("/api/me/orders/{$order->code}/confirm", ['slug' => 'inv-1', 'transaction_nsu' => 'tx-1'])
            ->assertOk()
            ->assertJsonPath('status', 'pago');
    }
}
