import { defaultLang, languages, ui, type Lang, type UIKey } from './ui';
import { localizedRoute, slugMap } from './slug-map';

export function isLang(value: string | undefined): value is Lang {
  return value !== undefined && value in languages;
}

/** Devuelve una función t('clave') para el idioma dado. */
export function useTranslations(lang: Lang) {
  return (key: UIKey): string => ui[lang][key] ?? ui[defaultLang][key];
}

/** Construye una ruta interna con idioma: localePath('en', 'news') -> /en/news/ */
export function localePath(lang: Lang, path = ''): string {
  const clean = path.replace(/^\/+|\/+$/g, '');
  return clean ? `/${lang}/${clean}/` : `/${lang}/`;
}

/** Ruta de un grupo de contenido del sitio original en el idioma dado. */
export function navPath(lang: Lang, groupId: string, fallback = ''): string {
  if (groupId === 'noticias') return localePath(lang, 'news');
  if (groupId === 'contacto') return localePath(lang, 'contact');
  // El sistema interno de información no está en el slug-map generado; usamos el mismo slug.
  if (groupId === 'sistema-interno-informacion') return localePath(lang, groupId);
  return localizedRoute(lang, groupId, fallback || localePath(lang));
}

// Ruta → grupo de contenido, en los tres idiomas. Generado por el script de migración.
const reverseSlugMap: Record<string, string> = {};
for (const routes of Object.values(slugMap)) {
  for (const [groupId, route] of Object.entries(routes)) {
    const clean = route.replace(/^\/+|\/+$/g, '');
    // swapLocale trabaja con la ruta sin el prefijo de idioma (p. ej. "empresa"
    // o "project/naranja"), así que indexamos esa forma y también la completa.
    reverseSlugMap[clean.split('/').slice(1).join('/')] = groupId;
    reverseSlugMap[clean] = groupId;
  }
}

/**
 * Misma página en otro idioma. Respeta los slugs traducidos del original:
 * swapLocale('/es/project/naranja/', 'en') -> /en/project/orange/
 */
export function swapLocale(pathname: string, target: Lang): string {
  const parts = pathname.split('/').filter(Boolean);
  if (!isLang(parts[0])) return localePath(target);
  const base = parts.slice(1).filter(Boolean).join('/');
  if (!base) return localePath(target);
  const groupId = reverseSlugMap[base];
  if (groupId && slugMap[target][groupId]) return localizedRoute(target, groupId);
  return `/${target}/${base}/`;
}

/** Fecha legible en el idioma de la página (en UTC para evitar desfases de un día). */
export function formatDate(date: Date, lang: Lang): string {
  return date.toLocaleDateString(languages[lang].locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
