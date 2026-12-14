import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useUI } from "../../stores/ui";
import { useCart, cartCount } from "../../stores/cart";
import { useContact } from "../../hooks/useSite";
import { useAuth } from "../../hooks/useAuth";
import {
  CartIcon,
  CloseIcon,
  InstagramIcon,
  MenuIcon,
  UserIcon,
  WhatsAppIcon,
} from "./ui/icons";
import { Overlay } from "./ui/Overlay";
import { PromoBar } from "./PromoBar";

const ICON_BTN =
  "relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-ink-5 text-violet transition-colors hover:bg-ink-10";

export function Header() {
  const introPhase = useUI((s) => s.introPhase);
  const openDrawer = useUI((s) => s.openDrawer);
  const items = useCart((s) => s.items);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [menu, setMenu] = useState(false);
  const { whatsappUrl, instagram } = useContact();
  const logged = useAuth((s) => !!s.token);
  const account = mounted && logged ? "/minha-conta/pedidos" : "/entrar";

  // reidrata o carrinho do localStorage no cliente (persist com skipHydration)
  useEffect(() => {
    useCart.persist.rehydrate();
    useAuth.persist.rehydrate();
    setMounted(true);
  }, []);

  // véu translúcido: liga assim que houver qualquer scroll (> 0)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const hidden = introPhase === "intro";
  const count = mounted ? cartCount(items) : 0;

  return (
    <>
      <header
        className="sticky top-0 z-30 transition-[opacity,transform] duration-[800ms] ease-milo"
        style={{
          opacity: hidden ? 0 : 1,
          transform: hidden ? "translateY(-8px)" : "none",
        }}
      >
        <PromoBar />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-bg/60 backdrop-blur-md transition-opacity duration-[400ms] ease-milo"
          style={{ opacity: scrolled ? 1 : 0 }}
        />
        <div className="mx-auto flex h-16 max-w-[1328px] items-center justify-between pr-4 pl-5 md:h-[88px] md:px-12">
          <Link
            to="/"
            aria-label="dibiê, página inicial"
            className="transition-opacity hover:opacity-70"
          >
            <img src="/img/logo.svg" alt="dibiê" className="h-[26px] w-auto md:h-[34px]" />
          </Link>

          <div className="flex items-center gap-1.5 text-body md:gap-2">
            <Link
              to="/produtos"
              className="hidden rounded-full bg-ink-5 px-[18.56px] py-2.5 text-violet transition-colors hover:bg-ink-10 md:block"
            >
              Produtos
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="Fale no WhatsApp"
              className="flex h-11 w-11 items-center justify-center gap-2 rounded-full bg-violet text-white transition-opacity hover:opacity-85 md:w-auto md:px-5"
            >
              <WhatsAppIcon size={18} />
              <span className="hidden md:inline">Fale no WhatsApp</span>
            </a>
            <Link to={account} aria-label={mounted && logged ? "Minha conta" : "Entrar"} className={ICON_BTN}>
              <UserIcon size={18} />
            </Link>
            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Carrinho, ${count} ${count === 1 ? "item" : "itens"}`}
              className={ICON_BTN}
            >
              <CartIcon size={18} />
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-violet px-1 text-[11px] leading-none text-white">
                  {count}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMenu(true)}
              aria-label="Abrir menu"
              aria-expanded={menu}
              className={`${ICON_BTN} md:hidden`}
            >
              <MenuIcon size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* fora do <header>: ele usa transform, que quebraria o position:fixed */}
      <Overlay open={menu} onClose={() => setMenu(false)} />
      <aside
        className="fixed top-0 right-0 z-50 flex h-full w-[78%] max-w-[320px] flex-col gap-8 bg-bg px-6 py-6 shadow-lg transition-transform duration-300 ease-milo md:hidden"
        style={{ transform: menu ? "none" : "translateX(100%)" }}
        aria-hidden={!menu}
      >
        <button
          type="button"
          onClick={() => setMenu(false)}
          aria-label="Fechar menu"
          className={`${ICON_BTN} self-end`}
        >
          <CloseIcon size={20} />
        </button>

        <nav className="flex flex-col gap-6 text-h6">
          <Link to="/" onClick={() => setMenu(false)}>
            Início
          </Link>
          <Link to="/produtos" onClick={() => setMenu(false)}>
            Produtos
          </Link>
          <Link to={account} onClick={() => setMenu(false)}>
            {mounted && logged ? "Meus pedidos" : "Entrar"}
          </Link>
        </nav>

        <div className="mt-auto flex gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Fale no WhatsApp"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-violet text-white"
          >
            <WhatsAppIcon size={22} />
          </a>
          <a
            href={instagram}
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram da dibiê"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-violet text-white"
          >
            <InstagramIcon size={22} />
          </a>
        </div>
      </aside>
    </>
  );
}
