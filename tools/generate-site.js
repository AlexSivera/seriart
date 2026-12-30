/* Build helpers — shared partials for every page.
   Pages are assembled in tools/build.js. Editable content lives in content/
   (edited from Pages CMS) and is loaded by tools/content.js.
   Output is plain, static HTML written to _site/ (the folder that is deployed). */
"use strict";
const fs = require("fs");
const path = require("path");
const { load } = require("./content.js");
const MAPA = require("./mapa.json");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "_site");
const V = String(Date.now()).slice(0, 10); // cache-buster, new on every build

const CONTENT = load();
const S = CONTENT.site;

/* ---------------------------------------------------------------------------
   Business data — from content/sitio.json (also written to lib/manifest.js)
   --------------------------------------------------------------------------- */
const BRAND = {
  name: "Seriart",
  email: S.email,
  phoneDisplay: S.phoneDisplay,
  phoneHref: S.phoneHref,
  whatsappNumber: S.whatsappNumber,
  whatsappDisplay: S.whatsappDisplay,
  whatsappText: "Hola, me gustaría pedir presupuesto para un proyecto.",
  street: S.street,
  postalCode: S.postalCode,
  city: S.city,
  province: S.province,
  address: S.address,
  hours: S.hours,
  hoursNote: S.hoursNote,
  legalName: S.legalName,
  taxId: S.taxId,
  social: S.social,
  founded: 2002,
  siteUrl: "https://www.seriart.es",
  /* Web3Forms access key (https://web3forms.com). While empty, forms fall back
     to opening the visitor's mail app with the message already written. */
  web3formsKey: S.web3formsKey,
  /* GoatCounter code (the "x" in x.goatcounter.com). While empty, nothing is measured. */
  goatcounter: S.goatcounter,
  /* Hero timelapse: `src` is shown muted and looped; `poster` until it plays
     and whenever the visitor prefers reduced motion. */
  heroVideo: S.heroVideo
};

/* ---------------------------------------------------------------------------
   Helpers
   --------------------------------------------------------------------------- */
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function rel(depth, p) { return (depth > 0 ? "../".repeat(depth) : "") + p; }
function write(filePath, html) {
  const full = path.join(OUT, filePath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, html, "utf8");
}
function waHref(text) {
  return "https://wa.me/" + BRAND.whatsappNumber + "?text=" + encodeURIComponent(text || BRAND.whatsappText);
}

/* Responsive images: manifest written by tools/optimize-images.js, keyed by
   source path ("assets/uploads/foto.jpg"). WebP files end up in assets/opt/. */
let IMG_MANIFEST = {};
try { IMG_MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, ".cache/img/manifest.json"), "utf8")); } catch (e) { /* not generated yet */ }
const usedOriginals = new Set();
const usedOpt = new Set(); // optimised photos that some page shows: only these are deployed

function optUrl(depth, m, w) { usedOpt.add(m); return rel(depth, "assets/opt/" + m.base + "-" + w + ".webp"); }
function srcUrl(depth, file) { usedOriginals.add(file); return rel(depth, file.split("/").map(encodeURIComponent).join("/")); }
function imgLargest(depth, file) {
  const m = IMG_MANIFEST[file];
  if (!m || !m.widths.length) return srcUrl(depth, file);
  return optUrl(depth, m, m.widths[m.widths.length - 1]);
}
/* Absolute URL for og:image (social previews) */
function imgAbsolute(file) {
  const m = IMG_MANIFEST[file];
  if (!m || !m.widths.length) { usedOriginals.add(file); return BRAND.siteUrl + "/" + file; }
  usedOpt.add(m);
  return BRAND.siteUrl + "/assets/opt/" + m.base + "-" + m.widths[Math.min(1, m.widths.length - 1)] + ".webp";
}
/* <img> with srcset. file = repo path; opts: sizes, eager, cls, attrs */
function pic(depth, file, alt, opts) {
  opts = opts || {};
  if (!file) return "";
  const m = IMG_MANIFEST[file];
  const load = opts.eager ? 'fetchpriority="high"' : 'loading="lazy"';
  const cls = opts.cls ? ` class="${opts.cls}"` : "";
  const extra = opts.attrs ? " " + opts.attrs : "";
  if (!m || !m.widths.length) {
    return `<img${cls} src="${srcUrl(depth, file)}" alt="${esc(alt)}" ${load} decoding="async"${extra}>`;
  }
  const srcset = m.widths.map((w) => `${optUrl(depth, m, w)} ${w}w`).join(", ");
  return `<img${cls} src="${optUrl(depth, m, m.widths[0])}" srcset="${srcset}" sizes="${opts.sizes || "100vw"}" width="${m.w}" height="${m.h}" alt="${esc(alt)}" ${load} decoding="async"${extra}>`;
}

