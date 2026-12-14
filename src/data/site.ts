// Site-wide settings. Fill in the real WhatsApp number (country code, digits only, e.g. 62812...).
// While it is empty, WhatsApp links open the share screen so the visitor can pick a chat.
export const site = {
  whatsapp: '',
  instagram: 'loopa.ofc',
  /** shown next to prices until real prices are set */
  pricesArePlaceholders: false,
};

export function waLink(text: string) {
  const number = site.whatsapp.replace(/\D/g, '');
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
