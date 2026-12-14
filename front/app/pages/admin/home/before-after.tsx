import { useState } from "react";
import { BEFORE_AFTER_FALLBACK } from "../../../lib/heroDefaults";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { AddTile, LoadState, SaveFooter, Thumb, useHeroDraft } from "./shared";

type Side = "before" | "after";
const LANES: Side[] = ["before", "after"];
const LABEL: Record<Side, string> = { before: "Antes", after: "Depois" };

export default function BeforeAfterTab() {
  const d = useHeroDraft(LANES);
  const item = (s: Side) => d.lane(s)[0];

  return (
    <LoadState loading={d.loading} failed={d.failed} retry={d.retry}>
      <Card className="max-w-4xl">
        <CardHeader>
          <CardTitle>Antes e depois</CardTitle>
          <CardDescription>
            Seção "Preparamos toda a arte para você!". O cliente arrasta a divisória para comparar, então use fotos com o
            mesmo enquadramento e a mesma proporção (de preferência horizontal, 3:2).
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-6 sm:grid-cols-2">
            {LANES.map((s) => {
              const it = item(s);
              return (
                <section key={s} className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium">{LABEL[s]}</h3>
                    {!it && <Badge variant="outline">Sem imagem</Badge>}
                  </div>

                  {it ? (
                    <Thumb src={it.image_url} index={0} onRemove={() => d.remove(it.id)} className="aspect-[3/2] w-full" />
                  ) : (
                    <AddTile
                      label={`Enviar imagem de ${LABEL[s].toLowerCase()}`}
                      onFiles={(files) => d.upload(s, files.slice(0, 1))}
                      busy={d.uploading}
                      className="aspect-[3/2] w-full"
                    />
                  )}

                  {it && (
                    <>
                      <AddTile
                        label="Trocar imagem"
                        onFiles={(files) => d.upload(s, files.slice(0, 1))}
                        busy={d.uploading}
                        className="h-10 flex-row"
                      />
                      <div className="flex flex-col gap-2">
                        <Label htmlFor={`${s}-alt`}>Descrição da imagem</Label>
                        <Input
                          id={`${s}-alt`}
                          maxLength={255}
                          value={it.alt ?? ""}
                          onChange={(e) => d.patch(it.id, "alt", e.target.value)}
                          placeholder={s === "before" ? "Ex.: rascunho da arte enviado pelo cliente" : "Ex.: caneca pronta com a arte"}
                        />
                      </div>
                    </>
                  )}
                </section>
              );
            })}
          </div>

          <Compare before={item("before")?.image_url} after={item("after")?.image_url} />
        </CardContent>

        <SaveFooter dirty={d.dirty} saving={d.saving} onSave={d.save} onDiscard={d.discard} />
      </Card>
    </LoadState>
  );
}

/** Prévia da comparação como sai na home, para conferir o enquadramento. */
function Compare({ before, after }: { before?: string; after?: string }) {
  const [pos, setPos] = useState(50);
  const bg = (src: string | undefined, fallback: string) => ({
    backgroundImage: src ? `url("${src}"), ${fallback}` : fallback,
  });
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Prévia</p>
      <div className="relative aspect-[2/1] overflow-hidden rounded-xl bg-muted">
        <div className="absolute inset-0 bg-cover bg-center" style={bg(after, BEFORE_AFTER_FALLBACK.after)} />
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ ...bg(before, BEFORE_AFTER_FALLBACK.before), clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        />
        <span className="absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs text-white">Antes</span>
        <span className="absolute right-3 top-3 rounded-full bg-violet px-2.5 py-1 text-xs text-white">Depois</span>
        <div aria-hidden className="absolute inset-y-0 -ml-px w-0.5 bg-white" style={{ left: `${pos}%` }} />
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
    </div>
  );
}
