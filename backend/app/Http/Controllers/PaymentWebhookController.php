<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\Request;
use Throwable;

/**
 * Webhook da InfinitePay. Não tem assinatura: o corpo só serve para achar o
 * pedido e os ids — quem diz se pagou é o payment_check (Order::confirmPayment).
 */
class PaymentWebhookController extends Controller
{
    public function __invoke(Request $request)
    {
        $data = $request->validate([
            'order_nsu' => ['required', 'string', 'max:255'],
            'invoice_slug' => ['required', 'string', 'max:255'],
            'transaction_nsu' => ['required', 'string', 'max:255'],
            'receipt_url' => ['nullable', 'string', 'max:2048'],
        ]);

        $order = Order::where('code', $data['order_nsu'])->first();
        if (! $order) {
            return response()->json(['message' => 'Pedido não encontrado.'], 400);
        }

        try {
            $order->confirmPayment($data['invoice_slug'], $data['transaction_nsu'], $data['receipt_url'] ?? null);
        } catch (Throwable $e) {
            report($e);

            // fora do 2xx a InfinitePay tenta de novo
            return response()->json(['message' => 'Falha ao confirmar.'], 503);
        }

        return response()->json(['ok' => true]);
    }
}
