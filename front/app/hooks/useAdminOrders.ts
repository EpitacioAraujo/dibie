import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../src/clients/laravel/config/client";
import type { MyOrder } from "./useOrders";

export type Order = MyOrder & {
  user: { id: number; name: string; email: string } | null;
  paid_amount_cents: number | null;
  transaction_nsu: string | null;
};
export type Paginated<T> = { data: T[]; current_page: number; last_page: number };

const KEY = ["admin-orders"];

export function useAdminOrders(status: string, page: number) {
  const queryClient = useQueryClient();
  const qs = new URLSearchParams({ page: String(page), ...(status !== "todos" && { status }) });
  const query = useQuery({
    queryKey: [...KEY, status, page],
    queryFn: () => apiFetch<Paginated<Order>>(`/api/admin/orders?${qs}`),
    placeholderData: keepPreviousData,
  });

  const done = () => {
    queryClient.invalidateQueries({ queryKey: KEY });
    queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
  };

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiFetch<Order>(`/api/admin/orders/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onSuccess: done,
  });

  /** Fecha o frete e gera o link de pagamento da InfinitePay. */
  const setShipping = useMutation({
    mutationFn: ({
      id,
      shipping_cents,
      free_installments,
    }: {
      id: number;
      shipping_cents: number;
      /** Até quantas parcelas sem juros (0 = cliente paga o juros). null = padrão da conta InfinitePay. */
      free_installments: number | null;
    }) =>
      apiFetch<Order>(`/api/admin/orders/${id}/shipping`, {
        method: "POST",
        body: JSON.stringify({ shipping_cents, free_installments }),
      }),
    onSuccess: done,
  });

  return { ...query, updateStatus, setShipping };
}
