# Seriart — web

Web estática de Seriart (rotulación, vinilo, serigrafía y gran formato, Dénia).
El contenido se edita desde **Pages CMS** y GitHub publica la web sola en cada cambio.

```
content/            ← textos y datos editables (JSON), los edita Pages CMS
assets/uploads/     ← fotos (las sube Pages CMS); inventario en docs/image-sources.md
assets/video/       ← vídeo de portada (lo sube Pages CMS)
assets/img/         ← logo y favicon
styles.css, main.js ← diseño y comportamiento
tools/              ← generador de la web
.pages.yml          ← qué se puede editar en el panel y cómo
.github/workflows/  ← publicación automática
_site/              ← web generada (no se sube a git)
```

## Cómo funciona

1. Alguien guarda un cambio en el panel → Pages CMS hace un commit en `main`.
2. El workflow `Publicar web` optimiza las fotos nuevas (WebP en 4 tamaños, con caché),
   genera las páginas en `_site/` y las publica en GitHub Pages. Tarda 1–2 minutos.

La **estructura** (qué servicios existen, sus URLs y el diseño) está en el código
(`tools/content.js`, `tools/generate-site.js`, `tools/build.js`). El panel solo
edita contenido, así que no se puede romper la maqueta desde ahí. Si falta una
foto o un campo, la web se genera igualmente y el aviso sale en el log del workflow.

## Diseño

La regla está al principio de `styles.css`: donde un color liso toca una foto, la junta es
una diagonal con la inclinación de las franjas de la furgoneta. Las fotos van a sangre y
sin esquinas redondeadas; solo se redondean botones y campos.

Algunas piezas de la portada salen solas del contenido del panel:

- **La portada** empieza con la «Foto de portada» del panel (la furgoneta de Seriart) y sigue con los
  seis servicios principales (`SHOW` en `tools/build.js`): cada nombre enseña la foto principal de ese servicio. Si se
  sube un vídeo de portada en Datos generales, el vídeo ocupa su lugar.
- **¿Qué necesitas?** tiene una ficha por servicio, con su foto principal. En móvil salen las 8 primeras y un
  botón enseña el resto. Los botones, el orden y los tamaños están en `tools/build.js` (`PURPOSES`, `WALL`, `WALL_SIZE`).
- **Han pasado por aquí**: los «Logos de clientes» de «Contacto y portada». Salen todos en el mismo azul (el PNG
  se usa como plantilla, por eso el fondo tiene que ser transparente) y cada uno abre el trabajo que lleva
  su nombre en el título.
- **Antes y después**: los coches de «Antes y después (inicio)».
- **Recién salido del taller**: trabajos marcados «Mostrar en inicio».
- **Los números de carreras**: los 4 primeros trabajos de Competición con dorsal.
  Si el dorsal solo tiene seises y nueves, gira al pasar el ratón.

El **mapa de Contacto** es un dibujo propio (`assets/img/mapa-taller.svg`) hecho con datos de
OpenStreetMap: no carga nada de Google ni pone cookies. Está dibujado para la dirección actual.
Si el taller se muda y se cambia en el panel, el mapa desaparece solo hasta redibujarlo; las
instrucciones están al principio de `tools/make-map.js`. La atribución a OpenStreetMap es obligatoria.

## Trabajar en local

```bash
node tools/optimize-images.js   # fotos → .cache/img (solo las nuevas o cambiadas)
node tools/build.js             # genera _site/
node tools/dev-server.js 8792   # http://localhost:8792
```

Necesita Node 22 y Chrome instalado (se usa en modo headless para convertir las fotos).

## Puesta en marcha del panel (una sola vez)

1. Entra en <https://app.pagescms.org> con tu cuenta de GitHub e instala la app de
   Pages CMS en el repositorio `AlexSivera/seriart`.
2. Abre el repositorio en el panel → **Settings → Collaborators** e invita a tu tío
   **por email**: no necesita cuenta de GitHub, entra con un enlace que le llega al correo.
3. En *Settings → Pages* del repositorio, la fuente debe ser **GitHub Actions**.

## Dominio

`seriart.es` está en DonDominio, apuntando a GitHub Pages, y redirige a
`https://www.seriart.es`. El dominio y *Enforce HTTPS* se configuran en *Settings → Pages*.
No hace falta ningún archivo `CNAME`: al publicar con GitHub Actions se ignora.

## Estadísticas

Visitas y clics de contacto (WhatsApp, teléfono, email y formularios enviados) en
<https://seriart.goatcounter.com>, sin cookies. El código de la cuenta está en `goatcounter`
de `config.json`; vacío, no se mide nada. Para no contar tus propias visitas, abre una vez
`https://www.seriart.es/#toggle-goatcounter` en cada navegador.

## Pendiente

- **Web3Forms**: crea la clave en <https://web3forms.com> con el email que recibirá
  las solicitudes y ponla en `web3formsKey` de `config.json` (fuera del panel a propósito,
  para que nadie la borre al guardar). Sin clave, los formularios abren el correo del visitante.
- Si algún día se aloja en otro sitio (p. ej. Hostinger), basta con subir el
  contenido de `_site/`.
