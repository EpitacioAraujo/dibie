<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Pedido com dono, entrega e pagamento pela InfinitePay.
 * Fluxo: em análise → (equipe define o frete) aguardando pagamento → pago → …
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('customer_name')->nullable();
            $table->string('phone')->nullable();
            // cep, street, number, complement, neighborhood, city, state
            $table->json('address')->nullable();
            $table->text('notes')->nullable();
            // null = frete ainda não combinado
            $table->integer('shipping_cents')->nullable();
            $table->text('checkout_url')->nullable();
            $table->timestamp('checkout_expires_at')->nullable();
            $table->string('invoice_slug')->nullable();
            $table->string('transaction_nsu')->nullable();
            $table->text('receipt_url')->nullable();
            $table->string('capture_method')->nullable();
            $table->integer('paid_amount_cents')->nullable();
            $table->timestamp('paid_at')->nullable();
        });

        // contato era texto livre e opcional; vira o telefone do pedido
        DB::table('orders')->update(['phone' => DB::raw('contact')]);
        Schema::table('orders', fn (Blueprint $t) => $t->dropColumn('contact'));

        DB::table('orders')->where('status', 'novo')->update(['status' => 'em análise']);
        Schema::table('orders', fn (Blueprint $t) => $t->string('status')->default('em análise')->change());
    }

    public function down(): void
    {
        DB::table('orders')->where('status', 'em análise')->update(['status' => 'novo']);
        Schema::table('orders', function (Blueprint $table) {
            $table->string('status')->default('novo')->change();
            $table->string('contact')->nullable();
        });
        DB::table('orders')->update(['contact' => DB::raw('phone')]);
        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('user_id');
            $table->dropColumn([
                'customer_name', 'phone', 'address', 'notes', 'shipping_cents', 'checkout_url',
                'checkout_expires_at', 'invoice_slug', 'transaction_nsu', 'receipt_url',
                'capture_method', 'paid_amount_cents', 'paid_at',
            ]);
        });
    }
};
