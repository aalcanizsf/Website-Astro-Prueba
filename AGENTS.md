# AGENTS.md

Clon estático de serfruit.com en Astro 7 + Tailwind 4 (es/en/fr), con mejoras
(CMS, clientes y sectores separados, ajustes editables, 404 propia). Estado actual:
la web pública sigue siendo la de WordPress; esta web nueva está construida y
**solo se ha publicado una versión de pruebas en Netlify**, para validar el CMS.
No hay tests, lint ni CI: `npm run check` y `npm run build` son la única
verificación. El despliegue de producción (Gitea + servidor alquilado) está
pendiente; mientras tanto se trabaja con GitHub y Netlify.

## Material de referencia

- `documentos-referencia/` es una carpeta local ignorada por Git. Consulta sus
  documentos (por ejemplo, `POLITICA DE COOKIES.docx`) para redactar o revisar
  textos legales y similares. No subas los originales al repositorio ni a
  `public/`. En un clon o worktree nuevo, consulta la copia local si la necesitas.
- `prototipos/` sí se versiona. Guarda ahí capturas, fotos y bocetos de diseño;
  al modificar la UI de una sección, consulta sus prototipos como referencia.
  Los prototipos no se publican como imágenes de la web.

## Modo de trabajo actual (temporal): GitHub + Netlify

Sirve para probar Sveltia de punta a punta antes del go-live. **No es la
arquitectura final**: Gitea sigue siendo el destino (ver «Panel de edición»).

- Repositorio: `github.com/aalcanizsf/Website-Astro-Prueba`, rama `main`.
- Web de pruebas: `https://dev-serfruit.netlify.app` (redirige `/` a `/es/`).
- Netlify está conectado al repo y **reconstruye en cada push a `main`**. Guardar
  en `/admin/` → commit → deploy automático en ~1-2 min. No hay que copiar `dist/`
  a mano ni hay Gitea Actions todavía.
- Backend del CMS: `github` + OAuth de Netlify, con token personal como plan B.
  `public/admin/config.yml` no lleva `base_url` (así usa `api.netlify.com/auth`).
- La configuración OAuth vive en GitHub y Netlify, **nunca en el repo**:
  1. GitHub → Settings → Developer settings → OAuth Apps: callback
     `https://api.netlify.com/auth/done`; se copian Client ID y Client Secret.
  2. Netlify → Project configuration → Security → OAuth → Install provider →
     GitHub, y se pegan esas dos credenciales. No se guardan en el repositorio.
  3. Netlify → Environment variables: `SITE_URL=https://dev-serfruit.netlify.app`
     (si falta, el build usa `https://www.serfruit.com` para canonical/hreflang).
- El OAuth de Netlify solo funciona en el dominio del sitio: en `localhost` se usa
  «Work with Local Repository» o el token de GitHub. El token también permite
  probar contra el repo real desde local.
- Volver a Gitea es descomentar el bloque `backend` de Gitea en
  `public/admin/config.yml`, borrar el de GitHub y restaurar `site_url`/
  `display_url` a `https://www.serfruit.com`. Después, `npm run build`.


## Trabajo en paralelo (agentes)

Hay varios agentes de OpenCode trabajando a la vez en este repositorio. Antes de tocar
nada, identifica tu zona y respeta las demás:

| Zona | Archivos | Regla |
| --- | --- | --- |
| Migración visual | `src/components/**`, `src/styles/**`, `src/pages/**`, `src/layouts/**` | No modificar desde otros agentes salvo cadenas de ruta de imagen |
| Renombrado de imágenes | `public/images/**` y referencias en `src/content/**`, `src/data/`, `scripts/**`, README | Usar `git mv` y generar mapa old→new |
| Panel de edición (CMS) | `public/admin/**`, config del CMS, `src/content.config.ts`, conversión de datos a JSON, CI de despliegue | No tocar los componentes de la migración visual mientras esté activa |

Trabaja en tu worktree propio y usa ramas temporales solo si hace falta; la rama
principal y única de trabajo y publicación es `main`, y las temporales se borran al
integrarse. No ejecutes `npm run clone:serfruit` salvo que se pida explícitamente
(es destructivo, ver más abajo).

## Comandos y entorno

- Node.js >= 22.23.4. `npm install`; `npm run dev` sirve en `localhost:4321`.
- Sin scripts de test/lint/format. Ejecuta `npm run check` (astro check: tipos + plantillas)
  antes de `npm run build`.
