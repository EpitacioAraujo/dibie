import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Reveal } from "../../../src/components/ui/Reveal";
import { WhatsAppIcon } from "../../../src/components/ui/icons";
import { useContact } from "../../../hooks/useSite";
import { prefersReducedMotion } from "../../../lib/motion";
import { watermark } from "../../../lib/watermark";

// three + o loader de .glb passam de 600 KB: só baixa quando a seção chega perto.
const MugStage = lazy(() =>
  import("../../../src/components/mug/MugStage").then((m) => ({
    default: m.MugStage,
  })),
);

/** Artes que giram na caneca enquanto o cliente não manda a foto dele. */
const ARTS = [
  "/img/art-paciencia.webp",
  "/img/art-nature.webp",
  "/img/art-ele-vive.webp",
];

/** Uma volta completa. Lento de propósito: é vitrine, não carrossel. */
const TURN_MS = 14000;

/**
 * Medidas da caneca em cm, iguais às de MUG_DEFAULTS. Repetidas aqui de
 * propósito: importar o valor de MugStage puxaria o three inteiro para o chunk
 * da home e anularia o lazy acima.
 */
const MUG_CM = {
  circumference: 26.5,
  height: 9.5,
  artWidth: 21,
  artHeight: 9.3,
};

const PILL =
  "flex items-center justify-center gap-2.5 rounded-full px-[18px] py-4 text-[16px] tracking-[-0.04em] md:justify-start md:px-7 md:py-[18px] md:text-[18.56px] md:tracking-[-0.05em]";

export function Personalize() {
  const { whatsappUrl } = useContact();
  const sectionRef = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [art, setArt] = useState(0);
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null);
  const [badPhoto, setBadPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reduced] = useState(prefersReducedMotion);

  // Só monta o 3D quando a seção se aproxima da viewport.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // A troca acontece com a arte de costas, então a próxima já tem que estar em
  // cache — senão o repaint pinta a caneca lisa até a imagem chegar.
  useEffect(() => {
    if (!near) return;
    ARTS.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [near]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPhoto({ url: await watermark(file), name: file.name });
      setBadPhoto(false);
    } catch {
      setBadPhoto(true);
    }
  }

  return (
    <section
      ref={sectionRef}
      id="personalizar"
      className="mx-auto max-w-[1328px] scroll-mt-[88px] px-[27.84px] pt-14 md:px-12 md:pt-[140px]"
      aria-labelledby="personalize-titulo"
    >
      <Reveal
        as="h2"
        id="personalize-titulo"
        className="m-0 mb-2 max-w-[760px] text-h2"
      >
        Escolha como deseja personalizar.
      </Reveal>

      <div className="grid items-center gap-2 md:grid-cols-[max-content_520px] md:justify-center">
        <div className="flex flex-col gap-[13.92px] text-body md:items-start">
          <label
            className={`${PILL} relative cursor-pointer bg-ink-5 text-violet transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-wine hover:bg-ink-10`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 16V4" />
              <path d="M7 9l5-5 5 5" />
              <path d="M4 16v4h16v-4" />
            </svg>
            Envie sua foto e visualize no simulador
            <input
              type="file"
              accept="image/*"
              onChange={onFile}
              className="absolute h-px w-px opacity-0"
            />
          </label>
          <span className="text-center text-ink/60 md:pl-7 md:text-left" aria-live="polite">
            {badPhoto
              ? "Não deu pra ler essa foto. Tenta uma em JPG ou PNG."
              : photo
                ? `Foto escolhida: ${photo.name}`
                : "JPG ou PNG, do celular ou do computador"}
          </span>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className={`${PILL} mt-[18.56px] bg-violet text-white transition-opacity hover:opacity-85 md:mt-[46.4px]`}
          >
            <WhatsAppIcon size={18} />
            Quero ajuda com minha arte
          </a>
        </div>

        <div
          className="pointer-events-none relative order-first mx-auto aspect-square w-full max-w-[340px] md:order-last md:max-w-none"
          role="img"
          aria-label="Prévia 3D da caneca com a sua foto e marca d’água"
        >
          {error ? (
            <div className="flex h-full items-center justify-center px-6 text-center text-body text-ink/60">
              {error}
            </div>
          ) : (
            near && (
              <Suspense fallback={null}>
                <MugStage
                  settings={{
                    ...MUG_CM,
                    artUrl: photo?.url ?? ARTS[art],
                    mugColor: "#ffffff",
                    handleColor: "#ffffff",
                    offsetX: 0,
                    offsetY: 0,
                    rotation: 0,
                    rotateX: 350,
                    rotateY: 0,
                    zoom: 105,
                  }}
                  onError={setError}
                  spin={
                    reduced
                      ? undefined
                      : {
                          periodMs: TURN_MS,
                          // com a foto do cliente a caneca só gira, não troca
                          onHandleFront: () =>
                            !photo && setArt((i) => (i + 1) % ARTS.length),
                        }
                  }
                />
              </Suspense>
            )
          )}
        </div>
      </div>
    </section>
  );
}
