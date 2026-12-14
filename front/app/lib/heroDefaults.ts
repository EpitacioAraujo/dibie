// Conteúdo padrão da hero. Vale no primeiro paint (o site é pré-renderizado),
// sempre que uma faixa não tem nada salvo no admin, e o admin mostra como referência.

export type Tile = { src: string; delay: number };

export const TILES = {
  top: [
    { src: "/img/tile-01.webp", delay: 1.1 },
    { src: "/img/tile-02.webp", delay: 0.5 },
    { src: "/img/tile-03.webp", delay: 1.35 },
    { src: "/img/tile-04.webp", delay: 0.8 },
    { src: "/img/tile-09.webp", delay: 1.6 },
  ],
  midLeft: [
    { src: "/img/tile-07.webp", delay: 1.3 },
    { src: "/img/tile-05.webp", delay: 0.65 },
  ],
  midRight: [
    { src: "/img/tile-06.webp", delay: 1.25 },
    { src: "/img/tile-01.webp", delay: 0.9 },
  ],
  bottom: [
    { src: "/img/tile-07.webp", delay: 0.75 },
    { src: "/img/tile-08.webp", delay: 1.45 },
    { src: "/img/tile-10.webp", delay: 0.6 },
    { src: "/img/tile-02.webp", delay: 1.15 },
    { src: "/img/tile-05.webp", delay: 0.85 },
  ],
} satisfies Record<string, Tile[]>;

/** Antes/depois sem imagem salva: gradientes neutros seguram o lugar. */
export const BEFORE_AFTER_FALLBACK = {
  before: "linear-gradient(135deg, #cfccc7 0%, #b9b5ae 60%, #a29d95 100%)",
  after: "linear-gradient(135deg, #e9d8c6 0%, #d9b99b 55%, #c98f6d 100%)",
};

/* `mobile`: versão vertical do mesmo cenário — a hero no celular é retrato e o
   recorte da imagem larga cortava as canecas. Só o padrão tem: o que vem do
   admin é uma imagem só. */
export type Slide = {
  src: string;
  mobile?: string;
  alt: string;
  title: string;
  sub: string;
};

export const SLIDES: Slide[] = [
  {
    src: "/img/slide-01.webp",
    mobile: "/img/slide-01-mobile.jpg",
    alt: "Canecas personalizadas com a logo de uma empresa",
    title: "Sua marca em cada mesa",
    sub: "Brindes corporativos sob encomenda",
  },
  {
    src: "/img/slide-02.webp",
    mobile: "/img/slide-02-mobile.jpg",
    alt: "Caneca sendo personalizada com a arte do cliente",
    title: "Feito com você.\nFeito para você.",
    sub: "Do rascunho à peça pronta",
  },
  {
    src: "/img/slide-03.webp",
    mobile: "/img/slide-03-mobile.jpg",
    alt: "Canecas dibiê com artes diferentes",
    title: "Uma arte para\ncada gosto",
    sub: "Escolha uma das nossas ou crie a sua",
  },
];
