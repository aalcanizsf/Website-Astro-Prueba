/**
 * Clon de contenido de https://www.serfruit.com/
 *
 * Fuentes:
 *  - Sitemaps de Yoast (page / project / post): agrupan las URL por familia hreflang.
 *  - HTML renderizado: se extrae el contenido real de .entry-content (Divi).
 *
 * Genera:
 *  - src/content/pages/<lang>/<slug>.md
 *  - src/content/projects/<lang>/<slug>.md
 *  - src/content/news/<lang>/<slug>.md
 *  - src/i18n/slug-map.ts
 *  - public/images/<carpeta>/*  (imágenes organizadas por función)
 *
 * Los clientes ya se editan en src/content/clients/*.json desde el CMS, así que
 * este script no los regenera. Tampoco debe ejecutarse tras empezar a editar.
 *
 * Uso: npm run clone:serfruit
 */
import { mkdir, rm, writeFile, stat } from 'node:fs/promises';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import TurndownService from 'turndown';

const ORIGIN = 'https://www.serfruit.com';
const ROOT = process.cwd();
const SITEMAPS = ['page-sitemap.xml', 'project-sitemap.xml', 'post-sitemap.xml'];
const LANGS = ['es', 'en', 'fr'];
const HREFLANG = { 'es-ES': 'es', 'en-US': 'en', 'fr-FR': 'fr' };

// Páginas que ya tienen ruta propia en la arquitectura Astro actual.
const SKIP_PAGES = new Set(['home', 'noticias', 'contacto']);

const EXTRA_IMAGES = [
  'wp-content/uploads/2026/03/logo-serfruit-ss2-2026.png',
  'wp-content/uploads/2026/03/serfruit-logo-mas-30-anyos2-600x137-1.png',
  'wp-content/uploads/2021/10/serfruit-logo-mas-30-anyos2.png',
  'wp-content/uploads/2026/03/Serfruit_35-anos-eng-blanco.png',
  'wp-content/uploads/2026/03/Serfruit_35-anos-fra-blanco.png',
  'wp-content/uploads/2015/07/mundo.jpg',
  'wp-content/uploads/2015/07/imagen-provisioanal-1.jpg',
  'wp-content/uploads/2015/07/simiente-2.jpg',
  'wp-content/uploads/2015/07/iconito.png',
  'wp-content/uploads/2015/10/serfruit-ruedas-aa1.jpg',
  'wp-content/uploads/2015/10/serfruit-grafica-aa1.jpg',
  'wp-content/uploads/2015/10/serfruit-puzle-aa1.jpg',
  'wp-content/uploads/2015/10/serfruit-telefonos-aa1.jpg',
  'wp-content/uploads/2015/10/serfruit-teclas-aa1.jpg',
  'wp-content/uploads/2015/10/serfruit-manos-aa1.jpg',
  'wp-content/uploads/2015/07/serfruit-list.png',
  'wp-content/uploads/2015/07/banner-compania-2.jpg',
  'wp-content/uploads/2015/07/serfruit-foto-de-empresa.jpg',
  'wp-content/uploads/2015/07/serfruit-foto-de-empresa-nave.jpg',
  'wp-content/uploads/2015/07/1.jpg',
  'wp-content/uploads/2015/07/2.jpg',
  'wp-content/uploads/2015/07/serfruit-banner-compania-taller-1.jpg',
  'wp-content/uploads/2026/03/Mapamunid-Serfruit-2026.png',
  'wp-content/uploads/2026/03/grafica-2026.png',
  'wp-content/uploads/2018/01/AWETA-LOGO-WOT-Pantone199-250-1.png',
  'wp-content/uploads/2015/07/logo-kuka.jpg',
  'wp-content/uploads/2015/07/logo-tecnova.jpg',
  'wp-content/uploads/2015/07/logo-ulma.jpg',
  'wp-content/uploads/2015/07/serfruit-hazlo-seguro-trn.png',
  'wp-content/uploads/2015/07/serfruit-hazlo-rapido-trn.png',
  'wp-content/uploads/2015/07/serfruit-hazlo-rentable-trn.png',
  'wp-content/uploads/2015/07/serfruit-clientes-03.jpg',
  'wp-content/uploads/2015/07/imagen-video-3.jpg',
  'wp-content/plugins/sitepress-multilingual-cms/res/flags/es.png',
  'wp-content/plugins/sitepress-multilingual-cms/res/flags/en.png',
  'wp-content/plugins/sitepress-multilingual-cms/res/flags/fr.png',
];

