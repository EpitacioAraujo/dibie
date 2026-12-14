import { Link } from "react-router";
import { useContact } from "../../hooks/useSite";

export function Footer() {
  const { whatsapp, instagram, whatsappUrl } = useContact();
  // "5585985242758" → "(85) 98524-2758"
  const phone = whatsapp.replace(/^55/, "").replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
  const handle = "@" + instagram.replace(/\/$/, "").split("/").pop();
  return (
    <footer className="mx-auto mt-20 max-w-[1328px] px-6 md:mt-[140px] md:px-12">
      <div className="grid gap-[37.12px] border-t border-ink-10 pt-[37.12px] pb-[46.4px] text-body md:grid-cols-[2fr_1fr_1fr] md:pt-[46.4px]">
        <div className="hidden flex-col gap-[13.92px] md:flex">
          <span className="text-h6">Sublimação com carinho</span>
          <span className="text-ink/60">DEUS seja louvado!</span>
        </div>
        <div className="hidden flex-col gap-[9.28px] md:flex">
          <span className="text-ink/60">Loja</span>
          <Link to="/produtos" className="hover:opacity-70">Produtos</Link>
          <Link to="/#personalizar" className="hover:opacity-70">Do seu jeito</Link>
        </div>
        <div className="flex flex-col gap-[9.28px]">
          <span className="hidden text-ink/60 md:block">Fale com a gente</span>
          <a href={whatsappUrl} target="_blank" rel="noreferrer" className="hover:opacity-70">
            WhatsApp {phone}
          </a>
          <a href={instagram} target="_blank" rel="noreferrer" className="hover:opacity-70">
            Instagram {handle}
          </a>
          <a href="mailto:contato@dibie.com.br" className="hover:opacity-70">
            contato@dibie.com.br
          </a>
          <span className="text-ink/60 md:hidden">DEUS seja louvado!</span>
        </div>
      </div>
    </footer>
  );
}
