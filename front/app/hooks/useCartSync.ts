import { useEffect } from "react";
import { apiFetch } from "../src/clients/laravel/config/client";
import { cartPayload, useCart } from "../stores/cart";

const DEBOUNCE_MS = 1500;

/** Espelha o carrinho no servidor para o admin ver carrinhos parados.
    Falha de rede não incomoda o cliente: tenta de novo na próxima alteração. */
export function useCartSync() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const { items, token, synced, markSynced } = useCart.getState();
        const payload = cartPayload(items);
        if (payload === synced) return;
        try {
          await apiFetch(`/api/carts/${token}`, {
            method: "PUT",
            body: JSON.stringify({ items: JSON.parse(payload) }),
          });
          // só marca se o token não girou enquanto a requisição voava
          if (useCart.getState().token === token) markSynced(payload);
        } catch {
          /* ponytail: sem retry; a próxima alteração reenvia */
        }
      }, DEBOUNCE_MS);
    };

    // o Header reidrata o carrinho no effect dele, que roda antes deste
    check();
    const unsub = useCart.subscribe(check);
    return () => {
      unsub();
      clearTimeout(timer);
    };
  }, []);
}
