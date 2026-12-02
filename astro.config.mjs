import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defaultLang, languages } from './src/i18n/ui.ts';

const locales = Object.keys(languages);

// https://astro.build/config
export default defineConfig({
  // URL pública del sitio. Se usa para canonical, hreflang y sitemap.
  site: process.env.SITE_URL ?? 'https://www.serfruit.com',
  trailingSlash: 'always',
  // La raíz del sitio lleva al idioma por defecto.
  redirects: { '/': `/${defaultLang}/` },
  i18n: {
    defaultLocale: defaultLang,
    locales,
    routing: { prefixDefaultLocale: true },
  },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: defaultLang,
        locales: Object.fromEntries(
          Object.entries(languages).map(([code, { locale }]) => [code, locale]),
        ),
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
