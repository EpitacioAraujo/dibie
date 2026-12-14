<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/** Checkout integrado da InfinitePay (infinitepay.io/checkout-documentacao). */
class InfinitePay
{
    /** Link vale 7 dias: depois disso a equipe gera outro (o antigo não pode ser cancelado). */
    public const LINK_DAYS = 7;

    private function http()
    {
        $key = config('services.infinitepay.api_key');

        return Http::baseUrl(config('services.infinitepay.base_url'))
            ->acceptJson()
            ->timeout(15)
            ->when($key, fn ($h) => $h->withHeaders(['X-Api-Key' => $key]));
    }

    private function handle(): string
    {
        return config('services.infinitepay.handle')
            ?? throw new RuntimeException('INFINITEPAY_HANDLE não configurado.');
    }

    /**
     * Cria o link de pagamento de produtos + frete. Devolve a URL do checkout.
     * $freeInstallments: até quantas parcelas a loja absorve o juros (0 = cliente paga
     * sempre). null = vale o configurado na conta InfinitePay.
     */
    public function createLink(Order $order, ?int $freeInstallments = null): string
    {
        $items = $order->items->map(fn ($i) => [
            'description' => $i->name,
            'price' => $i->price_cents,
            'quantity' => $i->qty,
        ])->all();
        if ($order->shipping_cents > 0) {
            $items[] = ['description' => 'Frete', 'price' => $order->shipping_cents, 'quantity' => 1];
        }

        $front = rtrim(config('app.front_url'), '/');
        $body = [
            'handle' => $this->handle(),
            'items' => $items,
            'order_nsu' => $order->code,
            'redirect_url' => "{$front}/minha-conta/pedidos/{$order->code}",
            'webhook_url' => rtrim(config('app.url'), '/').'/api/webhooks/infinitepay',
            'customer' => array_filter([
                'name' => $order->customer_name,
                'email' => $order->user?->email,
                'phone_number' => $order->phone ? '+'.preg_replace('/\D/', '', $order->phone) : null,
            ]),
        ];

        // opções só valem com API key: um pagamento por link e validade
        if (config('services.infinitepay.api_key')) {
            $body['options'] = [
                'single_payment' => true,
                'valid_until' => now()->addDays(self::LINK_DAYS)->toIso8601String(),
            ];
            if ($freeInstallments !== null) {
                $body['options']['assured_installments'] = $freeInstallments;
            }
        }

        $url = $this->http()->post('/links', $body)->throw()->json('url');

        return $url ?: throw new RuntimeException('InfinitePay não devolveu a URL do checkout.');
    }

    /** @return array{success?: bool, paid?: bool, amount?: int, paid_amount?: int, capture_method?: string} */
    public function paymentCheck(string $orderNsu, string $transactionNsu, string $slug): array
    {
        return $this->http()->post('/payment_check', [
            'handle' => $this->handle(),
            'order_nsu' => $orderNsu,
            'transaction_nsu' => $transactionNsu,
            'slug' => $slug,
        ])->throw()->json() ?? [];
    }
}