/* Width / height of a photo (4:3 when it isn't optimised yet) */
function ratio(file) {
  const m = IMG_MANIFEST[file];
  return m && m.w && m.h ? m.w / m.h : 4 / 3;
}
/* Point of interest of photos whose subject isn't centred, for cropped frames */
const FOCUS = {
  "mural-mar": "50% 10%", "valla-buenavista": "60% 62%", "camiseta-pereto": "50% 40%",
  "impresora-mimaki": "50% 22%", "bambi-letras": "50% 45%", "furgoneta-seriart": "62% 42%",
  "mena-rotulo": "50% 100%", "chaqueta-garcia-pellicer": "50% 59%", "furgoneta-seyma-perfil": "50% 38%",
  "aplicando-vinilo": "50% 38%", "peugeot-106-capo": "50% 60%", "canita-brava": "50% 42%",
  "techo-impreso-sala": "50% 40%", "camion-csr-lateral": "50% 80%", "trofeos-guadalest": "50% 50%", "villa-emilia-photocall": "50% 40%"
};
function focus(file) {
  const f = FOCUS[path.basename(file || "").replace(/\.\w+$/, "")];
  return f ? `style="object-position:${f}"` : "";
}

/* Justified photo rows: every photo keeps its own proportions and each row fills
   the full width. On small screens the rows dissolve into a two-column grid.
   items need a `src`; render(item, cls, style, sizes) returns the cell. */
function justified(items, render, target) {
  target = target || 3.2;
  const rs = items.map((it) => Math.min(2, Math.max(0.56, ratio(it.src))));
  const best = [0], cut = [0];
  for (let end = 1; end <= rs.length; end++) {
    best[end] = Infinity;
    for (let start = end - 1, sum = 0; start >= 0; start--) {
      sum += rs[start];
      /* A row with too little in it blows its photos up: worse than a tight one */
      const cost = best[start] + Math.pow(sum - target, 2) * (sum < target ? 4 : 1);
      if (cost < best[end]) { best[end] = cost; cut[end] = start; }
    }
  }
  const rows = [];
  for (let end = rs.length; end > 0; end = cut[end]) rows.unshift([cut[end], end]);
  /* Two-column packing for phones: a photo that would leave a hole takes the row */
  const full = rs.map((r) => r > 1.15);
  let open = -1;
  rs.forEach((r, i) => {
    if (r > 1.15) { if (open >= 0) full[open] = true; open = -1; } else open = open >= 0 ? -1 : i;
  });
  if (open >= 0) full[open] = true;
  return `<div class="jgrid">${rows.map(([a, b]) => {
    const sum = rs.slice(a, b).reduce((x, y) => x + y, 0);
    const cells = items.slice(a, b).map((it, k) => {
      const r = rs[a + k], share = r / sum;
      const sizes = `(min-width: 860px) ${Math.round(100 * share)}vw, ${full[a + k] ? 100 : 50}vw`;
      return render(it, full[a + k] ? " is-full" : "", `--r:${r.toFixed(4)}`, sizes);
    }).join("");
    return `<div class="jrow" style="--sum:${sum.toFixed(3)}">${cells}</div>`;
  }).join("")}</div>`;
}
/* Plain photos in justified rows, opening in the lightbox */
function photoRows(depth, images, group, opts) {
  opts = opts || {};
  return justified(images, (im, cls, style, sizes) => `<a class="photo reveal-wipe${cls}" style="${style}" href="${imgLargest(depth, im.src)}" data-lightbox-item="${group}" data-caption="${esc(im.alt)}" data-job="${esc(opts.job || im.alt)}">${pic(depth, im.src, im.alt, { sizes })}${opts.captions ? `<span class="photo-cap">${esc(im.alt)}</span>` : ""}</a>`, opts.target);
}
/* A job: cover photo + the rest of its photos, hidden, in the same lightbox group */
function jobLinks(depth, w, group) {
  return w.photos.map((p) => `<a hidden href="${imgLargest(depth, p.src)}" data-lightbox-item="${group}" data-caption="${esc(w.title + " · " + p.alt)}" data-job="${esc(w.title)}"></a>`).join("");
}
function workCard(depth, w, group, opts) {
  const n = w.photos.length + 1;
  return `<div class="work${opts.cls || ""}"${opts.id ? ` id="${opts.id}"` : ""}${opts.style ? ` style="${opts.style}"` : ""}${opts.filter ? ` data-filter-item="${w.cat}"` : ""}>
        <a class="work-link" href="${imgLargest(depth, w.src)}" data-lightbox-item="${group}" data-caption="${esc(w.title)}" data-job="${esc(w.title)}">
          <span class="work-media">${pic(depth, w.src, w.title, { sizes: opts.sizes, eager: opts.eager })}${n > 1 ? `<span class="work-count">${n} fotos</span>` : ""}</span>
          <span class="work-meta"><strong>${esc(w.title)}</strong>${opts.tag === false ? "" : `<span class="tag">${esc(w.tag)}</span>`}</span>
        </a>${jobLinks(depth, w, group)}
      </div>`;
}

