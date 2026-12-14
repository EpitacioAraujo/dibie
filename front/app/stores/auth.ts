import { create } from "zustand";
import { persist } from "zustand/middleware";
import { apiFetch, setApiToken, setOnUnauthorized } from "../src/clients/laravel/config/client";

export type AuthUser = { id: number; name: string; email: string; phone: string | null };

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  permissions: string[];
  /** Token que voltou do Auth0 (via backend): guarda e busca o perfil. */
  loginWithToken: (token: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (p: string) => boolean;
};

type Profile = { user: AuthUser; permissions: string[] };

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      permissions: [],
      loginWithToken: async (token) => {
        setApiToken(token);
        try {
          const res = await apiFetch<Profile>("/api/auth/me");
          set({ token, user: res.user, permissions: res.permissions });
        } catch (e) {
          setApiToken(null);
          throw e;
        }
      },
      logout: async () => {
        try {
          await apiFetch("/api/auth/logout", { method: "POST" });
        } catch {
          /* token já inválido: segue limpando local */
        }
        setApiToken(null);
        set({ token: null, user: null, permissions: [] });
      },
      hasPermission: (p) => get().permissions.includes(p),
    }),
    {
      name: "dibie-auth",
      skipHydration: true,
      // ao reidratar do storage, reinjeta o token no cliente HTTP
      onRehydrateStorage: () => (state) => {
        if (state?.token) setApiToken(state.token);
      },
    }
  )
);

// token recusado pela API: a sessão local é mentira, limpa para a tela pedir login de novo
setOnUnauthorized(() => {
  setApiToken(null);
  useAuthStore.setState({ token: null, user: null, permissions: [] });
});