- Copia `.env.example` a `.env`. `SITE_URL` alimenta canonical/hreflang/sitemap/robots
  (se lee en `astro.config.mjs` al cargar la config; por defecto `https://www.serfruit.com`).
- `PUBLIC_CONTACT_FORM_URL` (Formspree): vacío => la página de contacto muestra el teléfono
  en vez del formulario. Tras cambiar `.env`, reinicia/reconstruye. **No se edita desde
  `/admin/`**: el panel tiene una página «Contacto · Formspree» que solo explica el flujo
  y enlaza a `https://formspree.io/login/`; no guarda la URL ni credenciales.
- `dist/` es una carpeta generada por `npm run build` (no se edita ni se versiona).
  `npm run preview` sirve esa carpeta: tras cambiar `public/admin/**` hay que
  reconstruir y recargar con Ctrl+Shift+R. En producción se publicará `dist/` en el
  servidor alquilado; hoy Netlify lo genera y lo sirve por su cuenta.
- Estado actual: **pruebas en Netlify** (`https://dev-serfruit.netlify.app`) sobre
  el repo de GitHub. El despliegue definitivo sigue pendiente: Guardar en `/admin/`
  → commit → **Gitea Actions** (Node 22: `npm ci` → `npm run check` → `npm run build`)
  → publicar `dist/` en el servidor alquilado (por FTP/SFTP o en local si el runner
  está ahí). `/` redirige a `/es/`.

## Contenido e i18n (wiring no evidente)

- Colecciones en `src/content/<coleccion>/<idioma>/<slug>.*`: `pages`, `projects`, `sectors`,
  `news` (.md), `home` (.json) y `settings/<idioma>.json`. `entry.id` es `<idioma>/<slug>`
  y las rutas lo hacen `split('/')`; mantén esa estructura de carpetas. `clients` es la
  excepción: está en `src/content/clients/<slug>.json` y no se traduce.
- En el CMS, `pages` (menú) y `legal` son **dos vistas filtradas sobre la misma carpeta**
  `src/content/pages`: no muevas archivos ni cambies rutas al separarlas. `navLabel` es
  una copia de `nav.*` de `ui.ts`, de solo lectura; el menú público sigue leyendo `ui.ts`.
- Las traducciones se emparejan por el frontmatter `groupId` (slug original en español),
  no por el nombre de archivo. `src/i18n/slug-map.ts` mapea groupId -> ruta localizada y está
  generado: no editarlo a mano. `navPath`/`swapLocale` (`src/i18n/utils.ts`) lo usan para
  menú, selector de idioma y hreflang.
- Añadir página: crear `<slug>.md` en los 3 idiomas con el mismo `groupId`; añadir el id a
  `navGroups` en `src/site.ts` solo si va al menú, y su clave `nav.<id>` en `src/i18n/ui.ts`
  (el español define las claves; en/fr son `Record<UIKey, string>`).
- Routing: `prefixDefaultLocale: true` y `trailingSlash: 'always'`. Proyectos y, en fase 1,
  sectores: `/<lang>/project/<slug>/`; noticias: `/<lang>/news/<slug>/`.
- `src/pages/[lang]/[page].astro` parsea el markdown generado línea a línea para los
  groupIds `empresa`, `idi` y `clientes` (banners, países resaltados, galerías). Las fichas
  de sectores ya vienen de `src/content/sectors/`. Cambiar la estructura de esos .md rompe
  el maquetado silenciosamente.
- Banners: `pageBanners`/`DEFAULT_PAGE_BANNER` en `src/site.ts` prevalecen sobre la imagen
  del frontmatter según groupId. Paleta: tokens `@theme` en `src/styles/global.css`
  (Tailwind v4 vía plugin de Vite, sin `tailwind.config`).

## Regeneración (destructiva)

- `npm run clone:serfruit` (`scripts/clone-serfruit.mjs`) necesita red hacia serfruit.com:
  borra por completo `src/content/{pages,projects,news}` y reescribe
  `src/i18n/slug-map.ts` y `scripts/migration-report.json` (ignorado por git).
  `src/content/home/*.json`, `src/content/clients/*.json` y `src/content/sectors/`
  NO se regeneran. Las ediciones manuales en esos archivos se pierden: confirma o haz
  copia antes de ejecutarlo.
