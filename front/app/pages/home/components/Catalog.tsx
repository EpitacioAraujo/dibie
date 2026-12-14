import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Reveal } from "../../../src/components/ui/Reveal";
import { ProductGrid } from "../../../src/components/ProductGrid";
import { useCategories, useProductSearch } from "../../../hooks/useProducts";

const CHIP =
  "cursor-pointer rounded-full px-[18.56px] py-2.5 font-semibold transition-colors";
const chip = (on: boolean) =>
  `${CHIP} ${on ? "bg-violet text-white" : "bg-ink-5 text-violet hover:bg-ink-10"}`;

/** Modelos prontos: "Todas" + 4 categorias à vista, o resto no "Mais". */
export function Catalog() {
  const categories = useCategories();
  const [cat, setCat] = useState("");
  const [sort, setSort] = useState("");
  const [open, setOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const { items, total, isLoading } = useProductSearch({ q: "", cat, sort, perPage: 8 });

  // ponytail: as 4 primeiras que a API devolve (ordem alfabética); escolher
  // quais ficam à vista vira campo no admin quando precisar
  const main = categories.slice(0, 4);
  const inMore = cat !== "" && !main.includes(cat);

  // fecha a lista com Esc ou clique fora
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) =>
      !barRef.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const pick = (c: string) => {
    setCat(c);
    setOpen(false);
  };

  const count = isLoading
    ? "carregando…"
    : items.length === 0
      ? `Nenhum modelo${cat ? ` de ${cat}` : ""} por enquanto`
      : `Mostrando ${items.length} de ${total} modelos${cat ? ` em ${cat}` : ""}`;

  return (
    <section className="mx-auto max-w-[1328px] px-[27.84px] pt-20 text-body md:px-12 md:pt-[140px]">
      <Reveal as="h2" className="m-0 mb-[13.92px] text-h2 md:mb-[27.84px]">
        O que já temos para você!
      </Reveal>

      <div
        ref={barRef}
        className="sticky top-16 z-20 mb-[18.56px] flex items-center gap-[9.28px] bg-bg py-[13.92px] md:top-[88px]"
      >
        <div className="flex flex-1 flex-wrap gap-2 md:gap-[9.28px]">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className={`${CHIP} flex items-center gap-1.5 bg-violet text-white md:hidden`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
              <path d="M4 6h16M7 12h10M10 18h4" />
            </svg>
            Filtrar
          </button>
          <button
            type="button"
            onClick={() => pick("")}
            aria-pressed={cat === ""}
            className={`${chip(cat === "")} max-md:hidden`}
          >
            Todas
          </button>
          {main.map((c, i) => (
            <button
              key={c}
              type="button"
              onClick={() => pick(c)}
              aria-pressed={cat === c}
              className={`${chip(cat === c)} ${i >= 2 ? "max-md:hidden" : ""}`}
            >
              {c}
            </button>
          ))}
          {categories.length > main.length && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className={`${chip(inMore)} flex items-center gap-2`}
            >
              {inMore ? (
                `Categoria: ${cat}`
              ) : (
                <>
                  <span className="md:hidden">Mais</span>
                  <span className="max-md:hidden">Mais categorias ({categories.length})</span>
                </>
              )}
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          )}
        </div>

        <label className="flex flex-none items-center gap-2 rounded-full bg-ink-5 px-[18.56px] py-2.5 text-violet max-md:hidden">
          ordenar
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="cursor-pointer border-0 bg-transparent font-semibold text-violet"
          >
            <option value="">novidades</option>
            <option value="menor">menor preço</option>
            <option value="maior">maior preço</option>
          </select>
        </label>

        {open && (
          <div
            role="group"
            aria-label="Todas as categorias"
            className="absolute top-full left-0 z-30 grid w-full grid-cols-2 gap-1.5 rounded-[18.56px] bg-white p-[18.56px] shadow-lg md:w-[520px] md:grid-cols-3"
          >
            {["", ...categories].map((c) => (
              <button
                key={c || "todas"}
                type="button"
                onClick={() => pick(c)}
                aria-pressed={cat === c}
                className={`cursor-pointer rounded-full px-[13.92px] py-2.5 text-left font-semibold ${
                  cat === c ? "bg-violet text-white" : "text-violet hover:bg-ink-5"
                }`}
              >
                {c || "Todas"}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="m-0 mb-[18.56px] text-ink/60 max-md:hidden">{count}</p>

      <ProductGrid products={items} />
      {items.length === 0 && <p className="text-ink/60 md:hidden">{count}</p>}

      <div className="pt-[27.84px] md:flex md:justify-center md:pt-[46.4px]">
        <Link
          to="/produtos"
          className="block rounded-full bg-ink-5 px-6 py-3.5 text-center text-violet transition-colors hover:bg-ink-10"
        >
          Ver todos os modelos
        </Link>
      </div>
    </section>
  );
}
