import { useSite } from "../../hooks/useSite";

/** Faixa de promoção em loop infinito. Texto vem do admin (Site › Barra de promoção). */
export function PromoBar() {
  const { enabled, messages } = useSite().promo;
  const list = messages.filter((m) => m.trim());
  if (!enabled || list.length === 0) return null;

  // repete até encher telas largas; a faixa leva duas cópias para o loop fechar sem emenda
  const half = Array.from({ length: Math.max(1, Math.ceil(6 / list.length)) }, () => list).flat();
  const track = [...half, ...half];

  return (
    <div className="overflow-hidden bg-wine py-2 text-[13px] text-white md:text-[14px]" role="region" aria-label="Promoção">
      <p className="sr-only">{list.join(". ")}</p>
      <div
        aria-hidden
        className="marquee flex w-max"
        style={{ "--marquee-duration": `${half.length * 6}s` } as React.CSSProperties}
      >
        {track.map((m, i) => (
          <span key={i} className="flex shrink-0 items-center gap-8 pr-8 whitespace-nowrap">
            {m}
            <span className="opacity-50">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
