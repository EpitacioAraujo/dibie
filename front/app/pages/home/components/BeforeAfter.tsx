import { useState } from "react";
import { Reveal } from "../../../src/components/ui/Reveal";
import { WhatsAppIcon } from "../../../src/components/ui/icons";
import { useContact } from "../../../hooks/useSite";
import { useHero } from "../../../hooks/useHero";
import { BEFORE_AFTER_FALLBACK } from "../../../lib/heroDefaults";

/* Imagens vêm do admin (Site › Home › Antes e depois), uma por faixa e com o
   mesmo enquadramento. Sem imagem, o gradiente segura o lugar. */
const layer = (src: string | undefined, fallback: string) => ({
  backgroundImage: src ? `url("${src}"), ${fallback}` : fallback,
});

function Cta({ className }: { className: string }) {
  const { whatsappUrl } = useContact();
  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noreferrer"
      className={`items-center justify-center gap-2 rounded-full bg-violet px-[18px] py-4 text-[16px] tracking-[-0.04em] text-white transition-opacity hover:opacity-85 md:px-[26px] md:text-body ${className}`}
    >
      <WhatsAppIcon size={16} />
      Quero a minha
    </a>
  );
}

export function BeforeAfter() {
  const [pos, setPos] = useState(50);
  const hero = useHero();
  const src = (lane: "before" | "after") => hero?.find((i) => i.lane === lane)?.image_url;

  return (
    <section className="mx-auto max-w-[1328px] px-[27.84px] pt-20 text-body md:px-12 md:pt-[140px]">
      <Reveal className="mb-[18.56px] flex items-end justify-between gap-[37.12px] md:mb-[27.84px]">
        <h2 className="m-0 max-w-[740px] text-h2">Preparamos toda a arte para você!</h2>
        <Cta className="hidden flex-none md:flex" />
      </Reveal>

      <div className="relative h-[420px] overflow-hidden rounded-[24px] bg-ink-5 md:h-[600px]">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={layer(src("after"), BEFORE_AFTER_FALLBACK.after)}
        />
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            ...layer(src("before"), BEFORE_AFTER_FALLBACK.before),
            clipPath: `inset(0 ${100 - pos}% 0 0)`,
          }}
        />
        <span className="absolute top-4 left-4 rounded-full bg-black/65 px-3 py-1.5 text-white md:top-6 md:left-6 md:px-4 md:py-2">
          Antes
        </span>
        <span className="absolute top-4 right-4 rounded-full bg-violet px-3 py-1.5 text-white md:top-6 md:right-6 md:px-4 md:py-2">
          Depois
        </span>
        <div
          aria-hidden
          className="absolute inset-y-0 -ml-px w-0.5 bg-white"
          style={{ left: `${pos}%` }}
        />
        <div
          aria-hidden
          className="absolute top-1/2 -mt-[22px] -ml-[22px] flex h-11 w-11 items-center justify-center rounded-full bg-white text-[14px] text-violet shadow-[0_4px_12px_#00000026] md:-mt-[26px] md:-ml-[26px] md:h-[52px] md:w-[52px] md:text-[16px]"
          style={{ left: `${pos}%` }}
        >
          ← →
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Comparar antes e depois"
          className="absolute inset-0 m-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>

      <Cta className="mt-[18.56px] flex md:hidden" />
    </section>
  );
}
