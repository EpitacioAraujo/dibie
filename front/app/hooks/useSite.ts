import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../src/clients/laravel/config/client";
import { SITE_DEFAULTS, waUrl, type SiteSettings } from "../lib/config";

export const SETTINGS_KEY = ["settings"];

/** Configurações do site em runtime (o site é SSG): o HTML sai com os padrões,
    e cada bloco salvo no admin substitui o padrão inteiro quando a API responde. */
export function useSite(): SiteSettings {
  const { data } = useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: () => apiFetch<Partial<SiteSettings>>("/api/settings"),
    retry: false,
    staleTime: Infinity,
  });
  return { ...SITE_DEFAULTS, ...data };
}

export function useContact() {
  const { whatsapp, instagram } = useSite().contact;
  return { whatsapp, instagram, whatsappUrl: waUrl(whatsapp) };
}
