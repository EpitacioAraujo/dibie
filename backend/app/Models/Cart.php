<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Cart extends Model
{
    /** Sem mexer há mais que isso e sem pedido = abandonado. */
    public const ABANDONED_AFTER_HOURS = 24;

    public const STATUSES = ['ativo', 'abandonado', 'convertido'];

    protected $fillable = ['token', 'items', 'total_cents', 'items_count', 'order_id'];

    protected $hidden = ['token'];

    protected $casts = [
        'items' => 'array',
        'total_cents' => 'integer',
        'items_count' => 'integer',
    ];

    protected $appends = ['status'];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function getStatusAttribute(): string
    {
        return match (true) {
            $this->order_id !== null => 'convertido',
            $this->updated_at < now()->subHours(self::ABANDONED_AFTER_HOURS) => 'abandonado',
            default => 'ativo',
        };
    }

    public function scopeStatus(Builder $q, string $status): Builder
    {
        $limit = now()->subHours(self::ABANDONED_AFTER_HOURS);

        return match ($status) {
            'convertido' => $q->whereNotNull('order_id'),
            'abandonado' => $q->whereNull('order_id')->where('updated_at', '<', $limit),
            default => $q->whereNull('order_id')->where('updated_at', '>=', $limit),
        };
    }
}
