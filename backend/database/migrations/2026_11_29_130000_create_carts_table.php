<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Espelho do carrinho do navegador, para o admin ver o que está parado.
 * Anônimo: só o token que o navegador gerou, nada de contato.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('carts', function (Blueprint $table) {
            $table->id();
            $table->uuid('token')->unique();
            // retrato com nome e preço do banco no momento da última alteração
            $table->json('items');
            $table->integer('total_cents')->default(0);
            $table->unsignedInteger('items_count')->default(0);
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
            $table->index('updated_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('carts');
    }
};
