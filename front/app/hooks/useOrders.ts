import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../src/clients/laravel/config/client";
import type { Address } from "../lib/orderStatus";

/** Só slug e quantidade: preço e total são do banco, e o backend recusa se vierem. */
export type OrderPayload = {
  items: { slug: string; qty: number }[];
  customer_name: string;
  phone: string;
  address: Address;
  notes?: string;
  /** Liga o espelho do carrinho a este pedido. */
  cart_token?: string;
};

export type MyOrder = {
  id: number;
  code: string;
  status: string;
  total_cents: number;
  shipping_cents: number | null;
  customer_name: string | null;
  phone: string | null;
  address: Address | null;
  notes: string | null;
  checkout_url: string | null;
  checkout_expires_at: string | null;
  receipt_url: string | null;
  capture_method: string | null;
  paid_at: string | null;
  created_at: string;
  items: { id: number; product_slug: string | null; name: string; price_cents: number; qty: number }[];
};

const KEY = ["my-orders"];

/* Cria o pedido (em análise) e devolve o código gerado no servidor. */
export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: OrderPayload) => {
      const res = await apiFetch<{ code: string }>("/api/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      return res.code;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useMyOrders(enabled = true) {
  return useQuery({
    queryKey: KEY,
    queryFn: () => apiFetch<MyOrder[]>("/api/me/orders"),
    enabled,
  });
}

export function useMyOrder(code: string, enabled = true) {
  return useQuery({
    queryKey: [...KEY, code],
    queryFn: () => apiFetch<MyOrder>(`/api/me/orders/${code}`),
    enabled,
  });
}

/** Volta da InfinitePay: o backend confirma no payment_check e devolve o pedido atualizado. */
export function useConfirmPayment(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (p: { slug: string; transaction_nsu: string; receipt_url?: string }) =>
      apiFetch<MyOrder>(`/api/me/orders/${code}/confirm`, { method: "POST", body: JSON.stringify(p) }),
    onSuccess: (order) => {
      queryClient.setQueryData([...KEY, code], order);
      queryClient.invalidateQueries({ queryKey: KEY, exact: true });
    },
  });
}
