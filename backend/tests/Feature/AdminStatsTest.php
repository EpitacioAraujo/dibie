<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class AdminStatsTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function order(string $at, int $cents, string $status = 'pago', array $items = []): void
    {
        $o = Order::create(['code' => uniqid(), 'total_cents' => $cents, 'status' => $status]);
        $o->forceFill(['created_at' => Carbon::parse($at, 'UTC')])->save();
        $o->items()->createMany($items);
    }

    public function test_stats_exige_permissao(): void
    {
        Permission::findOrCreate('orders.view', 'web');
        $this->actingAs(User::factory()->create(), 'sanctum');

        $this->getJson('/api/admin/stats')->assertForbidden();
    }

    public function test_numeros_no_fuso_da_loja_so_pagos(): void
    {
        // 15/03 10h em Fortaleza = 13h UTC
        Carbon::setTestNow(Carbon::parse('2026-03-15 13:00', 'UTC'));
        Permission::findOrCreate('orders.view', 'web');
        $user = User::factory()->create();
        $user->givePermissionTo('orders.view');
        $this->actingAs($user, 'sanctum');

        $mug = ['product_slug' => 'caneca', 'name' => 'Caneca', 'price_cents' => 4590];
        $this->order('2026-03-15 12:00', 4590, 'pago', [$mug + ['qty' => 1]]);        // hoje
        $this->order('2026-03-15 12:30', 7777, 'em análise', [$mug + ['qty' => 5]]); // sem pagar: fora
        $this->order('2026-03-15 02:00', 9180, 'enviado', [$mug + ['qty' => 2]]);     // 14/03 23h local: ontem
        $this->order('2026-03-15 11:00', 99999, 'cancelado', [$mug + ['qty' => 9]]);  // fora do faturamento
        $this->order('2026-02-20 15:00', 1000);                                        // mês passado

        $r = $this->getJson('/api/admin/stats')->assertOk();

        $r->assertJsonPath('today', ['orders' => 1, 'revenue_cents' => 4590]);
        $r->assertJsonPath('month', ['orders' => 2, 'revenue_cents' => 13770, 'avg_ticket_cents' => 6885]);
        $r->assertJsonPath('by_status.cancelado', 1);
        $r->assertJsonPath('top_products.0', ['slug' => 'caneca', 'name' => 'Caneca', 'qty' => 3, 'revenue_cents' => 13770]);

        $daily = collect($r->json('daily'))->keyBy('date');
        $this->assertCount(30, $daily);
        $this->assertSame(1, $daily['2026-03-14']['orders']);
        $this->assertSame(1, $daily['2026-03-15']['orders']);
        $this->assertSame(1, $daily['2026-02-20']['orders']);
        $this->assertCount(5, $r->json('latest'));
        $r->assertJsonPath('by_status.em análise', 1);
    }
}
