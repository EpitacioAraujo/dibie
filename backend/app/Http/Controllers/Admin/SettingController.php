<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    /** Grava só os blocos enviados; cada bloco é substituído inteiro. */
    public function update(Request $request)
    {
        $data = $request->validate([
            'contact' => ['sometimes', 'array:whatsapp,instagram'],
            // DDI 55 + DDD + número, só dígitos: é o formato do wa.me
            'contact.whatsapp' => ['required_with:contact', 'regex:/^55\d{10,11}$/'],
            'contact.instagram' => ['required_with:contact', 'url:https', 'max:255'],

            'seo' => ['sometimes', 'array:title,description'],
            'seo.title' => ['required_with:seo', 'string', 'max:70'],
            'seo.description' => ['required_with:seo', 'string', 'max:160'],

            // 3 porque o layout tem 3 colunas e cada posição tem seu ícone fixo
            'benefits' => ['sometimes', 'array', 'size:3'],
            'benefits.*' => ['array:title,short,desc'],
            'benefits.*.title' => ['required', 'string', 'max:60'],
            'benefits.*.short' => ['required', 'string', 'max:20'],
            'benefits.*.desc' => ['required', 'string', 'max:140'],

            'promo' => ['sometimes', 'array:enabled,messages'],
            'promo.enabled' => ['required_with:promo', 'boolean'],
            'promo.messages' => ['required_with:promo', 'array', 'min:1', 'max:8'],
            'promo.messages.*' => ['required', 'string', 'max:120'],
        ]);

        foreach ($data as $key => $value) {
            Setting::updateOrCreate(['key' => $key], ['value' => $value]);
        }

        return response()->json(Setting::asObject());
    }
}
