# Serfruit: web con Astro + Tailwind

Clon estático y multidioma (es / en / fr) de <https://www.serfruit.com/>, manteniendo la arquitectura y la versión de Astro del proyecto original (`^7.4.12`). El contenido y las imágenes se sirven localmente desde `public/images/`.

**Requisitos:** Node.js 22.23.4 o superior.

## Comandos

| Comando                | Qué hace                                                        |
| ---------------------- | --------------------------------------------------------------- |
| `npm install`          | Instala dependencias                                            |
| `npm run dev`          | Servidor de desarrollo en `localhost:4321`                      |
| `npm run build`        | Genera el sitio estático en `dist/`                             |
| `npm run preview`      | Sirve `dist/` para probarlo                                     |
| `npm run check`        | Comprueba tipos y plantillas                                    |
| `npm run clone:serfruit` | Regenera contenido, imágenes y mapas de slugs desde serfruit.com |

## Estructura

```
src/
├── site.ts              Nombre, banners y grupos del menú (sin datos de contacto)
├── i18n/ui.ts           Idiomas y textos de interfaz (menús, botones, formulario)
├── i18n/slug-map.ts     Mapa de rutas traducidas (generado por clone:serfruit)
├── lib/settings.ts      Lectura de teléfono, fax, LinkedIn y dirección
├── content/
│   ├── home/<idioma>.json          Portada
│   ├── settings/<idioma>.json      Datos de contacto editables en el panel
│   ├── pages/<idioma>/<slug>.md    Páginas institucionales y legales
│   ├── projects/<idioma>/<slug>.md Fichas de proyectos
│   ├── sectors/<idioma>/<slug>.md  Fichas de sectores (fase 1: URL /project/)
│   ├── news/<idioma>/<slug>.md     Noticias
│   └── clients/<slug>.json         Clientes editables (rejilla y carrusel)
├── components/          Header, Footer, selector de idioma, formulario...
├── layouts/BaseLayout   SEO (canonical, hreflang, Open Graph) y esqueleto
├── pages/[lang]/        Rutas: portada, páginas, proyectos, noticias, contacto
└── styles/global.css    Tailwind y colores de marca (@theme)

public/images/
├── logos/serfruit/      Logo corporativo y aniversarios
├── logos/clientes/      Logos de clientes
├── logos/representadas/ Aweta y otras marcas representadas
├── banderas/            Banderas del selector de idioma
├── hero/                Fotos del carrusel de portada
├── portada/             Imágenes de las secciones de inicio
├── empresa/             Mapa de países, gráficas y fotos de instalaciones
├── sectores/            Miniaturas de sectores
├── proyectos/           Fotos de las fichas de proyectos
├── noticias/            Fotos de noticias
└── varias/              Iconos y recursos varios
```

## Tareas habituales

**Actualizar el clon:** ejecuta `npm run clone:serfruit`. El script lee los sitemaps de Yoast, extrae el contenido con cheerio, descarga las imágenes a la subcarpeta correspondiente de `public/images/` y regenera las colecciones y `src/i18n/slug-map.ts`. Revisa después `scripts/migration-report.json`.

**Añadir una página:** crea `src/content/pages/<idioma>/<slug>.md` en cada idioma con el mismo `groupId` en el frontmatter y, si debe salir en el menú, añade ese id a `navGroups` en `src/site.ts` y su texto `nav.<id>` en `src/i18n/ui.ts`.

**Ajustes del sitio:** teléfono, fax, LinkedIn y dirección se editan en el panel (Ajustes del sitio → Datos de contacto) y se guardan en `src/content/settings/<idioma>.json`. Las plantillas los leen con `getSiteSettings(lang)` desde `src/lib/settings.ts`. El texto del menú sigue en `src/i18n/ui.ts`: en el CMS aparece como campo de solo lectura en cada página.

**Cambiar colores:** edita la paleta `brand-*`, `ink-*` y `accent-*` en `src/styles/global.css`.

## Panel de edición (CMS)

El panel está en `/admin/` y se genera junto con la web. `public/admin/config.yml` es la configuración de Sveltia y `public/admin/admin.js` añade la guía y la página «Contacto · Formspree».

`dist/` es la web ya generada: no se edita a mano, no se versiona y se obtiene con `npm run build`. `npm run preview` sirve esa carpeta, no los archivos fuente. Por eso, después de tocar `public/admin/**` hay que ejecutar `npm run build` y recargar con **Ctrl+Shift+R** para ver el cambio en el demo. La web pública sigue siendo WordPress; la versión nueva solo está publicada como **prueba en Netlify** (<https://dev-serfruit.netlify.app>), conectada al repo de GitHub y reconstruida automáticamente en cada push a `main`. El despliegue definitivo (Gitea + servidor alquilado) sigue pendiente.

El acceso del panel está en **modo de pruebas con GitHub + Netlify**. `public/admin/config.yml` usa `backend: github` (repo `aalcanizsf/Website-Astro-Prueba`) y `auth_methods: [oauth, token]`:

- **OAuth**: el botón «Sign in with GitHub» usa el servicio OAuth de Netlify. Hay que registrar una OAuth App en GitHub con callback `https://api.netlify.com/auth/done` y pegar su Client ID y Client Secret en **Netlify → Project configuration → Security → OAuth**. Esas credenciales no se guardan en el repositorio.
- **Token**: como plan B se puede pegar un token personal de GitHub (permiso `repo`, o Contents Read/Write en uno fine-grained). Funciona también en local.

El OAuth de Netlify está atado al dominio del sitio, así que en `localhost` se usa «Work with Local Repository» o el token. La fase final volverá a Gitea con PKCE: el bloque `backend` de Gitea está comentado en `config.yml`, listo para descomentar. El Client Secret, los tokens y el `app_id` real de Gitea no se guardan en el repositorio.

## Formulario de contacto

El sitio es estático, así que el formulario envía los datos a Formspree:

1. Crea un formulario en <https://formspree.io/> y copia el endpoint que te dan (p. ej. `https://formspree.io/f/mabcdefg`).
2. Copia `.env.example` a `.env` y define `PUBLIC_CONTACT_FORM_URL` con esa URL. La endpoint es pública por diseño: se incluye en el HTML generado, por lo que `.env` no se versiona.
3. Reconstruye con `npm run build`.

El componente envía `name`, `email`, `phone`, `company`, `message` y los dos consentimientos RGPD, más un asunto con el idioma y un honeypot anti-spam. Con JavaScript el envío se hace por `fetch` y el resultado ("enviando / ok / error", traducido en `ui.ts`) aparece bajo el botón; sin JavaScript el formulario hace un `POST` normal a Formspree. Formspree ya incluye protección anti-spam, por lo que no hace falta captcha propio. Mientras la variable esté vacía, la página de contacto muestra el teléfono de Serfruit.

**En el panel:** la página propia «Contacto · Formspree» explica el flujo a los editores, pero no muestra ni permite cambiar la URL de envío: ese dato vive solo en `.env`. No hay credenciales ni tokens de Formspree en el repositorio. Cada editor entra al panel con su propia cuenta del repositorio y, para consultar los mensajes en Formspree, el responsable debe invitarlo con su propio usuario en <https://formspree.io/login/>.

## Despliegue

En el modo de pruebas, Netlify construye y publica el sitio en cada push a `main` (<https://dev-serfruit.netlify.app>). Define `SITE_URL` en las variables de entorno de Netlify con la URL pública (se usa en canonical, hreflang, sitemap y robots). En producción, la web se publicará como sitio estático (contenido de `dist/`) en el servidor alquilado; la raíz `/` redirige a `/es/`.
