import { useEffect, useState } from "react";
import { MessageCircle, Copy, ExternalLink } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useAdminOrders, type Order } from "../../hooks/useAdminOrders";
import { apiMessage } from "../../lib/apiMessage";
import { waUrl } from "../../lib/config";
import { formatCents } from "../../lib/money";
import { ORDER_STATUSES, SHIPPING_EDITABLE, formatAddress, formatPhone } from "../../lib/orderStatus";
import { CurrencyInput } from "../../src/components/ui/CurrencyInput";
import { toast } from "../../src/components/ui/Toast";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Label } from "~/components/ui/label";
import { Separator } from "~/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "~/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";

const when = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/** Destaque só no que pede ação da equipe. */
const badge = (status: string) =>
  status === "em análise" ? "default" : status === "cancelado" ? "outline" : "secondary";

export default function AdminOrders() {
  const [status, setStatus] = useState("todos");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isPending, isError, updateStatus, setShipping } = useAdminOrders(status, page);
  const rows = data?.data ?? [];
  const open = rows.find((o) => o.id === openId) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pedidos</h1>
        <p className="text-sm text-muted-foreground">
          Pedido novo entra em análise: combine o frete com o cliente, defina aqui e envie o link de pagamento.
        </p>
      </div>

      <Tabs
        value={status}
        onValueChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
      >
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          {["todos", ...ORDER_STATUSES].map((s) => (
            <TabsTrigger key={s} value={s} className="flex-none">
              {s}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isError ? (
        <p className="text-sm text-destructive">Não foi possível carregar os pedidos.</p>
      ) : isPending ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum pedido aqui.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="hidden md:table-cell">Data</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((o) => (
              <TableRow key={o.id} className="cursor-pointer" onClick={() => setOpenId(o.id)}>
                <TableCell className="font-medium">
                  <button type="button" className="cursor-pointer" onClick={() => setOpenId(o.id)}>
                    {o.code}
                  </button>
                </TableCell>
                <TableCell>{o.customer_name ?? o.user?.name ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={badge(o.status)}>{o.status}</Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCents(o.total_cents)}
                  {o.shipping_cents === null && <span className="block text-xs text-muted-foreground">+ frete</span>}
                </TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">{when(o.created_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {data && data.last_page > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground">
            Página {data.current_page} de {data.last_page}
          </span>
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Anterior
          </Button>
          <Button variant="outline" size="sm" disabled={page >= data.last_page} onClick={() => setPage((p) => p + 1)}>
            Próxima
          </Button>
        </div>
      )}

      <Sheet open={!!open} onOpenChange={(v) => !v && setOpenId(null)}>
        <SheetContent className="admin w-full overflow-y-auto sm:max-w-lg">
          {open && (
            <OrderDetail
              order={open}
              onStatus={(s) =>
                updateStatus.mutate(
                  { id: open.id, status: s },
                  { onError: (e) => toast(apiMessage(e, "Não foi possível mudar o status.")) },
                )
              }
              onShipping={(cents, free) =>
                setShipping.mutateAsync({ id: open.id, shipping_cents: cents, free_installments: free }).then(
                  () => toast("Link de pagamento gerado."),
                  (e) => toast(apiMessage(e, "Não foi possível gerar o link.")),
                )
              }
              shippingBusy={setShipping.isPending}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function OrderDetail({
  order,
  onStatus,
  onShipping,
  shippingBusy,
}: {
  order: Order;
  onStatus: (s: string) => void;
  onShipping: (cents: number, freeInstallments: number | null) => Promise<unknown>;
  shippingBusy: boolean;
}) {
  const can = useAuth((s) => s.hasPermission)("orders.update");
  const [shipping, setShipping] = useState(order.shipping_cents ?? 0);
  useEffect(() => setShipping(order.shipping_cents ?? 0), [order.id, order.shipping_cents]);
  // "" = padrão da conta InfinitePay
  const [free, setFree] = useState("");

  const subtotal = order.items.reduce((s, i) => s + i.price_cents * i.qty, 0);
  const myOrdersUrl = `${window.location.origin}/minha-conta/pedidos/${order.code}`;
  const firstName = (order.customer_name ?? "").split(" ")[0];
  const payMessage = order.checkout_url
    ? `Oi${firstName ? `, ${firstName}` : ""}! O frete do seu pedido ${order.code} ficou ${
        order.shipping_cents ? formatCents(order.shipping_cents) : "grátis"
      }. Total: ${formatCents(order.total_cents)}.\n\nPague por aqui (Pix ou cartão): ${order.checkout_url}\n\nVocê também acompanha o pedido em: ${myOrdersUrl}`
    : "";
  const editable = can && SHIPPING_EDITABLE.includes(order.status);

  return (
    <div className="flex flex-col gap-5 px-4 pb-6">
      <SheetHeader className="px-0">
        <SheetTitle>Pedido {order.code}</SheetTitle>
        <SheetDescription>{when(order.created_at)}</SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-2">
        <Label htmlFor="status">Status</Label>
        <select
          id="status"
          value={order.status}
          disabled={!can}
          onChange={(e) => onStatus(e.target.value)}
          className="h-9 w-full min-w-0 rounded-md border bg-background px-3 text-sm"
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* pedido antigo (antes do checkout) pode não ter nada disso: sem bloco vazio */}
      {(order.customer_name || order.user || order.phone || order.address || order.notes) && (
        <>
          <Separator />

          <section className="flex min-w-0 flex-col gap-1 break-words text-sm">
        <p className="font-medium">{order.customer_name ?? order.user?.name}</p>
        {order.user?.email && <p className="text-muted-foreground">{order.user.email}</p>}
        {order.phone && (
          <a
            href={waUrl(order.phone, `Oi${firstName ? `, ${firstName}` : ""}! Aqui é da dibiê, sobre o seu pedido ${order.code}.`)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-primary underline-offset-2 hover:underline"
          >
            <MessageCircle className="size-4" />
            {formatPhone(order.phone)}
          </a>
        )}
        <p className="text-muted-foreground">{formatAddress(order.address)}</p>
        {order.notes && <p className="mt-2 whitespace-pre-line rounded-md bg-muted p-3">{order.notes}</p>}
          </section>
        </>
      )}

      <Separator />

      <section className="flex flex-col gap-2 text-sm">
        {order.items.map((i) => (
          <div key={i.id} className="flex justify-between gap-3">
            <span className="min-w-0 break-words">
              {i.qty}x {i.name}
            </span>
            <span className="tabular-nums">{formatCents(i.price_cents * i.qty)}</span>
          </div>
        ))}
        <div className="flex justify-between border-t pt-2 text-muted-foreground">
          <span>Produtos</span>
          <span className="tabular-nums">{formatCents(subtotal)}</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>Frete</span>
          <span className="tabular-nums">
            {order.shipping_cents === null ? "a combinar" : formatCents(order.shipping_cents)}
          </span>
        </div>
        <div className="flex justify-between font-medium">
          <span>Total</span>
          <span className="tabular-nums">{formatCents(order.total_cents)}</span>
        </div>
      </section>

      {editable && (
        <section className="flex flex-col gap-2 rounded-lg border p-4">
          <Label htmlFor="shipping">Frete combinado</Label>
          {/* min-w-0 + wrap: em painel estreito o botão desce em vez de vazar */}
          <div className="flex flex-wrap gap-2">
            <CurrencyInput
              id="shipping"
              value={shipping}
              onChange={setShipping}
              placeholder="R$ 0,00 (grátis)"
              className="h-9 min-w-0 flex-1 basis-36 rounded-md border bg-background px-3 text-sm"
            />
            <Button className="h-9 shrink-0" disabled={shippingBusy} onClick={() => onShipping(shipping, free === "" ? null : Number(free))}>
              {shippingBusy ? "Gerando…" : order.checkout_url ? "Gerar novo link" : "Gerar link de pagamento"}
            </Button>
          </div>
          <Label htmlFor="free-installments" className="mt-2">
            Parcelamento
          </Label>
          <select
            id="free-installments"
            value={free}
            onChange={(e) => setFree(e.target.value)}
            className="h-9 w-full min-w-0 rounded-md border bg-background px-3 text-sm"
          >
            <option value="">Padrão da conta InfinitePay</option>
            <option value="0">Juros por conta do cliente</option>
            <option value="1">Só à vista sem juros (1x)</option>
            {Array.from({ length: 11 }, (_, i) => i + 2).map((n) => (
              <option key={n} value={n}>
                Até {n}x sem juros
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            Total a cobrar: {formatCents(subtotal + shipping)}. O link vale 7 dias; gerar outro invalida o valor do
            anterior.
          </p>
        </section>
      )}

      {order.checkout_url && order.status === "aguardando pagamento" && (
        <section className="flex flex-col gap-2 text-sm">
          <p className="font-medium">Link de pagamento</p>
          <p className="break-all text-muted-foreground">{order.checkout_url}</p>
          {order.checkout_expires_at && (
            <p className="text-xs text-muted-foreground">Vale até {when(order.checkout_expires_at)}</p>
          )}
          <div className="flex flex-wrap gap-2">
            {order.phone && (
              <Button asChild>
                <a href={waUrl(order.phone, payMessage)} target="_blank" rel="noreferrer">
                  <MessageCircle />
                  Enviar no WhatsApp
                </a>
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => navigator.clipboard.writeText(order.checkout_url!).then(() => toast("Link copiado."))}
            >
              <Copy />
              Copiar link
            </Button>
          </div>
        </section>
      )}

      {order.paid_at && (
        <section className="flex flex-col gap-1 rounded-lg bg-muted p-4 text-sm">
          <p className="font-medium">Pago em {when(order.paid_at)}</p>
          <p className="text-muted-foreground">
            {order.capture_method === "pix" ? "Pix" : order.capture_method === "credit_card" ? "Cartão" : order.capture_method}
            {order.paid_amount_cents !== null && ` · ${formatCents(order.paid_amount_cents)} recebidos`}
          </p>
          {order.receipt_url && (
            <a href={order.receipt_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
              Comprovante <ExternalLink className="size-3.5" />
            </a>
          )}
        </section>
      )}
    </div>
  );
}
