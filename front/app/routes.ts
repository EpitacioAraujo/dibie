import {
  type RouteConfig,
  index,
  route,
  layout,
} from "@react-router/dev/routes";

export default [
  // Site público (com header/footer/carrinho)
  layout("pages/public.tsx", [
    index("pages/home/route.tsx"),
    route("produtos", "pages/produtos.tsx"),
    // conta do cliente: client-only (fora do prerender), servidas pelo fallback SPA
    route("entrar", "pages/entrar.tsx"),
    route("checkout", "pages/checkout.tsx"),
    route("minha-conta/pedidos", "pages/conta/pedidos.tsx"),
    route("minha-conta/pedidos/:code", "pages/conta/pedido.tsx"),
  ]),

  // Admin (client-only, fora do prerender; sem o chrome do site). Fica sob
  // /__/ para não disputar caminho com nenhuma página do site.
  route("__/admin/login", "pages/admin/login.tsx"),
  route("__/admin", "pages/admin/layout.tsx", [
    index("pages/admin/dashboard.tsx"),
    route("site", "pages/admin/site/layout.tsx", [
      route("home", "pages/admin/home/layout.tsx", [
        route("banner", "pages/admin/home/banner.tsx"),
        route("mosaico", "pages/admin/home/mosaic.tsx"),
        route("antes-depois", "pages/admin/home/before-after.tsx"),
        route("vitrine", "pages/admin/home/showcase.tsx"),
      ]),
      route(":tab", "pages/admin/site/settings.tsx"),
    ]),
    route("products", "pages/admin/products/layout.tsx", [
      index("pages/admin/products/route.tsx"),
      route("carga", "pages/admin/carga.tsx"),
      route("mockups", "pages/admin/mockups/route.tsx"),
    ]),
    route("orders", "pages/admin/orders.tsx"),
    route("carts", "pages/admin/carts.tsx"),
    route("users", "pages/admin/users.tsx"),
    route("roles", "pages/admin/roles.tsx"),
  ]),
] satisfies RouteConfig;
