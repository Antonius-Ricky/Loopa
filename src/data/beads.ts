// Bead catalog: every bead the customizer can put on the cord.
// Sizes are in millimetres and approximated from the product photos.
// Prices are PLACEHOLDERS (Rupiah) until Loopa sets real prices.

export type MaterialKind = 'resin' | 'glass' | 'plastic' | 'metal' | 'letter';
export type Category = 'paper' | 'crystal' | 'charm' | 'letter' | 'spacer';
export type ShapeId =
  | 'barrel'
  | 'barrel-long'
  | 'round'
  | 'crystal'
  | 'crystal-round'
  | 'flower-small'
  | 'heart'
  | 'heart-big'
  | 'bow'
  | 'flower'
  | 'leaf'
  | 'star'
  | 'letter'
  | 'spacer';

export interface L10n {
  id: string;
  en: string;
}

export interface ColorOption {
  id: string;
  name: L10n;
  /** sRGB hex of the main colour */
  base: string;
  /** marbling vein colour (paper-resin) or a secondary tint */
  vein?: string;
  /** flower centre / letter ink default */
  accent?: string;
  material: MaterialKind;
  /** 0–1: how strong the marbling swirls are (paper-resin only) */
  marble?: number;
  /** glass only: 0 = clear, 1 = strongly tinted */
  tint?: number;
}

export interface BeadType {
  id: ShapeId;
  category: Category;
  name: L10n;
  /** length along the cord, mm */
  length: number;
  /** outer size across the cord, mm */
  width: number;
  price: number;
  colors: ColorOption[];
}

const paper = (
  id: string,
  nameId: string,
  nameEn: string,
  base: string,
  vein: string,
  marble: number,
): ColorOption => ({ id, name: { id: nameId, en: nameEn }, base, vein, marble, material: 'resin' });

/** Producible paper-resin colours (separate from the brand palette). */
export const paperColors: ColorOption[] = [
  paper('pink', 'Merah Muda', 'Pink', '#E2727A', '#EE9EA4', 0.14),
  paper('pink-light', 'Pink Muda', 'Light pink', '#F4C3CC', '#FCE6EA', 0.35),
  paper('yellow', 'Kuning', 'Yellow', '#F0C03A', '#FBEBC0', 0.55),
  paper('yellow-cream', 'Kuning Krem', 'Yellow cream', '#F0C03A', '#F6E7C4', 1),
  paper('cream', 'Krem', 'Cream', '#F2E4C2', '#FFFAF0', 0.6),
  paper('orange', 'Oranye', 'Orange', '#EC7A33', '#F8B57F', 0.5),
  paper('green', 'Hijau Zaitun', 'Olive green', '#4B5A34', '#6B7A4A', 0.45),
  paper('blue', 'Biru', 'Blue', '#4F86C6', '#A9C8EA', 0.5),
  paper('purple', 'Ungu', 'Purple', '#9B7BC4', '#CBB8E6', 0.5),
  paper('black', 'Hitam', 'Black', '#1F1B1D', '#3B3538', 0.2),
  paper('white', 'Putih', 'White', '#F6F4EE', '#E4DFD3', 0.35),
];

const glass = (id: string, nameId: string, nameEn: string, base: string, tint: number): ColorOption => ({
  id,
  name: { id: nameId, en: nameEn },
  base,
  tint,
  material: 'glass',
});
const plastic = (id: string, nameId: string, nameEn: string, base: string, accent?: string): ColorOption => ({
  id,
  name: { id: nameId, en: nameEn },
  base,
  accent,
  material: 'plastic',
});

const crystalColors = [
  glass('clear', 'Bening', 'Clear', '#FFFFFF', 0),
  glass('clear-pink', 'Pink Bening', 'Clear pink', '#F7B9C4', 0.6),
];

