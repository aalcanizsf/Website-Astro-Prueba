# Plan de migración: pasos y decisiones

> Documento complementario a `human.md`. Explica qué hay que hacer para terminar
> la migración, qué hay que subir al repositorio y qué hay que preguntar al
> proveedor del servidor. Pensado para poder enseñárselo a dirección.

---

## 0. Resumen

> Hoy la web pública es WordPress y está en el servidor alquilado. Hemos
> construido una nueva web en Astro clonando la original y añadiéndole mejoras;
> **todavía no se ha publicado**. El objetivo es sustituir WordPress por esta
> nueva. El panel se sube junto con la web y permite cambiar textos e imágenes
> como en WordPress. Al guardar, el cambio queda registrado en **Gitea**, que
> instalaremos en ese mismo servidor, y (cuando esté el workflow) una tarea
> automática publica la web en un par de minutos. Ni las cuentas de los editores
> ni el historial dependen de la nube.

**Decisión cerrada:** usar **Gitea autoalojado en el servidor alquilado**, no GitHub.

El ahorro real es **dejar de pagar el mantenimiento de WordPress**, no el
mantenimiento del servidor. Ese puede seguirlo haciendo la empresa externa.

---

## 1. Por qué Gitea (y una corrección importante)

**Gitea/Forgejo es un servicio Git autoalojado**: guarda el código, el historial
y las cuentas de los editores en nuestro propio servidor. Sveltia lo soporta como
backend. **Con Gitea autoalojado el PKCE funciona directamente**: los editores
entran con su usuario de Gitea y no hace falta ningún servicio extra.

> Aclaración importante: Gitea se instalará en el servidor alquilado, junto a la
> web. No dependemos de ningún servicio Git externo.

---

## 2. Dónde vive el repositorio: decidido Gitea en el servidor alquilado

| Hoy | Después del corte |
| --- | --- |
| Web pública en WordPress | Web estática publicada desde `dist/` |
| Edición en WordPress | Edición en `/admin/` con Sveltia |
| Sin publicación de esta web | Gitea Actions publica `dist/` automáticamente |

Los editores **no necesitan estar en la misma red**: entran desde cualquier
navegador a `https://www.serfruit.com/admin/`, pulsan *Entrar con Gitea* y son
redirigidos a `https://gitea.serfruit.com`. El repositorio sigue siendo privado;
solo se expone la página de acceso.

Antes de empezar, preguntad a la empresa externa:

1. ¿El servidor es un **VPS con root/Docker** o es **hosting compartido solo FTP**?
2. ¿Quién gestiona el **DNS** de `serfruit.com` para crear `gitea.serfruit.com`?
3. ¿Los puertos **80 y 443** están libres, o ya hay un **Nginx/Apache** sirviendo
   `www.serfruit.com` al que hay que añadir un virtual host?
4. ¿Se puede instalar un **runner de Gitea Actions** en ese servidor?
5. ¿Quién hace actualizaciones y backups? El backup debe incluir la carpeta de
   datos de Gitea (repositorios,base de datos y configuración).
6. ¿Cuántos vídeos propios hay y cuánto pesan aproximadamente?

Si es hosting compartido sin Docker, Gitea no cabe: entonces se valoraría GitHub
o, como contingencia, generar `dist/` y subirlo por FTP.

---

## 3. Preparar el código y el repositorio

### Qué se sube al repo

- Código Astro: `src/`, `public/`, `astro.config.mjs`, `package.json`,
  `package-lock.json`, `.gitignore`.
- El panel: `public/admin/index.html` y `public/admin/config.yml`.
- Documentación: `AGENTS.md`, `human.md`, `migracion-pasos.md`.
- Contenido editable: `src/content/**` y `public/images/**`.

### Qué NO se sube

`node_modules/`, `dist/`, `.env`, `.astro/`, `scripts/migration-report.json`.
Ya está todo en `.gitignore`.

**La web visible no se aloja en el repositorio**: se genera en `dist/` y esa
carpeta es la que se copia al servidor. El panel va dentro, en `dist/admin/`.

### Instalar Gitea y subir el código

1. Instalar Gitea en el servidor alquilado con Docker (lo hace la empresa externa
   o nosotros) y exponerlo por HTTPS con Caddy o el proxy existente.
2. Abrir `https://gitea.serfruit.com`, completar el asistente con **SQLite**, crear
   el **usuario administrador**, activar 2FA y desactivar el registro público.
3. Crear la organización `serfruit` y el repositorio privado `web-serfruit`, con
   Actions activado. Usar `main` como rama por defecto, de trabajo y de publicación;
   `backend.branch` y el workflow deben apuntar a `main`.
