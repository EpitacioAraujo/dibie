import { Reveal } from "./ui/Reveal";
import { ProductCard } from "./ProductCard";
import type { Product } from "../types/product";

/* Grade de modelos: 2 colunas no celular, 4 no desktop. Fade por card com
   stagger (0.12s) dentro de cada linha de 4. */
export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-[27.84px] md:grid-cols-4 md:gap-x-[27.84px] md:gap-y-[46.4px]">
      {products.map((p, i) => (
        <Reveal key={p.slug} delay={(i % 4) * 0.12}>
          <ProductCard product={p} />
        </Reveal>
      ))}
    </div>
  );
}