/* ---------------------------------------------------------------------------
   Navigation data (header mega-menu, mobile nav, footer, sitemap)
   Structure fixed in tools/content.js; labels come from the content files.
   --------------------------------------------------------------------------- */
const CATEGORIES = CONTENT.categories.map((cat) => ({
  slug: cat.slug, label: cat.label, overview: "servicios/" + cat.slug + ".html",
  items: cat.subs.map((s) => ({ label: s.label, href: cat.slug + "/" + s.slug + ".html" }))
}));

/* ---------------------------------------------------------------------------
   Icons — one stroke weight (1.75) for the whole set
   --------------------------------------------------------------------------- */
const ICONS = {
  check: '<path d="m5 12.5 4.5 4.5L19 7.5" stroke-linecap="round" stroke-linejoin="round"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2" stroke-linecap="round"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.4"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  phone: '<path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L15 12l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2Z" stroke-linejoin="round"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/>',
  chevron: '<path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6 6 18" stroke-linecap="round"/>',
  prev: '<path d="m15 6-6 6 6 6" stroke-linecap="round" stroke-linejoin="round"/>',
  next: '<path d="m9 6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/>',
  play: '<path d="M8 5.5v13l10.5-6.5L8 5.5Z" fill="currentColor" stroke-linejoin="round"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-linecap="round" stroke-width="2.5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4V5Z" stroke-linejoin="round"/>'
};
function svgIcon(name, size) {
  const s = size || 20;
  return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">${ICONS[name] || ICONS.check}</svg>`;
}
const WHATSAPP_SVG = '<svg viewBox="0 0 32 32" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M16 3C9 3 3 9 3 16c0 2.4.7 4.7 1.9 6.7L3 29l6.5-1.8A13 13 0 0 0 16 29c7 0 13-6 13-13S23 3 16 3Zm0 23.6c-2.1 0-4.1-.6-5.9-1.7l-.4-.3-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 26.6 16 10.6 10.6 0 0 1 16 26.6Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.7c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4C10 11 9.5 12 9.5 13.4S10.6 16.3 10.8 16.6c.1.2 2.2 3.4 5.4 4.7 2 .8 2.8.9 3.8.8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4Z"/></svg>';

/* ---------------------------------------------------------------------------
   <head>
   --------------------------------------------------------------------------- */
function headBlock(depth, opts) {
  const canonical = BRAND.siteUrl + "/" + (opts.canonical || "");
  const ogImage = imgAbsolute(opts.ogImage || BRAND.heroVideo.poster);
  const preload = opts.preload
    ? (() => {
        const m = IMG_MANIFEST[opts.preload];
        if (!m || !m.widths.length) return `\n  <link rel="preload" as="image" href="${srcUrl(depth, opts.preload)}" fetchpriority="high">`;
        const set = m.widths.map((w) => `${optUrl(depth, m, w)} ${w}w`).join(", ");
        return `\n  <link rel="preload" as="image" type="image/webp" imagesrcset="${set}" imagesizes="${opts.preloadSizes || "100vw"}" fetchpriority="high">`;
      })()
    : "";
  return `<meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(opts.title)}</title>
  <meta name="description" content="${esc(opts.description)}">
  <link rel="canonical" href="${canonical}">
  <meta name="robots" content="${opts.noindex ? "noindex, follow" : "index, follow"}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Seriart">
  <meta property="og:url" content="${canonical}">
  <meta property="og:title" content="${esc(opts.title)}">
  <meta property="og:description" content="${esc(opts.description)}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:locale" content="es_ES">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#0d1822">
  <link rel="icon" href="${rel(depth, "assets/img/favicon.svg")}" type="image/svg+xml">
  <link rel="preload" href="${rel(depth, "assets/fonts/barlow-sc-700.woff2")}" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${rel(depth, "assets/fonts/barlow-400.woff2")}" as="font" type="font/woff2" crossorigin>${preload}
  <link rel="stylesheet" href="${rel(depth, "styles.css")}?v=${V}">
  <script>document.documentElement.classList.add("js")</script>`;
}

/* Structured data: the business on every page, plus whatever the page adds
   (breadcrumb, service, questions). opts.crumbs = same list the page shows. */