4. Subir el código de este repositorio desde una copia local con acceso al
   servidor alquilado. No hace falta pasar por ningún servidor intermedio ni
   copiar archivos a mano:

```bash
git remote add gitea https://gitea.serfruit.com/serfruit/web-serfruit.git
git push gitea main
git push gitea master
```

Gitea guarda el repo en su propia carpeta de datos. En la copia local de trabajo
se cambia el remoto:

```bash
git remote set-url origin https://gitea.serfruit.com/serfruit/web-serfruit.git
git push -u origin main
```

`origin` es solo el apodo del repositorio remoto; cambiarlo **no es un merge**.

### Rama que publica: `main`

La web y el panel **son un único `build`**: no se suben por separado. Al ejecutar
`npm ci` → `npm run check` → `npm run build` se genera `dist/`, que contiene todo
el sitio y también `dist/admin/`. Se copia el contenido de `dist/` a la carpeta
pública y ya está.

La rama de publicación es **`main`**, porque es donde el panel hará los commits.
Punto crítico: **el workflow y `backend.branch` deben apuntar a la misma rama**.
Si el CMS guarda en `main` pero el workflow escucha otra rama, no se publica nada.

`master` se mantiene sincronizada con `main` solo por compatibilidad con clones
antiguos; no es la rama que dispara el deploy. Después del go-live, Gitea es la
fuente de verdad.

---

## 4. Configurar Gitea: CORS y OAuth

### CORS

El panel está en `www.serfruit.com` y llama a la API en `gitea.serfruit.com`:
el navegador lo considera otro sitio y hay que autorizarlo explícitamente.
En el `docker-compose.yml` de Gitea:

```yaml
- GITEA__cors__ENABLED=true
- GITEA__cors__ALLOW_DOMAIN=https://www.serfruit.com, https://serfruit.com
- GITEA__cors__HEADERS=Content-Type,User-Agent,Authorization,Accept
```

Y reiniciar con `docker compose restart gitea`. El dominio permitido es el de
**la web**, no el de Gitea. Si sale `Failed to fetch`, casi siempre es por aquí.

### App OAuth2

Esto se hace **dentro de Gitea**, no en Sveltia: entrar a
`https://gitea.serfruit.com` con el usuario administrador y abrir
**Administración → Aplicaciones → OAuth2 → Nueva aplicación**:

- Nombre: `Sveltia CMS - Serfruit`.
- **Redirect URI**: `https://www.serfruit.com/admin/` (con barra final; añadir
  también la variante sin `www` si aplica).
- **Desmarcar "Confidential"** → cliente público. Si se deja marcada, el login
  falla con `invalid empty client secret`.
- Copiar el **Client ID** (no hay Client Secret que guardar: se usa PKCE).

El `public/admin/config.yml` ya apunta a Gitea, de modo que la pantalla de acceso
es idéntica a producción. Solo falta sustituir el marcador `EL_CLIENT_ID` por el
Client ID real cuando la app OAuth ya esté creada:

```yaml
backend:
  name: gitea
  repo: serfruit/web-serfruit
  base_url: https://gitea.serfruit.com
  api_root: https://gitea.serfruit.com/api/v1
  app_id: EL_CLIENT_ID
  branch: main
  auth_methods: [oauth]      # oculta el botón de token
```

El Client ID es solo el identificador público de esa aplicación OAuth2: se puede
dejar en el repositorio. El Client Secret no se guarda porque la app se crea como
cliente público y Sveltia usa PKCE. Después de sustituir el marcador hay que
ejecutar `npm run build` (el demo sirve `dist/`, no los archivos fuente) y
recargar con Ctrl+Shift+R para probar el login real.

Hasta que Gitea no esté instalado, el botón de Gitea no funcionará, pero la
demo local sigue entrando con **Work with Local Repository**.

---

## 5. Ajustes pendientes del CMS antes de dar acceso a editores

- **Clientes y ajustes ya editables**: clientes en `src/content/clients/*.json` y teléfono/fax/LinkedIn/dirección en `src/content/settings/<idioma>.json`. `site.ts` ya no guarda esos datos; las cadenas del menú siguen en `ui.ts` y se muestran como solo lectura (`navLabel`) en Páginas del menú.
- **Páginas separadas en el panel**: «Páginas del menú» y «Páginas legales» filtran por `groupId` sobre la misma carpeta; no se mueven archivos. La vista previa se desactiva en clientes, legales y ajustes. La URL de Formspree no se edita en el CMS: se explica en la página propia «Contacto · Formspree».
- **Portada con bloques dinámicos**: `hero`, texto-imagen, tarjetas, vídeo,
  clientes y CTA, que el editor pueda añadir, quitar, reordenar y ocultar.
