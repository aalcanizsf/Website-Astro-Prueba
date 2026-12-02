import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Todas las colecciones se guardan como src/content/<coleccion>/<idioma>/<slug>.<ext>
// y conservan un `groupId` común entre traducciones para el selector de idioma.

const shared = {
  title: z.string(),
  description: z.string(),
  groupId: z.string().optional(),
  image: z.string().optional(),
};

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    ...shared,
    /** Copia de nav.* en ui.ts; solo se muestra en el listado del CMS. */
    navLabel: z.string().optional(),
  }),
});

const clientCarousel = {
  featuredClients: z.array(z.string()).default([]),
  clientsTitle: z.string().optional(),
};

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    ...shared,
    ...clientCarousel,
    category: z.string().optional(),
  }),
});

const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: z.object({
    ...shared,
    date: z.coerce.date(),
  }),
});

const sectors = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/sectors' }),
  schema: z.object({
    ...shared,
    ...clientCarousel,
    groupId: z.string(),
    /** Miniatura de la rejilla de sectores; `image` es la cabecera de la ficha. */
    cardImage: z.string(),
    sectorGroup: z.string(),
    order: z.number(),
  }),
});

const clients = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/clients' }),
  schema: z.object({
    /** Identificador estable para reutilizar el dato desde otra plantilla. */
    key: z.string(),
    name: z.string(),
    logo: z.string(),
    href: z.string().optional(),
    order: z.number().default(0),
    showOnClientsPage: z.boolean().default(true),
    showInCarousel: z.boolean().default(true),
  }),
});

const homeCard = z.object({
  title: z.string(),
  text: z.string().optional(),
  image: z.string().optional(),
  /** Grupo de contenido del sitio original al que enlaza esta tarjeta. */
  hrefGroup: z.string().optional(),
  href: z.string().optional(),
});

const homeSlide = z.object({
  image: z.string(),
  alt: z.string(),
  title: z.string(),
  text: z.string().optional(),
  hrefGroup: z.string().optional(),
});

const home = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/home' }),
  schema: z.object({
    metaTitle: z.string(),
    metaDescription: z.string(),
    heroSlides: z.array(homeSlide).min(1),
    hero: z.object({
      image: z.string(),
      alt: z.string(),
      subtitle: z.string().optional(),
      hrefGroup: z.string(),
      invert: z.boolean().optional(),
    }),
    columnsTitle: z.string().optional(),
    columns: z.array(homeCard),
    commitmentsTitle: z.string(),
    commitmentsText: z.string().optional(),
    commitments: z.array(homeCard),
    valuesTitle: z.string(),
    valuesText: z.string().optional(),
    values: z.array(homeCard),
    clientsTitle: z.string(),
    ctaTitle: z.string(),
    ctaText: z.string(),
  }),
});

// Datos de contacto editables en Ajustes del sitio. Son iguales en los tres
// idiomas, pero se guardan por locale para respetar la estructura del CMS.
const settings = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/settings' }),
  schema: z.object({
    phone: z.string(),
    fax: z.string(),
    linkedin: z.string().optional(),
    address: z.array(z.string()).min(1),
  }),
});

export const collections = { pages, projects, sectors, news, home, clients, settings };
