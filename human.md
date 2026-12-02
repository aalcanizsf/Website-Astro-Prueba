# La web de Serfruit: cómo funciona y cómo vamos a migrarla

> Documento explicativo para personas no técnicas. Resume qué es la web hoy, qué
> vamos a cambiar, por qué y qué necesitamos de cada parte para poder entregarla.

---

## 1. En una frase

Hoy la web pública de Serfruit está hecha en **WordPress**. Hemos construido una
nueva web estática partiendo de una copia de la original y añadiéndole mejoras:
panel de edición visual, clientes y sectores separados, ajustes del sitio
editables y una página 404 propia. **Todavía no se ha publicado**: ahora mismo se
prueba solo en local. El objetivo es sustituir la web de WordPress por esta nueva.

Lo importante: la nueva web sigue siendo **estática** (sin base de datos) y se
publicará en el mismo servidor. No empezamos de cero: es un clon mejorado. El
cambio afecta a **qué web ve el público**, a **cómo se edita** y a **cómo se
publica**. El panel elegido es **Sveltia CMS**, gratuito y sin servidores nuevos.

---

## 2. Por qué usamos Gitea y no GitHub

El panel elegido, **Sveltia CMS**, es el sucesor gratuito y de código abierto de Netlify/Decap CMS. Para guardar los cambios necesita un sistema de versiones (Git). Cada vez que un editor pulse «Guardar», se crea un **commit**: un registro con qué se cambió, quién lo cambió y cuándo.

Técnicamente acepta GitHub, GitLab, Gitea o Forgejo. Habíamos pensado en GitHub, pero se decidió usar **Gitea instalado en el servidor alquilado donde ya está la web**, porque así:

- El código, el historial y las cuentas de los editores **están en nuestro servidor**, no en la nube.
- Los editores entran con su **usuario de Gitea** desde cualquier navegador, mediante un acceso seguro, sin depender de un servicio externo de autenticación.
- La publicación automática la hace **Gitea Actions** en ese mismo servidor.

El código de este proyecto se trabaja en **`main`**. Para el panel elegimos
**Gitea instalado en el servidor alquilado donde está la web**, porque así el
código, el historial y las cuentas de los editores quedan en nuestro servidor.
Después del go-live, Gitea es la fuente de verdad.

> Matiz importante: durante las pruebas en local usamos el modo local de Sveltia, que **no pide login**. Ese modo es solo de desarrollo. **No se debe desplegar** el panel con autenticación falsa.

---

## 3. Qué es Sveltia CMS y por qué se parece a WordPress

Es un panel de edición que se sirve **dentro de la propia web**, en `/admin/`. No es un subdominio, no es un proyecto aparte y no necesita un servidor de aplicación ni una base de datos.

Lo que verán los editores:

- Menú lateral con: **Portada, Páginas del menú, Páginas legales, Proyectos, Sectores, Clientes, Noticias, Ajustes del sitio, Guía rápida, Contacto · Formspree y Medios**.
- En «Páginas del menú» el listado muestra el texto que aparece en la navegación (Compañía, Soluciones, I+D+i…). Es de solo lectura: el menú lo controla el código.
- En «Contacto · Formspree» se explica el formulario y a quién pedir acceso; no permite cambiar la URL de envío.
- Listas de entradas con búsqueda y botón de **Nuevo**.
- Formularios con campos: título, descripción, imagen, fecha, texto enriquecido con vista previa, campos SEO (`metaTitle` / `metaDescription`).
- **Pestañas ES / EN / FR** dentro de cada entrada.
- Biblioteca de imágenes con arrastrar y soltar y campo de texto alternativo (`alt`).
- Vista previa del Markdown sin ver la sintaxis.

Limitación a explicar: **Sveltia no es WordPress y no tiene plugins**. Si en el futuro queremos un tipo de bloque visual nuevo, lo añade un desarrollador. Los editores pueden añadir, quitar, reordenar y ocultar bloques de los tipos que ya existan.

---

## 4. Cómo se hará el cambio (de WordPress a la web nueva)

