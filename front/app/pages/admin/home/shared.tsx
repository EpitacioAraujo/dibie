import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useAdminHero, type HeroItem, type HeroLane } from "../../../hooks/useAdminHero";
import { apiMessage } from "../../../lib/apiMessage";
import { move } from "../../../lib/move";
import { svgToPng } from "../../../lib/svgToPng";
import { PlusIcon, TrashIcon } from "../../../src/components/ui/icons";
import { toast } from "../../../src/components/ui/Toast";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { CardFooter } from "~/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";

/** Campos que o PUT /api/admin/hero grava (upload e remoção têm rota própria). */
type Editable = "title" | "sub" | "alt";

const keyOf = (l: HeroItem[]) =>
  JSON.stringify(
    [...l].sort((a, b) => a.id - b.id).map((i) => [i.id, i.lane, i.position, i.title, i.sub, i.alt]),
  );

const byPosition = (a: HeroItem, b: HeroItem) => a.position - b.position;

/**
 * Rascunho das faixas de uma aba. Texto e ordem ficam locais até o Salvar;
 * upload e remoção gravam na hora (a API é assim) e entram no rascunho sem
 * apagar o que já foi digitado nas outras imagens.
 */
export function useHeroDraft(lanes: HeroLane[]) {
  const hero = useAdminHero();
  const server = useMemo(
    () => hero.items.filter((i) => lanes.includes(i.lane)).sort(byPosition),
    [hero.items, lanes.join()],
  );
  const [items, setItems] = useState<HeroItem[]>(server);
  const [uploading, setUploading] = useState(0);

  useEffect(() => {
    setItems((local) => server.map((s) => local.find((l) => l.id === s.id) ?? s));
  }, [server]);

  const lane = (l: HeroLane) => items.filter((i) => i.lane === l).sort(byPosition);

  function reorder(l: HeroLane, from: number, to: number) {
    const next = move(lane(l), from, to).map((i, position) => ({ ...i, position }));
    setItems((all) => [...all.filter((i) => i.lane !== l), ...next]);
  }

  function patch(id: number, field: Editable, value: string) {
    setItems((all) => all.map((i) => (i.id === id ? { ...i, [field]: value } : i)));
  }

  async function upload(l: HeroLane, files: File[]) {
    setUploading((n) => n + files.length);
    for (const file of files) {
      try {
        const fd = new FormData();
        fd.append("lane", l);
        fd.append("image", await svgToPng(file)); // SVG não passa na validação do backend
        await hero.upload.mutateAsync(fd);
        toast("Imagem adicionada ao site");
      } catch (e) {
        toast(e instanceof Error && !("data" in e) ? e.message : apiMessage(e, "Não foi possível enviar a imagem."));
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  function remove(id: number) {
    hero.remove.mutate(id, {
      onSuccess: () => toast("Imagem removida do site"),
      onError: (e) => toast(apiMessage(e, "Não foi possível remover.")),
    });
  }

  function save() {
    hero.save.mutate(
      items.map(({ id, lane, position, title, sub, alt }) => ({ id, lane, position, title, sub, alt })),
      {
        onSuccess: () => toast("Salvo. O site já mostra a nova versão."),
        onError: (e) => toast(apiMessage(e, "Não foi possível salvar.")),
      },
    );
  }

  return {
    loading: hero.isPending,
    failed: hero.isError,
    retry: hero.refetch,
    lane,
    reorder,
    patch,
    upload,
    uploading,
    remove,
    save,
    saving: hero.save.isPending,
    discard: () => setItems(server),
    dirty: keyOf(items) !== keyOf(server),
  };
}

/** Rodapé padrão das abas: aviso de alteração, Descartar e Salvar. */
export function SaveFooter({
  dirty,
  saving,
  onSave,
  onDiscard,
}: {
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  return (
    <CardFooter className="justify-between gap-2 border-t">
      {dirty ? <Badge variant="secondary">Alterações não salvas</Badge> : <span />}
      <div className="flex gap-2">
        <Button type="button" variant="ghost" disabled={!dirty || saving} onClick={onDiscard}>
          Descartar
        </Button>
        <Button type="button" disabled={!dirty || saving} onClick={onSave}>
          {saving ? "Salvando…" : "Salvar"}
        </Button>
      </div>
    </CardFooter>
  );
}

/** Aviso de faixa sem imagens próprias: o site usa o conjunto padrão. */
export function DefaultNotice({ what }: { what: string }) {
  return (
    <p className="text-sm text-muted-foreground">
      <Badge variant="outline" className="mr-2">
        Padrão do site
      </Badge>
      Sem {what} cadastradas: o site mostra as imagens abaixo. A primeira que você adicionar substitui todas.
    </p>
  );
}

/** Botão de enviar imagem; aceita clique ou arrastar arquivos. */
export function AddTile({
  label,
  onFiles,
  busy = 0,
  className = "",
}: {
  label: string;
  onFiles: (files: File[]) => void;
  busy?: number;
  className?: string;
}) {
  return (
    <label
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files));
      }}
      className={`flex cursor-pointer ${className.includes("flex-row") ? "" : "flex-col"} items-center justify-center gap-1 rounded-lg border border-dashed text-center text-xs text-muted-foreground transition-colors hover:bg-muted focus-within:ring-3 focus-within:ring-ring/50 ${className}`}
    >
      <PlusIcon />
      {busy > 0 ? "Enviando…" : label}
      <input
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files));
          e.target.value = "";
        }}
      />
    </label>
  );
}

