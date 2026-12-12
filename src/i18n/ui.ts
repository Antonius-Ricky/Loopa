export const locales = ['id', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'id';

export const languageNames: Record<Locale, string> = { id: 'Bahasa Indonesia', en: 'English' };

/** Localized paths. Indonesian has no prefix; English lives under /en/. */
export const routes = {
  home: { id: '/', en: '/en/' },
  about: { id: '/tentang', en: '/en/about' },
  catalog: { id: '/katalog', en: '/en/catalog' },
  customize: { id: '/kustom', en: '/en/customize' },
  contact: { id: '/kontak', en: '/en/contact' },
} satisfies Record<string, Record<Locale, string>>;
export type RouteKey = keyof typeof routes;

export function localeFromUrl(url: URL): Locale {
  return url.pathname === '/en' || url.pathname.startsWith('/en/') ? 'en' : 'id';
}

const id = {
  'site.title': 'Loopa · Gelang Daur Ulang',
  'site.description':
    'Gelang handmade dari manik kertas bekas yang digulung tangan dan dilapisi resin. Pilih dari katalog atau rancang gelangmu sendiri.',
  'nav.home': 'Beranda',
  'nav.about': 'Tentang',
  'nav.catalog': 'Katalog',
  'nav.customize': 'Kustom',
  'nav.contact': 'Kontak',
  'nav.menu': 'Menu',
  'nav.skip': 'Langsung ke isi',
  'nav.cta': 'Buat gelangmu',
  'nav.lang': 'English',

  'hero.note': 'manik dari kertas bekas, digulung satu-satu',
  'hero.title.a': 'Gelang',
  'hero.tagline': 'Daur Ulang',
  'hero.lead':
    'Setiap manik Loopa dibuat dari kemasan kertas bekas yang digulung tangan lalu dilapisi resin bening. Hasilnya keras, tahan air, dan mengilap seperti batu.',
  'hero.cta.customize': 'Rancang gelangmu',
  'hero.cta.catalog': 'Lihat katalog',
  'hero.edit': 'Ubah gelang ini',
  'hero.poster.alt': 'Ubah gelang ini: gelang Loopa {name} yang melayang di atas kartu kemasan',
  'hero.pick': 'Pilih gelang',

  'design.pink': 'Pink',
  'design.yellow': 'Kuning',
  'design.black': 'Hitam Bunga',
  'design.green': 'Hijau Zaitun',

  'footer.made': 'Dibuat tangan dari kertas bekas.',
  'footer.follow': 'Ikuti kami',
  'footer.demo': 'Situs demo. Pemesanan lewat WhatsApp.',
};

type Dict = Record<keyof typeof id, string>;

const en: Dict = {
  'site.title': 'Loopa · Recycled Paper Bracelets',
  'site.description':
    'Handmade bracelets with beads hand-rolled from used paper and sealed in resin. Pick one from the catalog or design your own.',
  'nav.home': 'Home',
  'nav.about': 'About',
  'nav.catalog': 'Catalog',
  'nav.customize': 'Customize',
  'nav.contact': 'Contact',
  'nav.menu': 'Menu',
  'nav.skip': 'Skip to content',
  'nav.cta': 'Make yours',
  'nav.lang': 'Bahasa Indonesia',

  'hero.note': 'beads from used paper, rolled one by one',
  'hero.title.a': 'Bracelets',
  'hero.tagline': 'from paper',
  'hero.lead':
    'Every Loopa bead starts as used paper packaging, rolled by hand and sealed in clear resin. The result is hard, water-resistant and glossy like stone.',
  'hero.cta.customize': 'Design your bracelet',
  'hero.cta.catalog': 'See the catalog',
  'hero.edit': 'Edit this bracelet',
  'hero.poster.alt': 'Edit this bracelet: the Loopa {name} bracelet floating above its packaging card',
  'hero.pick': 'Pick a bracelet',

  'design.pink': 'Pink',
  'design.yellow': 'Yellow',
  'design.black': 'Black Flower',
  'design.green': 'Olive Green',

  'footer.made': 'Handmade from used paper.',
  'footer.follow': 'Follow us',
  'footer.demo': 'Demo site. Orders via WhatsApp.',
};

export const ui: Record<Locale, Dict> = { id, en };
export type UiKey = keyof typeof id;

export function useT(locale: Locale) {
  return (key: UiKey, vars?: Record<string, string>) => {
    let s = ui[locale][key] ?? ui.id[key];
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  };
}

export function path(key: RouteKey, locale: Locale) {
  return routes[key][locale];
}
