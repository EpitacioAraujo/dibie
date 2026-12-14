import { Navigate, Outlet, useLocation } from "react-router";
import { AdminTabs, type Tab } from "../AdminTabs";

const BASE = "/__/admin/site/home";

// mesma permissão da tela antiga: a Vitrine mexe em produtos
const TABS: Tab[] = [
  { to: `${BASE}/banner`, label: "Banner", perm: "products.update" },
  { to: `${BASE}/mosaico`, label: "Mosaico", perm: "products.update" },
  { to: `${BASE}/antes-depois`, label: "Antes e depois", perm: "products.update" },
  { to: `${BASE}/vitrine`, label: "Vitrine", perm: "products.update" },
];

export default function HomeLayout() {
  const { pathname } = useLocation();
  if (pathname.replace(/\/$/, "") === BASE) return <Navigate to={TABS[0].to} replace />;

  return (
    <div>
      <AdminTabs base={BASE} tabs={TABS} />
      <Outlet />
    </div>
  );
}