Hoy no hay nada de esta web en producción: la web visible sigue siendo la de
WordPress. El primer despliegue será el **corte**: publicar esta nueva en lugar
de la antigua. Antes se hace un backup de WordPress. Si Gitea Actions ya está
funcionando, es el propio workflow quien publica `dist/`; si no, ese primer
despliegue se hace de forma puntual y después ya no se repite.

Después del corte, el día a día será este:

1. El editor abre `https://www.serfruit.com/admin/` y pulsa **Entrar con Gitea**.
2. El navegador le lleva a `https://gitea.serfruit.com`, comprueba su usuario y contraseña y vuelve al panel.
3. Edita el contenido y pulsa **Guardar**.
4. Sveltia crea un **commit** en el repositorio, que está en el servidor alquilado.
5. Gitea Actions ejecuta automáticamente: `npm ci` → `npm run check` → `npm run build`.
6. Publica la carpeta generada `dist/` en la carpeta pública del servidor (sin FTP si el runner está en el mismo servidor).
7. La web pública se actualiza en aproximadamente **1-2 minutos**.

Decisiones ya acordadas que conviene repetir a los editores:

- **Todos los editores publican directamente**. No hay borradores, ni aprobación, ni flujo editorial.
- **La misma persona edita los tres idiomas**. No hace falta repartir permisos por idioma.
- **Git es el historial**. Si se quiere deshacer algo, se hace desde el historial del repositorio.

> Nota para los responsables técnicos: la rama única de trabajo y publicación es `main`, y el CMS y el workflow apuntan a `main`. La web y el panel se generan juntos en `dist/`; no se suben por separado. Copiar `dist/` al servidor solo sería el despliegue inicial si el corte se hiciera antes de tener Gitea Actions, o una contingencia puntual. El flujo normal es **Guardar en `/admin/` → commit → Gitea Actions → `dist/` publicado**. `master` se mantiene sincronizada solo por compatibilidad; no dispara el deploy.

### ¿Dónde se guardan los cambios?

En producción se guardan en **Gitea**, que está en el servidor alquilado. No hay que hacer nada en ningún otro servidor: para que la web se actualice, basta con guardar desde el panel.

---

## 5. Día a día: crear y editar contenido

### Entrar

En producción: abrir **`https://www.serfruit.com/admin/`** e iniciar sesión con el usuario de Gitea que nos den. La página de login aparece en `gitea.serfruit.com`; es normal, es el sistema que guarda las cuentas.

En pruebas locales: abrir `http://127.0.0.1:4323/admin/` en Chrome, Edge o Brave, pulsar **"Work with Local Repository"** y elegir la carpeta del proyecto. Solo para desarrollo. La pantalla ya muestra el acceso de Gitea y no el de token, pero el botón de Gitea no funcionará hasta que esté instalado.

> En producción se usa `/admin/`, que es la dirección registrada para el acceso.

### Crear una noticia, proyecto o página

1. En el menú, entrar en **Noticias**, **Proyectos** o **Páginas**.
2. Pulsar **Nuevo**.
3. Rellenar título, descripción, imagen y los campos propios (fecha en noticias, categoría en proyectos).
4. Escribir el contenido en el editor de texto con vista previa.
5. Cambiar a las pestañas **English** y **Français** y traducir.
6. Revisar los campos SEO.
7. Pulsar **Guardar**. El cambio se publica solo.

### Editar algo que ya existe

Buscar la entrada en la lista, abrirla, modificar lo necesario, guardar. No hace falta pedir permiso a nadie ni avisar a otro editor.

### Enlaces internos: regla importante

Los enlaces a otras páginas de la web se eligen **desde un desplegable que muestra el `groupId`** (el identificador de la entrada en español). **Nunca se pega una URL a mano.**

¿Por qué? Porque el selector de idioma y las etiquetas de idioma de la web (`hreflang`) se calculan a partir de ese identificador. Si se pega una URL en inglés dentro de la versión francesa, el enlace se rompe al cambiar de idioma.

### Traducciones

Las traducciones se emparejan por `groupId`, no por el nombre del archivo. Eso permite que los archivos se llamen distinto en cada idioma (`about-us.md`, `a-propos-de-nous.md`) y que el CMS los siga reconociendo como la misma entrada. El panel avisará si falta alguna traducción.

---

## 6. Imágenes

