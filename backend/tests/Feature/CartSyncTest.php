<?php

namespace Tests\Feature;

use App\Models\Cart;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class CartSyncTest extends TestCase
{
    use RefreshDatabase;

    private function product(): Product
    {
        return Product::create([
            'slug' => Product::generateSlug(), 'name' => 'Caneca', 'price_cents' => 4590,
            'cat' => 'canecas', 'active' => true,
        ]);
    }

    private function adminCarts(?string $status = null): array
    {
        $user = User::factory()->create();
        $user->givePermissionTo(Permission::findOrCreate('orders.view', 'web'));

        return $this->actingAs($user, 'sanctum')
            ->getJson('/api/admin/carts'.($status ? "?status={$status}" : ''))
            ->assertOk()->json('data');
    }

    public function test_espelha_com_preco_do_banco_e_apaga_quando_esvazia(): void
    {
        $p = $this->product();
        $token = (string) Str::uuid();

        $this->putJson("/api/carts/{$token}", ['items' => [
            ['slug' => $p->slug, 'qty' => 3],
            ['slug' => 'nao-existe', 'qty' => 1],
        ]])->assertNoContent();

        $cart = Cart::firstWhere('token', $token);
        $this->assertSame(13770, $cart->total_cents);
        $this->assertSame(3, $cart->items_count);
        $this->assertCount(1, $cart->items);

        $this->putJson("/api/carts/{$token}", ['items' => []])->assertNoContent();
        $this->assertNull(Cart::firstWhere('token', $token));
    }

    public function test_token_precisa_ser_uuid(): void
    {
        $this->putJson('/api/carts/qualquer', ['items' => []])->assertNotFound();
    }

    public function test_pedido_converte_e_status_separa(): void
    {
        $p = $this->product();
        [$convertido, $ativo, $parado] = [(string) Str::uuid(), (string) Str::uuid(), (string) Str::uuid()];
        foreach ([$convertido, $ativo, $parado] as $t) {
            $this->putJson("/api/carts/{$t}", ['items' => [['slug' => $p->slug, 'qty' => 1]]])->assertNoContent();
        }

        $code = $this->actingAs(User::factory()->create(), 'sanctum')->postJson('/api/orders', OrderTotalTest::CHECKOUT + [
            'items' => [['slug' => $p->slug, 'qty' => 1]],
            'cart_token' => $convertido,
        ])->assertCreated()->json('code');

        Cart::where('token', $parado)->update(['updated_at' => now()->subHours(25)]);

        // carrinho convertido não some ao esvaziar: é histórico do pedido
        $this->putJson("/api/carts/{$convertido}", ['items' => []])->assertNoContent();

        $this->assertSame($code, $this->adminCarts('convertido')[0]['order']['code']);
        $this->assertCount(1, $this->adminCarts('ativo'));
        $this->assertSame('abandonado', $this->adminCarts('abandonado')[0]['status']);
        $this->assertCount(3, $this->adminCarts());
        $this->assertArrayNotHasKey('token', $this->adminCarts()[0]);
    }
}
