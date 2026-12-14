import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../../../hooks/useAuth";
import { AdminTabs, type Tab } from "../AdminTabs";

const BASE = "/__/admin/site";

// Home segue com products.update: a mesma tela escolhe os produtos em destaque
export const SITE_TABS: Tab[] = [
  { to: `${BASE}/home`, label: "Home", perm: "products.update" },
  { to: `${BASE}/promocao`, label: "Barra de promoção", perm: "site.manage" },
  { to: `${BASE}/beneficios`, label: "Benefícios", perm: "site.manage" },
  { to: `${BASE}/contatos`, label: "Contatos e redes", perm: "site.manage" },
  { to: `${BASE}/seo`, label: "SEO", perm: "site.manage" },
];

export default function SiteLayout() {
  const can = useAuth((s) => s.hasPermission);
  const { pathname } = useLocation();

  // /site sozinho abre a primeira aba que a pessoa pode ver
  if (pathname.replace(/\/$/, "") === BASE) {
    const first = SITE_TABS.find((t) => can(t.perm));
    return <Navigate to={first?.to ?? "/__/admin"} replace />;
  }

  return (
    <div>
      <AdminTabs base={BASE} tabs={SITE_TABS} />
      <Outlet />
    </div>
  );
}
