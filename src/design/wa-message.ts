import type { Locale } from '../i18n/ui';
import { designPrice, formatRupiah, summarize, wordOf } from './price';
import type { Design } from './types';

const MAX_CHARS = 1200;

interface Opts {
  locale: Locale;
  /** catalog item title when ordering a ready-made bracelet */
  title?: string;
  /** link back to the design on the site */
  link?: string;
}

/** WhatsApp message for the seller. Collapses the bead list if it gets too long for a wa.me URL. */
export function waMessage(d: Design, { locale, title, link }: Opts) {
  const id = locale === 'id';
  const lines: string[] = [];
  lines.push(id ? 'Halo Loopa! Saya mau pesan gelang ini:' : 'Hi Loopa! I would like to order this bracelet:');
  if (title) lines.push(`• ${title}`);
  lines.push('');
  const items = summarize(d, locale);
  const itemLines = items.map((l) => `${l.count}× ${l.label}`);
  const word = wordOf(d);
  const footer: string[] = [];
  if (word) footer.push(`${id ? 'Nama/kata' : 'Name/word'}: ${word}`);
  footer.push(`${id ? 'Lingkar pergelangan' : 'Wrist size'}: ${d.wrist} cm`);
  footer.push(`${id ? 'Total' : 'Total'}: ${formatRupiah(designPrice(d), locale)}`);
  if (link) footer.push('', `${id ? 'Desain' : 'Design'}: ${link}`);

  let body = [...lines, ...itemLines, '', ...footer].join('\n');
  if (body.length > MAX_CHARS) {
    const total = d.beads.length;
    body = [...lines, `${total} ${id ? 'manik (detail di link desain)' : 'beads (details in the design link)'}`, '', ...footer].join('\n');
  }
  return body;
}