- Las imágenes nuevas sin clasificar van a `public/images/varias/`; las ya existentes se
  omiten, así que la organización depende del árbol actual de `public/images/`.
  Revisa `scripts/migration-report.json` tras cada ejecución.
- **Una vez activo el panel de edición, NO ejecutar este script**: borra las ediciones
  de los editores. Queda reducido a herramienta de migración inicial.

## Panel de edición (CMS) — decisión y estado

### Arquitectura

- **Sveltia CMS** (sucesor open source y gratuito de Netlify/Decap CMS), servido como
  SPA estática **dentro del mismo proyecto**, en `/admin/`.
- No es un proyecto aparte, no es subdominio, no requiere servidor de aplicación ni BD.
- En el modo actual de pruebas, Guardar = commit a **GitHub**
  (`aalcanizsf/Website-Astro-Prueba`) y Netlify reconstruye la web de pruebas.
- Fase final: Guardar = commit a **Gitea** (repo `serfruit/web-serfruit` en el
  servidor alquilado) → **Gitea Actions** con Node 22: `npm ci` →
  `npm run check` → `npm run build` → publicar `dist/`. El sitio público sigue
  siendo 100% estático.
- En la fase final, Sveltia autentica con **Gitea mediante PKCE** en el navegador:
  no hay servicio de autenticación que mantener. Config compatible con Decap
  (`config.yml`). GitHub no tiene PKCE implementado; por eso en pruebas se usa el
  OAuth de Netlify (authorization code flow), que exige Client Secret en Netlify.

### Cuentas, idiomas y publicación (decidido)

- **Una cuenta de Gitea por editor**, con permiso *Write* en el repo. El
  administrador las crea y entrega las credenciales. No compartir una sola cuenta:
  se pierde la trazabilidad y un cambio de contraseña/2FA deja fuera a todos.
  En el modo de pruebas se entra con la cuenta de GitHub de cada uno; el repo de
  pruebas es `aalcanizsf/Website-Astro-Prueba`.
- **Todos los editores publican directamente**: sin flujo editorial, sin borradores
  ni aprobación. Cualquier guardado se publica en ~1-2 min. Git es el historial y
  permite deshacer.
- **La misma persona edita ES / EN / FR**: no hacen falta permisos por idioma.
- Ámbito confirmado: portada, páginas, proyectos, sectores, noticias, clientes y ajustes del sitio.
- Rama de publicación: `backend.branch` y el workflow deben apuntar a la misma rama.
  Ambos apuntan a `main`, la única rama de trabajo y publicación. `master` se
  mantiene sincronizada solo por compatibilidad con clones antiguos; no dispara
  el deploy.

### ⚠️ Acceso al panel

No hay ningún login falso ni contraseña de prueba en el repo. `public/admin/config.yml`
usa ahora `backend: github` con `auth_methods: [oauth, token]`:
`oauth` es el botón de GitHub a través del OAuth de Netlify (Client ID y Secret se
configuran en Netlify, no en el repo) y `token` permite pegar un token personal de
GitHub como plan B. La demo local (`npm run demo`) usa «Work with Local Repository»:
el navegador edita un clon local sin contactar con ningún servidor.

Al ser una SPA estática, cualquier protección hecha solo en el navegador se puede
saltar. En la web de pruebas `/admin/` lleva `noindex` y solo edita el repo de
pruebas. **No abrir el CMS a editores reales hasta tener el OAuth de producción
verificado** (GitHub/Netlify ahora, Gitea después).

Fase final (Gitea): el bloque de `backend` está comentado en `config.yml`. Hay que
crear en Gitea una aplicación OAuth2 **pública** (PKCE, sin Client Secret) con
Redirect URI `https://www.serfruit.com/admin/` y copiar su Client ID —un
identificador público, no una credencial— en `backend.app_id`. El Client Secret y
los tokens nunca se guardan en el repositorio. Tras cambiarlo: `npm run build` y
Ctrl+Shift+R.

### Experiencia de edición

- Menú lateral: Portada, Páginas del menú, Páginas legales, Proyectos, Sectores, Clientes,
  Noticias, Ajustes del sitio, Guía rápida, Contacto · Formspree y Medios. Pestañas
  ES/EN/FR por entrada con aviso de traducción incompleta.
