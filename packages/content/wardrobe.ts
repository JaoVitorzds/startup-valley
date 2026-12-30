import type { Look } from '../shared/index.ts';

export type Garment = { name: string; price: number; swatch?: string };
type Category = { label: string; options: Garment[] };
const item = (name: string, swatch?: string, price = 0): Garment => ({
  name,
  price,
  ...(swatch ? { swatch: '#' + swatch } : {}),
});

// IDs persist as "field:index". Append new styles instead of reordering existing entries.
export const fields: (keyof Look)[] = [
  'skin',
  'hair',
  'color',
  'eyes',
  'top',
  'pants',
  'shoes',
  'glasses',
  'hat',
  'accessory',
];
export const wardrobe: Record<keyof Look, Category> = {
  skin: {
    label: 'Pele',
    options: [
      item('Mel', 'ffab61'),
      item('Canela', 'cd6d3c'),
      item('Pêssego', 'ffc68a'),
      item('Bronze', 'ea8845'),
      item('Porcelana', 'ffe2c4'),
      item('Cacau', '87423a'),
      item('Amêndoa', 'cf875f'),
      item('Ébano', '60323b'),
    ],
  },
  hair: {
    label: 'Cabelo',
    options: [
      item('Coque'),
      item('Curto'),
      item('Cacheado'),
      item('Solto'),
      item('Raspado'),
      item('Chanel'),
      item('Black power'),
      item('Tranças'),
      item('Topete'),
      item('Rabo alto'),
      item('Franja lateral'),
      item('Dois coques'),
      item('Moicano', undefined, 70),
      item('Ondas longas', undefined, 90),
    ],
  },
  color: {
    label: 'Cor do cabelo',
    options: [
      item('Ameixa', '542138'),
      item('Loiro', 'ffc975'),
      item('Rosa', 'ff766e'),
      item('Azul', '5371b5'),
      item('Preto', '232337'),
      item('Chocolate', '884332'),
      item('Cobre', 'ea642e'),
      item('Prata', 'e0e0ef'),
      item('Menta', '40c6ad'),
      item('Lilás', 'ac70db'),
      item('Vinho', '9c2551'),
      item('Céu', '57c5f5'),
    ],
  },
  eyes: {
    label: 'Olhos',
    options: [
      item('Café', '402234'),
      item('Mel', 'b56a23'),
      item('Verde', '31835f'),
      item('Azul', '3b77bb'),
      item('Violeta', '8d53b5'),
      item('Cinza', '73849b'),
      item('Sorridentes'),
      item('Serenos'),
    ],
  },
  top: {
    label: 'Parte de cima',
    options: [
      item('Jaqueta mostarda', 'ffb51b'),
      item('Jaqueta creme', 'ffebc5'),
      item('Jaqueta coral', 'd95238'),
      item('Jaqueta verde', '196467'),
      item('Camiseta listrada', '5571a7'),
      item('Moletom lilás', '9964ce'),
      item('Camisa de linho', 'fce0ac'),
      item('Regata esportiva', '178b83'),
      item('Camiseta grafite', '33354b'),
      item('Tricô cereja', 'bf3257'),
      item('Universitária', '335891', 85),
      item('Blusa de estrelas', '282346', 120),
      item('Camisa tropical', '22916b', 95),
      item('Jaqueta holográfica', '68d7e1', 150),
    ],
  },
  pants: {
    label: 'Parte de baixo',
    options: [
      item('Jeans', '594169'),
      item('Calça musgo', '877732'),
      item('Calça creme', 'ffe0a6'),
      item('Calça ameixa', '9f3d63'),
      item('Bermuda jeans', '4875a3'),
      item('Saia plissada', 'b44058'),
      item('Short verde', '329c85'),
      item('Jogger preta', '373548'),
      item('Saia midi', '833f9b', 75),
      item('Cargo areia', 'b6814f', 80),
      item('Saia xadrez', '447495', 90),
      item('Calça de pista', '285875', 95),
    ],
  },
  shoes: {
    label: 'Calçados',
    options: [
      item('Tênis creme', 'ffebc5'),
      item('Tênis vermelho', 'ed4645'),
      item('Cano alto', '284e8d'),
      item('Bota de couro', '89402c'),
      item('Tênis preto', '2c2239'),
      item('Sapatilha', 'de638c'),
      item('Tênis de corrida', '40b894'),
      item('Coturno', '462f50', 75),
      item('Tênis neon', 'b8ed44', 95),
      item('Tênis asa', 'b6d8ff', 120),
    ],
  },
  glasses: {
    label: 'Óculos',
    options: [
      item('Sem óculos'),
      item('Clássicos', '29152f'),
      item('Redondos', '9e5f39'),
      item('Gatinho', 'd73858'),
      item('Retangulares', '243e65'),
      item('Escuros', '291933', 50),
      item('Aviador', 'b48734', 75),
      item('Corações', 'ff678c', 100),
      item('Visor neon', '42eacc', 135),
    ],
  },
  hat: {
    label: 'Chapéus',
    options: [
      item('Sem chapéu'),
      item('Boné', 'd95238'),
      item('Gorro', '206564'),
      item('Faixa', 'ec5073'),
      item('Pescador', 'ffbf50'),
      item('Boina', 'a73b50'),
      item('Chapéu de palha', 'e19b46', 70),
      item('Boné de gato', '4b3157', 95),
      item('Coroa de flores', 'f47890', 110),
      item('Tiara real', 'ffb51b', 160),
    ],
  },
  accessory: {
    label: 'Acessórios',
    options: [
      item('Argolas', 'ffb51b'),
      item('Cristal', '60c9e8'),
      item('Fones', '785383'),
      item('Sem acessório'),
      item('Lenço', 'd73149'),
      item('Bandoleira', '844429'),
      item('Cachecol', '3c96bd'),
      item('Mochila', 'a65435', 60),
      item('Estrela', 'ffd34e', 45),
      item('Câmera', '313047', 100),
      item('Asas de fada', '98edf0', 150),
    ],
  },
};

export const defaultLook: Required<Look> = {
  skin: 0,
  hair: 0,
  color: 0,
  eyes: 0,
  top: 0,
  pants: 0,
  shoes: 0,
  glasses: 0,
  hat: 0,
  accessory: 0,
};

/** Older saves used a single accessory slot for the dark frames. */
export function normalizeLook(look: Look): Required<Look> {
  const legacyFrames = look.glasses === undefined && look.accessory === 1;
  return { ...defaultLook, ...look, ...(legacyFrames ? { glasses: 1, accessory: 3 } : {}) };
}
