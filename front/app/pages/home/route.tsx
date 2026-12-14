import type { Route } from "./+types/route";
import { useEffect } from "react";
import { Link } from "react-router";
import { useSite } from "../../hooks/useSite";
import { SITE_DEFAULTS } from "../../lib/config";
import { Hero } from "./components/Hero";
import { Personalize } from "./components/Personalize";
import { BeforeAfter } from "./components/BeforeAfter";
import { Catalog } from "./components/Catalog";
import { Reveal } from "../../src/components/ui/Reveal";

export function meta(_: Route.MetaArgs) {
  // pré-render: sai com o padrão; o SEO salvo no admin entra em runtime (ver Home)
  return [
    { title: SITE_DEFAULTS.seo.title },
    { name: "description", content: SITE_DEFAULTS.seo.description },
  ];
}

// ponytail: todas levam ao catálogo; filtro por ocasião quando houver categoria pra isso
const OCASIOES = [
  { title: "Empresas e eventos", sub: "Sua marca na mesa de todo mundo", img: "/img/ocasiao-empresas.jpg", alt: "Canecas com a marca de uma empresa sobre a mesa", wide: true },
  { title: "Com o nome", sub: "Pra quem é única", img: "/img/ocasiao-nome.jpg", alt: "Caneca com o nome Ana" },
  { title: "Pra casal", sub: "Uma pra cada, juntas na mesa", img: "/img/ocasiao-casal.jpg", alt: "Duas canecas em tons pastel" },
  { title: "Frases com fé e humor", sub: "Cristãs, engraçadas e TEA", img: "/img/ocasiao-frases.jpg", alt: "Três canecas numa prateleira", wide: true },
];

/** Ícone de cada posição dos benefícios; o texto é editável no admin (Site → Benefícios). */
const BENEFIT_ICONS = [
  <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  <>
    <path d="M3 7h11v9H3z" />
    <path d="M14 10h4l3 3v3h-7" />
    <circle cx="7" cy="17.5" r="1.5" />
    <circle cx="17" cy="17.5" r="1.5" />
  </>,
  <path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" />,
];

export default function Home() {
  const { seo, benefits } = useSite();

  useEffect(() => {
    document.title = seo.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", seo.description);
  }, [seo.title, seo.description]);

  return (
    <>
      <Hero />
      <Personalize />
      <BeforeAfter />
      <Catalog />

      <section className="mx-auto max-w-[1328px] px-[27.84px] pt-20 text-body md:px-12 md:pt-[140px]">
        <Reveal as="h2" className="m-0 mb-1.5 text-h2 md:mb-[27.84px]">
          Pra presentear e pra marcar
        </Reveal>
        <div className="grid gap-3 md:auto-rows-[320px] md:grid-cols-3 md:gap-4">
          {OCASIOES.map((o) => (
            <Link
              key={o.title}
              to="/produtos"
              className={`group relative block h-[200px] overflow-hidden rounded-[16px] text-white md:h-auto ${o.wide ? "md:col-span-2" : ""}`}
            >
              <img
                src={o.img}
                alt={o.alt}
                className="h-full w-full object-cover transition-transform duration-300 ease-milo group-hover:scale-[1.03]"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent to-55%" />
              <span className="absolute bottom-[18.56px] left-[18.56px] md:bottom-[27.84px] md:left-[27.84px]">
                <span className="block text-[20.88px] tracking-[-0.05em] md:text-[27.84px] md:tracking-[-0.07em]">
                  {o.title}
                </span>
                <span className="hidden text-white/85 md:block">{o.sub}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-[1328px] grid-cols-1 gap-x-[18.56px] gap-y-[27.84px] px-[27.84px] pt-20 text-body md:grid-cols-3 md:gap-[37.12px] md:px-12 md:pt-[140px]">
        {benefits.map((b, i) => (
          <Reveal key={i} delay={i * 0.12} className="flex flex-col gap-1.5 md:gap-[9.28px]">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="hidden text-ink md:block">
              {BENEFIT_ICONS[i]}
            </svg>
            <span className="text-[18.56px] tracking-[-0.05em] md:text-[20.88px]">
              <span className="md:hidden">{b.short}</span>
              <span className="max-md:hidden">{b.title}</span>
            </span>
            <span className="text-ink/60">{b.desc}</span>
          </Reveal>
        ))}
      </section>
    </>
  );
}