- La vista previa se desactiva en clientes, páginas legales y ajustes: no aportaba
  información. `admin.js?v=5` registra las dos páginas propias del panel.
- Texto enriquecido con vista previa (Markdown con barra de herramientas; sin sintaxis
  visible), biblioteca de imágenes con arrastrar y campo `alt`, campos SEO
  `metaTitle`/`metaDescription` por idioma.
- Enlaces internos eligiendo `groupId` desde un desplegable, **nunca URLs pegadas**:
  así no se rompe `navPath`/`swapLocale`/hreflang.
- **Secciones dinámicas**: la portada deja de tener claves fijas y pasa a una lista
  ordenada de bloques (`hero`, `texto-imagen`, `tarjetas`, `vídeo`, `clientes`, `cta`)
  con `type`, `order`, `enabled`. El editor puede añadir, quitar, reordenar y ocultar
  bloques. Un tipo de bloque visualmente nuevo lo añade un desarrollador: el editor
  no puede romper el diseño.

### Trabajo de modelo imprescindible antes de conectar el CMS

El CMS solo edita Markdown/JSON/YAML, **no TypeScript**:

- ✅ Clientes: ya migrados a `src/content/clients/*.json` (sin pestañas ES/EN/FR), con
  `name`, `logo`, `href`, orden y los flags de rejilla y carrusel.
- ✅ Ajustes del sitio: teléfono, fax, LinkedIn y dirección viven en
  `src/content/settings/<lang>.json` y se leen con `getSiteSettings(lang)` desde
  `src/lib/settings.ts`. `site.ts` ya no guarda esos datos. `navGroups`/`legalGroups`
  siguen siendo estructura de código para no romper el menú; las cadenas de UI siguen
  en `ui.ts`, que es la fuente del menú y de `navLabel`.
- ✅ `pages` y `legal` separados en el CMS con `filter` por `groupId`; `navLabel` se
  inicializó desde `nav.*` en los 3 idiomas y es de solo lectura.
- Añadir al esquema de `src/content.config.ts`: bloques de portada, `videoUrl`,
  `videoFile`, `videoPoster`, `featured`, SEO y `date` en noticias.
- La estructura `src/content/<coleccion>/<idioma>/<slug>.*` es obligatoria: `entry.id`
  es `<idioma>/<slug>` y las rutas lo hacen `split('/')`. El CMS debe usar i18n
  `multiple_folders`, no URLs planas.

### Trampas del wiring actual (leer antes de editar contenido desde el CMS)

- `src/pages/[lang]/[page].astro` **parsea el markdown línea a línea** para los
  groupIds `empresa`, `idi` y `clientes` (banners, países resaltados, galerías).
  Las fichas de sectores ya salen de `src/content/sectors/`. Un editor que reescriba
  esos `.md` con un WYSIWYG puede romper el maquetado **sin que `npm run check` lo
  detecte**. Antes de dar acceso: migrar esa lógica a campos estructurados en el
  frontmatter, o excluir esas páginas del editor de texto libre.
- `pageBanners`/`DEFAULT_PAGE_BANNER` en `src/site.ts` prevalecen sobre la imagen
  del frontmatter según groupId: cambiar la imagen en el CMS puede no tener efecto.
  Hacer editable ese mapeo antes de publicar el panel.
- `src/content/home/*.json`, `src/content/settings/*.json`, `src/content/clients/*.json`
  y `src/content/sectors/` NO se regeneran con `clone:serfruit`; el resto sí. Por eso
  el script debe quedar fuera del flujo una vez empiecen las ediciones.

### Vídeos

- Embedidos: campo `videoUrl` (YouTube/Vimeo) + imagen de portada; validar URL y
  mostrar vista previa. No subir el archivo.
- Propios: **no guardar MP4 en el repo** (Git/Gitea limita el tamaño y lo infla).
  Subir a Cloudflare R2 (capa gratuita) o al servidor alquilado y guardar solo la URL.
  Pendiente decidir según número y peso de vídeos.

## Convención de nombres de imágenes

Patrón para `public/images/**`:

```
{grupo}-{descripcion}-{nn}.{extension}
```

- Minúsculas, sin tildes, sin espacios, sin `_`, solo `-`, ASCII, máx. 60 caracteres.
- Grupos: `marca`, `portada`, `pagina`, `proyecto`, `noticia`, `cliente`, `icono`,
  `fondo`, `video`.
