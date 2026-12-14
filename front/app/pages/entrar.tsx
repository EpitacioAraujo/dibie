import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useAuth } from "../hooks/useAuth";
import { useSession } from "../hooks/useSession";
import { apiFetch } from "../src/clients/laravel/config/client";
import { AuthForm, NEXT_KEY, NONCE_KEY, safeNext } from "../src/components/AuthForm";
import { PAGE } from "../src/components/ui/form";

export function meta() {
  return [{ title: "Entrar — dibiê" }];
}

export default function Entrar() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { ready, token } = useSession();
  const loginWithToken = useAuth((s) => s.loginWithToken);
  const [authError, setAuthError] = useState<string | null>(null);

  const next = () => {
    const stored = sessionStorage.getItem(NEXT_KEY);
    sessionStorage.removeItem(NEXT_KEY);
    return safeNext(params.get("next")) ?? safeNext(stored) ?? "/minha-conta/pedidos";
  };

  // Volta do Auth0: #code=… ou #erro=auth|verificar. O código só troca com o
  // nonce que este navegador guardou ao sair (link de terceiro não loga ninguém).
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const code = hash.get("code");
    const fail = "Não foi possível entrar. Tente de novo.";
    const erro = hash.get("erro");
    if (erro === "verificar") setAuthError("Confirme seu e-mail pelo link que enviamos e entre de novo.");
    else if (erro) setAuthError(fail);
    if (!code) return;
    history.replaceState(null, "", window.location.pathname + window.location.search);
    const nonce = sessionStorage.getItem(NONCE_KEY);
    sessionStorage.removeItem(NONCE_KEY);
    if (!nonce) return setAuthError(fail);
    // quem navega é o efeito de sessão abaixo, quando o token entra no store
    apiFetch<{ token: string }>("/api/auth/exchange", {
      method: "POST",
      body: JSON.stringify({ code, nonce }),
    })
      .then((res) => loginWithToken(res.token))
      .catch(() => setAuthError(fail));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // logado (ao abrir a página ou na volta do Auth0): segue para onde ia
  useEffect(() => {
    if (ready && token && !window.location.hash.includes("code=")) navigate(next(), { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, token]);

  return (
    <div className={PAGE}>
      <div className="mx-auto w-full max-w-[420px]">
        <AuthForm next={params.get("next")} initialError={authError} />
        <p className="mt-2 text-center text-body text-ink-40">
          <Link to="/produtos" className="hover:text-ink">
            Voltar para a loja
          </Link>
        </p>
      </div>
    </div>
  );
}
