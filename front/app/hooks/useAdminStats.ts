import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../src/clients/laravel/config/client";

export type Stats = {
  today: { orders: number; revenue_cents: number };
  month: { orders: number; revenue_cents: number; avg_ticket_cents: number };
  by_status: Record<string, number>;
  daily: { date: string; orders: number; revenue_cents: number }[];
  top_products: { slug: string | null; name: string; qty: number; revenue_cents: number }[];
  latest: { id: number; code: string; status: string; total_cents: number; customer_name: string | null; created_at: string }[];
};

export function useAdminStats(enabled: boolean) {
  return useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => apiFetch<Stats>("/api/admin/stats"),
    enabled,
  });
}
