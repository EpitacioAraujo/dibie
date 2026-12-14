import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useCreateOrder, useMyOrders } from "../hooks/useOrders";
import { useSession } from "../hooks/useSession";
import { apiMessage } from "../lib/apiMessage";
import { formatCents } from "../lib/money";
import type { Address } from "../lib/orderStatus";
import { cartTotal, useCart } from "../stores/cart";
import { ApiError } from "../src/clients/laravel/config/client";
import { AuthForm } from "../src/components/AuthForm";
import { Overlay } from "../src/components/ui/Overlay";
import { CloseIcon } from "../src/components/ui/icons";
import { BTN_PRIMARY, BTN_SECONDARY, Field, INPUT, PAGE } from "../src/components/ui/form";

export function meta() {
  return [{ title: "Finalizar pedido — dibiê" }];
}

const EMPTY: Address = { cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "" };

const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");

/** Só dígitos, com 55 na frente: o formato do wa.me e da InfinitePay. */
const toPhone = (v: string) => {
  const d = v.replace(/\D/g, "");
  return d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
};

/** (85) 99999-9999 ou (85) 3333-4444 enquanto digita; o estado guarda só os dígitos. */
const maskPhone = (d: string) => {
  if (d.length < 3) return d;
  const n = d.slice(2);
  const cut = d.length > 10 ? 5 : 4; // celular tem 9 dígitos, fixo 8
  return `(${d.slice(0, 2)}) ${n.slice(0, cut)}${n.length > cut ? `-${n.slice(cut)}` : ""}`;
};

/** Rascunho do formulário enquanto a pessoa sai para entrar com o Google. */
const DRAFT_KEY = "dibie-checkout";
type Draft = { name: string; phone: string; address: Address; notes: string };
const readDraft = (): Draft | null => {
  try {
    const d = sessionStorage.getItem(DRAFT_KEY);
    sessionStorage.removeItem(DRAFT_KEY);
    return d ? JSON.parse(d) : null;
  } catch {
    return null;
  }
};

