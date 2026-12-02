import type { Lang } from './i18n/ui';

// Configuración fija del sitio. Teléfono, fax, LinkedIn y dirección ya no viven
// aquí: se editan en el panel (src/content/settings/<idioma>.json) y se leen con
// getSiteSettings() desde src/lib/settings.ts.
export const site = {
  name: 'Serfruit',
};

// Fondo por defecto de las cabeceras de sección. Es el banner corporativo rojo.
export const DEFAULT_PAGE_BANNER = '/images/hero/portada-hero-fondo-rojo.jpg';

// Banner original de cada sección del sitio serfruit.com. Se aplica por
// groupId y prevalece sobre la imagen del frontmatter (que en algunos casos,
// como I+D+i, es solo un logo y no sirve de fondo).
export const pageBanners: Record<string, string> = {
  empresa: '/images/empresa/pagina-galeria-compania.jpg',
  soluciones: '/images/hero/portada-hero-soluciones.jpg',
  clientes: '/images/hero/portada-hero-clientes.jpg',
  idi: '/images/hero/portada-hero-idi.jpg',
  'post-venta': '/images/hero/portada-hero-post-venta.jpg',
  sectores: '/images/hero/portada-hero-sectores.jpg',
};

// Badges "hazlo seguro / rápido / rentable" compartidos por la portada y Compañía.
export const companyBadgeImages: Record<Lang, string[]> = {
  es: [
    '/images/logos/clientes/marca-hazlo-seguro-espanol.png',
    '/images/logos/clientes/marca-hazlo-rapido-espanol.png',
    '/images/logos/clientes/marca-hazlo-rentable-espanol.png',
  ],
  en: [
    '/images/logos/clientes/marca-hazlo-seguro-ingles.png',
    '/images/logos/clientes/marca-hazlo-rapido-ingles.png',
    '/images/logos/clientes/marca-hazlo-rentable-ingles.png',
  ],
  fr: [
    '/images/logos/clientes/marca-hazlo-seguro-frances.png',
    '/images/logos/clientes/marca-hazlo-rapido-frances.png',
    '/images/logos/clientes/marca-hazlo-rentable-frances.png',
  ],
};

// Nombres tal como aparecen en el párrafo de presencia internacional de cada
// idioma. Se usan para resaltarlos dentro del texto de "Con presencia global".
export const countryNames: Record<Lang, string[]> = {
  es: [
    'Alemania', 'Australia', 'Bélgica', 'Canadá', 'Chile', 'China', 'Corea del Sur',
    'Costa Rica', 'España', 'Estados Unidos', 'Francia', 'Grecia', 'Hungría', 'Italia',
    'Japón', 'Kenia', 'Marruecos', 'México', 'Nueva Zelanda', 'Países Bajos', 'Perú',
    'Polonia', 'Portugal', 'Rumanía', 'Rusia', 'Ucrania', 'Reino Unido',
  ],
  en: [
    'Germany', 'Australia', 'Belgium', 'Canada', 'Chile', 'China', 'South Korea',
    'Costa Rica', 'Spain', 'United States', 'France', 'Greece', 'Hungary', 'Italy',
    'Japan', 'Kenya', 'Morocco', 'Mexico', 'New Zealand', 'Netherlands', 'Peru',
    'Poland', 'Portugal', 'Romania', 'Russia', 'Ukraine', 'United Kingdom',
  ],
  fr: [
    'Allemagne', 'Australie', 'Belgique', 'Canada', 'Chili', 'Chine', 'Corée du Sud',
    'Costa Rica', 'Espagne', 'États-Unis', 'France', 'Grèce', 'Hongrie', 'Italie',
    'Japon', 'Kenya', 'Maroc', 'Mexique', 'Nouvelle-Zélande', 'Pays-Bas', 'Pérou',
    'Pologne', 'Portugal', 'Roumanie', 'Russie', 'Ukraine', 'Royaume-Uni',
  ],
};

// Grupos de contenido del menú principal. Cada id existe en src/i18n/slug-map.ts
// (generado por scripts/clone-serfruit.mjs) y apunta a la ruta de cada idioma.
export const navGroups = [
  'empresa',
  'soluciones',
  'clientes',
  'idi',
  'post-venta',
  'sectores',
  'aweta',
  'noticias',
] as const;

// Submenú "Representadas" del menú principal.
export const representedGroups = ['aweta'] as const;

export const legalGroups = [
  'aviso-legal',
  'politica-de-cookies',
  'politica-de-privacidad',
  'sistema-interno-informacion',
] as const;

export type NavGroup = (typeof navGroups)[number];
