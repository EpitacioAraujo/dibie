import { useEffect, useState } from "react";
import { SLIDES } from "../../../lib/heroDefaults";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { AddTile, DefaultNotice, LoadState, SaveFooter, Thumb, useHeroDraft } from "./shared";

const LANES = ["slide" as const];

export default function BannerTab() {
  const d = useHeroDraft(LANES);
  const slides = d.lane("slide");
  const [selected, setSelected] = useState(0);

  // slide removido: não deixa o índice apontar pro vazio
  useEffect(() => {
    if (selected >= Math.max(slides.length, 1)) setSelected(Math.max(0, slides.length - 1));
  }, [slides.length, selected]);

  const usingDefaults = slides.length === 0;
  const current = slides[selected];
  const preview = current
    ? { src: current.image_url, title: current.title ?? "", sub: current.sub ?? "" }
    : SLIDES[Math.min(selected, SLIDES.length - 1)];

  return (
    <LoadState loading={d.loading} failed={d.failed} retry={d.retry}>
      <Card className="max-w-4xl">
        <CardHeader>
          <CardTitle>Banner principal</CardTitle>
          <CardDescription>
            Imagens que passam no topo da home, com título e subtítulo por cima. Arraste as miniaturas para mudar a ordem.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          {usingDefaults && <DefaultNotice what="imagens do banner" />}

          <div className="grid gap-5 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <SlidePreview {...preview} muted={usingDefaults} />

            {current ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="slide-title">Título</Label>
                  <Textarea
                    id="slide-title"
                    rows={2}
                    maxLength={255}
                    value={current.title ?? ""}
                    onChange={(e) => d.patch(current.id, "title", e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">Enter quebra a linha no site.</p>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="slide-sub">Subtítulo</Label>
                  <Input
                    id="slide-sub"
                    maxLength={255}
                    value={current.sub ?? ""}
                    onChange={(e) => d.patch(current.id, "sub", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="slide-alt">Descrição da imagem</Label>
                  <Input
                    id="slide-alt"
                    maxLength={255}
                    value={current.alt ?? ""}
                    onChange={(e) => d.patch(current.id, "alt", e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">Lida por leitores de tela e pelo Google.</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Adicione uma imagem para editar o título e o subtítulo. O banner padrão continua no ar até lá.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            {usingDefaults
              ? SLIDES.map((s, i) => (
                  <Thumb
                    key={s.src}
                    src={s.src}
                    index={i}
                    selected={i === selected}
                    onSelect={() => setSelected(i)}
                    className="h-16 w-28 opacity-60"
                  />
                ))
              : slides.map((s, i) => (
                  <Thumb
                    key={s.id}
                    src={s.image_url}
                    index={i}
                    selected={i === selected}
                    onSelect={() => setSelected(i)}
                    onReorder={(from, to) => {
                      d.reorder("slide", from, to);
                      setSelected(to);
                    }}
                    onRemove={() => d.remove(s.id)}
                    className="h-16 w-28"
                  />
                ))}
            <AddTile
              label="Adicionar imagem"
              busy={d.uploading}
              onFiles={(files) => d.upload("slide", files)}
              className="h-16 w-28"
            />
          </div>
        </CardContent>

        <SaveFooter dirty={d.dirty} saving={d.saving} onSave={d.save} onDiscard={d.discard} />
      </Card>
    </LoadState>
  );
}

/** Prévia do slide como sai na home (replica .hero-shade e .hero-caption de hero.css). */
function SlidePreview({ src, title, sub, muted }: { src: string; title: string; sub: string; muted?: boolean }) {
  return (
    <div className={`relative aspect-[2/1] overflow-hidden rounded-xl bg-muted ${muted ? "opacity-70" : ""}`}>
      <img src={src} alt="" className="size-full object-cover" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(to left, rgba(0,0,0,0.65), transparent 60%)" }}
      />
      <div className="absolute right-4 top-1/2 w-3/5 -translate-y-1/2 text-right text-white md:right-6">
        <p className="whitespace-pre-line text-lg font-semibold leading-tight md:text-2xl">{title || "Título do slide"}</p>
        {(sub || !title) && <p className="mt-1 text-xs opacity-85 md:text-sm">{sub || "Subtítulo"}</p>}
      </div>
    </div>
  );
}
