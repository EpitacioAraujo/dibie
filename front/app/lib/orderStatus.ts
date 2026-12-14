/** Espelho de Order::STATUSES (backend), na ordem do fluxo. */
export const ORDER_STATUSES = [
  "em análise",
  "aguardando pagamento",
  "pago",
  "em produção",
  "enviado",
  "concluído",
  "cancelado",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Frete só pode ser (re)definido antes do pagamento (Order::SHIPPING_EDITABLE). */
export const SHIPPING_EDITABLE: string[] = ["em análise", "aguardando pagamento"];

/** O que o cliente lê em "Meus pedidos" para cada etapa. */
export const STATUS_HINT: Record<string, string> = {
  "em análise": "Recebemos seu pedido! Nossa equipe vai falar com você pelo WhatsApp para combinar o frete.",
  "aguardando pagamento": "Frete combinado. Agora é só pagar para a gente começar a produzir.",
  pago: "Pagamento confirmado. Logo seu pedido entra em produção.",
  "em produção": "Sua peça está sendo feita com carinho.",
  enviado: "Seu pedido está a caminho.",
  "concluído": "Pedido entregue. Obrigado por comprar com a dibiê!",
  cancelado: "Este pedido foi cancelado.",
};

export type Address = {
  cep: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
};

export const formatAddress = (a: Address | null) =>
  a
    ? `${a.street}, ${a.number}${a.complement ? ` — ${a.complement}` : ""} · ${a.neighborhood} · ${a.city}/${a.state} · CEP ${a.cep.replace(/^(\d{5})(\d{3})$/, "$1-$2")}`
    : "";

/** "5585999998888" → "(85) 99999-8888" */
export const formatPhone = (digits: string | null) =>
  (digits ?? "").replace(/^55/, "").replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
