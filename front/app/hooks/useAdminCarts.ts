import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiFetch } from "../src/clients/laravel/config/client";
import type { Paginated } from "./useAdminOrders";

export type CartStatus = "ativo" | "abandonado" | "convertido";

export type AdminCart = {
  id: number;
  items: { slug: string; name: string; price_cents: number; qty: number }[];
  total_cents: number;
  items_count: number;
  status: CartStatus;
  order: { id: number; code: string } | null;
  created_at: string;
  updated_at: string;
};

export function useAdminCarts(status: CartStatus | "todos", page: number) {
  const qs = new URLSearchParams({ page: String(page), ...(status !== "todos" && { status }) });
  return useQuery({
    queryKey: ["admin-carts", status, page],
    queryFn: () => apiFetch<Paginated<AdminCart>>(`/api/admin/carts?${qs}`),
    placeholderData: keepPreviousData,
  });
}
