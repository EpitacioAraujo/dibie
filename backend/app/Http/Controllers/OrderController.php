<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    /**
     * Cliente logado fecha o carrinho: o pedido entra em análise, sem frete.
     * A equipe combina o frete e gera o link de pagamento depois.
     * Recalcula o total a partir dos preços do banco — não confia no cliente.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.slug' => ['required', 'string'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:999'],
            'customer_name' => ['required', 'string', 'max:255'],
            // só dígitos, com 55 + DDD: é o formato do wa.me e da InfinitePay
            'phone' => ['required', 'regex:/^55\d{10,11}$/'],
            'address' => ['required', 'array:cep,street,number,complement,neighborhood,city,state'],
            'address.cep' => ['required', 'regex:/^\d{8}$/'],
            'address.street' => ['required', 'string', 'max:255'],
            'address.number' => ['required', 'string', 'max:20'],
            'address.complement' => ['nullable', 'string', 'max:255'],
            'address.neighborhood' => ['required', 'string', 'max:255'],
            'address.city' => ['required', 'string', 'max:255'],
            'address.state' => ['required', 'string', 'size:2'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'cart_token' => ['nullable', 'uuid'],
            // Preço e total vêm do banco. Recusar em vez de ignorar em silêncio:
            // se um cliente mandar valor, é bug dele ou tentativa de fraude.
            'total' => ['prohibited'],
            'total_cents' => ['prohibited'],
            'items.*.price' => ['prohibited'],
            'items.*.price_cents' => ['prohibited'],
        ], [
            'phone.regex' => 'Informe o WhatsApp com DDD.',
            'address.cep.regex' => 'CEP inválido.',
        ]);

        $prices = Product::where('active', true)
            ->whereIn('slug', collect($data['items'])->pluck('slug'))
            ->get()
            ->keyBy('slug');

        $total = 0;
        $rows = [];
        foreach ($data['items'] as $item) {
            $product = $prices->get($item['slug']);
            if (! $product) {
                continue; // slug inexistente/ inativo é ignorado
            }
            $total += $product->price_cents * $item['qty']; // int * int: exato
            $rows[] = [
                'product_slug' => $product->slug,
                'name' => $product->name,
                'price_cents' => $product->price_cents,
                'qty' => $item['qty'],
            ];
        }

        abort_if(empty($rows), 422, 'Nenhum item válido no pedido.');

        $user = $request->user();
        $order = Order::create([
            'code' => 'DB-'.Str::upper(Str::random(5)),
            'user_id' => $user->id,
            'total_cents' => $total,
            'status' => 'em análise',
            'customer_name' => $data['customer_name'],
            'phone' => $data['phone'],
            'address' => $data['address'],
            'notes' => $data['notes'] ?? null,
        ]);
        $order->items()->createMany($rows);

        // telefone fica no perfil para o próximo pedido
        if (! $user->phone) {
            $user->update(['phone' => $data['phone']]);
        }

        // marca o carrinho espelhado como convertido (o primeiro pedido vence)
        if (! empty($data['cart_token'])) {
            Cart::where('token', $data['cart_token'])->whereNull('order_id')->update(['order_id' => $order->id]);
        }

        return response()->json(['code' => $order->code], 201);
    }
}
