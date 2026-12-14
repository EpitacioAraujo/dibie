<?php

namespace App\Http\Controllers;

use App\Models\Setting;

class SettingController extends Controller
{
    /** Configurações públicas do site. Chave ausente = o front usa o padrão dele. */
    public function index()
    {
        return response()->json(Setting::asObject());
    }
}
