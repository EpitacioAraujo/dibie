// Padrões do site. O admin sobrescreve pelo /api/settings (ver hooks/useSite);
// estes valores ficam no HTML pré-renderizado e valem se a API não responder.
// Contatos vêm do ambiente em build-time — ver VITE_WHATSAPP / VITE_INSTAGRAM no .env.example.
// || e não ??: build sem a env definida injeta string vazia, que precisa cair no padrão

export type Benefit = { title: string; short: string; desc: string };

export type SiteSettings = {
  contact: { whatsapp: string; instagram: string };
  seo: { title: string; description: string };
  benefits: Benefit[];
  promo: { enabled: boolean; messages: string[] };
};

export const SITE_DEFAULTS: SiteSettings = {
  contact: {
    whatsapp: import.meta.env.VITE_WHATSAPP || "5585985242758",
    instagram: import.meta.env.VITE_INSTAGRAM || "https://www.instagram.com/dibie.oficial/",
  },
  seo: {
    title: "dibiê — Sublimação com carinho",
    description:
      "Desenvolvemos produtos personalizados para empresas, eventos, presentes e ocasiões especiais.",
  },
  benefits: [
    { title: "Feito à mão, feito pra você", short: "Feito pra você", desc: "Cada arte passa pela sua aprovação." },
    { title: "Entrega pra todo canto", short: "Entrega", desc: "Onde você estiver, sua caneca chega." },
    { title: "A gente conversa", short: "WhatsApp", desc: "Tira dúvida e fecha o pedido pelo WhatsApp." },
  ],
  promo: {
    enabled: true,
    messages: [
      "🎄 Promoção de Natal: canecas personalizadas para presentear",
      "🎁 Peça até 22/12 para receber antes do Natal",
      "✨ Presente com a cara de quem você ama",
    ],
  },
};

export const waUrl = (number: string, text?: string) =>
  `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
