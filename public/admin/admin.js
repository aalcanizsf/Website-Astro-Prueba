/*
 * Utilidades del panel de Serfruit.
 *
 * Se carga después de Sveltia CMS y añade:
 * - normalización ligera antes de guardar (groupId y textos);
 * - plantillas de vista previa con la identidad visual del sitio;
 * - páginas "Guía rápida" y "Contacto · Formspree" para editores.
 *
 * No incluye credenciales ni lógica de publicación. Sveltia sigue gestionando
 * el acceso contra el backend configurado y el commit en la rama elegida.
 */
(function () {
  'use strict';

  var GROUP_IDS = [
    'empresa', 'soluciones', 'clientes', 'idi', 'post-venta', 'sectores',
    'aweta', 'turatti', 'aviso-legal', 'politica-de-cookies',
    'politica-de-privacidad', 'sistema-interno-informacion',
    'noticias', 'contacto',
  ];

  // Slugs traducidos que aparecen en contenido heredado. Se convierten al
  // groupId canónico para que navPath/swapLocale sigan generando rutas válidas.
  var GROUP_ALIASES = {
    'about-us': 'empresa',
    'a-propos-de-nous': 'empresa',
    clients: 'clientes',
    rd: 'idi',
    rdi: 'idi',
    'service-apres-vente': 'post-venta',
    sectors: 'sectores',
    secteurs: 'sectores',
    solutions: 'soluciones',
  };

  var TEXT_KEYS = [
    'title', 'description', 'category', 'alt', 'subtitle', 'metaTitle',
    'metaDescription', 'columnsTitle', 'commitmentsTitle', 'valuesTitle',
    'clientsTitle', 'ctaTitle', 'ctaText', 'commitmentsText', 'valuesText',
  ];

  function boot() {
    var CMS = window.CMS;
    if (!CMS || typeof CMS.registerEventListener !== 'function') return;

    var React = CMS.React || {};
    var el = typeof React.createElement === 'function'
      ? React.createElement.bind(React)
      : null;

    function isCollection(value) {
      return !!value && typeof value.map === 'function' && typeof value.get === 'function';
    }

    function toSlug(value) {
      return String(value)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    }

    function normalizeGroup(value) {
      if (typeof value !== 'string') return value;
      var raw = value.trim();
      if (!raw) return raw;

      var candidate = raw;
      // Si alguien pega una URL o una ruta, conservamos solo la última pieza.
      if (/^(https?:)?\/\//i.test(raw) || raw.charAt(0) === '/') {
        var parts = raw.split(/[/?#]+/).filter(Boolean);
        candidate = parts.length ? parts[parts.length - 1] : '';
      }
      candidate = candidate.replace(/\.[a-z0-9]+$/i, '');
      candidate = toSlug(candidate);
      candidate = GROUP_ALIASES[candidate] || candidate;

      // Catálogo cerrado: un groupId inventado deja un enlace roto o sin
      // traducir. Lo vaciamos para que el editor elija una opción válida.
      if (candidate && GROUP_IDS.indexOf(candidate) === -1) {
        console.warn('[Serfruit CMS] groupId no reconocido, se vacía:', candidate);
        return '';
      }
      return candidate;
    }

    function normalizeNode(node, key) {
      if (typeof node === 'string') {
        if (key === 'hrefGroup') return normalizeGroup(node);
        if (TEXT_KEYS.indexOf(key) !== -1) return node.trim();
        return node;
      }
      if (isCollection(node)) {
        return node.map(function (child, childKey) {
          return normalizeNode(child, childKey);
        });
      }
      return node;
    }

    CMS.registerEventListener({
      name: 'preSave',
      handler: function (event) {
        var entry = event && event.entry;
        if (!entry || typeof entry.get !== 'function') return;

        var updated = entry;
        var data = entry.get('data');
        var i18n = entry.get('i18n');

        if (data) updated = updated.set('data', normalizeNode(data, 'data'));
        if (i18n) updated = updated.set('i18n', normalizeNode(i18n, 'i18n'));

        return updated;
      },
    });

    if (typeof CMS.registerPreviewStyle === 'function') {
      CMS.registerPreviewStyle('/admin/preview.css?v=2');
    }

    function get(entry, path, fallback) {
      var value = entry && typeof entry.getIn === 'function'
        ? entry.getIn(path)
        : undefined;
      return value === undefined || value === null ? fallback : value;
    }

    function field(map, name, fallback) {
      if (!map) return fallback;
      var value = typeof map.get === 'function' ? map.get(name) : map[name];
      return value === undefined || value === null ? fallback : value;
    }

    function text(value) {
      if (value === undefined || value === null) return '';
      return typeof value === 'string' ? value : String(value);
    }

    function items(collection) {
      var result = [];
      if (collection && typeof collection.forEach === 'function') {
        collection.forEach(function (item) { result.push(item); });
      }
      return result;
    }

    function previewImage(path, alt, getAsset, className) {
      if (!path) return null;
      if (!el) return null;
      var asset = typeof getAsset === 'function' ? getAsset(path) : null;
      var src = asset && asset.url ? asset.url : path;
      return el('img', {
        src: src,
        alt: text(alt),
        className: className || '',
        loading: 'lazy',
      });
    }

    function EntryPreview(props) {
      if (!el) return null;
      var entry = props.entry;
      var widgetFor = props.widgetFor;
      var getAsset = props.getAsset;
      var title = text(get(entry, ['data', 'title'], 'Sin título'));
      var description = text(get(entry, ['data', 'description'], ''));
      var image = get(entry, ['data', 'image'], '');
      var date = text(get(entry, ['data', 'date'], ''));
      var category = text(get(entry, ['data', 'category'], ''));
      var body = typeof widgetFor === 'function' ? widgetFor('body') : null;

      return el('article', { className: 'sf-preview sf-entry' },
        el('div', { className: 'sf-entry__eyebrow', 'data-key-path': 'date', tabIndex: 0 },
          category ? category.toUpperCase() : 'SERFRUIT',
          date ? el('span', null, ' · ', date) : null
        ),
        el('h1', { 'data-key-path': 'title', tabIndex: 0 }, title),
        description
          ? el('p', { className: 'sf-entry__description', 'data-key-path': 'description', tabIndex: 0 }, description)
          : null,
        image
          ? el('figure', { className: 'sf-entry__image', 'data-key-path': 'image', tabIndex: 0 },
              previewImage(image, title, getAsset, 'sf-entry__img')
            )
          : null,
        el('div', { className: 'sf-entry__body' }, body)
      );
    }

    function CardList(props) {
      if (!el) return null;
      var list = props.list;
      var getAsset = props.getAsset;
      var keyPath = props.keyPath;

      return el('div', { className: 'sf-grid', 'data-key-path': keyPath, tabIndex: 0 },
        items(list).map(function (card, index) {
          var image = field(card, 'image', '');
          var title = text(field(card, 'title', ''));
          var body = text(field(card, 'text', ''));
          return el('article', { className: 'sf-card', key: 'card-' + index },
            image
              ? el('div', {
                  className: 'sf-card__media',
                  'data-key-path': keyPath + '.' + index + '.image',
                  tabIndex: 0,
                }, previewImage(image, title, getAsset, 'sf-card__image'))
              : null,
            el('h3', { 'data-key-path': keyPath + '.' + index + '.title', tabIndex: 0 }, title),
            body
              ? el('p', { 'data-key-path': keyPath + '.' + index + '.text', tabIndex: 0 }, body)
              : null
          );
        })
      );
    }

    function HomePreview(props) {
      if (!el) return null;
      var entry = props.entry;
      var getAsset = props.getAsset;
      var slides = items(get(entry, ['data', 'heroSlides'], []));
      var hero = get(entry, ['data', 'hero'], null);
      var heroImage = field(hero, 'image', '');
      var heroSubtitle = text(field(hero, 'subtitle', ''));

      return el('div', { className: 'sf-preview sf-home' },
        el('header', { className: 'sf-home__hero' },
          heroImage
            ? el('div', {
                className: 'sf-home__hero-media',
                'data-key-path': 'hero.image',
                tabIndex: 0,
              }, previewImage(heroImage, field(hero, 'alt', ''), getAsset, 'sf-home__hero-bg'))
            : null,
          el('div', { className: 'sf-home__hero-copy' },
            el('span', { className: 'sf-home__eyebrow' }, 'SERFRUIT'),
            heroSubtitle
              ? el('p', { 'data-key-path': 'hero.subtitle', tabIndex: 0 }, heroSubtitle)
              : null,
            el('div', {
              className: 'sf-home__dots',
              'data-key-path': 'heroSlides',
              tabIndex: 0,
            }, slides.map(function (_, index) {
              return el('span', { key: 'dot-' + index, className: index === 0 ? 'is-active' : '' });
            }))
          )
        ),
        el('section', { className: 'sf-home__section' },
          el('h2', { 'data-key-path': 'columnsTitle', tabIndex: 0 },
            text(get(entry, ['data', 'columnsTitle'], 'Soluciones'))
          ),
          el(CardList, {
            list: get(entry, ['data', 'columns'], []),
            getAsset: getAsset,
            keyPath: 'columns',
          })
        ),
        el('section', { className: 'sf-home__section' },
          el('h2', { 'data-key-path': 'commitmentsTitle', tabIndex: 0 },
            text(get(entry, ['data', 'commitmentsTitle'], 'Compromisos'))
          ),
          text(get(entry, ['data', 'commitmentsText'], ''))
            ? el('p', { 'data-key-path': 'commitmentsText', tabIndex: 0 },
                text(get(entry, ['data', 'commitmentsText'], ''))
              )
            : null,
          el(CardList, {
            list: get(entry, ['data', 'commitments'], []),
            getAsset: getAsset,
            keyPath: 'commitments',
          })
        ),
        el('section', { className: 'sf-home__section' },
          el('h2', { 'data-key-path': 'valuesTitle', tabIndex: 0 },
            text(get(entry, ['data', 'valuesTitle'], 'Valores'))
          ),
          text(get(entry, ['data', 'valuesText'], ''))
            ? el('p', { 'data-key-path': 'valuesText', tabIndex: 0 },
                text(get(entry, ['data', 'valuesText'], ''))
              )
            : null,
          el(CardList, {
            list: get(entry, ['data', 'values'], []),
            getAsset: getAsset,
            keyPath: 'values',
          })
        ),
        el('footer', { className: 'sf-home__cta' },
          el('h2', { 'data-key-path': 'ctaTitle', tabIndex: 0 },
            text(get(entry, ['data', 'ctaTitle'], 'CTA'))
          ),
          el('p', { 'data-key-path': 'ctaText', tabIndex: 0 },
            text(get(entry, ['data', 'ctaText'], ''))
          )
        )
      );
    }

    if (typeof CMS.registerPreviewTemplate === 'function') {
      CMS.registerPreviewTemplate('news', EntryPreview);
      CMS.registerPreviewTemplate('projects', EntryPreview);
      CMS.registerPreviewTemplate('pages', EntryPreview);
      CMS.registerPreviewTemplate('home', HomePreview);
    }

    function box(title, children) {
      return el('section', { className: 'sf-guide__box' },
        el('h2', null, title),
        children
      );
    }

    function link(href, label) {
      return el('a', { href: href, className: 'sf-guide__link' }, label);
    }

    function FormspreePage() {
      if (!el) return null;

      return el('div', { className: 'sf-guide' },
        el('h1', null, 'Contacto · Formspree'),
        el('p', { className: 'sf-guide__lead' },
          'El formulario de contacto envía los mensajes a Serfruit a través de Formspree. ' +
          'La dirección de envío la configura el responsable de código en el archivo .env del proyecto: ' +
          'no se edita desde este panel y no se guarda en el repositorio. Así un cambio accidental ' +
          'no puede desviar los mensajes de la empresa.'
        ),
        box('Qué puedes editar tú', el('ul', null,
          el('li', null, 'Teléfono, fax, LinkedIn y dirección: en Ajustes del sitio → Datos de contacto.'),
          el('li', null, 'Los textos del formulario y los mensajes de envío están en el código (claves contact.* de src/i18n/ui.ts). Pídelos al responsable.'),
          el('li', null, 'El botón «Enviar» y los dos consentimientos forman parte del formulario; no se cambian desde el panel.')
        )),
        box('Acceso a Formspree', el('ul', null,
          el('li', null, 'Para entrar al panel usas tu cuenta del repositorio: cada editor tiene la suya.'),
          el('li', null, 'Para ver o gestionar los mensajes en Formspree, el responsable debe invitarte con tu propio usuario. No compartas contraseñas.'),
          el('li', null, 'No guardes tokens ni credenciales de Formspree en el repositorio ni en este panel.'),
          el('li', null, link('https://formspree.io/login/', 'Abrir Formspree'))
        )),
        box('Si el formulario no aparece', el('ul', null,
          el('li', null, 'Sin la URL configurada, la web muestra el teléfono en lugar del formulario. Es el comportamiento previsto.'),
          el('li', null, 'Avisa al responsable para que defina PUBLIC_CONTACT_FORM_URL en .env y reconstruya la web.'),
          el('li', null, 'No pegues una URL de Formspree en los campos del CMS: no se guardaría y podría romper el envío.')
        ))
      );
    }

    function GuidePage() {
      if (!el) return null;

      return el('div', { className: 'sf-guide' },
        el('h1', null, 'Guía rápida de edición'),
        el('p', { className: 'sf-guide__lead' },
          'Publicar es directo: al guardar se crea un commit en el repositorio y el sitio se reconstruye. ' +
          'En las páginas con texto, revisa la vista previa del panel derecho antes de guardar.'
        ),
        el('nav', { className: 'sf-guide__nav' },
          link('#/collections/home/', 'Portada'),
          link('#/collections/pages/', 'Páginas del menú'),
          link('#/collections/legal/', 'Páginas legales'),
          link('#/collections/projects/', 'Proyectos'),
          link('#/collections/sectors/', 'Sectores'),
          link('#/collections/clients/', 'Clientes'),
          link('#/collections/news/', 'Noticias'),
          link('#/collections/settings/', 'Ajustes del sitio'),
          link('#/pages/formspree', 'Contacto · Formspree'),
          link('#/assets/', 'Medios')
        ),
        box('Antes de guardar', el('ul', null,
          el('li', null, 'Revisa las pestañas ES, EN y FR: falta de traducción se marca en el editor.'),
          el('li', null, 'Rellena el texto alternativo de las imágenes nuevas.'),
          el('li', null, 'En "Grupo de contenido" elige una opción del desplegable; nunca pegues una URL. Los valores antiguos se corrigen al guardar.'),
          el('li', null, 'Usa nombres de imagen en minúsculas, con guiones y sin tildes.'),
          el('li', null, 'Si otro editor tiene abierta la misma entrada, espera: Sveltia avisa de conflictos.')
        )),
        box('Páginas y menú', el('ul', null,
          el('li', null, 'En "Páginas del menú" la lista muestra el texto de la navegación. Es de solo lectura: el menú de la web lo controla el código.'),
          el('li', null, 'Los textos legales están en "Páginas legales": se editan igual, pero no se pueden crear páginas nuevas ni cambiar su clave.'),
          el('li', null, 'La imagen de cabecera de esas páginas la controla la configuración del sitio: cambiar el campo "Imagen" puede no tener efecto.')
        )),
        box('Zonas sensibles', el('ul', null,
          el('li', null, 'En empresa, I+D+i y clientes el maquetado depende del orden del Markdown.'),
          el('li', null, 'Puedes cambiar textos, pero no reordenes bloques ni pegues secciones nuevas.')
        )),
        box('Clientes y carrusel', el('ul', null,
          el('li', null, 'Un cliente se edita una sola vez: la rejilla y el carrusel leen el mismo logo y la misma web.'),
          el('li', null, 'Marca "En página" o "En carrusel" para decidir dónde aparece.'),
          el('li', null, 'Si no tiene web, deja "Web" vacío: el logo se muestra sin enlace.')
        )),
        box('Vista previa', el('ul', null,
          el('li', null, 'El panel derecho muestra una aproximación al diseño real mientras escribes.'),
          el('li', null, 'La vista previa se muestra siempre en claro para que el texto se lea bien con cualquier tema del panel.'),
          el('li', null, 'Haz clic en un elemento de la vista previa para ir a su campo.'),
          el('li', null, 'Clientes, páginas legales y ajustes del sitio no tienen vista previa: no aportaba información.'),
          el('li', null, 'El tema del panel se cambia en Ajustes de usuario → Apariencia.'),
          el('li', null, 'La web se reconstruye sola al guardar: los cambios aparecen en uno o dos minutos.')
        )),
        box('Si algo sale mal', el('ul', null,
          el('li', null, 'Git guarda cada cambio: se puede deshacer desde el historial del repositorio.'),
          el('li', null, 'No ejecutes la migración desde este panel; borra contenido editado.'),
          el('li', null, 'Ante cualquier duda, deja la entrada sin guardar y avisa al responsable.')
        ))
      );
    }

    if (typeof CMS.registerCustomPage === 'function') {
      CMS.registerCustomPage({
        id: 'guia-rapida',
        label: 'Guía rápida',
        icon: 'menu_book',
        component: GuidePage,
      });
      CMS.registerCustomPage({
        id: 'formspree',
        label: 'Contacto · Formspree',
        icon: 'mail',
        component: FormspreePage,
      });
    }
  }

  if (window.CMS) {
    boot();
  } else {
    window.addEventListener('DOMContentLoaded', boot, { once: true });
  }
})();
