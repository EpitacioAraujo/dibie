<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\InfinitePay;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'status' => ['nullable', Rule::in(Order::STATUSES)],
        ]);

        return Order::with('items', 'user:id,name,email')
            ->when($data['status'] ?? null, fn ($q, $s) => $q->where('status', $s))
            ->latest()
            ->paginate(20);
    }

    public function show(Order $order)
    {
        return $order->load('items', 'user:id,name,email');
    }

    public function update(Request $request, Order $order)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(Order::STATUSES)],
        ]);
        $order->update($data);

        return $order->load('items', 'user:id,name,email');
    }

    /**
     * Frete combinado com o cliente: fecha o total e gera o link de pagamento.
     * Pode refazer enquanto não pagou — o link anterior expira sozinho e, se
     * alguém pagar por ele, o valor não bate e o pedido não é dado como pago.
     */
    public function shipping(Request $request, Order $order, InfinitePay $infinitePay)
    {
        $data = $request->validate([
            'shipping_cents' => ['required', 'integer', 'min:0', 'max:10000000'],
            'free_installments' => ['nullable', 'integer', 'min:0', 'max:12'],
        ]);

        if (! in_array($order->status, Order::SHIPPING_EDITABLE, true)) {
            throw ValidationException::withMessages([
                'shipping_cents' => ['O frete só pode ser definido antes do pagamento.'],
            ]);
        }

        $order->load('items', 'user');
        $order->shipping_cents = $data['shipping_cents'];
        $order->total_cents = $order->itemsCents() + $data['shipping_cents'];

        try {
            $order->checkout_url = $infinitePay->createLink($order, $data['free_installments'] ?? null);
        } catch (Throwable $e) {
            report($e);
            throw ValidationException::withMessages([
                'shipping_cents' => ['Não foi possível gerar o link na InfinitePay. Confira a configuração e tente de novo.'],
            ]);
        }

        $order->checkout_expires_at = now()->addDays(InfinitePay::LINK_DAYS);
        $order->status = 'aguardando pagamento';
        $order->save();

        return $order->load('items', 'user:id,name,email');
    }
}
