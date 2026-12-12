import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

/** Dev-only check pages (style tile, bead gallery, fidelity, poster capture). Never built for production. */
const devPages = {
  name: 'loopa-dev-pages',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command !== 'dev') return;
      for (const name of ['style-tile', 'beads', 'fidelity', 'poster', 'thumb']) {
        injectRoute({ pattern: `/dev/${name}`, entrypoint: `./src/dev-pages/${name}.astro` });
      }
    },
  },
};

export default defineConfig({
  site: 'https://loopa.pages.dev',
  integrations: [preact(), devPages],
  i18n: {
    locales: ['id', 'en'],
    defaultLocale: 'id',
    routing: { prefixDefaultLocale: false },
  },
});