/** Qualquer um preenche; o login só é pedido (em modal) na hora de fazer o pedido. */
export default function Checkout() {
  const navigate = useNavigate();
  const { token, user } = useSession();
  const items = useCart((s) => s.items);
  const createOrder = useCreateOrder();
  const lastOrder = useMyOrders(!!token).data?.[0];

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState<Address>(EMPTY);
  const [notes, setNotes] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  /** Pedido esperando o login terminar para ser enviado. */
  const pending = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [cepMsg, setCepMsg] = useState<string | null>(null);

  // o carrinho reidrata no Header; o pedido anterior preenche a entrega
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const d = readDraft();
    if (!d) return;
    setName(d.name);
    setPhone(d.phone);
    setAddress(d.address);
    setNotes(d.notes);
  }, []);

  // logou (aqui no modal ou já estava): completa nome e telefone que faltarem
  useEffect(() => {
    if (!user) return;
    setName((n) => n || user.name);
    setPhone((p) => p || (user.phone?.replace(/^55/, "") ?? ""));
  }, [user]);
  useEffect(() => {
    if (!lastOrder?.address) return;
    setAddress((a) => (a.cep ? a : { ...lastOrder.address!, complement: lastOrder.address!.complement ?? "" }));
    if (lastOrder.phone) setPhone((p) => p || lastOrder.phone!.replace(/^55/, ""));
  }, [lastOrder]);

  const setField = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setAddress({ ...address, [k]: e.target.value });

  /** CEP completo: completa rua, bairro, cidade e UF pelo ViaCEP. */
  async function lookupCep(raw: string) {
    const cep = raw.replace(/\D/g, "").slice(0, 8);
    setAddress((a) => ({ ...a, cep }));
    setCepMsg(null);
    if (cep.length !== 8) return;
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`).then((res) => res.json());
      if (r.erro) return setCepMsg("CEP não encontrado. Preencha o endereço à mão.");
      setAddress((a) => ({
        ...a,
        street: r.logradouro || a.street,
        neighborhood: r.bairro || a.neighborhood,
        city: r.localidade || a.city,
        state: r.uf || a.state,
      }));
    } catch {
      setCepMsg("Não deu para buscar o CEP agora. Preencha o endereço à mão.");
    }
  }

  const askLogin = () => {
    pending.current = true;
    setAuthOpen(true);
  };

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (token) send();
    else askLogin();
  }

  // login concluído no modal: fecha e envia o pedido que estava esperando
  useEffect(() => {
    if (!token || !pending.current) return;
    pending.current = false;
    setAuthOpen(false);
    send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function send() {
    setError(null);
    try {
      const code = await createOrder.mutateAsync({
        items: items.map(({ slug, qty }) => ({ slug, qty })),
        customer_name: name.trim(),
        phone: toPhone(phone),
        address: { ...address, complement: address.complement?.trim() || null },
        notes: notes.trim() || undefined,
        cart_token: useCart.getState().token,
      });
      // carrinho vira o pedido: esvazia e abre um espelho novo para a próxima compra
      useCart.getState().clear();
      useCart.getState().rotate();
      navigate(`/minha-conta/pedidos/${code}`, { replace: true });
    } catch (err) {
      // sessão expirada: o cliente HTTP já limpou o token, pede login de novo
      if (err instanceof ApiError && err.status === 401) return askLogin();
      setError(apiMessage(err, "Não foi possível enviar o pedido. Tente de novo."));
    }
  }

  if (mounted && items.length === 0 && !createOrder.isSuccess) {
    return (
      <div className={PAGE}>
        <h1 className="m-0 mb-4 text-h2">Finalizar pedido</h1>
        <p className="mb-6 text-body text-ink/60">Seu carrinho está vazio.</p>
        <Link to="/produtos" className={BTN_SECONDARY}>
          Ver produtos
        </Link>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <h1 className="m-0 mb-2 text-h2">Finalizar pedido</h1>
      <p className="mb-10 max-w-[620px] text-body text-ink/60">
        Confirme os dados de entrega. Seu pedido entra em análise e nossa equipe fala com você pelo WhatsApp para
        combinar o frete. Depois disso, é só pagar por aqui mesmo, em Pix ou cartão.
      </p>

      <form onSubmit={onSubmit} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-8">
          <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
            <legend className="mb-4 text-h6">Quem recebe</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome completo">
                <input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={INPUT} />
              </Field>
              <Field label="WhatsApp com DDD">
                <input
                  required
                  type="tel"
                  autoComplete="tel-national"
                  placeholder="(85) 99999-9999"
                  inputMode="numeric"
                  pattern="\(\d{2}\) \d{4,5}-\d{4}"
                  title="DDD e número, ex.: (85) 99999-9999"
                  value={maskPhone(phone)}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))}
                  className={INPUT}
                />
              </Field>
            </div>
          </fieldset>

          <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
            <legend className="mb-4 text-h6">Endereço de entrega</legend>
            <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
              <Field label="CEP">
                <input
                  required
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="00000-000"
                  value={address.cep.replace(/^(\d{5})(\d)/, "$1-$2")}
                  onChange={(e) => lookupCep(e.target.value)}
                  pattern="\d{5}-?\d{3}"
                  className={INPUT}
                />
              </Field>
              <Field label="Rua">
                <input required autoComplete="address-line1" value={address.street} onChange={setField("street")} className={INPUT} />
              </Field>
            </div>
            {cepMsg && <p className="m-0 text-body text-wine">{cepMsg}</p>}
            <div className="grid gap-4 sm:grid-cols-[140px_minmax(0,1fr)]">
              <Field label="Número">
                <input required value={address.number} onChange={setField("number")} className={INPUT} />
              </Field>
              <Field label="Complemento (opcional)">
                <input autoComplete="address-line2" value={address.complement ?? ""} onChange={setField("complement")} className={INPUT} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_110px]">
              <Field label="Bairro">
                <input required value={address.neighborhood} onChange={setField("neighborhood")} className={INPUT} />
              </Field>
              <Field label="Cidade">
                <input required autoComplete="address-level2" value={address.city} onChange={setField("city")} className={INPUT} />
              </Field>
              <Field label="UF">
                <select required value={address.state} onChange={setField("state")} className={INPUT}>
                  <option value="" />
                  {UFS.map((uf) => (
                    <option key={uf}>{uf}</option>
                  ))}
                </select>
              </Field>
            </div>
          </fieldset>

          <Field label="Observações (opcional): nome na caneca, cores, prazo…">
            <textarea
              rows={4}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={`${INPUT} resize-y`}
            />
          </Field>
        </div>

        <aside className="flex h-fit flex-col gap-4 rounded-2xl bg-ink-5 p-6 lg:sticky lg:top-28">
          <p className="m-0 text-h6">Seu pedido</p>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {items.map((i) => (
              <li key={i.slug} className="flex items-center gap-3 text-body">
                <img src={i.img} alt="" className="h-12 w-16 shrink-0 rounded-md object-cover" />
                <span className="flex-1">
                  {i.qty}x {i.name}
                </span>
                <span className="tabular-nums">{formatCents(i.priceCents * i.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-1 border-t border-ink-10 pt-4 text-body">
            <div className="flex justify-between">
              <span>Produtos</span>
              <span className="tabular-nums">{formatCents(cartTotal(items))}</span>
            </div>
            <div className="flex justify-between text-ink/60">
              <span>Frete</span>
              <span>a combinar</span>
            </div>
          </div>
          {error && (
            <p role="alert" className="m-0 text-body text-wine">
              {error}
            </p>
          )}
          <button type="submit" disabled={createOrder.isPending || items.length === 0} className={BTN_PRIMARY}>
            {createOrder.isPending ? "Enviando…" : "Fazer meu pedido"}
          </button>
          <p className="m-0 text-body text-ink-40">Você ainda não paga nada agora.</p>
        </aside>
      </form>

      <Overlay open={authOpen} onClose={() => setAuthOpen(false)} />
      {authOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Entre para fazer o pedido"
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-32px)] w-[min(460px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-bg p-6 shadow-lg md:p-8"
        >
          <button
            type="button"
            onClick={() => setAuthOpen(false)}
            aria-label="Fechar"
            className="float-right cursor-pointer p-1 leading-none opacity-60 hover:opacity-100"
          >
            <CloseIcon size={20} />
          </button>
          <p className="m-0 mb-4 text-body text-ink/60">Entre ou crie sua conta para fazer o pedido. Seus dados continuam preenchidos.</p>
          <AuthForm
            heading="h2"
            next="/checkout"
            onLeave={() => sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ name, phone, address, notes }))}
          />
        </div>
      )}
    </div>
  );
}
