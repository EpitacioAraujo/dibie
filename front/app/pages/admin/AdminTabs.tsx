import { Link, useLocation } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";

export type Tab = { to: string; label: string; perm: string };

/** Abas que navegam: a aba ativa é a da URL, os triggers são links. */
export function AdminTabs({ tabs, base }: { tabs: Tab[]; base: string }) {
  const can = useAuth((s) => s.hasPermission);
  const { pathname } = useLocation();
  const visible = tabs.filter((t) => can(t.perm));
  // a aba da raiz só vence quando nenhuma mais específica casa
  const active =
    visible.find((t) => t.to !== base && pathname.startsWith(t.to))?.to ?? base;

  if (visible.length < 2) return null;
  return (
    <Tabs value={active} className="mb-6 shrink-0">
      <TabsList className="max-w-full">
        {visible.map((t) => (
          <TabsTrigger key={t.to} value={t.to} asChild>
            <Link to={t.to}>{t.label}</Link>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
