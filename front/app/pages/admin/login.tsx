import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import { AuthForm } from "../../src/components/AuthForm";

export default function AdminLogin() {
  const navigate = useNavigate();
  const token = useAuth((s) => s.token);
  const permissions = useAuth((s) => s.permissions);
  const logout = useAuth((s) => s.logout);

  useEffect(() => {
    useAuth.persist.rehydrate();
  }, []);

  // equipe entra direto (sessão salva ou login agora); cliente vê o aviso
  useEffect(() => {
    if (token && permissions.length) navigate("/__/admin", { replace: true });
  }, [token, permissions, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-[min(420px,100%)] rounded-2xl bg-ink-5 p-8">
        <p className="mb-6 text-h6">dibiê admin</p>
        {token && !permissions.length ? (
          <>
            <p className="mb-4 text-body text-wine">Essa conta não tem acesso ao painel.</p>
            <button
              type="button"
              onClick={logout}
              className="w-full cursor-pointer rounded-full bg-ink px-4 py-3 text-body text-white"
            >
              Entrar com outra conta
            </button>
          </>
        ) : (
          <AuthForm next="/__/admin" heading="h2" staff />
        )}
      </div>
    </div>
  );
}
