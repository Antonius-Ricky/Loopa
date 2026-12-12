// Ready-made bracelets. Each one is linked to its 3D design (presets.ts), so it can be
// opened in the customizer. Prices are computed from the beads (placeholder prices).
import type { ImageMetadata } from 'astro';
import { presets, type PresetId } from './presets';
import type { L10n } from './beads';
import pinkCard from '../assets/photos/crops/pink-card.png';
import pinkTop from '../assets/photos/crops/pink-top.png';
import yellowCard from '../assets/photos/crops/yellow-card.png';
import yellowTop from '../assets/photos/crops/yellow-top.png';
import blackFlower from '../assets/photos/crops/black-flower.png';
import greenOlive from '../assets/photos/crops/green-olive.png';
import pinkPoster from '../assets/posters/pink.png';
import yellowPoster from '../assets/posters/yellow.png';
import blackPoster from '../assets/posters/black.png';
import greenPoster from '../assets/posters/green.png';

export type Style = 'charm' | 'crystal' | 'plain';

export interface CatalogItem {
  id: PresetId;
  slug: L10n;
  title: L10n;
  blurb: L10n;
  description: L10n;
  photos: { src: ImageMetadata; alt: L10n }[];
  poster: ImageMetadata;
  colors: ('pink' | 'yellow' | 'black' | 'green')[];
  styles: Style[];
  available: boolean;
  tag?: L10n;
}

export const catalog: CatalogItem[] = [
  {
    id: 'pink',
    slug: { id: 'pink-hati-bening', en: 'pink-clear-hearts' },
    title: { id: 'Pink Hati Bening', en: 'Pink Clear Hearts' },
    blurb: { id: 'Barel pink, kristal dan hati bening.', en: 'Pink barrels, crystals and clear hearts.' },
    description: {
      id: 'Manik barel pink yang digulung dari kertas bekas, diselingi kristal faset dan tiga hati bening berwarna peach. Satu manik kubus pink muda jadi aksen kecil di bagian bawah.',
      en: 'Pink barrel beads rolled from used paper, mixed with faceted crystals and three clear peach hearts. One light-pink cube adds a small accent at the bottom.',
    },
    photos: [
      { src: pinkCard, alt: { id: 'Gelang pink dalam kemasan Loopa.', en: 'Pink bracelet in its Loopa packaging.' } },
      { src: pinkTop, alt: { id: 'Gelang pink dilihat dari atas.', en: 'Pink bracelet seen from above.' } },
    ],
    poster: pinkPoster,
    colors: ['pink'],
    styles: ['charm', 'crystal'],
    available: true,
  },
  {
    id: 'yellow',
    slug: { id: 'kuning-marmer', en: 'yellow-marble' },
    title: { id: 'Kuning Marmer', en: 'Yellow Marble' },
    blurb: { id: 'Barel kuning-krem, bunga bening, hati besar.', en: 'Yellow-cream barrels, clear flowers, a big heart.' },
    description: {
      id: 'Setiap manik punya motif kuning dan krem yang berbeda karena digulung dari kertas yang berbeda. Dihiasi bunga kecil bening, kristal, dan satu hati besar kuning lemon.',
      en: 'Every bead has its own yellow-and-cream pattern because each one is rolled from different paper. Finished with small clear flowers, crystals and one big lemon-yellow heart.',
    },
    photos: [
      { src: yellowCard, alt: { id: 'Gelang kuning dalam kemasan Loopa.', en: 'Yellow bracelet in its Loopa packaging.' } },
      { src: yellowTop, alt: { id: 'Gelang kuning dilihat dari atas.', en: 'Yellow bracelet seen from above.' } },
    ],
    poster: yellowPoster,
    colors: ['yellow'],
    styles: ['charm', 'crystal'],
    available: true,
    tag: { id: 'favorit', en: 'favourite' },
  },
  {
    id: 'black',
    slug: { id: 'hitam-bunga', en: 'black-flower' },
    title: { id: 'Hitam Bunga', en: 'Black Flower' },
    blurb: { id: 'Manik hitam, bunga oranye dan ungu.', en: 'Black beads, orange and purple flowers.' },
    description: {
      id: 'Manik hitam mengilap dengan dua bunga (oranye dan ungu), satu daun hijau bening, dan kristal faset. Tampilan berani tapi tetap manis.',
      en: 'Glossy black beads with two flowers (orange and purple), a clear green leaf and faceted crystals. Bold, but still sweet.',
    },
    photos: [{ src: blackFlower, alt: { id: 'Gelang hitam dengan bunga oranye dan ungu.', en: 'Black bracelet with orange and purple flowers.' } }],
    poster: blackPoster,
    colors: ['black'],
    styles: ['charm', 'crystal'],
    available: true,
  },
  {
    id: 'green',
    slug: { id: 'hijau-zaitun', en: 'olive-green' },
    title: { id: 'Hijau Zaitun', en: 'Olive Green' },
    blurb: { id: 'Barel panjang hijau dan manik bulat hitam.', en: 'Long olive barrels and round black beads.' },
    description: {
      id: 'Barel panjang hijau zaitun berselang-seling dengan manik bulat hitam. Simpel dan cocok dipakai sehari-hari.',
      en: 'Long olive-green barrels alternating with round black beads. Simple and easy to wear every day.',
    },
    photos: [{ src: greenOlive, alt: { id: 'Gelang hijau zaitun dengan manik hitam.', en: 'Olive-green bracelet with black beads.' } }],
    poster: greenPoster,
    colors: ['green', 'black'],
    styles: ['plain', 'crystal'],
    available: true,
  },
];

export const designOf = (item: CatalogItem) => presets[item.id];