- **Refactor de `empresa`, `idi` y `clientes`**: su Markdown se parsea línea a
  línea; si se reescribe con el editor visual, el maquetado puede romperse sin
  que salga ningún error. Los sectores ya se editan como colección propia.
- **`pageBanners`**: hoy un mapeo en el código prevalece sobre la imagen
  elegida en el CMS. Hay que hacerlo editable.

---

## 6. Backup y corte de WordPress a la web nueva

Hoy esta web no se ha publicado: este paso es el **corte**, no una publicación
rutinaria.

1. **Backup completo de WordPress**: archivos y volcado de MySQL, con fecha.
   Es el seguro para volver atrás.
2. Generar la web desde la rama que se vaya a publicar:
   `npm ci` → `npm run check` → `npm run build`. El resultado está en `dist/`.
3. Publicar **el contenido de `dist/`** en la carpeta pública, sustituyendo a
   WordPress. Ahí va también `admin/`, el panel. Si Gitea Actions ya está listo,
   lo hace el workflow; si no, es el único despliegue puntual antes de tenerlo.
4. Coordinar con la empresa externa dos detalles críticos:
   - Borrar o mover el `index.php` y el `.htaccess` de WordPress: pueden
     redirigir o ganarle a `index.html`.
   - Preguntar **qué archivo sirve por defecto en la raíz**, `index.php` o
     `index.html`.

Se puede dejar WordPress unos días en otra carpeta como copia de seguridad,
pero conviene sacarlo de la ruta pública cuanto antes.

---

## 7. Publicación automática con Gitea Actions

Gitea guarda el workflow pero no lo ejecuta: necesita un **runner**, un pequeño
programa que hace el trabajo. Se instala en el mismo servidor y se registra con
el token que da Gitea en **Administración → Actions → Runners**.

Workflow `.gitea/workflows/deploy.yml`:

```yaml
name: Publicar web
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm ci
      - run: npm run check
      - run: npm run build
      # Copiar dist/ a la carpeta pública. Si el runner está en el mismo
      # servidor, se monta esa carpeta como volumen y no hace falta FTP.
```

Si el runner estuviera fuera del servidor, harían falta los secretos
`FTP_HOST`, `FTP_USER`, `FTP_PASSWORD` y `FTP_PATH`, creados en
**Ajustes del repo → Actions → Secrets**. Nunca en el código.

**Prueba final**: entrar en `https://www.serfruit.com/admin/`, editar una
noticia, guardar, ver el commit en Gitea, ver el workflow terminar y comprobar
que la web cambia en 1-2 minutos. Probar también desde fuera de la oficina.

---

## 8. Usuarios y permisos

- **Una cuenta por editor en Gitea**, con permiso de escritura en el repo.
  Nada de cuenta compartida. Con permiso de solo lectura no pueden entrar al CMS.
- Activar **2FA** y desactivar el registro público en Gitea.
- **No proteger la rama publicada con pull requests obligatorios**, porque
  choca con la decisión de publicar directamente.
- No hay borradores ni aprobación: se publica directamente y se deshace por Git.

---

## 9. Dónde están físicamente los archivos nuevos

| Tipo | Dónde se guarda | Dónde se publica |
| --- | --- | --- |
| Artículos / páginas | `src/content/<idioma>/<slug>.md` en el repo Gitea | HTML en `dist/`, copiado al servidor |
| Imágenes | El editor las arrastra al CMS → `public/images/` en el repo | `<raíz pública>/images/` en el servidor |
| Vídeos de YouTube/Vimeo | Solo la URL en el contenido | No se sube archivo |
| Vídeos propios | Cloudflare R2 o servidor alquilado | Solo la URL se pone en el CMS |
| Panel de edición | `public/admin/` en el repo | `dist/admin/` en el servidor |

El editor **no usa FTP**. Repo, imágenes originales e historial están en el
servidor alquilado; la copia publicada está en la carpeta pública del mismo
servidor.

---

## 10. Antes de entregar el panel a la gente

- Formación corta: crear una entrada, pestañas ES/EN/FR, biblioteca de medios,
  enlaces internos eligiendo `groupId` y nunca pegando URLs.
- Prueba de guardado en los tres idiomas y de login desde fuera de la oficina.
- Prueba de revertir un commit para demostrar que se puede deshacer.
- Confirmar que las imágenes antiguas se renombraron sin dejar rutas rotas.

---

## 11. Checklist de preguntas para la empresa externa