function schemaBlock(opts) {
  const abs = (p) => BRAND.siteUrl + "/" + (p === "index.html" ? "" : p);
  const business = {
    "@type": "LocalBusiness",
    "@id": BRAND.siteUrl + "/#negocio",
    "name": "Seriart",
    "image": imgAbsolute(BRAND.heroVideo.poster),
    "logo": BRAND.siteUrl + "/assets/img/logo-trim.png",
    "url": BRAND.siteUrl + "/",
    "telephone": BRAND.phoneHref,
    "email": BRAND.email,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": BRAND.street,
      "addressLocality": BRAND.city,
      "addressRegion": BRAND.province,
      "postalCode": BRAND.postalCode,
      "addressCountry": "ES"
    },
    ...(MAPA.direccion === BRAND.street ? { "geo": { "@type": "GeoCoordinates", "latitude": MAPA.lat, "longitude": MAPA.lon } } : {}),
    "areaServed": "ES",
    "foundingDate": String(BRAND.founded),
    "openingHoursSpecification": [{
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      "opens": "08:00",
      "closes": "14:00"
    }],
    "description": "Rotulación de vehículos y negocios, vinilo, serigrafía textil, ropa laboral e impresión de gran formato en Dénia, Alicante. Diseño, fabricación e instalación desde 2002."
  };
  if (BRAND.social.length) business.sameAs = BRAND.social.map((r) => r.url);
  const graph = [business];
  if (opts.crumbs) graph.push({
    "@type": "BreadcrumbList",
    "itemListElement": opts.crumbs.map((c, i) => ({ "@type": "ListItem", "position": i + 1, "name": c.label, "item": abs(c.href || opts.canonical || "") }))
  });
  if (opts.service) graph.push({
    "@type": "Service",
    "name": opts.service.label,
    "serviceType": opts.service.label,
    "description": opts.description,
    "url": abs(opts.canonical),
    "areaServed": "ES",
    "provider": { "@id": BRAND.siteUrl + "/#negocio" }
  });
  if (opts.faqs && opts.faqs.length) graph.push({
    "@type": "FAQPage",
    "mainEntity": opts.faqs.map((f) => ({ "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } }))
  });
  return `<script type="application/ld+json">
${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}
  </script>`;
}

/* ---------------------------------------------------------------------------
   Header + mega menu + mobile panel
   `current` = top-level section key for aria-current
   --------------------------------------------------------------------------- */
function headerNav(depth, current, overHero) {
  const L = (p) => rel(depth, p);
  const cur = (k) => (current === k ? ' aria-current="page"' : "");
  const megaCols = CATEGORIES.map(function (cat) {
    const links = cat.items.map((it) => `<li><a href="${L(it.href)}">${esc(it.label)}</a></li>`).join("");
    return `<div class="mega-col">
          <a class="mega-title" href="${L(cat.overview)}">${esc(cat.label)} ${svgIcon("arrow", 16)}</a>
          <ul>${links}</ul>
        </div>`;
  }).join("");

  const mobileGroups = CATEGORIES.map(function (cat, i) {
    const links = cat.items.map((it) => `<a href="${L(it.href)}">${esc(it.label)}</a>`).join("");
    return `<div class="mnav-group">
        <button class="mnav-link" type="button" data-mnav-sub aria-expanded="false" aria-controls="mnav-sub-${i}">${esc(cat.label)} ${svgIcon("chevron", 18)}</button>
        <div class="mnav-sub" id="mnav-sub-${i}" hidden>
          <a href="${L(cat.overview)}">Todo ${esc(cat.label.toLowerCase())}</a>${links}
        </div>
      </div>`;
  }).join("");

  return `<a class="skip-link" href="#main">Ir al contenido</a>
  <header class="site-header${overHero ? " is-over-hero" : ""}" data-header>
    <div class="header-inner">
      <a class="brand" href="${L("index.html")}"><span class="sr-only">Seriart, inicio.</span>
        <img class="brand-logo brand-logo--color" src="${L("assets/img/logo-trim.png")}" alt="" width="177" height="160">
        <img class="brand-logo brand-logo--white" src="${L("assets/img/logo-white.png")}" alt="" width="177" height="160"${overHero ? "" : ' loading="lazy"'}>
        <span class="brand-text"><strong>Rotulación y serigrafía</strong><span>Dénia · desde ${BRAND.founded}</span></span>
      </a>
      <nav class="nav-primary" aria-label="Principal">
        <button class="nav-link" type="button" data-mega-trigger aria-expanded="false" aria-controls="mega"${current === "servicios" ? ' data-current="true"' : ""}>Servicios ${svgIcon("chevron", 16)}</button>
        <a class="nav-link" href="${L("trabajos.html")}"${cur("trabajos")}>Trabajos</a>
        <a class="nav-link" href="${L("nosotros.html")}"${cur("nosotros")}>El taller</a>
        <a class="nav-link" href="${L("contacto.html")}"${cur("contacto")}>Contacto</a>
      </nav>
      <div class="header-actions">
        <a class="header-phone" href="tel:${BRAND.phoneHref}">${svgIcon("phone", 18)}<span>${esc(BRAND.phoneDisplay)}</span></a>
        <a class="btn btn-primary btn-sm" href="${L("presupuesto.html")}"><span class="hide-sm">Pedir presupuesto</span><span class="show-sm">Presupuesto</span></a>
        <button class="nav-toggle" type="button" data-nav-toggle aria-label="Abrir menú" aria-expanded="false" aria-controls="mnav">
          <span></span><span></span>
        </button>
      </div>
    </div>
    <div class="mega" id="mega" data-mega hidden>
      <div class="mega-inner">
        ${megaCols}
        <a class="mega-promo" href="${L("servicios.html")}">
          ${pic(depth, CONTENT.about.homeImg || CONTENT.categories[0].heroImg, "", { sizes: "320px" })}
          <span class="mega-promo-body"><strong>Todos los servicios</strong><span>De un llavero a la furgoneta entera.</span></span>
        </a>
      </div>
    </div>
  </header>
  <div class="mnav" id="mnav" data-mnav hidden>
    <nav class="mnav-inner" aria-label="Menú móvil">
      ${mobileGroups}
      <a class="mnav-link" href="${L("servicios.html")}">Todos los servicios</a>
      <a class="mnav-link" href="${L("trabajos.html")}">Trabajos</a>
      <a class="mnav-link" href="${L("nosotros.html")}">El taller</a>
      <a class="mnav-link" href="${L("contacto.html")}">Contacto</a>
      <div class="mnav-actions">
        <a class="btn btn-primary btn-block" href="${L("presupuesto.html")}">Pedir presupuesto</a>
        <a class="btn btn-outline btn-block" href="${waHref()}" target="_blank" rel="noopener">${WHATSAPP_SVG} WhatsApp</a>
        <a class="btn btn-outline btn-block" href="tel:${BRAND.phoneHref}">${svgIcon("phone", 18)} Llamar al ${esc(BRAND.phoneDisplay)}</a>
      </div>
    </nav>
  </div>`;
}

/* ---------------------------------------------------------------------------
   Footer
   --------------------------------------------------------------------------- */
const SOCIAL_LABEL = { instagram: "Instagram", facebook: "Facebook" };
function footer(depth) {
  const L = (p) => rel(depth, p);
  const services = CATEGORIES.map((cat) => `<li><a href="${L(cat.overview)}">${esc(cat.label)}</a></li>`).join("")
    + `<li><a href="${L("rotulacion/vehiculos.html")}">Rotulación de vehículos</a></li>`
    + `<li><a href="${L("serigrafia/ropa-laboral.html")}">Ropa laboral</a></li>`;
  return `<footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <img class="footer-logo" src="${L("assets/img/logo-white.png")}" alt="Seriart" width="177" height="160" loading="lazy">
          <p>Taller de rotulación, vinilo, serigrafía y gran formato. En Dénia desde ${BRAND.founded}.</p>
          ${BRAND.social.length ? `<p class="footer-social">${BRAND.social.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener">${SOCIAL_LABEL[r.key]}</a>`).join("")}</p>` : ""}
        </div>
        <div class="footer-col">
          <h2>Servicios</h2>
          <ul>${services}</ul>
        </div>
        <div class="footer-col">
          <h2>Seriart</h2>
          <ul>
            <li><a href="${L("trabajos.html")}">Trabajos</a></li>
            <li><a href="${L("nosotros.html")}">El taller</a></li>
            <li><a href="${L("presupuesto.html")}">Pedir presupuesto</a></li>
            <li><a href="${L("contacto.html")}">Contacto y cómo llegar</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h2>Contacto</h2>
          <ul class="footer-contact">
            <li><a href="tel:${BRAND.phoneHref}">${svgIcon("phone", 16)} ${esc(BRAND.phoneDisplay)}</a></li>
            <li><a href="${waHref()}" target="_blank" rel="noopener">${svgIcon("chat", 16)} WhatsApp ${esc(BRAND.whatsappDisplay)}</a></li>
            <li><a href="mailto:${BRAND.email}">${svgIcon("mail", 16)} ${esc(BRAND.email)}</a></li>
            <li><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BRAND.address)}" target="_blank" rel="noopener">${svgIcon("pin", 16)} ${esc(BRAND.street)}, ${esc(BRAND.city)}</a></li>
            <li class="footer-hours">${svgIcon("clock", 16)} ${esc(BRAND.hours)}</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} Seriart · ${esc(BRAND.city)}, ${esc(BRAND.province)}</span>
        <nav class="footer-legal" aria-label="Legal">
          <a href="${L("legal.html")}#aviso-legal">Aviso legal</a>
          <a href="${L("legal.html")}#privacidad">Privacidad</a>
          <a href="${L("legal.html")}#cookies">Cookies</a>
        </nav>
      </div>
    </div>
  </footer>`;
}

/* Always-at-hand contact. Phones: a bar (call and WhatsApp as icons, the
   quote as the main button) that slides in once the hero is behind and steps aside at the closing block. Desktop: the WhatsApp circle.
   Pages with a form go without the bar (opts.noBar). */
function quickContact(depth, opts) {
  return `<a class="wa-float" href="${waHref()}" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp">${WHATSAPP_SVG}</a>${opts.noBar ? "" : `
  <div class="cta-bar" data-cta-bar>
    <a class="btn btn-wa btn-call" href="tel:${BRAND.phoneHref}" aria-label="Llamar al ${esc(BRAND.phoneDisplay)}">${svgIcon("phone", 22)}</a>
    <a class="btn btn-wa" href="${waHref()}" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp">${WHATSAPP_SVG}</a>
    <a class="btn btn-primary" href="${rel(depth, "presupuesto.html")}">Pedir presupuesto</a>
  </div>`}`;
}

