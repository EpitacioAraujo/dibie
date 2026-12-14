<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\Product;
use Illuminate\Http\Request;

class CartController extends Controller
{
    /** Carrinho sem pedido parado há tanto tempo some (não há scheduler no deploy). */
    private const PRUNE_AFTER_DAYS = 90;

    /**
     * O navegador manda slug e quantidade a cada alteração. Nome e preço vêm do
     * banco, como no pedido. Carrinho vazio sem pedido é apagado.
     */
    public function sync(Request $request, string $token)
    {
        $data = $request->validate([
            'items' => ['present', 'array', 'max:50'],
            'items.*.slug' => ['required', 'string', 'max:255'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:999'],
        ]);

        $products = Product::where('active', true)
            ->whereIn('slug', collect($data['items'])->pluck('slug'))->get()->keyBy('slug');

        $rows = [];
        foreach ($data['items'] as $item) {
            if ($p = $products->get($item['slug'])) {
                $rows[] = ['slug' => $p->slug, 'name' => $p->name, 'price_cents' => $p->price_cents, 'qty' => $item['qty']];
            }
        }

        // ponytail: limpeza por sorteio, como a sessão do Laravel; vira model:prune
        // agendado quando o deploy tiver scheduler
        if (random_int(1, 50) === 1) {
            Cart::whereNull('order_id')->where('updated_at', '<', now()->subDays(self::PRUNE_AFTER_DAYS))->delete();
        }

        $cart = Cart::firstWhere('token', $token);

        if (! $rows) {
            if ($cart && ! $cart->order_id) {
                $cart->delete();
            }

            return response()->noContent();
        }

        $values = [
            'items' => $rows,
            'total_cents' => array_sum(array_map(fn ($r) => $r['price_cents'] * $r['qty'], $rows)),
            'items_count' => array_sum(array_column($rows, 'qty')),
        ];

        $cart ? $cart->update($values) : Cart::create(['token' => $token] + $values);

        return response()->noContent();
    }
}
