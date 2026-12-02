export interface SolutionItem {
  html: string;
  /** Si la viñeta era un enlace, su destino: la fila completa será el <a>. */
  href?: string;
}

export type SolutionBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'items'; items: SolutionItem[] }
  | { type: 'link'; label: string; href: string };

export interface SolutionSection {
  title: string;
  blocks: SolutionBlock[];
}

export interface SolutionsContent {
  intro: string[];
  sections: SolutionSection[];
}

// El contenido es local y de confianza: solo convertimos el markdown inline
// que aparece en los listados (enlaces y negritas) a HTML para las filas.
const inlineHtml = (value: string): string =>
  value
    .replace(/\\([\\`*_{}\[\]()#+\-.!])/g, '$1')
    .replace(/\[\*\*([^\]]+)\*\*\]\(([^)\s]+)\)/g, '<a href="$2"><strong>$1</strong></a>')
    .replace(/\*\*\[([^\]]+)\]\(([^)\s]+)\)\*\*/g, '<a href="$2"><strong>$1</strong></a>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

/**
 * Convierte el markdown de Soluciones en una introducción y cinco secciones
 * con bloques ordenados, para renderizarlas como acordeones.
 */
export function parseSolutions(source: string): SolutionsContent {
  const lines = source.split(/\r?\n/).map((line) => line.trim());
  const intro: string[] = [];
  const sections: SolutionSection[] = [];
  let current: SolutionSection | null = null;
  let paragraph: string[] = [];
  let items: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length && current) {
      current.blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
    }
    paragraph = [];
  };

  const flushItems = () => {
    if (items.length && current) {
      current.blocks.push({
        type: 'items',
        items: items.map((line) => {
          const text = line.replace(/^-\s+/, '');
          const link = text.match(/\[([^\]]+)\]\(([^)\s]+)\)/);
          if (!link) return { html: inlineHtml(text) };
          // Quitamos el enlace inline y dejamos solo su contenido para que el
          // <a> envuelva toda la fila (incluido el padding y la flecha).
          return {
            href: link[2],
            html: inlineHtml(text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/, '$1')),
          };
        }),
      });
    }
    items = [];
  };

  for (const line of lines) {
    if (!line) continue;

    const heading = line.match(/^##\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushItems();
      if (current) sections.push(current);
      current = { title: heading[1].trim(), blocks: [] };
      continue;
    }

    if (!current) {
      intro.push(line);
      continue;
    }

    if (/^-\s+/.test(line)) {
      flushParagraph();
      items.push(line);
      continue;
    }

    const standalone = line.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (standalone) {
      flushParagraph();
      flushItems();
      current.blocks.push({ type: 'link', label: standalone[1], href: standalone[2] });
      continue;
    }

    flushItems();
    paragraph.push(line);
  }

  flushParagraph();
  flushItems();
  if (current) sections.push(current);

  return { intro, sections };
}
