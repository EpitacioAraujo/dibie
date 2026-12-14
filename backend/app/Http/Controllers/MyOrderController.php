<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\Request;

/** "Meus pedidos": o cliente só enxerga os pedidos da própria conta. */
class MyOrderController extends Controller
{
    private const FIELDS = [
        'id', 'code', 'status', 'total_cents', 'shipping_cents', 'customer_name', 'phone', 'address',
        'notes', 'checkout_url', 'checkout_expires_at', 'receipt_url', 'capture_method', 'paid_at', 'created_at',
    ];

    public function index(Request $request)
    {
        return Order::where('user_id', $request->user()->id)
            ->with('items:id,order_id,product_slug,name,price_cents,qty')
            ->latest()
            ->get(self::FIELDS);
    }

    public function show(Request $request, string $code)
    {
        return $this->find($request, $code)->load('items:id,order_id,product_slug,name,price_cents,qty');
    }

    /** Volta da InfinitePay: confirma pelos ids da URL (o webhook pode atrasar ou não chegar em dev). */
    public function confirm(Request $request, string $code)
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'max:255'],
            'transaction_nsu' => ['required', 'string', 'max:255'],
            'receipt_url' => ['nullable', 'string', 'max:2048'],
        ]);

        $order = $this->find($request, $code);
        $order->confirmPayment($data['slug'], $data['transaction_nsu'], $data['receipt_url'] ?? null);

        return $order->fresh()->load('items:id,order_id,product_slug,name,price_cents,qty')
            ->only([...self::FIELDS, 'items']);
    }

    private function find(Request $request, string $code): Order
    {
        return Order::where('user_id', $request->user()->id)->where('code', $code)
            ->select(self::FIELDS)->firstOrFail();
    }
}
