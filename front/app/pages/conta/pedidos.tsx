import { Link, useNavigate } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import { useMyOrders } from "../../hooks/useOrders";
import { useSession } from "../../hooks/useSession";
import { formatCents } from "../../lib/money";
import { BTN_SECONDARY, PAGE, RequireLogin } from "../../src/components/ui/form";

export function meta() {
  return [{ title: "Meus pedidos — dibiê" }];
}

export default function MeusPedidos() {
  return (
    <RequireLogin>
      <List />
    </RequireLogin>
  );
}

function List() {
  const { user } = useSession();
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();
  const { data, isPending, isError } = useMyOrders();

  return (
    <div className={PAGE}>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 mb-2 text-h2">Meus pedidos</h1>
          <p className="m-0 text-body text-ink/60">Olá, {user?.name}.</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate("/");
          }}
          className="cursor-pointer text-body text-ink-40 hover:text-ink"
        >
          Sair da conta
        </button>
      </div>

      {isError ? (
        <p className="text-body text-wine">Não foi possível carregar seus pedidos.</p>
      ) : isPending ? (
        <p className="text-body text-ink-40">Carregando…</p>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-start gap-4">
          <p className="m-0 text-body text-ink/60">Você ainda não fez nenhum pedido.</p>
          <Link to="/produtos" className={BTN_SECONDARY}>
            Ver produtos
          </Link>
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {data.map((o) => (
            <li key={o.code}>
              <Link
                to={`/minha-conta/pedidos/${o.code}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink-5 px-6 py-5 text-body transition-colors hover:bg-ink-10"
              >
                <span className="flex flex-col gap-1">
                  <span className="text-h6">{o.code}</span>
                  <span className="text-ink/60">
                    {new Date(o.created_at).toLocaleDateString("pt-BR")} ·{" "}
                    {o.items.reduce((n, i) => n + i.qty, 0)} {o.items.length === 1 && o.items[0].qty === 1 ? "item" : "itens"}
                  </span>
                </span>
                <span className="flex items-center gap-4">
                  <StatusPill status={o.status} />
                  <span className="tabular-nums">{formatCents(o.total_cents)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const tone =
    status === "aguardando pagamento"
      ? "bg-violet text-white"
      : status === "cancelado"
        ? "bg-ink-10 text-ink/60"
        : "bg-white text-ink";
  return <span className={`rounded-full px-3 py-1 text-body ${tone}`}>{status}</span>;
}
