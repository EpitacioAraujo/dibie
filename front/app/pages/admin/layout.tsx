import { useEffect, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import {
  ChevronsUpDown,
  Globe,
  LayoutDashboard,
  LogOut,
  Package,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "~/components/ui/sidebar";
import { TooltipProvider } from "~/components/ui/tooltip";
import { Separator } from "~/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "~/components/ui/avatar";

const BASE = "/__/admin";

/** perm em lista = basta ter uma delas. */
type Item = { to: string; label: string; perm: string | string[] | null; icon: LucideIcon };

const GROUPS: { label: string | null; items: Item[] }[] = [
  { label: null, items: [{ to: BASE, label: "Painel", perm: null, icon: LayoutDashboard }] },
  {
    label: "Vendas",
    items: [
      { to: `${BASE}/orders`, label: "Pedidos", perm: "orders.view", icon: ShoppingBag },
      { to: `${BASE}/carts`, label: "Carrinhos", perm: "orders.view", icon: ShoppingCart },
    ],
  },
  { label: "Catálogo", items: [{ to: `${BASE}/products`, label: "Produtos", perm: "products.view", icon: Package }] },
  {
    label: "Site",
    items: [{ to: `${BASE}/site`, label: "Configurar site", perm: ["site.manage", "products.update"], icon: Globe }],
  },
];

const ACCESS: Item[] = [
  { to: `${BASE}/users`, label: "Usuários", perm: "users.view", icon: Users },
  { to: `${BASE}/roles`, label: "Perfis", perm: "roles.view", icon: ShieldCheck },
];

/** Rótulo de cada segmento da URL, para o breadcrumb. */
const CRUMBS: Record<string, string> = {
  orders: "Pedidos",
  carts: "Carrinhos",
  products: "Produtos",
  carga: "Carga em massa",
  mockups: "Mockups",
  site: "Site",
  home: "Home",
  banner: "Banner",
  mosaico: "Mosaico",
  "antes-depois": "Antes e depois",
  vitrine: "Vitrine",
  beneficios: "Benefícios",
  contatos: "Contatos e redes",
  seo: "SEO",
  users: "Usuários",
  roles: "Perfis",
};

export default function AdminLayout() {
  const [ready, setReady] = useState(false);
  const token = useAuth((s) => s.token);
  const hasPermission = useAuth((s) => s.hasPermission);
  const isTeam = useAuth((s) => s.permissions.length > 0);
  const location = useLocation();

  // reidrata o token do storage antes de decidir o guard
  useEffect(() => {
    useAuth.persist.rehydrate();
    setReady(true);
  }, []);

  if (!ready) return null;
  if (!token) return <Navigate to={`${BASE}/login`} replace />;
  // conta de cliente: sessão vale para o site, não para o painel
  if (!isTeam) return <Navigate to="/minha-conta/pedidos" replace />;

  const isActive = (to: string) =>
    to === BASE ? location.pathname === BASE : location.pathname.startsWith(to);
  const visible = (items: Item[]) =>
    items.filter((n) => !n.perm || [n.perm].flat().some((p) => hasPermission(p)));

  return (
    <TooltipProvider delayDuration={0}>
      {/* o SidebarProvider grava o estado nesse cookie, mas só lê via defaultOpen */}
      <SidebarProvider
        // a janela não rola: o scroll fica dentro do card (o div abaixo do header)
        className="admin h-svh overflow-hidden"
        defaultOpen={!document.cookie.includes("sidebar_state=false")}
      >
        <Sidebar collapsible="icon" variant="inset">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" asChild>
                  <Link to={BASE}>
                    <img src="/favicon.svg" alt="" className="size-8 shrink-0" />
                    <span className="truncate font-semibold">dibiê admin</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            {GROUPS.map((g) => {
              const items = visible(g.items);
              if (!items.length) return null;
              return (
                <SidebarGroup key={g.label ?? "root"}>
                  {g.label && <SidebarGroupLabel>{g.label}</SidebarGroupLabel>}
                  <NavMenu items={items} isActive={isActive} />
                </SidebarGroup>
              );
            })}
            {visible(ACCESS).length > 0 && (
              <SidebarGroup className="mt-auto">
                <SidebarGroupLabel>Acesso</SidebarGroupLabel>
                <NavMenu items={visible(ACCESS)} isActive={isActive} />
              </SidebarGroup>
            )}
          </SidebarContent>
          <SidebarFooter>
            <UserMenu />
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="min-h-0 overflow-hidden">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Crumbs pathname={location.pathname} />
          </header>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 md:p-8">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}

function NavMenu({ items, isActive }: { items: Item[]; isActive: (to: string) => boolean }) {
  return (
    <SidebarMenu>
      {items.map((n) => (
        <SidebarMenuItem key={n.to}>
          <SidebarMenuButton asChild isActive={isActive(n.to)} tooltip={n.label}>
            <Link to={n.to}>
              <n.icon />
              <span>{n.label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

function Crumbs({ pathname }: { pathname: string }) {
  const segs = pathname.slice(BASE.length).split("/").filter(Boolean);
  const all = [{ to: BASE, label: "Painel" }].concat(
    segs.map((s, i) => ({
      to: `${BASE}/${segs.slice(0, i + 1).join("/")}`,
      label: CRUMBS[s] ?? s,
    })),
  );
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {all.map((c, i) => {
          const last = i === all.length - 1;
          return (
            <BreadcrumbItem key={c.to}>
              {i > 0 && <BreadcrumbSeparator className="mr-1.5" />}
              {last ? (
                <BreadcrumbPage>{c.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink asChild>
                  <Link to={c.to}>{c.label}</Link>
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function UserMenu() {
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();
  const initials = (user?.name ?? "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent">
              <Avatar className="size-8 rounded-lg">
                <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user?.name}</span>
                <span className="truncate text-xs text-muted-foreground">{user?.email}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="end" className="min-w-56">
            <DropdownMenuLabel className="truncate">{user?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={async () => {
                await logout();
                navigate(`${BASE}/login`);
              }}
            >
              <LogOut />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
