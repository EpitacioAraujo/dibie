import { Outlet, useLocation } from "react-router";
import { AdminTabs } from "../AdminTabs";

const BASE = "/__/admin/products";

/** Produtos, carga e mockups mexem no mesmo catálogo: uma entrada no menu, três abas. */
export default function ProductsLayout() {
  // o gerador ocupa exatamente a altura do card; as outras abas crescem e o card rola
  const fill = useLocation().pathname.endsWith("/mockups");
  return (
    <div className={fill ? "flex min-h-0 flex-1 flex-col" : undefined}>
      <AdminTabs
        base={BASE}
        tabs={[
          { to: BASE, label: "Lista", perm: "products.view" },
          { to: `${BASE}/carga`, label: "Carga em massa", perm: "products.update" },
          { to: `${BASE}/mockups`, label: "Gerador de mockups", perm: "products.update" },
        ]}
      />
      <Outlet />
    </div>
  );
}