function lightboxMarkup(depth) {
  return `<div class="lightbox" data-lightbox role="dialog" aria-modal="true" aria-label="Imagen ampliada" hidden>
    <button class="lb-btn lb-close" type="button" data-lb-close aria-label="Cerrar">${svgIcon("close", 22)}</button>
    <button class="lb-btn lb-prev" type="button" data-lb-prev aria-label="Imagen anterior">${svgIcon("prev", 24)}</button>
    <figure class="lb-figure">
      <img data-lb-img src="" alt="">
      <figcaption>
        <span class="lb-text"><span data-lb-caption></span><span class="lb-count" data-lb-count></span></span>
        <span class="lb-actions"><a class="btn btn-sm btn-white" data-lb-cta href="${waHref()}" target="_blank" rel="noopener">${WHATSAPP_SVG} Quiero algo así</a><a class="btn btn-sm btn-primary" data-lb-quote href="${rel(depth, "presupuesto.html")}">Pedir presupuesto</a></span>
      </figcaption>
    </figure>
    <button class="lb-btn lb-next" type="button" data-lb-next aria-label="Imagen siguiente">${svgIcon("next", 24)}</button>
  </div>`;
}

function scriptsBlock(depth) {
  return `<script defer src="${rel(depth, "lib/manifest.js")}?v=${V}"></script>
  <script defer src="${rel(depth, "main.js")}?v=${V}"></script>${BRAND.goatcounter ? `
  <script async src="https://gc.zgo.at/count.v5.js" data-goatcounter="https://${BRAND.goatcounter}.goatcounter.com/count" crossorigin="anonymous" integrity="sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ"></script>` : ""}`;
}

