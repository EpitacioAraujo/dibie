<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Support\Carbon;

/** Números do painel. Faturamento e mais vendidos contam só pedido pago (Order::PAID_STATUSES). */
class StatsController extends Controller
{
    /** O banco guarda UTC; "hoje" e "mês" são do relógio da loja. */
    private const TZ = 'America/Fortaleza';

    private const DAYS = 30;

    public function __invoke()
    {
        $now = Carbon::now(self::TZ);
        $todayStart = $now->copy()->startOfDay();
        $monthStart = $now->copy()->startOfMonth();
        $since = $now->copy()->subDays(self::DAYS - 1)->startOfDay();
        $from = $since->lt($monthStart) ? $since : $monthStart;

        // ponytail: soma em PHP para agrupar por dia no fuso da loja sem SQL de
        // timezone diferente entre Postgres e sqlite. Trocar por GROUP BY no banco
        // se o volume passar de alguns milhares de pedidos por mês.
        $orders = Order::where('created_at', '>=', $from->copy()->utc())
            ->whereIn('status', Order::PAID_STATUSES)
            ->get(['total_cents', 'created_at'])
            ->map(fn ($o) => [$o->created_at->copy()->tz(self::TZ), $o->total_cents]);

        $sum = fn (Carbon $start) => $orders->filter(fn ($o) => $o[0]->gte($start));
        $today = $sum($todayStart);
        $month = $sum($monthStart);

        $daily = [];
        for ($d = $since->copy(); $d->lte($now); $d->addDay()) {
            $daily[$d->toDateString()] = ['date' => $d->toDateString(), 'orders' => 0, 'revenue_cents' => 0];
        }
        foreach ($orders as [$at, $cents]) {
            $key = $at->toDateString();
            if (isset($daily[$key])) {
                $daily[$key]['orders']++;
                $daily[$key]['revenue_cents'] += $cents;
            }
        }

        $top = OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.created_at', '>=', $since->copy()->utc())
            ->whereIn('orders.status', Order::PAID_STATUSES)
            ->groupBy('order_items.product_slug', 'order_items.name')
            ->selectRaw('order_items.product_slug as slug, order_items.name, SUM(order_items.qty) as qty, SUM(order_items.qty * order_items.price_cents) as revenue_cents')
            ->orderByDesc('qty')
            ->limit(5)
            ->get()
            ->map(fn ($r) => [
                'slug' => $r->slug,
                'name' => $r->name,
                'qty' => (int) $r->qty,
                'revenue_cents' => (int) $r->revenue_cents,
            ]);

        $monthCount = $month->count();
        $monthRevenue = $month->sum(1);

        return [
            'today' => ['orders' => $today->count(), 'revenue_cents' => $today->sum(1)],
            'month' => [
                'orders' => $monthCount,
                'revenue_cents' => $monthRevenue,
                'avg_ticket_cents' => $monthCount ? intdiv($monthRevenue, $monthCount) : 0,
            ],
            // (object): sem pedidos, um array vazio sairia como [] e não {}
            'by_status' => (object) Order::groupBy('status')->selectRaw('status, COUNT(*) as total')
                ->pluck('total', 'status')->map(fn ($n) => (int) $n)->all(),
            'daily' => array_values($daily),
            'top_products' => $top,
            'latest' => Order::latest()->limit(5)->get(['id', 'code', 'status', 'total_cents', 'customer_name', 'created_at']),
        ];
    }
}
