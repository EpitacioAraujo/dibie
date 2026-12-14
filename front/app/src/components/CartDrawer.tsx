import { useUI } from "../../stores/ui";
import { useNavigate } from "react-router";
import { useCart, cartTotal } from "../../stores/cart";
import { formatCents } from "../../lib/money";
import { Overlay } from "./ui/Overlay";
import { QtyStepper } from "./ui/QtyStepper";
import { CloseIcon } from "./ui/icons";

export function CartDrawer() {
  const navigate = useNavigate();
  const open = useUI((s) => s.drawerOpen);
  const closeDrawer = useUI((s) => s.closeDrawer);
  const items = useCart((s) => s.items);
  const inc = useCart((s) => s.inc);
  const dec = useCart((s) => s.dec);

  return (
    <>
      <Overlay open={open} onClose={closeDrawer} />
      <aside
        aria-label="Carrinho"
        className="fixed inset-y-0 right-0 z-50 flex w-[min(380px,100vw)] flex-col bg-bg p-6 transition-transform duration-[400ms] ease-milo"
        style={{ transform: open ? "translateX(0)" : "translateX(100%)" }}
      >
        <div className="mb-6 flex items-center justify-between">
          <p className="m-0 text-h6">Carrinho</p>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Fechar"
            className="cursor-pointer p-1 leading-none opacity-60 hover:opacity-100"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto">
          {items.length === 0 ? (
            <p className="text-body text-ink-40">Seu carrinho está vazio.</p>
          ) : (
            items.map((i) => (
              <div key={i.slug} className="flex items-center gap-3">
                <img
                  src={i.img}
                  alt=""
                  className="h-12 w-16 flex-shrink-0 rounded-md object-cover"
                />
                <div className="flex flex-1 flex-col gap-0.5 text-body">
                  <span>{i.name}</span>
                  <span className="text-ink-40">{formatCents(i.priceCents)}</span>
                </div>
                <QtyStepper
                  value={i.qty}
                  onDec={() => dec(i.slug)}
                  onInc={() => inc(i.slug)}
                />
              </div>
            ))
          )}
        </div>

        <div className="mt-4 flex flex-col gap-4 border-t border-ink-10 pt-4">
          <div className="flex justify-between text-body">
            <span>Total</span>
            <span>{formatCents(cartTotal(items))}</span>
          </div>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => {
              closeDrawer();
              navigate("/checkout"); // sem login, o checkout manda para /entrar e volta
            }}
            className="cursor-pointer rounded-full bg-violet px-4 py-3 text-body text-white transition-opacity hover:opacity-85 disabled:cursor-default disabled:opacity-50"
          >
            Finalizar compra
          </button>
        </div>
      </aside>
    </>
  );
}