function breadcrumb(depth, items) {
  const parts = items.map(function (it, i) {
    if (i === items.length - 1) return `<li><span aria-current="page">${esc(it.label)}</span></li>`;
    return `<li><a href="${rel(depth, it.href)}">${esc(it.label)}</a></li>`;
  });
  return `<nav class="breadcrumb" aria-label="Migas de pan"><ol>${parts.join("")}</ol></nav>`;
}

/* Full page shell. opts: title, description, canonical, ogImage, preload,
   preloadSizes, current, overHero, noindex, bodyClass, noBar, crumbs, service, faqs */
function page(depth, opts, bodyHtml) {
  return `<!doctype html>
<html lang="es">
<head>
  ${headBlock(depth, opts)}
  ${schemaBlock(opts)}
</head>
<body class="${[opts.bodyClass, opts.noBar ? "no-bar" : ""].filter(Boolean).join(" ")}">
  ${headerNav(depth, opts.current, opts.overHero)}
  <main id="main">
${bodyHtml}
  </main>
  ${footer(depth)}
  ${quickContact(depth, opts)}
  ${lightboxMarkup(depth)}
  ${scriptsBlock(depth)}
</body>
</html>
`;
}

/* ---------------------------------------------------------------------------
   Reusable content blocks
   --------------------------------------------------------------------------- */
function sectionHead(opts) {
  return `<div class="section-head${opts.center ? " is-center" : ""}${opts.split ? " is-split" : ""}">
        <div>
          ${opts.kicker ? `<p class="kicker">${esc(opts.kicker)}</p>` : ""}
          <h2>${opts.title}</h2>
        </div>
        ${opts.text ? `<p class="section-lead">${esc(opts.text)}</p>` : ""}${opts.link ? opts.link : ""}
      </div>`;
}

function arrowLink(href, label, cls) {
  return `<a class="link-arrow${cls ? " " + cls : ""}" href="${href}">${esc(label)} ${svgIcon("arrow", 18)}</a>`;
}

/* Interior page hero. With a photo, it runs to the edge of the screen and the
   colour meets it on the diagonal of the van's stripes. opts: crumbs, title,
   lead, image, imageAlt, cta: {href,label} | false, secondary: {href,label,wa} */
