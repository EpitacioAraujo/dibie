<?php

namespace App\Models;

use App\Services\InfinitePay;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    /** Ordem do fluxo. O front espelha esta lista. */
    public const STATUSES = [
        'em análise', 'aguardando pagamento', 'pago', 'em produção', 'enviado', 'concluído', 'cancelado',
    ];

    /** Status em que o dinheiro já entrou: contam no faturamento. */
    public const PAID_STATUSES = ['pago', 'em produção', 'enviado', 'concluído'];

    /** Frete pode ser (re)definido enquanto o pedido não foi pago. */
    public const SHIPPING_EDITABLE = ['em análise', 'aguardando pagamento'];

    protected $fillable = [
        'code', 'user_id', 'total_cents', 'status', 'customer_name', 'phone', 'address', 'notes',
        'shipping_cents', 'checkout_url', 'checkout_expires_at',
    ];

    protected $casts = [
        'total_cents' => 'integer',
        'shipping_cents' => 'integer',
        'paid_amount_cents' => 'integer',
        'address' => 'array',
        'checkout_expires_at' => 'datetime',
        'paid_at' => 'datetime',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function itemsCents(): int
    {
        return $this->items->sum(fn ($i) => $i->price_cents * $i->qty);
    }

    /**
     * Confirma o pagamento na InfinitePay. O webhook não tem assinatura, então
     * quem chega (webhook ou retorno do cliente) só traz os ids: o "pago" vem
     * sempre do payment_check. Exige o valor exato do pedido: um link antigo,
     * de antes de o frete mudar, não quita o pedido.
     */
    public function confirmPayment(string $slug, string $transactionNsu, ?string $receiptUrl = null): bool
    {
        if ($this->paid_at) {
            return true; // já confirmado: webhook repetido ou cliente voltando
        }
        if ($this->status !== 'aguardando pagamento') {
            return false;
        }

        $check = app(InfinitePay::class)->paymentCheck($this->code, $transactionNsu, $slug);

        if (! ($check['success'] ?? false) || ! ($check['paid'] ?? false)
            || (int) ($check['amount'] ?? 0) !== $this->total_cents) {
            return false;
        }

        $this->forceFill([
            'status' => 'pago',
            'invoice_slug' => $slug,
            'transaction_nsu' => $transactionNsu,
            'capture_method' => $check['capture_method'] ?? null,
            'paid_amount_cents' => (int) ($check['paid_amount'] ?? $check['amount']),
            'paid_at' => now(),
            // só depois do payment_check: o comprovante é um link https qualquer da InfinitePay
            'receipt_url' => $receiptUrl && str_starts_with($receiptUrl, 'https://') ? $receiptUrl : null,
        ])->save();

        return true;
    }
}
