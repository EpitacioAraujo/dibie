import { Link } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import { useAdminStats, type Stats } from "../../hooks/useAdminStats";
import { formatCents } from "../../lib/money";
import { ORDER_STATUSES as STATUSES } from "../../lib/orderStatus";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";
import { Skeleton } from "~/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";


const day = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

export default function AdminDashboard() {
  const user = useAuth((s) => s.user);
  const canOrders = useAuth((s) => s.hasPermission)("orders.view");
  const { data, isPending, isError } = useAdminStats(canOrders);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Olá, {user?.name}</h1>
        <p className="text-sm text-muted-foreground">Como a loja está indo.</p>
      </div>

      {!canOrders ? null : isError ? (
        <p className="text-sm text-destructive">Não foi possível carregar os números.</p>
      ) : isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : (
        <Panel s={data} />
      )}
    </div>
  );
}

function Panel({ s }: { s: Stats }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Pedidos hoje" value={String(s.today.orders)} sub={formatCents(s.today.revenue_cents)} />
        <Stat label="Faturamento do mês" value={formatCents(s.month.revenue_cents)} sub={`${s.month.orders} pedidos`} />
        <Stat label="Ticket médio do mês" value={formatCents(s.month.avg_ticket_cents)} />
        <Stat
          label="Para analisar"
          value={String(s.by_status["em análise"] ?? 0)}
          sub="combinar frete com o cliente"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Faturamento por dia</CardTitle>
          <CardDescription>Últimos 30 dias, só pedidos pagos</CardDescription>
        </CardHeader>
        <CardContent>
          <DailyBars daily={s.daily} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Últimos pedidos</CardTitle>
            <CardAction>
              <Link to="/__/admin/orders" className="text-sm text-muted-foreground hover:text-foreground">
                Ver todos
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent>
            {s.latest.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum pedido ainda.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden sm:table-cell">Data</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {s.latest.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell className="font-medium">{o.code}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{o.status}</Badge>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground sm:table-cell">
                        {new Date(o.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatCents(o.total_cents)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Pedidos por status</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              {[...STATUSES, ...Object.keys(s.by_status).filter((k) => !(STATUSES as readonly string[]).includes(k))].map((st) => (
                <div key={st} className="flex justify-between">
                  <span className="text-muted-foreground">{st}</span>
                  <span className="font-medium tabular-nums">{s.by_status[st] ?? 0}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Mais vendidos</CardTitle>
              <CardDescription>Últimos 30 dias</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              {s.top_products.length === 0 && <p className="text-muted-foreground">Sem vendas no período.</p>}
              {s.top_products.map((p) => (
                <div key={`${p.slug}-${p.name}`} className="flex justify-between gap-4">
                  <span className="truncate">{p.name}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{p.qty} un.</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </CardHeader>
    </Card>
  );
}

/** Uma série só: barras em HTML puro, sem lib de gráfico. Tooltip no hover/foco de cada coluna. */
function DailyBars({ daily }: { daily: Stats["daily"] }) {
  const max = Math.max(...daily.map((d) => d.revenue_cents), 1);
  const ticks = [0, Math.floor(daily.length / 2), daily.length - 1];

  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-muted-foreground">
        <span>{formatCents(max)}</span>
      </div>
      <div className="flex h-48 items-end gap-0.5 border-b border-t border-dashed border-t-border/60 border-b-border">
        {daily.map((d) => {
          const label = `${day(d.date)}: ${formatCents(d.revenue_cents)}, ${d.orders} ${d.orders === 1 ? "pedido" : "pedidos"}`;
          return (
            // coluna inteira é o alvo do hover, maior que a barra
            <div
              key={d.date}
              tabIndex={0}
              aria-label={label}
              className="group relative flex h-full flex-1 items-end outline-none"
            >
              <div
                className="w-full rounded-t-[4px] bg-chart-1 transition-opacity group-hover:opacity-80 group-focus-visible:ring-2 group-focus-visible:ring-ring"
                style={{ height: d.revenue_cents ? `${(d.revenue_cents / max) * 100}%` : 0 }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md group-hover:block group-focus-visible:block">
                <p className="font-medium">{day(d.date)}</p>
                <p className="tabular-nums">{formatCents(d.revenue_cents)}</p>
                <p className="text-muted-foreground">
                  {d.orders} {d.orders === 1 ? "pedido" : "pedidos"}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="relative mt-1 h-4 text-xs text-muted-foreground">
        {ticks.map((i) => (
          <span
            key={i}
            className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
            style={{ left: `${(i / (daily.length - 1)) * 100}%` }}
          >
            {day(daily[i].date)}
          </span>
        ))}
      </div>
    </div>
  );
}