- `descripcion`: 2-4 palabras en español que digan qué se ve. Prohibido `img`,
  `imagen`, `foto`, `provisional`, `final`, `new`, `copy`.
- `nn`: dos dígitos solo si hay varias variantes del mismo motivo; omítelo si no.
- Conserva la extensión original en minúsculas; no conviertas el formato.
- Quita sufijos de WordPress de dimensiones (`-600x137`, `-200x125`, `-1`).
  Si son recortes distintos, conserva ambos con `nn` distinto y explícalo.

Ejemplos:

```
banner_serfruit_home81.jpg                  -> portada-hero-linea-industrial-01.jpg
serfruit-fresas_0008.jpg                    -> portada-hero-linea-fresas-02.jpg
mundo.jpg                                   -> portada-tarjeta-mundo.jpg
imagen-provisioanal-1.jpg                   -> portada-tarjeta-sectores.jpg
01-373-logo-actel-grup-vertical-200x125.jpg -> cliente-logo-actel-grup-01.jpg
serfruit-logo-mas-30-anyos2-600x137-1.png   -> marca-logo-35-anos.png
Andpatfrut.png                              -> cliente-logo-andpatfrut.png
```

Proceso obligatorio:

1. Inventario de archivos usados / no usados / dudosos (incluye `public/images/varias/`).
   **No borres nada**: reporta los no usados.
2. Detecta colisiones al pasar a minúsculas o nombres destino repetidos. Si hay
   colisión, para y pregunta; nunca sobrescribas.
3. Renombra con `git mv`.
4. Actualiza TODAS las referencias de ruta: `src/content/**` (JSON y frontmatter
   Markdown), cadenas de ruta en `src/components/**`, `scripts/clone-serfruit.mjs`
   y README. Solo rutas: no cambies textos, `alt` ni contenido.
5. Genera `scripts/image-rename-map.json` con `[{old, new}]` para auditoría/deshacer.
6. Verifica: 0 nombres antiguos fuera del mapa; `npm run check`; `npm run build`;
   cada ruta `/images/...` del HTML generado existe en `dist/images/`.

## Checklist antes de dar un cambio por terminado

- [ ] `npm run check` y `npm run build` pasan.
- [ ] No queda ningún nombre de imagen antiguo fuera del mapa de renombrado.
- [ ] Todas las rutas `/images/...` del HTML generado existen en `dist/images/`.
- [ ] No se ha ejecutado `clone:serfruit` sobre contenido editado.
- [ ] No se han editado a mano archivos generados (`slug-map.ts`).
- [ ] No hay credenciales en el repo: el OAuth de GitHub/Netlify se configura en
      sus paneles; los secretos de Gitea Actions irán en Gitea; `.env` está ignorado.
- [ ] En producción, `/admin/` no se publica hasta configurar y verificar el OAuth
      real de Gitea (el bloque `backend` de Gitea sigue comentado y `app_id` es un
      marcador). En la web de pruebas de Netlify ya hay OAuth de GitHub y `noindex`.
- [ ] Se trabajó en worktree propio y se integró en `main`, la rama única.

## Pendiente / decisiones abiertas

1. Acceso FTP o SFTP al servidor alquilado y carpeta pública (`public_html`, `www`,
   `httpdocs`...). El cliente lo está consultando con su proveedor.
2. ¿El servidor tiene PHP/MySQL? (plan B si no hubiera FTP/SFTP).
3. Número y peso aproximado de vídeos propios (R2 vs servidor alquilado).
4. Migrar el parseo línea a línea de `[page].astro` y los `pageBanners` a campos
   editables antes de abrir el CMS a los editores.
5. Decisión cerrada: **Gitea autoalojado en el servidor alquilado**, no GitHub.
   Después del go-live la fuente de verdad es Gitea. `master` se conserva como
   espejo de `main` solo por compatibilidad; no se usa para trabajar ni publicar.
   Tras cada push a `main`, sincronízalo con `git push origin main:master`.
   Mientras tanto, el repo de pruebas es `aalcanizsf/Website-Astro-Prueba` en
   GitHub + Netlify (ver «Modo de trabajo actual»); GitHub no soporta PKCE, así
   que el login usa el OAuth de Netlify y no se reutilizará en producción.
