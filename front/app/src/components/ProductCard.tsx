import { useState } from "react";
import { useUI } from "../../stores/ui";
import { useCart } from "../../stores/cart";
import type { Product } from "../types/product";
import { formatCents } from "../../lib/money";
import { CartIcon, MinusIcon, PlusIcon, TrashIcon } from "./ui/icons";

/* Foto 6:5 com a categoria, nome e preço embaixo (preço à esquerda, colado no
   nome: à direita ele parecia ser do card vizinho). Clicar na foto abre o produto;
   o botão de baixo põe no carrinho e vira o seletor de quantidade. */
export function ProductCard({ product }: { product: Product }) {
  const openProduct = useUI((s) => s.openProduct);
  const [broken, setBroken] = useState(false);

  return (
    <article className="flex flex-col gap-2">
      <div className="relative aspect-[6/5] overflow-hidden rounded-[16px] bg-[#f3f2ef]">
        <button
          type="button"
          onClick={() => openProduct(product)}
          aria-label={`Ver ${product.name}`}
          className="block h-full w-full cursor-pointer"
        >
          {product.img && !broken ? (
            <img
              src={product.img}
              alt={product.name}
              onError={() => setBroken(true)}
              className="h-full w-full object-cover object-[50%_30%] transition-transform duration-300 hover:scale-[1.03]"
            />
          ) : (
            // sem foto (ou link quebrado): a moldura fica, sem ícone quebrado nem alt por cima
            <span className="flex h-full w-full items-center justify-center text-ink-40">
              <CartIcon className="size-10 opacity-40" />
            </span>
          )}
        </button>
        <span className="pointer-events-none absolute top-[13.92px] left-[13.92px] hidden rounded-full bg-bg/85 px-3 py-1.5 text-[12px] md:block">
          {product.cat}
        </span>
      </div>
      <div className="flex flex-col gap-1 px-1 text-body">
        <h3 className="m-0 font-semibold leading-[1.25] md:text-[18.56px] md:tracking-[-0.05em]">
          {product.name}
        </h3>
        <span className="whitespace-nowrap text-ink/60 md:text-[16px] md:tracking-[-0.04em]">
          {formatCents(product.price_cents)}
        </span>
      </div>
      <CartControl product={product} />
    </article>
  );
}

/** "Adicionar ao carrinho"; com o item no carrinho, vira − quantidade +
    (na quantidade 1 o − vira lixeira, que tira o item). */
function CartControl({ product }: { product: Product }) {
  const qty = useCart((s) => s.items.find((i) => i.slug === product.slug)?.qty ?? 0);
  const add = useCart((s) => s.add);
  const inc = useCart((s) => s.inc);
  const dec = useCart((s) => s.dec);

  if (qty === 0) {
    return (
      <button
        type="button"
        onClick={() => add(product, 1)}
        className="mt-1 h-11 cursor-pointer rounded-full border border-violet/45 px-4 text-body font-semibold text-violet transition-colors hover:bg-violet/5"
      >
        Adicionar ao carrinho
      </button>
    );
  }

  const btn =
    "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-violet/15";
  return (
    <div
      role="group"
      aria-label={`Quantidade de ${product.name} no carrinho`}
      className="mt-1 flex h-11 items-center justify-between rounded-full bg-violet/10 text-violet"
    >
      <button
        type="button"
        onClick={() => dec(product.slug)}
        aria-label={qty === 1 ? `Tirar ${product.name} do carrinho` : `Diminuir ${product.name}`}
        className={btn}
      >
        {qty === 1 ? <TrashIcon /> : <MinusIcon />}
      </button>
      <span aria-live="polite" className="text-body font-semibold tabular-nums text-ink">
        {qty}
      </span>
      <button
        type="button"
        onClick={() => inc(product.slug)}
        aria-label={`Aumentar ${product.name}`}
        className={btn}
      >
        <PlusIcon />
      </button>
    </div>
  );
}
