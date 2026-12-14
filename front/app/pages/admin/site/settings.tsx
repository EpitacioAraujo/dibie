import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Navigate, useParams } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../../../src/clients/laravel/config/client";
import { SETTINGS_KEY, useSite } from "../../../hooks/useSite";
import { SITE_DEFAULTS, type SiteSettings } from "../../../lib/config";
import { apiMessage } from "../../../lib/apiMessage";
import { toast } from "../../../src/components/ui/Toast";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";

type Key = keyof SiteSettings;

/** Aba da URL → bloco do /api/settings. */
const TABS: Record<string, Key> = { contatos: "contact", seo: "seo", beneficios: "benefits", promocao: "promo" };

export default function SiteSettingsPage() {
  const key = TABS[useParams().tab ?? ""];
  if (!key) return <Navigate to="/__/admin/site" replace />;
  // key no componente: trocar de aba remonta o form com o rascunho do bloco certo
  return <Editor key={key} k={key} />;
}

function Editor<K extends Key>({ k }: { k: K }) {
  const saved = useSite()[k];
  const [draft, setDraft] = useState(saved);
  const queryClient = useQueryClient();

  // a API responde depois do primeiro render: puxa o valor salvo quando chegar
  const savedJson = JSON.stringify(saved);
  useEffect(() => setDraft(saved), [savedJson]);

  const save = useMutation({
    mutationFn: () =>
      apiFetch<Partial<SiteSettings>>("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ [k]: draft }),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(SETTINGS_KEY, data);
      toast("Salvo. O site já mostra a nova versão.");
    },
    onError: (e) => toast(apiMessage(e, "Não foi possível salvar.")),
  });

  const dirty = JSON.stringify(draft) !== savedJson;
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };

  const form =
    k === "contact" ? (
      <ContactForm v={draft as SiteSettings["contact"]} set={setDraft as never} />
    ) : k === "seo" ? (
      <SeoForm v={draft as SiteSettings["seo"]} set={setDraft as never} />
    ) : k === "promo" ? (
      <PromoForm v={draft as SiteSettings["promo"]} set={setDraft as never} />
    ) : (
      <BenefitsForm v={draft as SiteSettings["benefits"]} set={setDraft as never} />
    );

  return (
    <form onSubmit={onSubmit} className="max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>{COPY[k].title}</CardTitle>
          <CardDescription>{COPY[k].desc}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">{form}</CardContent>
        <CardFooter className="justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setDraft(SITE_DEFAULTS[k])}
            title="Volta os campos para o texto original do site (só grava ao salvar)"
          >
            Restaurar padrão
          </Button>
          <Button type="submit" disabled={!dirty || save.isPending}>
            {save.isPending ? "Salvando…" : "Salvar"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}

const COPY: Record<Key, { title: string; desc: string }> = {
  contact: { title: "Contatos e redes", desc: "Aparecem no topo, no rodapé e nos botões de WhatsApp. O carrinho fecha o pedido nesse número." },
  seo: { title: "SEO da home", desc: "Título da aba e descrição que o Google mostra no resultado de busca." },
  promo: { title: "Barra de promoção", desc: "Faixa no topo do site com as mensagens passando em loop." },
  benefits: { title: "Benefícios", desc: "As três colunas no fim da home. O ícone de cada posição é fixo." },
};

function Field({ id, label, hint, children }: { id: string; label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ContactForm({ v, set }: { v: SiteSettings["contact"]; set: (v: SiteSettings["contact"]) => void }) {
  return (
    <>
      <Field id="whatsapp" label="WhatsApp" hint="Só números, com 55 e DDD. Ex.: 5585985242758">
        <Input
          id="whatsapp"
          inputMode="numeric"
          required
          pattern="55\d{10,11}"
          value={v.whatsapp}
          onChange={(e) => set({ ...v, whatsapp: e.target.value.replace(/\D/g, "") })}
        />
      </Field>
      <Field id="instagram" label="Instagram" hint="Link completo do perfil">
        <Input
          id="instagram"
          type="url"
          required
          pattern="https://.*"
          maxLength={255}
          value={v.instagram}
          onChange={(e) => set({ ...v, instagram: e.target.value })}
        />
      </Field>
    </>
  );
}

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span className="tabular-nums">
      {value.length}/{max}
    </span>
  );
}

function SeoForm({ v, set }: { v: SiteSettings["seo"]; set: (v: SiteSettings["seo"]) => void }) {
  return (
    <>
      <Field id="seo-title" label="Título" hint={<Counter value={v.title} max={70} />}>
        <Input id="seo-title" required maxLength={70} value={v.title} onChange={(e) => set({ ...v, title: e.target.value })} />
      </Field>
      <Field id="seo-desc" label="Descrição" hint={<Counter value={v.description} max={160} />}>
        <Textarea
          id="seo-desc"
          required
          maxLength={160}
          rows={3}
          value={v.description}
          onChange={(e) => set({ ...v, description: e.target.value })}
        />
      </Field>
      <p className="text-xs text-muted-foreground">
        O HTML pré-renderizado sai com o texto padrão; o salvo aqui entra quando a página carrega. O Google lê os
        dois, mas prévias de link (WhatsApp, redes) mostram o padrão até o próximo build.
      </p>
    </>
  );
}

function BenefitsForm({ v, set }: { v: SiteSettings["benefits"]; set: (v: SiteSettings["benefits"]) => void }) {
  const edit = (i: number, patch: Partial<SiteSettings["benefits"][number]>) =>
    set(v.map((b, j) => (j === i ? { ...b, ...patch } : b)));

  return v.map((b, i) => (
    <fieldset key={i} className="flex flex-col gap-3 rounded-lg border p-4">
      <legend className="px-1 text-sm font-medium">Coluna {i + 1}</legend>
      <Field id={`b${i}-title`} label="Título">
        <Input id={`b${i}-title`} required maxLength={60} value={b.title} onChange={(e) => edit(i, { title: e.target.value })} />
      </Field>
      <Field id={`b${i}-short`} label="Título curto (celular)">
        <Input id={`b${i}-short`} required maxLength={20} value={b.short} onChange={(e) => edit(i, { short: e.target.value })} />
      </Field>
      <Field id={`b${i}-desc`} label="Descrição">
        <Input id={`b${i}-desc`} required maxLength={140} value={b.desc} onChange={(e) => edit(i, { desc: e.target.value })} />
      </Field>
    </fieldset>
  ));
}

function PromoForm({ v, set }: { v: SiteSettings["promo"]; set: (v: SiteSettings["promo"]) => void }) {
  const edit = (i: number, text: string) => set({ ...v, messages: v.messages.map((m, j) => (j === i ? text : m)) });
  return (
    <>
      <div className="flex items-center gap-3">
        <input id="promo-on" type="checkbox" className="size-4 accent-primary" checked={v.enabled} onChange={(e) => set({ ...v, enabled: e.target.checked })} />
        <Label htmlFor="promo-on">Mostrar no site</Label>
      </div>
      {v.messages.map((m, i) => (
        <div key={i} className="flex gap-2">
          <Input aria-label={`Mensagem ${i + 1}`} required maxLength={120} value={m} onChange={(e) => edit(i, e.target.value)} />
          <Button
            type="button"
            variant="ghost"
            disabled={v.messages.length === 1}
            onClick={() => set({ ...v, messages: v.messages.filter((_, j) => j !== i) })}
          >
            Remover
          </Button>
        </div>
      ))}
      {v.messages.length < 8 && (
        <Button type="button" variant="outline" className="self-start" onClick={() => set({ ...v, messages: [...v.messages, ""] })}>
          Adicionar mensagem
        </Button>
      )}
    </>
  );
}
