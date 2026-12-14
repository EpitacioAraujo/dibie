import { useState } from "react";
import type { HeroLane } from "../../../hooks/useAdminHero";
import { TILES } from "../../../lib/heroDefaults";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { AddTile, LoadState, SaveFooter, Thumb, useHeroDraft } from "./shared";

type Lane = Extract<HeroLane, "top" | "midLeft" | "midRight" | "bottom">;
const LANES: Lane[] = ["top", "midLeft", "midRight", "bottom"];

const LABEL: Record<Lane, string> = {
  top: "Fileira de cima",
  midLeft: "Lateral esquerda",
  midRight: "Lateral direita",
  bottom: "Fileira de baixo",
};

/** Linhas da tela: as duas laterais lado a lado, como no site. */
const ROWS: Lane[][] = [["top"], ["midLeft", "midRight"], ["bottom"]];

export default function MosaicTab() {
  const d = useHeroDraft(LANES);
  const [focus, setFocus] = useState<Lane | null>(null);

  return (
    <LoadState loading={d.loading} failed={d.failed} retry={d.retry}>
      <Card className="max-w-4xl">
        <CardHeader>
          <CardTitle>Mosaico do fundo</CardTitle>
          <CardDescription>
            Imagens pequenas que deslizam em volta do banner. Cada faixa troca o conjunto padrão quando recebe a primeira
            imagem. Arraste para ordenar dentro da faixa.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-6 md:grid-cols-[180px_minmax(0,1fr)]">
          <MosaicMap focus={focus} />

          <div className="flex flex-col gap-6">
            {ROWS.map((row) => (
              <div key={row.join()} className={`grid gap-6 ${row.length > 1 ? "sm:grid-cols-2" : ""}`}>
                {row.map((l) => {
                  const items = d.lane(l);
                  return (
                    <section
                      key={l}
                      onMouseEnter={() => setFocus(l)}
                      onMouseLeave={() => setFocus(null)}
                      onFocus={() => setFocus(l)}
                      onBlur={() => setFocus(null)}
                      className="flex flex-col gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium">{LABEL[l]}</h3>
                        {items.length === 0 ? (
                          <Badge variant="outline">Padrão do site</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {items.length} {items.length === 1 ? "imagem" : "imagens"}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {items.length === 0
                          ? TILES[l].map((t, i) => (
                              <Thumb key={i} src={t.src} index={i} className="size-20 opacity-50" />
                            ))
                          : items.map((item, i) => (
                              <Thumb
                                key={item.id}
                                src={item.image_url}
                                index={i}
                                onReorder={(from, to) => d.reorder(l, from, to)}
                                onRemove={() => d.remove(item.id)}
                                className="size-20"
                              />
                            ))}
                        <AddTile
                          label="Adicionar"
                          onFiles={(files) => d.upload(l, files)}
                          className="size-20"
                        />
                      </div>
                    </section>
                  );
                })}
              </div>
            ))}
            {d.uploading > 0 && <p className="text-sm text-muted-foreground">Enviando {d.uploading}…</p>}
          </div>
        </CardContent>

        <SaveFooter dirty={d.dirty} saving={d.saving} onSave={d.save} onDiscard={d.discard} />
      </Card>
    </LoadState>
  );
}

/** Esquema do topo da home: destaca onde fica a faixa em foco. */
function MosaicMap({ focus }: { focus: Lane | null }) {
  const cell = (l: Lane, n: number, cls: string) => (
    <div className={`flex gap-1 ${cls}`}>
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          className={`flex-1 rounded-sm transition-colors ${focus === l ? "bg-primary" : "bg-muted-foreground/25"}`}
        />
      ))}
    </div>
  );
  return (
    <div aria-hidden className="hidden self-start rounded-lg border bg-muted/50 p-2 md:block">
      <div className="grid aspect-[4/3] grid-rows-[1fr_2.2fr_1fr] gap-1.5">
        {cell("top", 5, "")}
        <div className="grid grid-cols-[1fr_3fr_1fr] gap-1.5">
          {cell("midLeft", 2, "flex-col")}
          <div className="flex items-center justify-center rounded-sm bg-muted-foreground/40 text-[10px] text-background">
            banner
          </div>
          {cell("midRight", 2, "flex-col")}
        </div>
        {cell("bottom", 5, "")}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        {focus ? LABEL[focus] : "Passe o mouse numa faixa"}
      </p>
    </div>
  );
}