La biblioteca de medios permite subir imágenes arrastrándolas, verlas y rellenar el texto alternativo. Las imágenes se guardan en la carpeta `public/images` del repositorio en Gitea y se publican en `/images/` del servidor.

Estamos normalizando los nombres con este patrón:

```
{grupo}-{descripcion}-{nn}.{extension}
```

- Minúsculas, sin tildes, sin espacios, solo guiones, caracteres ASCII y máximo 60 caracteres.
- Grupos permitidos: `marca`, `portada`, `pagina`, `proyecto`, `noticia`, `cliente`, `icono`, `fondo`, `video`.
- `descripcion`: 2-4 palabras en español que digan qué se ve. Prohibido `img`, `imagen`, `foto`, `provisional`, `final`, `new`, `copy`.
- `nn`: dos dígitos solo si hay varias variantes del mismo motivo.
- Se conserva la extensión original en minúsculas y se quitan los sufijos de dimensiones de WordPress (`-600x137`, `-200x125`, `-1`).

Estamos revisando el renombrado con un mapa `old → new` para auditar y deshacer. **No se borra ninguna imagen**: las que no se usan se reportan.

---

## 7. Vídeos

Hay dos casos muy distintos y hay que explicarlos bien:

### Vídeos incrustados (YouTube / Vimeo)

Se pega la URL del vídeo y se elige una imagen de portada. El panel valida la URL y muestra una vista previa. **No se sube el archivo de vídeo**. Es lo recomendable si el vídeo ya está publicado en esas plataformas.

### Vídeos propios

**No guardamos MP4 en el repositorio**, aunque ahora sea Gitea y no GitHub: los archivos son grandes, hinchan el repositorio y complican los backups. En su lugar:

- Se suben a **Cloudflare R2** (tiene capa gratuita) o al **servidor alquilado**.
- En el CMS solo se guarda la **URL** resultante.

Para decidir entre R2 y el servidor necesitamos saber **cuántos vídeos hay y cuánto pesan aproximadamente**.

---

## 8. Lo que necesitamos de vosotros

Checklist de todo lo que hay que facilitar o decidir:

- [ ] **Backup de WordPress** (archivos y base de datos) y ventana acordada para el corte.
- [ ] Confirmar que esta nueva web **no se ha publicado todavía** y que el primer despliegue sustituirá a WordPress.
- [ ] **Gitea instalado en el servidor alquilado**, con HTTPS en `gitea.serfruit.com`.
- [ ] **Una cuenta de Gitea por editor** con permiso de escritura en el repositorio. No compartir credenciales.
- [ ] **Datos de acceso FTP/SFTP** al servidor alquilado: servidor, usuario, contraseña o clave, y carpeta pública (`public_html`, `www`, `httpdocs`...). Solo harán falta si el runner no está en el mismo servidor.
- [ ] **Configurar los secretos en Gitea Actions** (si hay FTP) para que pueda publicar. Nunca poner credenciales en el código.
- [ ] Confirmar si el servidor es **VPS con Docker** y quién gestiona DNS, certificados y backups (incluida la carpeta de datos de Gitea).
- [ ] Decir **cuántos vídeos propios hay y su peso aproximado** para elegir R2 o servidor.
- [ ] Aceptar que **no hay borradores ni revisión**: se publica directamente y se deshace por Git si hace falta.
- [ ] Aceptar que **una misma persona edita ES/EN/FR**.
- [ ] Dar luz verde para **refactorizar antes de entregar el panel** a editores reales (punto 9).

---

## 9. Trabajo pendiente antes de entregar el panel a los editores

