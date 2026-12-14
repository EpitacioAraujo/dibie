import { useEffect, useMemo, useState } from "react";
import { useAdminProducts, type AdminProduct } from "../../../hooks/useAdminProducts";
import { apiMessage } from "../../../lib/apiMessage";
import { move } from "../../../lib/move";
import { PlusIcon, TrashIcon } from "../../../src/components/ui/icons";
import { toast } from "../../../src/components/ui/Toast";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { LoadState, SaveFooter } from "./shared";

/** Quantos destaques o layout da home comporta (3 + 2). */
const SLOTS = 5;

/** Busca sem depender de acento ou caixa. */
const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const ids = (l: { id: number }[]) => l.map((p) => p.id).join(",");

export default function ShowcaseTab() {
  const { products, saveFeatured, isPending, isError, refetch } = useAdminProducts();
  const server = useMemo(
    () => products.filter((p) => p.featured).sort((a, b) => a.position - b.position),
    [products],
  );
  const [picks, setPicks] = useState<AdminProduct[]>(server);
  const [query, setQuery] = useState("");
  const [dragging, setDragging] = useState<number | null>(null);

  useEffect(() => setPicks(server), [server]);

  const full = picks.length >= SLOTS;
  // cada palavra precisa bater em nome, slug ou categoria
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const matches = terms.length
    ? products
        .filter(
          (p) =>
            !picks.some((s) => s.id === p.id) &&
            terms.every((t) => normalize(`${p.name} ${p.slug} ${p.cat}`).includes(t)),
        )
        .slice(0, 8)
    : [];

  function save() {
    const dropped = server
      .filter((p) => !picks.some((s) => s.id === p.id))
      .map((p) => ({ id: p.id, featured: false, position: 0 }));
    saveFeatured.mutate(
      [...picks.map((p, position) => ({ id: p.id, featured: true, position })), ...dropped],
      {
        onSuccess: () => toast("Vitrine salva"),
        onError: (e) => toast(apiMessage(e, "Não foi possível salvar.")),
      },
    );
  }

  return (
    <LoadState loading={isPending} failed={isError} retry={refetch}>
      <Card className="max-w-4xl">
        <CardHeader>
          <CardTitle>
            Produtos na vitrine{" "}
            <span className="font-normal text-muted-foreground">
              ({picks.length} de {SLOTS})
            </span>
          </CardTitle>
          <CardDescription>
            Aparecem primeiro no catálogo da home, nesta ordem. Arraste para reordenar.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <ol className="flex flex-col gap-2">
            {picks.map((p, i) => (
              <li
                key={p.id}
                draggable
                onDragStart={() => setDragging(i)}
                onDragEnd={() => setDragging(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragging !== null) setPicks((s) => move(s, dragging, i));
                }}
                className={`flex cursor-grab items-center gap-3 rounded-lg border bg-background p-2 pr-1 active:cursor-grabbing ${
                  dragging === i ? "opacity-50" : ""
                }`}
              >
                <span className="w-5 text-center text-sm tabular-nums text-muted-foreground">{i + 1}</span>
                {p.image_url ? (
                  <img src={p.image_url} alt="" className="size-10 rounded-md object-cover" />
                ) : (
                  <span className="size-10 rounded-md bg-muted" />
                )}
                <span className="flex-1 truncate text-sm">{p.name}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">{p.cat}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Tirar ${p.name} da vitrine`}
                  onClick={() => setPicks((s) => s.filter((o) => o.id !== p.id))}
                  className="hover:text-destructive"
                >
                  <TrashIcon />
                </Button>
              </li>
            ))}
            {Array.from({ length: SLOTS - picks.length }, (_, i) => (
              <li
                key={`empty-${i}`}
                className="flex h-[58px] items-center gap-3 rounded-lg border border-dashed px-2 text-sm text-muted-foreground"
              >
                <span className="w-5 text-center tabular-nums">{picks.length + i + 1}</span>
                Vaga livre
              </li>
            ))}
          </ol>

          <div className="flex flex-col gap-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={full}
              aria-label="Buscar produto"
              placeholder={full ? "Vitrine cheia: remova um produto para trocar" : "Buscar produto para adicionar…"}
            />
            {matches.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPicks((s) => [...s, p]);
                  setQuery("");
                }}
                className="flex cursor-pointer items-center gap-3 rounded-lg border p-2 text-left text-sm hover:bg-muted"
              >
                {p.image_url ? (
                  <img src={p.image_url} alt="" className="size-8 rounded object-cover" />
                ) : (
                  <span className="size-8 rounded bg-muted" />
                )}
                <span className="flex-1 truncate">{p.name}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <PlusIcon /> Adicionar
                </span>
              </button>
            ))}
            {terms.length > 0 && matches.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum produto encontrado.</p>
            )}
          </div>
        </CardContent>

        <SaveFooter
          dirty={ids(picks) !== ids(server)}
          saving={saveFeatured.isPending}
          onSave={save}
          onDiscard={() => setPicks(server)}
        />
      </Card>
    </LoadState>
  );
}