/** Miniatura arrastável com botão de remover (pede confirmação). */
export function Thumb({
  src,
  index,
  selected = false,
  onSelect,
  onReorder,
  onRemove,
  className = "",
}: {
  src: string;
  index: number;
  selected?: boolean;
  onSelect?: () => void;
  onReorder?: (from: number, to: number) => void;
  onRemove?: () => void;
  className?: string;
}) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div
      draggable={!!onReorder}
      onDragStart={(e) => e.dataTransfer.setData("text/x-thumb", String(index))}
      onDragOver={(e) => onReorder && e.preventDefault()}
      onDrop={(e) => {
        const from = e.dataTransfer.getData("text/x-thumb");
        if (!onReorder || from === "") return;
        e.preventDefault();
        onReorder(Number(from), index);
      }}
      className={`group relative shrink-0 overflow-hidden rounded-lg bg-muted ring-2 ${
        selected ? "ring-primary" : "ring-transparent"
      } ${onReorder ? "cursor-grab active:cursor-grabbing" : ""} ${className}`}
    >
      {onSelect ? (
        <button type="button" onClick={onSelect} className="block size-full cursor-pointer" aria-label={`Imagem ${index + 1}`}>
          <img src={src} alt="" className="size-full object-cover" draggable={false} />
        </button>
      ) : (
        <img src={src} alt="" className="size-full object-cover" draggable={false} />
      )}
      <span className="pointer-events-none absolute left-1 top-1 rounded bg-black/55 px-1 text-[10px] text-white">
        {index + 1}
      </span>
      {onRemove && (
        <>
          <Button
            type="button"
            size="icon-xs"
            variant="secondary"
            aria-label={`Remover imagem ${index + 1}`}
            onClick={() => setConfirm(true)}
            className="absolute right-1 top-1 opacity-90 hover:text-destructive md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
          >
            <TrashIcon />
          </Button>
          <ConfirmRemove
            open={confirm}
            onOpenChange={setConfirm}
            src={src}
            onConfirm={() => {
              setConfirm(false);
              onRemove();
            }}
          />
        </>
      )}
    </div>
  );
}

function ConfirmRemove({
  open,
  onOpenChange,
  src,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  src: string;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remover imagem?</DialogTitle>
          <DialogDescription>Ela sai do site na hora. Não dá para desfazer.</DialogDescription>
        </DialogHeader>
        <img src={src} alt="" className="max-h-40 w-full rounded-lg object-cover" />
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            Remover
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Esqueleto e erro de carga comuns às abas. */
export function LoadState({ loading, failed, retry, children }: {
  loading: boolean;
  failed: boolean;
  retry: () => void;
  children: ReactNode;
}) {
  if (loading) return <div className="h-96 max-w-4xl animate-pulse rounded-xl bg-muted" />;
  if (failed)
    return (
      <div className="flex max-w-4xl items-center justify-between gap-4 rounded-xl border p-4 text-sm">
        Não foi possível carregar as imagens.
        <Button variant="outline" onClick={retry}>
          Tentar de novo
        </Button>
      </div>
    );
  return children;
}
