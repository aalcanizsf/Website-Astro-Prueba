import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';

export type SiteSettings = CollectionEntry<'settings'>['data'];

/**
 * Datos de contacto que se editan en Ajustes del sitio (uno por idioma).
 * La ausencia del archivo es un error de contenido: avisamos en la build
 * en lugar de publicar una web con teléfono o dirección vacíos.
 */
export async function getSiteSettings(lang: Lang): Promise<SiteSettings> {
  const entry = (await getCollection('settings')).find(({ id }) => id === lang);
  if (!entry) throw new Error(`Falta src/content/settings/${lang}.json`);
  return entry.data;
}