1. **Panel local ya creado**: configuración de Sveltia en `public/admin/`, con Noticias, Proyectos, Sectores, Clientes, Páginas del menú, Páginas legales, Portada y Ajustes del sitio. Está en `main`, la rama única del proyecto; `master` solo se mantiene sincronizada por compatibilidad. No toca el código de la web.
2. **Clientes y ajustes ya editables**: los clientes están en `src/content/clients/*.json`, con flags para la rejilla y el carrusel; el teléfono, el fax, LinkedIn y la dirección están en `src/content/settings/<idioma>.json`. Las cadenas del menú siguen en `ui.ts` (TypeScript) y aparecen como solo lectura en el panel.
3. **Portada con bloques dinámicos**: en lugar de claves fijas, una lista ordenada de bloques (`hero`, texto-imagen, tarjetas, vídeo, clientes, CTA) que el editor puede añadir, quitar, reordenar y ocultar.
4. **Refactor de tres páginas**: `empresa`, `idi` y `clientes` tienen contenido que se lee línea a línea. Si un editor las reescribe con el editor visual, el maquetado puede romperse **sin que aparezca ningún error**. Hay que migrarlas a campos estructurados o excluirlas del editor de texto libre. Los sectores ya se editan como colección propia.
5. **Imágenes de cabecera editables**: ahora hay un mapeo en el código que prevalece sobre la imagen elegida en el CMS. Hay que hacerlo editable antes de dar acceso.
6. **Gitea, OAuth y Actions**: instalar Gitea, crear la app OAuth2 como cliente público, configurar CORS, poner el Client ID real en el `backend` del panel, registrar el runner y crear el workflow. El Client ID es un identificador público parecido al nombre de la aplicación; no es una contraseña y no hay Client Secret que guardar. El CMS y el workflow deben apuntar a `main`, que es la rama desde la que se publicará.

---

## 10. Riesgos y precauciones que hay que conocer

- No hay un **login de prueba** en el repo: la demo local usa «Work with Local Repository» y edita solo un clon local elegido en el navegador. En producción `/admin/` debe pedir login de Gitea; como es una web estática, no se publica hasta configurar el OAuth real.
- El script `npm run clone:serfruit` **borra y regenera contenido** desde la web original. Es una herramienta de migración inicial: **no se ejecutará una vez empiecen las ediciones**, porque borraría el trabajo de los editores.
- Las cuatro páginas del punto 9 no se deben editar con el editor visual hasta arreglarlas.
- Cambiar una imagen en el CMS puede no tener efecto todavía en esas cabeceras por el mapeo del punto 9.
- **Formspree no se configura en el panel**: la URL de envío está en `.env` y no se versiona. El responsable debe invitar a cada editor a Formspree con su propio usuario si quiere que consulte los mensajes; no se comparten contraseñas ni se guardan tokens en el repositorio.
- Si Gitea solo se ve desde la oficina, los editores no podrán entrar desde fuera: hace falta HTTPS público (o VPN).
- Si el corte se hace antes de tener Actions, o si el runner falla, existe una contingencia puntual: generar `dist/` y subirlo por FTP/SFTP. No es el flujo previsto; se usa solo para el despliegue inicial o un arreglo concreto.
- Sveltia es **gratuito y de código abierto**. El coste se mantiene prácticamente igual: el hosting actual y, si se usan vídeos propios, una capa gratuita de R2 o espacio en el servidor.

---

## 11. Cómo ver la demostración en el ordenador

No hace falta Gitea ni Docker para enseñar la web y el panel. Desde la carpeta del proyecto:

```bash
npm ci
npm run demo
```

Ese comando comprueba el código, genera la web y la sirve en el puerto 4323.

- **Web pública:** `http://127.0.0.1:4323/`
- **Panel de edición:** `http://127.0.0.1:4323/admin/`

En el panel hay que pulsar **“Work with Local Repository”** y elegir la carpeta raíz del proyecto. Después se puede crear una noticia de prueba, cambiar una imagen y guardar: se crea un commit real en Git. Con Chrome, Edge o Brave.

Dos detalles que hay que explicar durante la demo:

1. La pantalla ya es la de producción: muestra **“Entrar con Gitea”** y no ofrece token. Para la demo se pulsa **“Work with Local Repository”** porque Gitea todavía no está instalado; cuando lo esté, ese botón pedirá usuario y contraseña.
2. `preview` sirve la carpeta `dist/`, es decir, la web ya generada: no lee los archivos que estás editando. «Reconstruir» significa ejecutar `npm run build` para volver a generar `dist/`; después hay que recargar con Ctrl+Shift+R para evitar la caché. En el servidor lo hará Gitea Actions de forma automática.
3. Los commits de prueba se crean en `main`; es la misma rama que usará el panel en producción.

Para parar el servidor, pulsar `Ctrl+C` en la ventana de la terminal.