export const beadTypes: BeadType[] = [
  // ---- paper-resin (our own) ----
  { id: 'barrel', category: 'paper', name: { id: 'Barel', en: 'Barrel' }, length: 5.6, width: 7.4, price: 1000, colors: paperColors },
  { id: 'barrel-long', category: 'paper', name: { id: 'Barel Panjang', en: 'Long barrel' }, length: 10, width: 6.2, price: 1500, colors: paperColors },
  { id: 'round', category: 'paper', name: { id: 'Bulat', en: 'Round' }, length: 6.2, width: 6.8, price: 1000, colors: paperColors },

  // ---- crystals (bought-in) ----
  { id: 'crystal', category: 'crystal', name: { id: 'Kristal Faset', en: 'Faceted crystal' }, length: 4.6, width: 6.6, price: 1500, colors: crystalColors },
  { id: 'crystal-round', category: 'crystal', name: { id: 'Kristal Bulat', en: 'Round crystal' }, length: 6, width: 6.2, price: 1500, colors: crystalColors },
  { id: 'flower-small', category: 'crystal', name: { id: 'Bunga Kecil', en: 'Small flower' }, length: 7, width: 8, price: 2000, colors: [...crystalColors, glass('peach', 'Peach Bening', 'Clear peach', '#F2A08E', 0.7)] },

  // ---- charms (bought-in, all customizable) ----
  {
    id: 'heart',
    category: 'charm',
    name: { id: 'Hati', en: 'Heart' },
    length: 8.5,
    width: 9.5,
    price: 3000,
    colors: [
      glass('peach', 'Peach Bening', 'Clear peach', '#F2A08E', 0.8),
      glass('clear', 'Bening', 'Clear', '#FFFFFF', 0),
      glass('pink', 'Pink Bening', 'Clear pink', '#F59AB0', 0.75),
      plastic('yellow', 'Kuning Lemon', 'Lemon yellow', '#E6EC5C'),
      plastic('red', 'Merah', 'Red', '#D8344A'),
      plastic('lilac', 'Lilac', 'Lilac', '#C7A6E3'),
    ],
  },
  {
    id: 'heart-big',
    category: 'charm',
    name: { id: 'Hati Besar', en: 'Big heart' },
    length: 16,
    width: 18,
    price: 5000,
    colors: [
      plastic('yellow', 'Kuning Lemon', 'Lemon yellow', '#E6EC5C'),
      plastic('pink', 'Pink', 'Pink', '#F4A3B8'),
      plastic('lilac', 'Lilac', 'Lilac', '#C7A6E3'),
      glass('clear', 'Bening', 'Clear', '#FFFFFF', 0),
    ],
  },
  {
    id: 'bow',
    category: 'charm',
    name: { id: 'Pita Coquette', en: 'Coquette bow' },
    length: 16,
    width: 12,
    price: 4000,
    colors: [
      plastic('pink', 'Pink', 'Pink', '#F4A3B8'),
      plastic('white', 'Putih', 'White', '#FAF6F0'),
      plastic('red', 'Merah', 'Red', '#D8344A'),
      plastic('lilac', 'Lilac', 'Lilac', '#C7A6E3'),
      glass('clear', 'Bening', 'Clear', '#FFFFFF', 0),
    ],
  },
  {
    id: 'flower',
    category: 'charm',
    name: { id: 'Bunga', en: 'Flower' },
    length: 14,
    width: 14,
    price: 4000,
    colors: [
      plastic('orange', 'Oranye', 'Orange', '#EA571A', '#F6C744'),
      plastic('purple', 'Ungu', 'Purple', '#B88AD6', '#FFF3B5'),
      plastic('pink', 'Pink', 'Pink', '#F48FB0', '#FFF3B5'),
      plastic('white', 'Putih', 'White', '#FAF6F0', '#F6C744'),
      plastic('yellow', 'Kuning', 'Yellow', '#F7D046', '#F06A2A'),
      glass('clear', 'Bening', 'Clear', '#FFFFFF', 0),
    ],
  },
  {
    id: 'leaf',
    category: 'charm',
    name: { id: 'Daun', en: 'Leaf' },
    length: 14,
    width: 10,
    price: 3000,
    colors: [
      glass('green', 'Hijau Bening', 'Clear green', '#7CC46A', 0.95),
      plastic('green', 'Hijau Daun', 'Leaf green', '#7DB46C'),
      plastic('sage', 'Sage', 'Sage', '#ADC28F'),
    ],
  },
  {
    id: 'star',
    category: 'charm',
    name: { id: 'Bintang', en: 'Star' },
    length: 11,
    width: 11,
    price: 3000,
    colors: [
      plastic('yellow', 'Kuning', 'Yellow', '#F7D046'),
      glass('clear', 'Bening', 'Clear', '#FFFFFF', 0),
      plastic('pink', 'Pink', 'Pink', '#F4A3B8'),
      plastic('blue', 'Biru Muda', 'Baby blue', '#9CC7EE'),
    ],
  },

  // ---- letters ----
  {
    id: 'letter',
    category: 'letter',
    name: { id: 'Huruf', en: 'Letter' },
    length: 6.5,
    width: 6.5,
    price: 2000,
    colors: [
      { id: 'white', name: { id: 'Putih', en: 'White' }, base: '#FAF8F2', accent: '#2B1B22', material: 'letter' },
      { id: 'pink', name: { id: 'Pink Muda', en: 'Light pink' }, base: '#F6C6D0', accent: '#2B1B22', material: 'letter' },
      { id: 'black', name: { id: 'Hitam', en: 'Black' }, base: '#252022', accent: '#FFFFFF', material: 'letter' },
    ],
  },

  // ---- spacers ----
  {
    id: 'spacer',
    category: 'spacer',
    name: { id: 'Spacer', en: 'Spacer' },
    length: 1.8,
    width: 5,
    price: 500,
    colors: [
      { id: 'gold', name: { id: 'Emas', en: 'Gold' }, base: '#C9A44C', material: 'metal' },
      { id: 'silver', name: { id: 'Perak', en: 'Silver' }, base: '#C8CACD', material: 'metal' },
    ],
  },
];

export const letterInks: ColorOption[] = [
  { id: 'ink', name: { id: 'Hitam', en: 'Black' }, base: '#2B1B22', material: 'letter' },
  { id: 'berry', name: { id: 'Pink Tua', en: 'Deep pink' }, base: '#A83450', material: 'letter' },
  { id: 'white', name: { id: 'Putih', en: 'White' }, base: '#FFFFFF', material: 'letter' },
];

/** Characters available as letter beads. */
export const letterChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789♥★';

/** Placeholder base price for cord + packaging. */
export const basePrice = 10000;

const byId = new Map(beadTypes.map((b) => [b.id, b]));
export function getBead(id: ShapeId): BeadType {
  const b = byId.get(id);
  if (!b) throw new Error(`Unknown bead ${id}`);
  return b;
}
export function getColor(bead: ShapeId, colorId: string): ColorOption {
  const b = getBead(bead);
  return b.colors.find((c) => c.id === colorId) ?? b.colors[0]!;
}
