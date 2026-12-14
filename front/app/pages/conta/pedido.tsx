import { useEffect } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { useConfirmPayment, useMyOrder } from "../../hooks/useOrders";
import { useContact } from "../../hooks/useSite";
import { waUrl } from "../../lib/config";
import { formatCents } from "../../lib/money";
import { ORDER_STATUSES, STATUS_HINT, formatAddress, formatPhone } from "../../lib/orderStatus";
import { BTN_PRIMARY, BTN_SECONDARY, PAGE, RequireLogin } from "../../src/components/ui/form";
import { StatusPill } from "./pedidos";

export function meta() {
  return [{ title: "Pedido — dibiê" }];
}

export default function Pedido() {
  return (
    <RequireLogin>
      <Detail />
    </RequireLogin>
  );
}

const STEPS = ORDER_STATUSES.filter((s) => s !== "cancelado");

function Detail() {
  const code = useParams().code!;
  const [params, setParams] = useSearchParams();
  const { data: order, isPending, isError } = useMyOrder(code);
  const confirm = useConfirmPayment(code);
  const { whatsapp } = useContact();

  // Volta da InfinitePay: ?slug=…&transaction_nsu=… → confirma no backend e limpa a URL
  useEffect(() => {
    const slug = params.get("slug");
    const nsu = params.get("transaction_nsu");
    if (!slug || !nsu) return;
    confirm.mutate({ slug, transaction_nsu: nsu, receipt_url: params.get("receipt_url") ?? undefined });
    setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isError) {
    return (
      <div className={PAGE}>
        <p className="text-body text-wine">Pedido não encontrado.</p>
        <Link to="/minha-conta/pedidos" className={BTN_SECONDARY}>
          Meus pedidos
        </Link>
      </div>
    );
  }
  if (isPending) return <div className={`${PAGE} text-body text-ink-40`}>Carregando…</div>;

  const step = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  const subtotal = order.items.reduce((s, i) => s + i.price_cents * i.qty, 0);
  const expired = order.checkout_expires_at && new Date(order.checkout_expires_at) < new Date();
  const help = waUrl(whatsapp, `Oi, dibiê! Sobre o meu pedido ${order.code}:`);

  return (
    <div className={PAGE}>
      <Link to="/minha-conta/pedidos" className="text-body text-ink-40 hover:text-ink">
        ← Meus pedidos
      </Link>
      <div className="mt-4 mb-8 flex flex-wrap items-center gap-4">
        <h1 className="m-0 text-h2">Pedido {order.code}</h1>
        <StatusPill status={order.status} />
      </div>

      {/* etapas: só faz sentido fora do cancelado */}
      {step >= 0 && (
        <ol className="m-0 mb-8 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-6">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-col gap-2 text-body">
              <span className={`h-1.5 rounded-full ${i <= step ? "bg-violet" : "bg-ink-10"}`} />
              <span className={i <= step ? "text-ink" : "text-ink-40"}>{s}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-6">
          <div className="rounded-2xl bg-ink-5 p-6 text-body">
            {confirm.isPending ? "Confirmando seu pagamento…" : STATUS_HINT[order.status]}
            {order.status === "em análise" && order.phone && (
              <span className="mt-2 block text-ink/60">Vamos chamar no {formatPhone(order.phone)}.</span>
            )}
          </div>

          <section className="text-body">
            <p className="m-0 mb-2 text-h6">Entrega</p>
            <p className="m-0 text-ink/70">{order.customer_name}</p>
            <p className="m-0 text-ink/70">{formatAddress(order.address)}</p>
            {order.notes && <p className="mt-3 mb-0 whitespace-pre-line text-ink/70">Observações: {order.notes}</p>}
          </section>

          <a href={help} target="_blank" rel="noreferrer" className={`${BTN_SECONDARY} self-start`}>
            Falar com a dibiê sobre este pedido
          </a>
        </div>

        <aside className="flex h-fit flex-col gap-4 rounded-2xl bg-ink-5 p-6 text-body">
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span>
                  {i.qty}x {i.name}
                </span>
                <span className="tabular-nums">{formatCents(i.price_cents * i.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-1 border-t border-ink-10 pt-4">
            <div className="flex justify-between">
              <span>Produtos</span>
              <span className="tabular-nums">{formatCents(subtotal)}</span>
            </div>
            <div className="flex justify-between text-ink/70">
              <span>Frete</span>
              <span className="tabular-nums">
                {order.shipping_cents === null ? "a combinar" : order.shipping_cents === 0 ? "grátis" : formatCents(order.shipping_cents)}
              </span>
            </div>
            <div className="mt-2 flex justify-between text-h6">
              <span>Total</span>
              <span className="tabular-nums">{formatCents(order.total_cents)}</span>
            </div>
          </div>

          {order.status === "aguardando pagamento" &&
            (order.checkout_url && !expired ? (
              <a href={order.checkout_url} className={BTN_PRIMARY}>
                Pagar {formatCents(order.total_cents)}
              </a>
            ) : (
              <p className="m-0 text-wine">
                O link de pagamento expirou.{" "}
                <a href={help} target="_blank" rel="noreferrer" className="underline">
                  Peça um novo pelo WhatsApp
                </a>
                .
              </p>
            ))}
          {order.status === "aguardando pagamento" && <p className="m-0 text-ink-40">Pix ou cartão em até 12x, pela InfinitePay.</p>}

          {order.paid_at && (
            <p className="m-0 text-ink/70">
              Pago em {new Date(order.paid_at).toLocaleDateString("pt-BR")}
              {order.capture_method && ` via ${order.capture_method === "pix" ? "Pix" : "cartão"}`}.
              {order.receipt_url && (
                <>
                  {" "}
                  <a href={order.receipt_url} target="_blank" rel="noreferrer" className="text-violet underline">
                    Ver comprovante
                  </a>
                </>
              )}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