- [ ] ¿VPS con root/Docker o hosting compartido solo FTP?
- [ ] ¿Quién gestiona el DNS para crear `gitea.serfruit.com`?
- [ ] ¿Puertos 80/443 libres o hay que añadir un virtual host a Nginx/Apache?
- [ ] ¿Se puede instalar un runner de Gitea Actions?
- [ ] ¿Host, puerto, usuario y clave FTP/SFTP? (solo si el runner está fuera)
- [ ] ¿Ruta pública exacta (`public_html`, `www`, `httpdocs`...)?
- [ ] ¿Se sirve por defecto `index.php` o `index.html` en la raíz?
- [ ] ¿El backup incluye la carpeta de datos de Gitea?
- [ ] ¿Cuántos vídeos propios hay y cuánto pesan aproximadamente?

---

## 12. Secuencia de trabajo resumida

1. Preguntar a la empresa externa (punto 11).
2. Instalar Gitea con Docker en el servidor alquilado.
3. Crear el `Caddyfile` al lado del `docker-compose.yml`, o añadir el virtual host
   a Nginx/Apache.
4. Abrir `https://gitea.serfruit.com` → asistente → usuario administrador →
   organización `serfruit` y repo privado `web-serfruit` → activar Actions.
5. Subir el código de este repositorio a Gitea desde una copia local con acceso
   al servidor alquilado (`git remote add gitea ...` y `git push gitea main`).
   Sin pasar por otros servidores ni copiar archivos a mano. `master` se
   sincroniza con `main` solo por compatibilidad. Publicar desde `main`.
6. Activar CORS y reiniciar Gitea.
7. En **Gitea**, crear la app OAuth2 y copiar el Client ID.
8. Sustituir `EL_CLIENT_ID` por el Client ID real en `public/admin/config.yml` (el backend `gitea` y `auth_methods: [oauth]` ya están puestos). El Client ID es público; no guardar Client Secret ni tokens. Después, `npm run build` y Ctrl+Shift+R en el demo.
9. En **Gitea**, crear los usuarios editores con permiso *Write*.
10. Registrar el runner, añadir el workflow y probar el ciclo completo.

---

## 13. Handoff para el siguiente agente: propuestas para ampliar el CMS

Trabajar en `main`, la rama única. No ejecutar `npm run clone:serfruit`: borra contenido editado.

### Antes de dar acceso a editores

1. **Clientes**: hecho. Están en `src/content/clients/*.json` (sin pestañas ES/EN/FR), con `name`, `logo`, `href`, orden y flags de rejilla y carrusel.
2. **Ajustes del sitio**: hecho. Teléfono, fax, LinkedIn y dirección en `src/content/settings/<lang>.json`, leídos con `getSiteSettings(lang)`. `navGroups`/`legalGroups` siguen en código y las cadenas `nav.*` en `ui.ts`.
3. **Páginas del menú y legales**: hecho. Dos colecciones con `filter` por `groupId` sobre `src/content/pages`; `navLabel` copia `nav.*` y es de solo lectura. Colecciones `clients` y `settings` ya están en `src/content.config.ts` y en `public/admin/config.yml`.
4. **Portada por bloques**: sustituir las claves fijas por una lista ordenada `blocks` con `type`, `order` y `enabled` (`hero`, `texto-imagen`, `tarjetas`, `vídeo`, `clientes`, `cta`). Un tipo nuevo lo añade un desarrollador.
5. **Páginas frágiles**: migrar el parseo línea a línea de `src/pages/[lang]/[page].astro` (`empresa`, `idi`, `clientes`) y el mapeo `pageBanners`/`DEFAULT_PAGE_BANNER` a campos estructurados, o excluir esas páginas del editor libre. Los sectores ya son una colección separada.
6. **Campos nuevos en el esquema**: SEO (`metaTitle`/`metaDescription`), `date`, `featured`, `videoUrl` y `videoPoster`. Los vídeos propios se referencian por URL; nunca MP4 en el repo.
7. **Enlaces internos**: widget desplegable por `groupId`; prohibido pegar URLs a mano para no romper `navPath`/`swapLocale`/hreflang.

### Integración Gitea

8. Instalar Gitea, DNS/HTTPS de `gitea.serfruit.com`, CORS y app OAuth2 con *Confidential* desmarcado; copiar el Client ID a `app_id` (sustituyendo `EL_CLIENT_ID`).
9. Crear `.gitea/workflows/deploy.yml` con `branches: [main]`, registrar `act_runner` y probar commit → web actualizada → revertir.
10. Crear usuarios editores con permiso *Write*, sin PRs obligatorias. Definir backup de la carpeta de datos de Gitea.

### Mejoras de uso

11. Biblioteca de medios con campo `alt`, arrastrar y validación del convenio de nombres de imágenes.
12. Decidir vídeos propios: Cloudflare R2 vs servidor alquilado, según número y peso.
13. Formación: la opción *Work with Local Repository* no se puede ocultar por configuración; explicar que es solo para desarrolladores.
14. Prueba interactiva real en navegador: guardar un cambio, verlo publicado y deshacerlo desde el historial de Gitea.
