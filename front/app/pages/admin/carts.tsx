import { useState } from "react";
import { useAdminCarts, type CartStatus } from "../../hooks/useAdminCarts";
import { formatCents } from "../../lib/money";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";

const FILTERS: { value: CartStatus | "todos"; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "ativo", label: "Ativos" },
  { value: "abandonado", label: "Abandonados" },
  { value: "convertido", label: "Viraram pedido" },
];

const BADGE: Record<CartStatus, "default" | "secondary" | "outline"> = {
  ativo: "secondary",
  abandonado: "outline",
  convertido: "default",
};

const when = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

export default function AdminCarts() {
  const [status, setStatus] = useState<CartStatus | "todos">("todos");
  const [page, setPage] = useState(1);
  const { data, isPending, isError } = useAdminCarts(status, page);
  const rows = data?.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Carrinhos</h1>
        <p className="text-sm text-muted-foreground">
          O que os visitantes montaram no site. Anônimo: não há contato de quem montou. Abandonado = sem
          mexer há 24h e sem pedido.
        </p>
      </div>

      <Tabs
        value={status}
        onValueChange={(v) => {
          setStatus(v as CartStatus | "todos");
          setPage(1);
        }}
      >
        <TabsList className="max-w-full">
          {FILTERS.map((f) => (
            <TabsTrigger key={f.value} value={f.value}>
              {f.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isError ? (
        <p className="text-sm text-destructive">Não foi possível carregar os carrinhos.</p>
      ) : isPending ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum carrinho aqui.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Status</TableHead>
              <TableHead>Itens</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="hidden md:table-cell">Última alteração</TableHead>
              <TableHead>Pedido</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.id} className="align-top">
                <TableCell>
                  <Badge variant={BADGE[c.status]}>{c.status}</Badge>
                </TableCell>
                <TableCell className="whitespace-normal">
                  {c.items.map((i) => (
                    <div key={i.slug}>
                      {i.qty}x {i.name}
                    </div>
                  ))}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatCents(c.total_cents)}</TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">{when(c.updated_at)}</TableCell>
                <TableCell className="font-medium">{c.order?.code ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {data && data.last_page > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground">
            Página {data.current_page} de {data.last_page}
          </span>
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= data.last_page}
            onClick={() => setPage((p) => p + 1)}
          >
            Próxima
          </Button>
        </div>
      )}
    </div>
  );
}
