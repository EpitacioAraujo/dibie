import { useState, type FormEvent } from "react";
import { useAuth } from "../../hooks/useAuth";
import { apiMessage } from "../../lib/apiMessage";
import { apiFetch } from "../clients/laravel/config/client";
import { LARAVEL_BASE_URL } from "../clients/laravel/hosts";
import { BTN_PRIMARY, BTN_SECONDARY, Field, INPUT } from "./ui/form";
import { GoogleIcon } from "./ui/icons";

/** Para onde voltar depois do Google (a ida passa pelo backend e volta em /entrar). */
export const NEXT_KEY = "dibie-next";

/** Nonce do login pelo Google: só este navegador consegue trocar o #code que volta. */
export const NONCE_KEY = "dibie-auth-nonce";

/** Só caminhos internos: ?next=https://outro.site (ou /\outro.site) não pode virar redirect aberto. */
export const safeNext = (v: string | null) =>
  v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : null;

/** Sai para o Google (via backend e Auth0). Volta em /entrar#code=… */
export function goToGoogle(next: string | null) {
  const n = safeNext(next);
  if (n) sessionStorage.setItem(NEXT_KEY, n);
  const nonce = crypto.randomUUID();
  sessionStorage.setItem(NONCE_KEY, nonce);
  window.location.href = `${LARAVEL_BASE_URL}/api/auth/auth0/redirect?nonce=${nonce}`;
}

type Mode = "login" | "signup" | "forgot";

const TITLE: Record<Mode, string> = { login: "Entrar", signup: "Criar conta", forgot: "Esqueci minha senha" };
const SUBMIT: Record<Mode, string> = { login: "Entrar", signup: "Criar conta", forgot: "Enviar link" };

/**
 * Entrar, criar conta e senha esquecida no próprio site; o backend fala com o Auth0.
 * Ao entrar, o token vai para o store: quem usa o formulário reage ao token (navega, envia o pedido…).
 */
export function AuthForm({
  next,
  heading: H = "h1",
  initialError = null,
  onLeave,
  staff = false,
}: {
  next: string | null;
  heading?: "h1" | "h2";
  initialError?: string | null;
  /** Antes de sair da página para o Google (ex.: guardar um rascunho). */
  onLeave?: () => void;
  /** Login da equipe: só e-mail e senha, sem Google e sem cadastro (contas criadas no admin). */
  staff?: boolean;
}) {
  const loginWithToken = useAuth((s) => s.loginWithToken);
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [info, setInfo] = useState<string | null>(null);
  // erro que chega depois de montar (volta do Google com #erro=…)
  const [lastInitial, setLastInitial] = useState(initialError);
  if (initialError !== lastInitial) {
    setLastInitial(initialError);
    setError(initialError);
  }

  const go = (m: Mode) => {
    setMode(m);
    setError(null);
    setInfo(null);
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === "login") {
        const res = await apiFetch<{ token: string }>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        await loginWithToken(res.token);
        return;
      }
      const body = mode === "signup" ? { name, email, password } : { email };
      const res = await apiFetch<{ message: string }>(`/api/auth/${mode === "signup" ? "register" : "forgot"}`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setPassword("");
      setMode("login");
      setInfo(res.message);
    } catch (err) {
      setError(apiMessage(err, "Não foi possível continuar. Tente de novo."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <H className="m-0 mb-2 text-h2">{TITLE[mode]}</H>
      <p className="mb-6 text-body text-ink/60">
        {mode === "forgot"
          ? "Informe seu e-mail e enviaremos um link para criar uma senha nova."
          : staff
            ? "Acesso da equipe."
            : "Acompanhe seus pedidos e finalize compras."}
      </p>

      {error && (
        <p role="alert" className="m-0 mb-4 text-body text-wine">
          {error}
        </p>
      )}
      {info && (
        <p role="status" className="m-0 mb-4 text-body text-violet">
          {info}
        </p>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        {mode === "signup" && (
          <Field label="Nome">
            <input className={INPUT} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          </Field>
        )}
        <Field label="E-mail">
          <input
            className={INPUT}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </Field>
        {mode !== "forgot" && (
          <Field label="Senha">
            <input
              className={INPUT}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              minLength={mode === "signup" ? 8 : undefined}
              required
            />
          </Field>
        )}
        {mode === "login" && (
          <button type="button" onClick={() => go("forgot")} className="-mt-2 cursor-pointer self-end text-body text-violet hover:underline">
            Esqueci minha senha
          </button>
        )}
        <button type="submit" disabled={busy} className={`${BTN_PRIMARY} w-full`}>
          {busy ? "Aguarde…" : SUBMIT[mode]}
        </button>
      </form>

      {mode !== "forgot" && !staff && (
        <>
          <div className="my-5 flex items-center gap-3 text-body text-ink-40">
            <span className="h-px flex-1 bg-ink-10" />
            ou
            <span className="h-px flex-1 bg-ink-10" />
          </div>
          <button
            type="button"
            onClick={() => {
              onLeave?.();
              goToGoogle(next);
            }}
            className={`${BTN_SECONDARY} w-full`}
          >
            <GoogleIcon size={18} />
            Continuar com Google
          </button>
        </>
      )}

      {!(staff && mode === "login") && (
      <p className="mt-6 mb-0 text-center text-body text-ink/60">
        {mode === "login" ? (
          <>
            Ainda não tem conta?{" "}
            <button type="button" onClick={() => go("signup")} className="cursor-pointer text-violet hover:underline">
              Criar conta
            </button>
          </>
        ) : (
          <>
            {mode === "signup" && "Já tem conta? "}
            <button type="button" onClick={() => go("login")} className="cursor-pointer text-violet hover:underline">
              {mode === "signup" ? "Entrar" : "Voltar para entrar"}
            </button>
          </>
        )}
      </p>
      )}
    </div>
  );
}
