import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useSession } from "../../../hooks/useSession";

/** Estilos de formulário do site (o admin usa os componentes shadcn). */
export const INPUT =
  "w-full rounded-xl border border-ink-10 bg-white/60 px-4 py-3 text-body text-ink outline-none placeholder:text-ink-40 focus-visible:border-violet";
export const BTN_PRIMARY =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-violet px-6 py-3 text-body text-white transition-opacity hover:opacity-85 disabled:cursor-default disabled:opacity-50";
export const BTN_SECONDARY =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-ink-5 px-6 py-3 text-body text-violet transition-colors hover:bg-ink-10";
export const PAGE = "mx-auto max-w-[1328px] px-6 pt-8 pb-20 md:px-12 md:pt-14";

export function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 text-body text-ink/70 ${className}`}>
      {label}
      {children}
    </label>
  );
}

/** Página só para quem está logado: sem sessão, vai para /entrar e volta depois. */
export function RequireLogin({ children }: { children: ReactNode }) {
  const { ready, token } = useSession();
  const { pathname, search } = useLocation();
  if (!ready) return null;
  if (!token) return <Navigate to={`/entrar?next=${encodeURIComponent(pathname + search)}`} replace />;
  return <>{children}</>;
}