const HERO_SIZES = "(min-width: 960px) 54vw, 82vw";
function pageHero(depth, opts) {
  const cta = opts.cta === false ? "" : `<a class="btn btn-primary btn-lg" href="${opts.cta ? opts.cta.href : rel(depth, "presupuesto.html")}">${esc(opts.cta ? opts.cta.label : "Pedir presupuesto")}</a>`;
  const sec = !opts.secondary ? "" : opts.secondary.wa
    ? `<a class="btn btn-outline btn-lg" href="${waHref(opts.secondary.wa)}" target="_blank" rel="noopener">${WHATSAPP_SVG} ${esc(opts.secondary.label)}</a>`
    : `<a class="btn btn-outline btn-lg" href="${opts.secondary.href}">${esc(opts.secondary.label)}</a>`;
  const actions = cta || sec ? `<div class="page-hero-actions">${cta}${sec}</div>` : "";
  const media = opts.image
    ? `<figure class="page-hero-figure">
      <div class="page-hero-media">${pic(depth, opts.image, opts.imageAlt || "", { eager: true, sizes: HERO_SIZES, attrs: focus(opts.image) })}</div>
      ${opts.imageAlt ? `<figcaption>${esc(opts.imageAlt)}</figcaption>` : ""}
    </figure>`
    : "";
  return `  <section class="page-hero${opts.image ? " has-media" : ""}">
    <div class="container">
      <div class="page-hero-text">
        ${breadcrumb(depth, opts.crumbs)}
        <h1>${opts.title}</h1>
        ${opts.lead ? `<p class="page-hero-lead">${esc(opts.lead)}</p>` : ""}
        ${actions}
      </div>
    </div>
    ${media}
  </section>`;
}

/* Copy on the left, the kinds of work as a ruled list on the right */
function introBlock(depth, opts) {
  const paras = opts.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("");
  const list = (opts.types || []).map((t) => `<li><strong>${esc(t.title)}</strong>${t.desc ? `<span>${esc(t.desc)}</span>` : ""}</li>`).join("");
  return `  <section class="section">
    <div class="container intro-split">
      <div class="intro-copy reveal">
        <h2>${esc(opts.heading)}</h2>
        ${paras}
      </div>
      ${list ? `<div class="intro-list reveal">
        <h3>${esc(opts.listTitle || "Qué hacemos")}</h3>
        <ul class="rows">${list}</ul>
      </div>` : ""}
    </div>
  </section>`;
}

/* Strong points of a category, as plain text */
function pointsRow(items) {
  return `<ul class="points">${items.map((it) => `<li class="reveal"><strong>${esc(it.title)}</strong><span>${esc(it.desc)}</span></li>`).join("")}</ul>`;
}

/* What makes the price go up or down, next to the two ways of asking for it */
function priceBlock(depth, opts) {
  const list = opts.factors.map((f) => `<li><strong>${esc(f.title)}</strong>${f.desc ? `<span>${esc(f.desc)}</span>` : ""}</li>`).join("");
  return `  <section class="section section-alt">
    <div class="container price-split">
      <div class="price-copy reveal">
        <h2>De qué depende el precio</h2>
        <p>Cada trabajo se presupuesta a medida. Si nos cuentas esto al escribirnos, te contestamos con un precio más ajustado.</p>
        <div class="price-actions">
          <a class="btn btn-primary" href="${rel(depth, "presupuesto.html")}?servicio=${opts.service}">Pedir presupuesto</a>
          <a class="btn btn-outline" href="${waHref(opts.wa.text)}" target="_blank" rel="noopener">${WHATSAPP_SVG} ${esc(opts.wa.label)}</a>
        </div>
      </div>
      <ol class="rows is-numbered reveal">${list}</ol>
    </div>
  </section>`;
}

/* Gallery that opens in the lightbox. images: [{src, alt}] */
function galleryBlock(depth, opts) {
  const group = opts.group || "g";
  return `  <section class="section section-flush">
    <div class="container">
      ${sectionHead({ title: esc(opts.heading), link: arrowLink(rel(depth, "trabajos.html") + (opts.filter ? "#" + opts.filter : ""), "Ver todos los trabajos", "section-head-link") })}
    </div>
    <div class="bleed">${photoRows(depth, opts.images, group)}</div>
  </section>`;
}

