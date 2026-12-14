<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

/**
 * Configurações do site (contatos, SEO, textos da home). Uma linha por bloco,
 * valor em JSON: quem define o formato é a validação do SettingController.
 *
 * A permissão nasce aqui porque o seed não roda no deploy; o catálogo também a lista.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $table) {
            $table->string('key')->primary();
            $table->json('value');
            $table->timestamps();
        });

        Permission::findOrCreate('site.manage', 'web');
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        Schema::dropIfExists('settings');
        Permission::where('name', 'site.manage')->delete();
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
};
