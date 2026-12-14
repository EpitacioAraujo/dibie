<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CartController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'status' => ['nullable', Rule::in(Cart::STATUSES)],
        ]);

        return Cart::with('order:id,code')
            ->when($data['status'] ?? null, fn ($q, $s) => $q->status($s))
            ->latest('updated_at')
            ->paginate(20);
    }
}