const PROCESS_STEPS = [
  { title: "Nos cuentas la idea", desc: "Qué necesitas, en qué cantidad y para cuándo. Una foto y unas medidas aproximadas bastan para empezar." },
  { title: "Ves una prueba", desc: "Preparamos o adaptamos el diseño y te lo enseñamos antes de producir nada." },
  { title: "Lo hacemos y lo colocamos", desc: "Lo fabricamos en el taller. Instalamos en Dénia y alrededores, o te lo enviamos a cualquier punto de España." }
];
function processSteps() {
  return `<ol class="steps">${PROCESS_STEPS.map((s, i) => `<li class="step">
        <span class="step-num" aria-hidden="true">${i + 1}</span>
        <div><h3>${esc(s.title)}</h3><p>${esc(s.desc)}</p></div>
      </li>`).join("")}</ol>`;
}
function processBlock(depth, opts) {
  opts = opts || {};
  return `  <section class="section${opts.alt ? " section-alt" : ""}">
    <div class="container">
      ${sectionHead({ title: "Tres pasos y colocado" })}
      ${processSteps()}
    </div>
  </section>`;
}

function faqBlock(depth, items) {
  const list = items.map((it) => `<details class="faq-item">
          <summary>${esc(it.q)}<span class="faq-icon" aria-hidden="true"></span></summary>
          <div class="faq-answer"><p>${esc(it.a)}</p></div>
        </details>`).join("");
  return `  <section class="section">
    <div class="container faq-split">
      <div class="faq-aside">
        <h2>Lo que suelen preguntarnos</h2>
        <p>¿Tienes otra duda? Escríbenos y te contestamos lo antes posible.</p>
        <a class="btn btn-outline" href="${waHref("Hola, tengo una duda sobre un trabajo.")}" target="_blank" rel="noopener">${WHATSAPP_SVG} Preguntar por WhatsApp</a>
      </div>
      <div class="faq-list">${list}</div>
    </div>
  </section>`;
}

/* Related services strip. items: [{label, href, img}] */
function relatedBlock(depth, title, items) {
  const cards = items.map((it) => `<a class="related-card" href="${rel(depth, it.href)}">
        ${pic(depth, it.img, "", { sizes: "(min-width: 960px) 22vw, 50vw", attrs: focus(it.img) })}
        <span>${esc(it.label)}&nbsp;${svgIcon("arrow", 16)}</span>
      </a>`).join("");
  return `  <section class="section section-after">
    <div class="container">
      ${sectionHead({ title: esc(title) })}
      <div class="related-grid">${cards}</div>
    </div>
  </section>`;
}

/* Closing block, same on every page: the van's blue against the van itself.
   opts: title, text, service */
const CLOSING_PHOTO = "assets/uploads/furgoneta-seriart-trasera.jpg";
function contactCta(depth, opts) {
  opts = opts || {};
  const q = opts.service ? "?servicio=" + opts.service : "";
  const hasPhoto = fs.existsSync(path.join(ROOT, CLOSING_PHOTO));
  return `  <section class="closing${hasPhoto ? " has-photo" : ""}" data-closing>
    <div class="container">
      <div class="closing-copy reveal">
        <h2>${esc(opts.title || "¿Empezamos con una foto?")}</h2>
        <p>${esc(opts.text || "Mándanos la furgoneta, la fachada o la camiseta que tienes en la cabeza y te preparamos un presupuesto sin compromiso.")}</p>
        <div class="closing-actions">
          <a class="btn btn-white btn-lg" href="${waHref()}" target="_blank" rel="noopener">${WHATSAPP_SVG} WhatsApp</a>
          <a class="btn btn-ghost btn-lg" href="${rel(depth, "presupuesto.html")}${q}">Pedir presupuesto</a>
        </div>
        <p class="closing-phone">O llámanos: <a href="tel:${BRAND.phoneHref}">${esc(BRAND.phoneDisplay)}</a><span>${esc(BRAND.hours)}</span></p>
      </div>
    </div>
    ${hasPhoto ? `<div class="closing-media">${pic(depth, CLOSING_PHOTO, "", { sizes: "(min-width: 960px) 52vw, 100vw" })}</div>` : ""}
  </section>`;
}

/* lib/manifest.js — runtime config for main.js, generated from BRAND */
function writeRuntimeConfig() {
  const cfg = {
    email: BRAND.email,
    whatsappNumber: BRAND.whatsappNumber,
    web3formsKey: BRAND.web3formsKey
  };
  write("lib/manifest.js", `/* Generated by tools/build.js from content/sitio.json — do not edit by hand. */
window.__SERIART__ = ${JSON.stringify(cfg, null, 2)};
`);
}

module.exports = {
  ROOT, OUT, V, BRAND, CONTENT, CATEGORIES, IMG_MANIFEST, usedOriginals, usedOpt, ratio, focus, justified, photoRows, workCard, jobLinks, esc, rel, write, waHref, pic, imgLargest, svgIcon, WHATSAPP_SVG,
  page, pageHero, sectionHead, arrowLink, introBlock, pointsRow, priceBlock, galleryBlock, processBlock, processSteps, faqBlock, HERO_SIZES,
  relatedBlock, contactCta, breadcrumb, writeRuntimeConfig
};
