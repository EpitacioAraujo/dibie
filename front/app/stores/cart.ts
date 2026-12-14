import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product } from "../src/types/product";

export type CartItem = {
  slug: string;
  name: string;
  priceCents: number;
  img: string;
  qty: number;
};

/** Token do espelho no servidor (PUT /api/carts/{token}). randomUUID só existe em
    contexto seguro; o fallback cobre http fora do localhost. */
const uuid = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16),
  );

/** O que o servidor precisa: slug e quantidade (preço vem do banco). */
export const cartPayload = (items: CartItem[]) =>
  JSON.stringify(items.map(({ slug, qty }) => ({ slug, qty })));

type CartState = {
  items: CartItem[];
  token: string;
  /** cartPayload da última versão que o servidor recebeu com este token. */
  synced: string;
  markSynced: (payload: string) => void;
  /** Depois do pedido: o carrinho atual fica ligado a ele e as próximas
      alterações abrem outro espelho. Os itens que sobraram contam como já enviados. */
  rotate: () => void;
  add: (p: Product, qty: number) => void;
  inc: (slug: string) => void;
  dec: (slug: string) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      token: uuid(),
      synced: "[]",
      markSynced: (synced) => set({ synced }),
      rotate: () => set((s) => ({ token: uuid(), synced: cartPayload(s.items) })),
      add: (p, qty) =>
        set((s) => {
          const found = s.items.find((i) => i.slug === p.slug);
          if (found) {
            return {
              items: s.items.map((i) =>
                i.slug === p.slug ? { ...i, qty: i.qty + qty } : i
              ),
            };
          }
          return {
            items: [
              ...s.items,
              { slug: p.slug, name: p.name, priceCents: p.price_cents, img: p.img, qty },
            ],
          };
        }),
      inc: (slug) =>
        set((s) => ({
          items: s.items.map((i) =>
            i.slug === slug ? { ...i, qty: i.qty + 1 } : i
          ),
        })),
      dec: (slug) =>
        set((s) => ({
          items: s.items
            .map((i) => (i.slug === slug ? { ...i, qty: i.qty - 1 } : i))
            .filter((i) => i.qty > 0),
        })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "dibie-cart",
      // SSG: sem localStorage no build. Reidratamos no cliente (Header effect)
      // para evitar mismatch de hidratação.
      skipHydration: true,
      // v0 guardava `price` em reais. Sem esta conversão quem já tinha carrinho
      // aberto voltaria com priceCents undefined e veria "R$ NaN".
      version: 1,
      migrate: (state, from) =>
        from === 0
          ? {
              ...(state as CartState),
              items: ((state as { items: (CartItem & { price: number })[] }).items ?? []).map(
                ({ price, ...i }) => ({ ...i, priceCents: Math.round(price * 100) })
              ),
            }
          : (state as CartState),
    }
  )
);

export const cartCount = (items: CartItem[]) =>
  items.reduce((s, i) => s + i.qty, 0);
/** Soma de inteiros: exata por construção, sem erro de ponto flutuante. */
export const cartTotal = (items: CartItem[]) =>
  items.reduce((s, i) => s + i.priceCents * i.qty, 0);