const td = new TurndownService({
  headingStyle: 'atx',
  bulletListMarker: '-',
  codeBlockStyle: 'fenced',
  emDelimiter: '*',
});
td.keep(['figure', 'figcaption']);
td.addRule('stripEmptyLinks', {
  filter: (node) => node.nodeName === 'A' && !node.getAttribute('href'),
  replacement: (content) => content,
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url, tries = 3) {
  let lastError;
  for (let i = 0; i < tries; i++) {
    try {
      const response = await fetch(url, {
        headers: { 'user-agent': 'SerfruitAstroClone/1.0 (+local migration)' },
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      lastError = error;
      await sleep(300 * (i + 1));
    }
  }
  throw new Error(`${url}: ${lastError?.message}`);
}

function decodeEntities(value = '') {
  return value
    .replace(/&#0*39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

// Algunas cadenas del sitio original llegan con doble codificación UTF-8
// (p. ej. "lÃ­deres"). Reparamos solo las secuencias conocidas, sin tocar el
// texto ya codificado correctamente.
function repairMojibake(value = '') {
  return value
    .replace(/\u00e2\u20ac\u0153/g, '\u201c')
    .replace(/\u00e2\u20ac\u009d/g, '\u201d')
    .replace(/\u00e2\u20ac\u2013/g, '\u2013')
    .replace(/\u00e2\u20ac\u2122/g, '\u2019')
    .replace(/\u00c3\u201c/g, '\u00d3')
    .replace(/\u00c3\u0161/g, '\u00da')
    .replace(/\u00e2\u2020\u0090/g, '\u2190')
    .replace(/\u00e2\u2020\u0092/g, '\u2192')
    .replace(/\u00c2\u00ab/g, '\u00ab')
    .replace(/\u00c2\u00bb/g, '\u00bb')
    .replace(/\u00c2\u00a0/g, ' ')
    .replace(/\u00c3\u00a1/g, '\u00e1')
    .replace(/\u00c3\u00a9/g, '\u00e9')
    .replace(/\u00c3\u00ad/g, '\u00ed')
    .replace(/\u00c3\u00b3/g, '\u00f3')
    .replace(/\u00c3\u00ba/g, '\u00fa')
    .replace(/\u00c3\u00b1/g, '\u00f1')
    .replace(/\u00c3\u00a8/g, '\u00e8')
    .replace(/\u00c3\u00a7/g, '\u00e7')
    .replace(/\u00c3\u008d/g, '\u00cd')
    .replace(/\u00c3\u0093/g, '\u00d3')
    .replace(/\u00c3\u009a/g, '\u00da');
}

function slugFromUrl(url) {
  const clean = url.split('?')[0].replace(/\/+$/, '');
  const parts = clean.split('/').filter(Boolean);
  if (clean === ORIGIN) return 'home';
  return parts[parts.length - 1] || 'home';
}

function routeFor(kind, slug, lang) {
  if (kind === 'home') return `/${lang}/`;
  if (kind === 'news') return `/${lang}/news/${slug}/`;
  if (kind === 'contact') return `/${lang}/contact/`;
  if (kind === 'project') return `/${lang}/project/${slug}/`;
  return `/${lang}/${slug}/`;
}

function normalizeImageUrl(value) {
  if (!value) return null;
  const clean = value.split('?')[0].split('#')[0].replace(/^http:\/\//, 'https://');
  if (!clean.includes('serfruit.com/wp-content')) return null;
  // Descarta tamaños intermedios: nos quedamos con la imagen base.
  return clean;
}

function localImageName(url) {
  const filename = decodeURIComponent(path.basename(new URL(url).pathname))
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return filename || `image-${Buffer.from(url).toString('base64url').slice(0, 10)}.jpg`;
}

// Las imágenes se organizan por función en subcarpetas de public/images.
// Se deduce la carpeta a partir del árbol ya descargado; las imágenes nuevas
// que no se puedan clasificar se guardan en `varias/`.
const IMAGE_FOLDERS = new Map();
{
  const base = path.join(ROOT, 'public', 'images');
  for (const entry of readdirSync(base, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    for (const file of readdirSync(path.join(base, entry.name))) {
      IMAGE_FOLDERS.set(file, entry.name);
    }
  }
}

function imageSubfolder(url) {
  return IMAGE_FOLDERS.get(localImageName(url)) || 'varias';
}

function localImagePath(url) {
  return `/images/${imageSubfolder(url)}/${localImageName(url)}`;
}

async function main() {
  const imageUrls = new Set(EXTRA_IMAGES.map((p) => `${ORIGIN}/${p}`));
  const migrations = { pages: [], projects: [], news: [] };
  const slugMap = {};
  const restDates = new Map();

  // Las colecciones se regeneran por completo para no dejar contenido de ejemplo.
  for (const collection of ['pages', 'projects', 'news']) {
    await rm(path.join(ROOT, 'src', 'content', collection), { recursive: true, force: true });
  }

  // 1. Fechas de publicación desde la API REST (más fiables que <lastmod>).
  for (const lang of LANGS) {
    for (const [, endpoint] of [['news', 'posts'], ['project', 'project']]) {
      try {
        const suffix = lang === 'es' ? '' : `?lang=${lang}`;
        const separator = suffix ? '&' : '?';
        const url = `${ORIGIN}/wp-json/wp/v2/${endpoint}${suffix}${separator}per_page=100&_fields=link,date,slug`;
        const entries = JSON.parse(await fetchText(url));
        for (const entry of entries) restDates.set(entry.link.replace(/\?.*$/, ''), entry.date);
      } catch (error) {
        console.warn(`  ! No se pudieron obtener fechas REST (${endpoint}/${lang}): ${error.message}`);
      }
    }
  }

  // 2. Sitemaps → grupos de traducción. Se agrupa por familia hreflang.
  const parsed = [];
  for (const sitemapFile of SITEMAPS) {
    const xml = await fetchText(`${ORIGIN}/${sitemapFile}`);
    const kind = sitemapFile.startsWith('page') ? 'page' : sitemapFile.startsWith('project') ? 'project' : 'news';
    const blocks = [...xml.matchAll(/<url>[\s\S]*?<\/url>/g)].map((m) => m[0]);
    const groups = new Map();
    for (const block of blocks) {
      const loc = (block.match(/<loc>([^<]+)<\/loc>/) || [])[1];
      if (!loc) continue;
      const alternates = [...block.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)];
      const urls = {};
      for (const [, hreflang, href] of alternates) {
        const lang = HREFLANG[hreflang];
        if (lang) urls[lang] = decodeEntities(href);
      }
      const groupId = slugFromUrl(urls.es || loc);
      if (!groupId || groupId === 'project') continue; // archivo /project/, no una ficha

      if (!groups.has(groupId)) {
        const slugs = {};
        for (const lang of LANGS) if (urls[lang]) slugs[lang] = slugFromUrl(urls[lang]);
        groups.set(groupId, { groupId, kind, urls, slugs, images: new Set(), lastmod: '' });
      }
      const group = groups.get(groupId);
      Object.assign(group.urls, urls);
      Object.assign(group.slugs, group.slugs || {});
      for (const lang of LANGS) if (urls[lang]) group.slugs[lang] = slugFromUrl(urls[lang]);
      for (const match of block.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) {
        const img = normalizeImageUrl(decodeEntities(match[1]));
        if (img) {
          group.images.add(img);
          imageUrls.add(img);
        }
      }
      const lastmod = (block.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1];
      if (lastmod && lastmod > group.lastmod) group.lastmod = lastmod;
    }
    console.log(`\n[${kind}] ${groups.size} grupos de contenido`);
    parsed.push({ kind, groups: [...groups.values()] });
  }

  // Índice slug → grupo en cualquier idioma, para reescribir enlaces internos.
  const slugToGroup = new Map();
  for (const { kind, groups } of parsed) {
    for (const group of groups) {
      const value = { kind, groupId: group.groupId, slugs: group.slugs };
      slugToGroup.set(group.groupId, value);
      for (const slug of Object.values(group.slugs)) slugToGroup.set(slug, value);
    }
  }

  // 3. Descarga HTML, conversión a Markdown y escritura de las colecciones.
  for (const { kind, groups } of parsed) {
    const collection = kind === 'page' ? 'pages' : kind === 'project' ? 'projects' : 'news';
    for (const group of groups) {
      if (kind === 'page' && SKIP_PAGES.has(group.groupId)) continue;

      const translations = {};
      for (const lang of LANGS) {
        const url = group.urls[lang];
        if (!url || !url.includes('serfruit.com')) continue;
        const slug = group.slugs[lang] || slugFromUrl(url);

        const html = await fetchText(url);
        const $ = cheerio.load(html);
        const main = $('.entry-content').first().clone();
        main.find('nav, script, style, noscript, .ubermenu, [class*="ubermenu"], .et_pb_divider, .et_pb_slider, .et_pb_slide, .et_pb_code:has(nav)').remove();
        main.find('*').contents().filter((_, node) => node.type === 'comment').remove();

        const title = repairMojibake(decodeEntities($('meta[property="og:title"]').attr('content') || $('title').text() || slug));
        const description = repairMojibake(decodeEntities($('meta[name="description"]').attr('content') || ''));
        const ogImage = normalizeImageUrl($('meta[property="og:image"]').attr('content'));

        const imgs = [];
        main.find('img').each((_, el) => {
          const candidates = [
            el.attribs.src,
            el.attribs['data-src'],
            el.attribs['data-orig-file'],
            el.attribs['data-large-file'],
          ].map(normalizeImageUrl).filter(Boolean);
          const src = candidates[0];
          if (!src) return;
          imageUrls.add(src);
          imgs.push(src);
          const local = localImagePath(src);
          if (!el.attribs.alt || el.attribs.alt === '!') {
            el.attribs.alt = el.attribs.title || path.basename(local, path.extname(local));
          }
          el.attribs.src = local;
          delete el.attribs['data-src'];
          delete el.attribs['srcset'];
          delete el.attribs['data-srcset'];
          delete el.attribs.sizes;
          const anchor = $(el).closest('a');
          if (anchor.length && anchor.attr('href') === src) anchor.attr('href', local);
        });

        // Enlaces internos → rutas Astro de este mismo idioma.
        main.find('a[href]').each((_, el) => {
          const href = el.attribs.href;
          if (!href || !href.includes('serfruit.com')) return;
          const targetSlug = slugFromUrl(href);
          let target = slugToGroup.get(targetSlug);
          if (targetSlug === 'noticias') target = { kind: 'news', groupId: 'noticias', slugs: { es: 'news', en: 'news', fr: 'news' } };
          if (targetSlug === 'contacto') target = { kind: 'page', groupId: 'contacto', slugs: { es: 'contact', en: 'contact', fr: 'contact' } };
          el.attribs.href = !target
            ? localePathFor(lang)
            : target.groupId === 'home'
              ? localePathFor(lang)
              : routeFor(target.kind, target.slugs[lang] || target.groupId, lang);
        });

        let body = td.turndown(main.html()).trim();
        body = body
          .replace(/^Menu\s*/i, '')
          .replace(/\[\s*\]\([^)]*\)/g, '')
          .replace(/!\[([^\]]*)\]\((https?:\/\/(?:www\.)?serfruit\.com\/wp-content\/[^)]+)\)/g,
            (_, alt, url) => `![${alt || ''}](${localImagePath(url)})`)
          .replace(/\[!\]\((https?:\/\/(?:www\.)?serfruit\.com\/wp-content\/[^)]+)\)/g,
            (_, url) => `![](${localImagePath(url)})`)
          .replace(/\]\(\/(es|en|fr)\/home\/\)/g, (_match, code) => `](/${code}/)`)
          // Los enlaces de logos de I+D+i llegan partidos en tres líneas;
          // sin esto se renderiza "[" y "](url)" como texto junto a la foto.
          .replace(/\[\s*\n\s*(!\[[^\]]*\]\([^)]+\))\s*\n\s*\]\(([^)]+)\)/g, '[$1]($2)')
          .replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+\.(?:jpg|jpeg|png|gif|webp))\)/gi,
            (_, alt, url) => (IMAGE_FOLDERS.has(localImageName(url)) ? `![${alt}](${localImagePath(url)})` : `![${alt}](${url})`))
          .replace(/^!+\s*$/gmu, '')
          .replace(/^[\p{Co}\p{Cf}\s]+$/gmu, '')
          .replace(/\n{3,}/g, '\n\n')
          .replace(/^[\s>|]+$/gm, '')
          .trim();
        body = repairMojibake(body);
        // La web original muestra una foto de vídeo encima del logo de Aweta.
        // Nos quedamos solo con el logo representado.
        if (group.groupId === 'aweta') {
          body = body.replace(/^!\[imagen-video-3\]\([^\n]+\)\n+/gm, '');
        }
        if (body.length < 30 && description) body = description;
        if (ogImage) imageUrls.add(ogImage);

        const published = restDates.get(url.replace(/\?.*$/, '')) || group.lastmod || new Date().toISOString();
        const date = published.slice(0, 10);
        const image = group.groupId === 'aweta' ? null : ogImage || imgs[0] || [...group.images][0];
        const frontmatter = [
          '---',
          `title: ${JSON.stringify(title)}`,
          `description: ${JSON.stringify(description || title)}`,
          `groupId: ${JSON.stringify(group.groupId)}`,
          image ? `image: ${JSON.stringify(localImagePath(image))}` : null,
          kind === 'news' ? `date: ${JSON.stringify(date)}` : null,
          '---',
          '',
          body,
          '',
        ].filter((line) => line !== null).join('\n');

        const dir = path.join(ROOT, 'src', 'content', collection, lang);
        await mkdir(dir, { recursive: true });
        await writeFile(path.join(dir, `${slug}.md`), frontmatter, 'utf8');
        translations[lang] = date;
      }

      slugMap[group.groupId] = {
        kind: collection === 'pages' ? 'page' : collection === 'projects' ? 'project' : 'news',
        slugs: group.slugs,
      };
      migrations[collection].push({ groupId: group.groupId, slugs: group.slugs, translations });
      process.stdout.write('.');
    }
  }

  function localePathFor(lang) {
    return `/${lang}/`;
  }

  // 3. Mapa de slugs para el selector de idioma y los enlaces internos.
  const mapLines = LANGS.map((lang) => {
    const entries = Object.entries(slugMap)
      .filter(([, value]) => value.slugs[lang])
      .map(([groupId, value]) => `    '${groupId}': ${JSON.stringify(routeFor(value.kind, value.slugs[lang], lang))},`)
      .join('\n');
    return `  ${lang}: {\n${entries}\n  },`;
  }).join('\n');
  await mkdir(path.join(ROOT, 'src', 'i18n'), { recursive: true });
  await writeFile(
    path.join(ROOT, 'src', 'i18n', 'slug-map.ts'),
    `// Generado por scripts/clone-serfruit.mjs. No editar a mano.\n` +
      `import type { Lang } from './ui';\n\n` +
      `export const slugMap: Record<Lang, Record<string, string>> = {\n${mapLines}\n};\n\n` +
      `/** Ruta equivalente en otro idioma para un grupo de contenido. */\n` +
      `export function localizedRoute(lang: Lang, groupId: string, fallback = ''): string {\n` +
      `  return slugMap[lang][groupId] || fallback || \`/\${lang}/\`;\n}\n`,
    'utf8',
  );

  // 4. Descarga de imágenes (se omite si ya existen).
  const imagesDir = path.join(ROOT, 'public', 'images');
  await mkdir(imagesDir, { recursive: true });
  const allImages = [...imageUrls].filter(Boolean);
  console.log(`\n\n[imágenes] ${allImages.length} imágenes única; descargando...`);
  let downloaded = 0;
  let skipped = 0;
  const concurrency = 8;
  let index = 0;
  async function worker() {
    while (index < allImages.length) {
      const url = allImages[index++];
      const filename = localImageName(url);
      const dest = path.join(imagesDir, imageSubfolder(url), filename);
      await mkdir(path.dirname(dest), { recursive: true });
      try {
        if ((await stat(dest)).size > 0) { skipped++; continue; }
      } catch { /* no existe */ }
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const buffer = Buffer.from(await response.arrayBuffer());
        if (buffer.length < 20) throw new Error('archivo vacío');
        await writeFile(dest, buffer);
        downloaded++;
      } catch (error) {
        console.warn(`  ! ${filename}: ${error.message}`);
      }
      if ((downloaded + skipped) % 25 === 0) process.stdout.write('#');
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  console.log(`\n[imágenes] ${downloaded} descargadas, ${skipped} ya existían`);

  // 5. Clientes: se editan en src/content/clients/*.json desde el CMS.
  //    Este script de migración no los regenera para no borrar ediciones.

  // 6. Informe para el desarrollo manual de la portada y los listados.
  const report = {
    generatedAt: new Date().toISOString(),
    migrations,
    slugMap,
    images: allImages.map((url) => ({ url, file: localImagePath(url) })),
  };
  await writeFile(path.join(ROOT, 'scripts', 'migration-report.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log('\nListo. Revisa scripts/migration-report.json para ver los grupos generados.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
