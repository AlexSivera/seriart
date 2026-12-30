"use strict";
/* Builds the whole static site into _site/. Run with: node tools/build.js
   (run tools/optimize-images.js first whenever photos change).
   Content comes from content/*.json — see tools/content.js. */
const fs = require("fs");
const path = require("path");
const G = require("./generate-site.js");
const MAPA = require("./mapa.json");
const { esc, rel, write, waHref, pic, imgLargest, svgIcon, WHATSAPP_SVG, page, pageHero, sectionHead, arrowLink,
  introBlock, pointsRow, priceBlock, galleryBlock, processBlock, processSteps, faqBlock, relatedBlock, contactCta, breadcrumb,
  HERO_SIZES, BRAND, CATEGORIES, CONTENT, ROOT, OUT, ratio, focus, justified, photoRows, workCard, jobLinks } = G;

console.log("Building Seriart static site...\n");
fs.rmSync(OUT, { recursive: true, force: true });

const CATEGORY_CONTENT = {};
CONTENT.categories.forEach((c) => { CATEGORY_CONTENT[c.slug] = c; });
const ALL_SUBSERVICES = CONTENT.services;
const svc = (slug) => ALL_SUBSERVICES.find((s) => s.slug === slug) || {};
const subHref = (s) => s.cat.slug + "/" + s.slug + ".html";
/* Sections backed by editable lists are left out when the list is empty */
const when = (cond, html) => (cond ? (typeof html === "function" ? html() : html) : "");

/* ===========================================================================
   Forms — Web3Forms (static-friendly). Without an access key main.js falls
   back to opening the visitor's mail app with the message prefilled.
   =========================================================================== */
function formHidden(subject) {
  return `<input type="hidden" name="access_key" value="${esc(BRAND.web3formsKey)}">
          <input type="hidden" name="subject" value="${esc(subject)}">
          <input type="hidden" name="from_name" value="Web Seriart">
          <input type="checkbox" name="botcheck" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">`;
}
function privacyCheck(depth, id) {
  return `<div class="field field-check">
            <input id="${id}" name="Privacidad" type="checkbox" value="Aceptada" required>
            <label for="${id}">He leído y acepto la <a href="${rel(depth, "legal.html")}#privacidad" target="_blank">política de privacidad</a>.</label>
          </div>`;
}
/* "¿Cómo te contestamos?" — main.js shows and requires only the field of the
   chosen channel; without JavaScript both are visible. p = id prefix */
function channelFields(p) {
  const radio = (value, checked) => `<label class="radio"><input type="radio" name="Contactar por" value="${value}" data-channel="${value === "Email" ? "email" : "tel"}"${checked ? " checked" : ""}> ${value}</label>`;
  return `<div class="channel" data-channels>
              <div class="field" role="radiogroup" aria-labelledby="${p}-canal">
                <span class="label" id="${p}-canal">¿Por dónde te contestamos?</span>
                <div class="radio-row">${radio("WhatsApp", true)}${radio("Teléfono")}${radio("Email")}</div>
              </div>
              <div class="field" data-channel-field="tel"><label for="${p}-telefono">Tu teléfono</label><input id="${p}-telefono" name="Telefono" type="tel" inputmode="tel" autocomplete="tel"></div>
              <div class="field" data-channel-field="email"><label for="${p}-email">Tu email</label><input id="${p}-email" name="email" type="email" autocomplete="email"></div>
            </div>`;
}
function formStatus() {
  return `<div class="form-status" data-form-status role="status" aria-live="polite"></div>`;
}

/* WhatsApp message and button of each service: ask for the photo that helps most */
const WA_ASK = {
  vehiculos: ["Manda una foto de tu furgoneta", "Hola, quiero rotular un vehículo. Os mando una foto:"],
  "rotulos-negocios": ["Manda una foto de tu fachada", "Hola, quiero un rótulo para mi negocio. Os mando una foto de la fachada:"],
  "letras-corporeas": ["Manda una foto de tu fachada", "Hola, me interesan unas letras corpóreas. Os mando una foto de la fachada:"],
  escaparates: ["Manda una foto del escaparate", "Hola, quiero rotular un escaparate. Os mando una foto:"],
  vinilos: ["Manda una foto de la pared", "Hola, quiero un vinilo decorativo. Os mando una foto del sitio:"],
  "cascos-motos": ["Manda una foto del casco o la moto", "Hola, quiero decorar un casco o una moto. Os mando una foto:"]
};
const waAsk = (slug, label) => ({
  label: (WA_ASK[slug] || ["Preguntar por WhatsApp"])[0],
  text: (WA_ASK[slug] || [0, "Hola, quería preguntar por: " + label.toLowerCase() + "."])[1]
});
/* Filter of the works page that matches each service */
const WORKS_FILTER = {
  vehiculos: "vehiculos", "rotulos-negocios": "fachadas", "letras-corporeas": "fachadas", senaletica: "fachadas",
  escaparates: "escaparates", vinilos: "escaparates", "cascos-motos": "competicion"
};
const worksFilter = (slug, catSlug) => WORKS_FILTER[slug] || (catSlug === "rotulacion" ? "" : catSlug);

/* ===========================================================================
   Subservice pages (depth 1)
   =========================================================================== */
ALL_SUBSERVICES.forEach(function (sub) {
  const cat = sub.cat;
  const crumbs = [
    { label: "Inicio", href: "index.html" },
    { label: "Servicios", href: "servicios.html" },
    { label: cat.label, href: "servicios/" + cat.slug + ".html" },
    { label: sub.label }
  ];
  const siblings = ALL_SUBSERVICES.filter((s) => s.cat.slug === cat.slug && s.slug !== sub.slug)
    .map((s) => ({ label: s.label, href: subHref(s), img: s.heroImg }));
  const wa = waAsk(sub.slug, sub.label);
  const body = [
    pageHero(1, {
      crumbs, title: esc(sub.title), lead: sub.lead, image: sub.heroImg, imageAlt: sub.heroAlt,
      cta: { href: rel(1, "presupuesto.html") + "?servicio=" + sub.slug, label: "Pedir presupuesto" },
      secondary: { wa: wa.text, label: wa.label }
    }),
    introBlock(1, { heading: sub.introTitle || "Cómo lo hacemos", paragraphs: sub.intro, types: sub.types, listTitle: "Lo que hacemos" }),
    when(sub.gallery.length, galleryBlock(1, { heading: "Hechos en el taller", images: sub.gallery, group: sub.slug, filter: worksFilter(sub.slug, cat.slug) })),
    when(sub.priceFactors.length, priceBlock(1, { factors: sub.priceFactors, service: sub.slug, wa })),
    when(sub.faqs.length, faqBlock(1, sub.faqs)),
    relatedBlock(1, "También hacemos", siblings),
    contactCta(1, { service: sub.slug })
  ].join("\n");
  write(subHref(sub), page(1, {
    title: sub.metaTitle, description: sub.metaDescription, canonical: subHref(sub), current: "servicios",
    ogImage: sub.heroImg, preload: sub.heroImg, preloadSizes: HERO_SIZES, crumbs, service: sub, faqs: sub.faqs
  }, body));
});

/* ===========================================================================
   Category overview pages (depth 1) — servicios/rotulacion.html etc.
   =========================================================================== */
Object.keys(CATEGORY_CONTENT).forEach(function (slug) {
  const cat = CATEGORY_CONTENT[slug];
  const subs = ALL_SUBSERVICES.filter((s) => s.cat.slug === slug);
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Servicios", href: "servicios.html" }, { label: cat.label }];
  const cards = subs.map((s) => `<a class="svc-card" href="${rel(1, subHref(s))}">
        <span class="svc-card-media reveal-wipe">${pic(1, s.heroImg, "", { sizes: "(min-width: 960px) 32vw, 46vw", attrs: focus(s.heroImg) })}</span>
        <h3>${esc(s.label)}&nbsp;${svgIcon("arrow", 20)}</h3>
        <span class="svc-card-lead">${esc(s.introTitle || s.lead)}</span>
      </a>`).join("");

  const body = [
    pageHero(1, {
      crumbs, title: esc(cat.title), lead: cat.lead, image: cat.heroImg, imageAlt: cat.heroAlt,
      cta: { href: rel(1, "presupuesto.html") + "?servicio=" + slug, label: "Pedir presupuesto" },
      secondary: { wa: "Hola, quería preguntar por un trabajo de " + cat.label.toLowerCase() + ".", label: "WhatsApp" }
    }),
    `  <section class="section">
    <div class="container">
      ${sectionHead({ title: "Elige lo que necesitas" })}
      <div class="svc-grid">${cards}</div>
    </div>
  </section>`,
    `  <section class="section section-alt">
    <div class="container cat-about">
      <div class="reveal">
        <h2>${esc(cat.introTitle || "Cómo trabajamos")}</h2>
        ${cat.intro.map((p) => `<p>${esc(p)}</p>`).join("")}
      </div>
      ${when(cat.benefits.length, pointsRow(cat.benefits))}
    </div>
  </section>`,
    when(cat.gallery.length, galleryBlock(1, { heading: "Hechos en el taller", images: cat.gallery, group: slug, filter: worksFilter(slug, slug) })),
    processBlock(1),
    contactCta(1, { service: slug })
  ].join("\n");

  write("servicios/" + slug + ".html", page(1, {
    title: cat.metaTitle, description: cat.metaDescription, canonical: "servicios/" + slug + ".html", current: "servicios",
    ogImage: cat.heroImg, preload: cat.heroImg, preloadSizes: HERO_SIZES, crumbs, service: cat
  }, body));
});

/* ===========================================================================
   /servicios.html (depth 0) — an index: on desktop, pointing at a service shows
   its photo in the frame beside the list (main.js, data-swap)
   =========================================================================== */
(function buildServicios() {
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Servicios" }];
  const swapSizes = "(min-width: 960px) 46vw, 100vw";
  const rows = CATEGORIES.map(function (nav, i) {
    const cat = CATEGORY_CONTENT[nav.slug];
    const subs = ALL_SUBSERVICES.filter((s) => s.cat.slug === nav.slug);
    const links = subs.map((s) => `<li><a href="${rel(0, subHref(s))}" data-swap-to="${s.slug}">${esc(s.label)} ${svgIcon("arrow", 20)}</a></li>`).join("");
    const extra = subs.map((s) => pic(0, s.heroImg, "", { sizes: swapSizes, attrs: `data-swap-img="${s.slug}" ${focus(s.heroImg)}` })).join("");
    return `<section class="cat-row${i % 2 ? " is-flipped" : ""}" data-swap>
        <a class="cat-row-media" href="${rel(0, nav.overview)}" tabindex="-1" aria-hidden="true">${pic(0, cat.heroImg, "", { eager: i === 0, sizes: swapSizes, cls: "is-base", attrs: focus(cat.heroImg) })}${extra}</a>
        <div class="cat-row-body">
          <h2><a href="${rel(0, nav.overview)}">${esc(nav.label)}</a></h2>
          <p>${esc(cat.lead)}</p>
          <ul class="cat-links">${links}</ul>
        </div>
      </section>`;
  }).join("");

  const body = [
    pageHero(0, {
      crumbs, title: "Todo lo que sale del taller",
      lead: "Rotulación, vinilo, serigrafía y gran formato en Dénia. De un llavero a la furgoneta entera.", cta: false
    }),
    `  <div class="cat-rows">${rows}</div>`,
    processBlock(0),
    contactCta(0, { title: "¿No sabes cómo se llama lo que buscas?", text: "Cuéntanos la idea tal cual la tienes en la cabeza, o mándanos una foto, y te orientamos sobre materiales, tamaños y presupuesto." })
  ].join("\n");

  write("servicios.html", page(0, {
    title: "Servicios | Rotulación, vinilo, serigrafía y gran formato en Dénia — Seriart",
    description: "Rotulación de vehículos y negocios, vinilo, serigrafía textil, ropa laboral e impresión de gran formato en Dénia, Alicante. Un solo taller para todo tu proyecto.",
    canonical: "servicios.html", current: "servicios", ogImage: CATEGORY_CONTENT.rotulacion.heroImg, crumbs,
    preload: CATEGORY_CONTENT.rotulacion.heroImg, preloadSizes: swapSizes
  }, body));
})();

/* ===========================================================================
   Home (depth 0)
   =========================================================================== */
/* Before / after slider with a button per car. Mouse, touch and keyboard (main.js) */
function compareBlock(c) {
  const sizes = "(min-width: 1360px) 1280px, 100vw";
  const tabs = c.pairs.length > 1 ? `<div class="compare-tabs" role="group" aria-label="Elige un coche">${c.pairs.map((p, i) => `<button class="chip${i ? "" : " is-active"}" type="button" data-compare-tab="${i}" aria-pressed="${!i}">${esc(p.name)}</button>`).join("")}</div>` : "";
  return `<div class="compare-block" data-compare-block>
        <div class="compare-head"><p><strong>${esc(c.title)}.</strong> ${esc(c.text)}</p>${tabs}</div>
        ${c.pairs.map((p, i) => `<div class="compare" data-compare style="--r:${ratio(p.after).toFixed(4)}"${i ? " hidden" : ""}>
          ${pic(0, p.after, p.name + ", después de rotularlo", { sizes })}
          ${pic(0, p.before, p.name + ", antes de rotularlo", { sizes, cls: "compare-before" })}
          <span class="compare-line" aria-hidden="true"><span>${svgIcon("prev", 18)}${svgIcon("next", 18)}</span></span>
          <span class="compare-label is-before" aria-hidden="true">Antes</span><span class="compare-label is-after" aria-hidden="true">Después</span>
          <input class="compare-range" type="range" min="0" max="100" value="50" aria-label="${esc(p.name)}: comparar antes y después">
        </div>`).join("\n        ")}
      </div>`;
}

/* What each service is for: the buttons of the wall on the home */
const PURPOSES = [
  { key: "vehiculo", label: "Para un vehículo", subs: ["vehiculos", "cascos-motos", "etiquetas"] },
  { key: "local", label: "Para un local", subs: ["rotulos-negocios", "letras-corporeas", "escaparates", "vinilos", "senaletica", "carteleria", "lonas"] },
  { key: "ropa", label: "Ropa", subs: ["textil", "ropa-laboral"] },
  { key: "regalos", label: "Regalos y trofeos", subs: ["merchandising", "trofeos-placas"] },
  { key: "evento", label: "Para un evento", subs: ["lonas", "banners", "roll-ups", "carteleria", "textil", "merchandising", "trofeos-placas"] }
];
/* Order of the wall and tiles that take more room */
const WALL = ["vehiculos", "rotulos-negocios", "textil", "vinilos", "letras-corporeas", "merchandising", "cascos-motos", "escaparates", "ropa-laboral", "senaletica", "lonas", "trofeos-placas", "roll-ups", "carteleria", "banners", "etiquetas"];
const WALL_SIZE = { "vehiculos": "is-big", "merchandising": "is-wide", "senaletica": "is-wide", "lonas": "is-big" };
/* Phones open with the first tiles of the wall (complete rows); a button brings the rest */
const WALL_SHORT = 8;
/* Services named on the opening screen, each with its photo. All of them are in the wall below */
const SHOW = ["vehiculos", "rotulos-negocios", "escaparates", "textil", "lonas", "merchandising"];
/* One tile per service: a single photo, the name and the way in */
function serviceTile(s, i) {
  const size = WALL_SIZE[s.slug] || "";
  const sizes = size ? "(min-width: 960px) 50vw, 100vw" : "(min-width: 960px) 25vw, 50vw";
  const groups = PURPOSES.filter((g) => g.subs.indexOf(s.slug) !== -1).map((g) => g.key).join(" ");
  return `<a class="tile ${size}${i >= WALL_SHORT ? " is-extra" : ""}" href="${rel(0, subHref(s))}" data-tile data-groups="${groups}">
        ${pic(0, s.heroImg, "", { sizes, attrs: focus(s.heroImg) })}
        <span class="tile-body"><strong>${esc(s.label)}</strong><span class="tile-go">${svgIcon("arrow", 20)}</span></span>
      </a>`;
}

/* Featured project: its main photo edge to edge, then its cover photos */
function projectBlock(p) {
  const href = rel(0, p.href);
  const photos = p.cover.length ? p.cover : p.blocks[0].photos.slice(0, 4);
  return `  <section class="project">
    <a class="project-lead" href="${href}" tabindex="-1" aria-hidden="true">${pic(0, p.heroImg, "", { sizes: "100vw", cls: "drift" })}</a>
    <div class="container project-head">
      <h2><a href="${href}">${esc(p.title)}</a></h2>
      <div>
        <p>${p.kind || p.client ? `<strong>${esc([p.kind, p.client].filter(Boolean).join(" "))}.</strong> ` : ""}${esc(p.lead)}</p>
        <a class="btn btn-ghost" href="${href}">Ver el proyecto completo ${svgIcon("arrow", 18)}</a>
      </div>
    </div>
    <div class="bleed">${justified(photos, (im, cls, style, sizes) => `<a class="photo reveal-wipe${cls}" style="${style}" href="${href}">${pic(0, im.src, "", { sizes })}<span class="photo-cap">${esc(im.alt)}</span></a>`, 3.6)}</div>
  </section>`;
}

const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const jobId = (w) => "trabajo-" + plain(w.title).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* Client logos drifting past in one row. The file is used as a mask, so they all come out
   in the same blue; each gets a similar area, whatever its shape. Every logo opens its job. */
function logoStrip(logos) {
  if (!logos.length) return "";
  const P = CONTENT.project;
  const link = (name) => {
    const n = plain(name);
    if (P && plain(P.client + " " + P.title).includes(n)) return P.href;
    const w = CONTENT.works.find((x) => plain(x.title).includes(n)) || CONTENT.works.find((x) => plain(x.title).includes(n.split(" ").pop()));
    return "trabajos.html" + (w ? "#" + jobId(w) : "");
  };
  let set = logos;
  while (set.length < 11) set = set.concat(logos);
  const row = (copy) => set.map((l, i) => {
    const r = ratio(l.src), h = Math.min(74, Math.sqrt(9200 / r), 236 / r);
    const ghost = copy || i >= logos.length;
    return `<li${ghost ? ' aria-hidden="true"' : ""}><a href="${rel(0, link(l.name))}"${ghost ? ' tabindex="-1"' : ""} title="${esc(l.name)}" style="--logo:url('${imgLargest(0, l.src)}');--w:${Math.round(h * r)}px;--h:${Math.round(h)}px"><span class="sr-only">${esc(l.name)}</span></a></li>`;
  }).join("");
  return `    <div class="container logos" data-logos>
      <div class="logos-head"><p>Han pasado por aquí</p><button class="logos-pause" type="button" data-logos-pause aria-label="Parar los logos" hidden><span class="i-pause">${svgIcon("pause", 16)}</span><span class="i-play">${svgIcon("play", 16)}</span></button></div>
      <div class="logos-view"><ul class="logos-row" style="--n:${set.length}">${row(false)}${row(true)}</ul></div>
    </div>
`;
}

(function buildHome() {
  const video = BRAND.heroVideo;
  const hasVideo = Boolean(video.src);
  /* Phones: a hair under 100vw keeps sharp screens on the lighter file */
  const HOME_HERO_SIZES = "(min-width: 960px) 62vw, 82vw";
  const services = CONTENT.services.filter((s) => s.heroImg);
  const shown = SHOW.map(svc).filter((s) => s.slug && s.heroImg);
  const h1 = `<h1 class="hero-title"><span class="hero-what">Rotulación, vinilo y serigrafía en Dénia</span> <span class="hero-line">Hacemos <br>visible</span> <span class="hero-line">tu negocio</span></h1>`;
  const actions = `<div class="hero-actions">
        <a class="btn btn-primary btn-lg" href="${rel(0, "presupuesto.html")}">Pedir presupuesto</a>
        <a class="btn btn-ghost btn-lg" href="${rel(0, "trabajos.html")}">Ver trabajos</a>
      </div>`;
  /* Opens on Seriart itself (cover photo from the panel); then each service name brings up its photo */
  const showcase = `  <section class="show" data-show>
    <div class="show-stage">
      <div class="show-slide" data-show-slide>${pic(0, video.poster, "La furgoneta de Seriart", { eager: true, sizes: HOME_HERO_SIZES, attrs: focus(video.poster) })}</div>
      ${shown.map((s) => `<div class="show-slide" data-show-slide hidden>${pic(0, s.heroImg, s.title, { sizes: HOME_HERO_SIZES, attrs: focus(s.heroImg) })}</div>`).join("\n      ")}
      <div class="show-now"><button class="show-pause" type="button" data-show-pause aria-label="Pausar" hidden><span class="i-pause">${svgIcon("pause", 18)}</span><span class="i-play">${svgIcon("play", 18)}</span></button><a href="${rel(0, "nosotros.html")}" data-show-link><span data-show-name>Conocer el taller</span> ${svgIcon("arrow", 20)}</a></div>
    </div>
    <div class="container show-copy">
      ${h1}
      <p class="hero-lead">Diseñamos, imprimimos y colocamos. Taller en Dénia desde ${BRAND.founded}.</p>
      ${actions}
    </div>
    <nav class="show-index" aria-label="Servicios principales">
      <ul class="container">${shown.map((s) => `<li><a href="${rel(0, subHref(s))}" data-show-item>${esc(s.label)}</a></li>`).join("")}</ul>
    </nav>
  </section>`;
  const hero = !hasVideo ? showcase : `  <section class="hero has-video" data-hero>
    <div class="hero-media">
      ${pic(0, video.poster, "Rotulación de un vehículo comercial", { eager: true, sizes: "(min-width: 960px) 73vw, 82vw", cls: "hero-poster", attrs: focus(video.poster) })}
      <video class="hero-video" data-hero-video muted loop playsinline preload="none" aria-hidden="true">
        <source src="${rel(0, video.src)}" type="${/\.webm$/i.test(video.src) ? "video/webm" : "video/mp4"}">
      </video>
    </div>
    <div class="container hero-inner">
      ${h1}
      ${actions}
    </div>
    <div class="hero-note"><button class="hero-video-toggle" type="button" data-hero-video-toggle aria-label="Pausar vídeo">
        <span class="i-pause">${svgIcon("pause", 18)}</span><span class="i-play">${svgIcon("play", 18)}</span>
      </button><span>${esc(video.caption)}</span></div>
  </section>`;

  const wall = WALL.map(svc).filter((s) => s.slug && s.heroImg).concat(services.filter((s) => WALL.indexOf(s.slug) === -1));
  const chips = [{ key: "all", label: "Todo" }].concat(PURPOSES).map((p, i) => `<button class="chip${i ? "" : " is-active"}" type="button" data-wall-filter="${p.key}" aria-pressed="${!i}">${esc(p.label)}</button>`).join("");
  const racing = CONTENT.works.filter((w) => w.cat === "competicion");

  /* Works marked "mostrar en inicio" first, topped up with the rest, max 8.
     The ones with a race number already have their own section. */
  const numbered = racing.filter((w) => w.number).slice(0, 4);
  const pool = CONTENT.works.filter((w) => numbered.indexOf(w) === -1);
  const homeWorks = pool.filter((w) => w.home).concat(pool.filter((w) => !w.home && w.cat !== "competicion")).slice(0, 8);
  const rail = homeWorks.map((w, i) => workCard(0, w, "home-" + i, {
    style: "--r:" + Math.min(1.5, ratio(w.src)).toFixed(4), tag: false, sizes: `(min-width: 1921px) ${Math.round(Math.min(1.5, ratio(w.src)) * 24.5)}vw, (min-width: 960px) ${Math.round(Math.min(1.5, ratio(w.src)) * 460)}px, 72vw`
  })).join("");
  const logos = logoStrip(CONTENT.site.logos);

  /* A 66 turned upside down is a 99: numbers made of 6 and 9 flip on hover */
  const plates = numbered.map((w, i) => `<div class="plate reveal${/^[69]+$/.test(w.number) ? " is-flip" : ""}">
        <a href="${imgLargest(0, w.src)}" data-lightbox-item="dorsal-${i}" data-caption="${esc(w.title)}" data-job="${esc(w.title)}">
          <span class="plate-media">${pic(0, w.src, "", { sizes: "(min-width: 960px) 25vw, 50vw", attrs: focus(w.src) })}</span>
          <span class="plate-num" aria-hidden="true"><span>${esc(w.number)}</span></span>
          <strong>${esc(w.title)}</strong>
        </a>${jobLinks(0, w, "dorsal-" + i)}
      </div>`).join("");

  const WORKSHOP = `  <section class="workshop">
    <div class="workshop-media">${pic(0, CONTENT.about.homeImg, "Manos retirando el sobrante de un vinilo rojo en el taller", { sizes: "(min-width: 960px) 44vw, 100vw", cls: "drift", attrs: focus(CONTENT.about.homeImg) })}</div>
    <div class="workshop-copy">
      <h2>Un taller de Dénia, desde ${BRAND.founded}</h2>
      <p class="section-lead">Empezamos con la serigrafía y hoy rotulamos de todo. Cada encargo lo lleva el mismo equipo, del diseño a la instalación.</p>
      ${processSteps()}
      ${arrowLink(rel(0, "nosotros.html"), "Conocer el taller")}
    </div>
  </section>`;

  const body = [
    hero,
    `  <section class="wall-section" aria-labelledby="que-rotular" data-wall>
    <div class="container wall-head">
      <h2 id="que-rotular">¿Qué necesitas?</h2>
      <div class="wall-chips" role="group" aria-label="Filtrar servicios">${chips}</div>
    </div>
    <div class="wall" data-wall-grid>${wall.map(serviceTile).join("\n      ")}</div>
    <div class="container wall-more" data-wall-more hidden><button class="btn btn-outline btn-block btn-lg" type="button">Ver los ${wall.length} servicios</button></div>
${logos}  </section>`,
    when(CONTENT.project, CONTENT.project && projectBlock(CONTENT.project)),
    when(plates || CONTENT.compare, `  <section class="section racing">
    <div class="container">
      ${sectionHead({ title: "Coches y motos de competición", text: "Ponemos dorsales, patrocinadores y franjas. También vinilamos cascos.", split: true })}
      ${CONTENT.compare ? compareBlock(CONTENT.compare) : ""}
      ${plates ? `<div class="plates">${plates}</div>` : ""}
      <div class="section-foot">${arrowLink(rel(0, "trabajos.html") + "#competicion", "Ver todo lo de competición")}</div>
    </div>
  </section>`),
    when(homeWorks.length, `  <section class="section works-strip" data-rail>
    <div class="container rail-head">
      <h2>Recién salido del taller</h2>
      <div class="rail-nav">
        ${arrowLink(rel(0, "trabajos.html"), "Ver todos los trabajos")}
        <button class="round-btn" type="button" data-rail-prev aria-label="Trabajos anteriores">${svgIcon("prev", 22)}</button>
        <button class="round-btn" type="button" data-rail-next aria-label="Más trabajos">${svgIcon("next", 22)}</button>
      </div>
    </div>
    <div class="rail" data-rail-track tabindex="0" role="group" aria-label="Trabajos recientes">${rail}</div>
  </section>`),
    WORKSHOP,
    contactCta(0)
  ].join("\n");

  write("index.html", page(0, {
    title: "Seriart | Rotulación, vinilo y serigrafía en Dénia, Alicante",
    description: "Rotulación de vehículos y negocios, vinilo, serigrafía textil y gran formato en Dénia, Alicante. Diseño, fabricación e instalación desde 2002.",
    canonical: "", current: "inicio", overHero: true, bodyClass: "is-home",
    ogImage: video.poster, preload: video.poster, preloadSizes: HOME_HERO_SIZES
  }, body));
})();

/* ===========================================================================
   /trabajos.html (depth 0)
   =========================================================================== */
(function buildTrabajos() {
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Trabajos" }];
  const items = CONTENT.works; // content/trabajos.json, in the order set in the panel
  const grid = items.map((it, i) => {
    const wide = ratio(it.src) > 1.15;
    const r = Math.max(0.68, Math.min(1.78, ratio(it.src))); /* shape of the card on wide screens */
    return workCard(0, it, "trabajo-" + i, { id: jobId(it), filter: true, eager: i === 0, cls: wide ? " is-wide" : "", style: "--r:" + r.toFixed(4), sizes: `(min-width: 1921px) ${Math.round(r * 24)}vw, (min-width: 960px) ${Math.round(r * 440)}px, ${wide ? "82vw" : "46vw"}` });
  }).join("");
  const P = CONTENT.project;
  const featured = P ? `<a class="project-card" href="${rel(0, P.href)}">
        <span class="project-card-media">${(P.cover.length ? P.cover : P.blocks[0].photos).slice(0, 3).map((im) => `<span>${pic(0, im.src, "", { sizes: "(min-width: 960px) 20vw, 33vw" })}</span>`).join("")}</span>
        <span class="project-card-body">
          <strong>${esc(P.title)}</strong>
          <span>${esc([P.kind, P.client].filter(Boolean).join(" "))}. ${esc(P.lead)}</span>
          <span class="link-arrow">Ver el proyecto completo ${svgIcon("arrow", 18)}</span>
        </span>
      </a>` : "";

  const howMany = (key) => key === "all" ? items.length : items.filter((it) => it.cat === key).length;
  const filters = [{ key: "all", filter: "Todos" }].concat(CONTENT.WORK_CATEGORIES.filter((c) => items.some((it) => it.cat === c.key)))
    .map((f) => ({ key: f.key, label: f.filter })).map((f, i) => `<button class="chip${i === 0 ? " is-active" : ""}" type="button" data-filter="${f.key}" aria-pressed="${i === 0}">${esc(f.label)} <span>${howMany(f.key)}</span></button>`).join("");

  const body = [
    pageHero(0, { crumbs, title: "Trabajos", lead: "Furgonetas, fachadas, camisetas y algún coche de carreras. Todo hecho en el taller; pulsa cualquiera para ver más fotos.", cta: false }),
    `  <section class="works-section">
    <div class="container">
      <div class="filter-bar" data-filter-bar role="group" aria-label="Filtrar trabajos por tipo">${filters}</div>
      <div class="works-grid" data-filter-grid>${grid}</div>
      <p class="filter-empty" data-filter-empty role="status"${items.length ? " hidden" : ""}>Todavía no hay trabajos publicados en esta categoría.</p>
      ${featured}
    </div>
  </section>`,
    contactCta(0, { title: "¿Has visto algo que te encaja?", text: "Dinos cuál, o mándanos una foto de lo que quieres rotular, y te decimos cómo lo haríamos y cuánto costaría." })
  ].join("\n");

  write("trabajos.html", page(0, {
    title: "Trabajos realizados | Rotulación y serigrafía — Seriart Dénia",
    description: "Trabajos de rotulación de vehículos, fachadas, escaparates, serigrafía textil y gran formato realizados por Seriart en Dénia, Alicante.",
    canonical: "trabajos.html", current: "trabajos", ogImage: items.length ? items[0].src : undefined, crumbs
  }, body));
})();

/* ===========================================================================
   /trabajos/<cliente>.html — featured project (depth 1)
   =========================================================================== */
(function buildProject() {
  const p = CONTENT.project;
  if (!p) return;
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Trabajos", href: "trabajos.html" }, { label: p.client }];
  const body = [
    pageHero(1, {
      crumbs, title: esc(p.title), lead: [p.kind, p.client].filter(Boolean).join(" ") + ". " + p.lead, image: p.heroImg, imageAlt: p.heroAlt,
      secondary: { href: rel(1, "trabajos.html"), label: "Otros trabajos" }
    }),
    ...p.blocks.map((b, i) => `  <section class="section section-flush${i % 2 ? " section-alt" : ""}">
    <div class="container">${sectionHead({ title: esc(b.title), text: b.text, split: true })}</div>
    <div class="bleed">${photoRows(1, b.photos, "proyecto", { captions: true, target: 2.9, job: [p.client, b.title].join(": ") })}</div>
  </section>`),
    contactCta(1, { title: "¿Abres un negocio o cambias de imagen?", text: "Cuéntanos qué espacios hay que señalizar y preparamos una propuesta para todo el conjunto." })
  ].join("\n");
  write(p.href, page(1, {
    title: p.metaTitle, description: p.metaDescription, canonical: p.href, current: "trabajos", crumbs,
    ogImage: p.heroImg, preload: p.heroImg, preloadSizes: HERO_SIZES
  }, body));
})();

/* ===========================================================================
   /nosotros.html (depth 0)
   =========================================================================== */
(function buildNosotros() {
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "El taller" }];
  const A = CONTENT.about; // content/nosotros.json
  const areas = A.areas.map((a) => `<article class="area">
        <div class="area-media reveal-wipe">${pic(0, a.img, "", { sizes: "(min-width: 960px) 30vw, 100vw", attrs: focus(a.img) })}</div>
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.desc)}</p>
      </article>`).join("");

  const workshop = photoRows(0, A.workshop.map((src) => ({ src, alt: "El taller de Seriart en Dénia" })), "taller");
  const T = CONTENT.site.techniques;

  const body = [
    pageHero(0, {
      crumbs, title: "Un taller de Dénia, desde " + BRAND.founded,
      lead: "Más de veinte años poniendo nombres en furgonetas, fachadas, camisetas y coches de carreras.",
      image: A.heroImg, imageAlt: "Retirando el sobrante de un vinilo rojo, en la mesa del taller",
      secondary: { href: rel(0, "contacto.html"), label: "Cómo llegar" }
    }),
    `  <section class="section">
    <div class="container story">
      <h2 class="reveal">${esc(A.storyTitle)}</h2>
      <div class="story-copy reveal">${A.story.map((p) => `<p>${esc(p)}</p>`).join("\n        ")}</div>
    </div>
  </section>`,
    when(A.areas.length, `  <section class="section section-after">
    <div class="container">
      ${sectionHead({ title: "Un mismo equipo, de principio a fin" })}
      <div class="areas">${areas}</div>
    </div>
  </section>`),
    when(T.length, `  <section class="techs">
    <div class="techs-media">${pic(0, BRAND.heroVideo.poster, "La furgoneta de Seriart", { sizes: "(min-width: 960px) 60vw, 100vw" })}</div>
    <div class="container">
      <div class="techs-copy reveal">
        <h2>Todo lo que hacemos</h2>
        <ul class="tech-list">${T.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        <a class="btn btn-ghost" href="${rel(0, "servicios.html")}">Ver los servicios ${svgIcon("arrow", 18)}</a>
      </div>
    </div>
  </section>`),
    when(A.workshop.length, `  <section class="section section-flush">
    <div class="container">
      ${sectionHead({ title: "Sobre la mesa", text: "Impresión textil, corte de vinilo y gran formato, en el mismo sitio donde atendemos.", split: true })}
    </div>
    <div class="bleed">${workshop}</div>
  </section>`),
    contactCta(0, { title: "Pásate por el taller", text: "Estamos en " + BRAND.street + ", " + BRAND.city + ". " + BRAND.hours + (BRAND.hoursNote ? " (" + BRAND.hoursNote.toLowerCase() + ")" : "") + "." })
  ].join("\n");

  write("nosotros.html", page(0, {
    title: "El taller | Rotulación y serigrafía en Dénia desde 2002 — Seriart",
    description: "Seriart es un taller de rotulación, vinilo, serigrafía e impresión de gran formato en Dénia, Alicante, con más de 20 años de experiencia.",
    canonical: "nosotros.html", current: "nosotros", ogImage: A.heroImg, crumbs,
    preload: A.heroImg, preloadSizes: HERO_SIZES
  }, body));
})();

/* ===========================================================================
   /contacto.html (depth 0)
   =========================================================================== */
(function buildContacto() {
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Contacto" }];
  const mapsLink = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(BRAND.address);
  const routeLink = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(BRAND.address);
  /* Illustrated map (tools/make-map.js). It is drawn for one address: if the
     workshop moves, the page shows only the address until it is drawn again. */
  const mapa = MAPA.direccion === BRAND.street ? MAPA : null;
  if (!mapa) console.warn("Aviso: el mapa de Contacto es de «" + MAPA.direccion + "» y la dirección ahora es «" + BRAND.street + "». No se muestra hasta redibujarlo (tools/make-map.js).");
  const at = (p) => "left:" + p.x + "%;top:" + p.y + "%";
  const body = [
    pageHero(0, {
      crumbs, title: "Hablemos",
      lead: "Por WhatsApp, por teléfono o en el taller. Lo más rápido es mandarnos una foto por WhatsApp.",
      image: "assets/uploads/furgoneta-seriart-frontal.jpg", imageAlt: "Si ves esta furgoneta, somos nosotros",
      cta: { href: waHref(), label: "Escribir por WhatsApp" },
      secondary: { href: "tel:" + BRAND.phoneHref, label: BRAND.phoneDisplay }
    }),
    `  <section class="section">
    <div class="container contact-grid">
      <dl class="contact-list">
        <div><dt>WhatsApp</dt><dd><a href="${waHref()}" target="_blank" rel="noopener">${esc(BRAND.whatsappDisplay)}</a></dd></div>
        <div><dt>Teléfono</dt><dd><a href="tel:${BRAND.phoneHref}">${esc(BRAND.phoneDisplay)}</a></dd></div>
        <div><dt>Email</dt><dd><a href="mailto:${BRAND.email}">${esc(BRAND.email)}</a></dd></div>
        <div><dt>Horario</dt><dd>${esc(BRAND.hours)}${BRAND.hoursNote ? `<small>${esc(BRAND.hoursNote)}</small>` : ""}</dd></div>
        <div><dt>Taller</dt><dd>${esc(BRAND.street)}<small>${esc(BRAND.postalCode)} ${esc(BRAND.city)} (${esc(BRAND.province)})</small></dd></div>
      </dl>
      <div class="form-card">
        <h2>Escríbenos</h2>
        <p class="form-intro">Si ya sabes lo que necesitas, ve directo al <a href="${rel(0, "presupuesto.html")}">formulario de presupuesto</a>.</p>
        <form class="form" data-form data-form-kind="contacto" data-thanks="gracias.html" action="https://api.web3forms.com/submit" method="POST" novalidate>
          ${formHidden("Nuevo mensaje desde la web (contacto)")}
          <div class="field"><label for="c-nombre">Tu nombre</label><input id="c-nombre" name="Nombre" type="text" autocomplete="name" required></div>
          ${channelFields("c")}
          <div class="field"><label for="c-mensaje">Mensaje</label><textarea id="c-mensaje" name="Mensaje" rows="5" required></textarea></div>
          ${privacyCheck(0, "c-privacidad")}
          <button class="btn btn-primary btn-block btn-lg" type="submit" data-submit>Enviar mensaje</button>
          ${formStatus()}
        </form>
      </div>
    </div>
  </section>`,
    `  <section class="locate${mapa ? "" : " no-map"}">
    <div class="locate-copy">
      <h2>El taller, en Dénia</h2>
      ${when(mapa, "<p>Nuestra calle es la que bordea el castillo. Nosotros estamos en el número 20.</p>")}
      <address>${esc(BRAND.street)}<small>${esc(BRAND.postalCode)} ${esc(BRAND.city)} (${esc(BRAND.province)})</small></address>
      <p class="locate-hours">${esc(BRAND.hours)}${BRAND.hoursNote ? `<small>${esc(BRAND.hoursNote)}</small>` : ""}</p>
      <a class="btn btn-white btn-lg" href="${routeLink}" target="_blank" rel="noopener">Cómo llegar</a>
    </div>
    ${when(mapa, () => `<div class="locate-map">
      <div class="map-stage reveal-map" style="--px:${mapa.taller.x}%;--py:${mapa.taller.y}%">
        <img src="assets/img/mapa-taller.svg" alt="Mapa del centro de Dénia: el taller está en la Ronda de les Muralles, cerca del castillo, el ayuntamiento y el colegio Cervantes" width="${mapa.ancho}" height="${mapa.alto}" loading="lazy" decoding="async">
        <svg class="map-route" viewBox="${mapa.vista}" aria-hidden="true"><path pathLength="1" d="${mapa.calle}"/></svg>
        ${mapa.calles.map((c) => `<span class="map-street${c.propia ? " is-own" : ""}" style="${at(c)};--r:${c.giro}deg" aria-hidden="true">${esc(c.nombre)}</span>`).join("\n        ")}
        ${mapa.lugares.map((l) => `<span class="map-place${l.lado === "left" ? " is-left" : ""}${l.secundario ? " is-minor" : ""}" style="${at(l)}" aria-hidden="true">${esc(l.nombre)}</span>`).join("\n        ")}
        <a class="map-pin" style="${at(mapa.taller)}" href="${mapsLink}" target="_blank" rel="noopener" aria-label="¡Aquí! Abrir el taller de Seriart en Google Maps">
          <span class="map-sign"><img src="assets/img/logo-white.png" alt="" width="60" height="55" loading="lazy"></span>
          <span class="map-here" aria-hidden="true">¡Aquí!</span>
        </a>
      </div>
      <a class="map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© colaboradores de OpenStreetMap</a>
    </div>`)}
  </section>`
  ].join("\n");

  write("contacto.html", page(0, {
    title: "Contacto | Seriart — Taller de rotulación en Dénia, Alicante",
    description: "Contacta con Seriart: taller en Ronda de les Muralles 20, Dénia (Alicante). Teléfono, WhatsApp, email y horario.",
    canonical: "contacto.html", current: "contacto", ogImage: "assets/uploads/furgoneta-seriart-frontal.jpg", crumbs, noBar: true,
    preload: "assets/uploads/furgoneta-seriart-frontal.jpg", preloadSizes: HERO_SIZES
  }, body));
})();

/* ===========================================================================
   /presupuesto.html (depth 0)
   =========================================================================== */
/* Example shown inside "Cuéntanoslo" for each service or category (by slug) */
const QUOTE_EXAMPLES = {
  "rotulacion": "rotular la furgoneta y poner el mismo logo en la fachada del local.",
  "vehiculos": "rotular los laterales y la puerta trasera de una Renault Kangoo con nuestro logo y teléfono.",
  "rotulos-negocios": "un rótulo para la fachada de una cafetería, de unos 3 metros de ancho. Tenemos el logo.",
  "letras-corporeas": "el nombre del negocio en letras corpóreas para la entrada, de unos 40 cm de alto.",
  "escaparates": "vinilo para dos escaparates con el logo, el horario y el teléfono.",
  "vinilos": "un vinilo decorativo para la pared de una sala, de unos 4 × 2,5 metros.",
  "cascos-motos": "vinilar el depósito y los laterales de la moto, con dorsal y patrocinadores.",
  "senaletica": "placas para las puertas y un directorio en la entrada de una oficina.",
  "serigrafia": "camisetas y tazas con el logo para un evento de la empresa.",
  "textil": "50 camisetas para una peña, con un dibujo a dos colores en la espalda.",
  "ropa-laboral": "10 polos y 5 chaquetas con el logo en el pecho y el nombre en la espalda.",
  "merchandising": "100 tazas con nuestro logo para regalar a clientes.",
  "trofeos-placas": "12 trofeos para un torneo, con el nombre de la prueba y la fecha.",
  "gran-formato": "una lona para la fachada y dos roll-ups para una feria.",
  "lonas": "una lona de 4 × 2 metros para colgar en una valla.",
  "banners": "una pancarta de 3 metros para la salida de una carrera.",
  "roll-ups": "dos roll-ups para una feria. Tenemos el logo, falta el diseño.",
  "carteleria": "30 carteles para anunciar un concierto.",
  "etiquetas": "500 etiquetas adhesivas redondas, de 5 cm, con nuestro logo."
};
(function buildPresupuesto() {
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Presupuesto" }];
  const example = (slug) => QUOTE_EXAMPLES[slug] ? ` data-example="Por ejemplo: ${esc(QUOTE_EXAMPLES[slug])}"` : "";
  const groups = Object.keys(CATEGORY_CONTENT).map(function (slug) {
    const c = CATEGORY_CONTENT[slug];
    const opts = ALL_SUBSERVICES.filter((s) => s.cat.slug === slug)
      .map((s) => `<option value="${esc(c.label)} — ${esc(s.label)}" data-slug="${s.slug}"${example(s.slug)}>${esc(s.label)}</option>`).join("");
    return `<optgroup label="${esc(c.label)}"><option value="${esc(c.label)} (varios)" data-slug="${slug}"${example(slug)}>${esc(c.label)}: varios trabajos</option>${opts}</optgroup>`;
  }).join("");

  const body = [
    `  <section class="quote">
    <div class="container quote-grid">
      <div class="quote-head">
        ${breadcrumb(0, crumbs)}
        <h1>Pide presupuesto</h1>
        <p class="page-hero-lead">Sin compromiso. Con tres datos nos vale para empezar.</p>
      </div>
      <div class="form-card">
        <form class="form" data-form data-form-kind="presupuesto" data-thanks="gracias.html" action="https://api.web3forms.com/submit" method="POST" novalidate>
          ${formHidden("Nueva solicitud de presupuesto desde la web")}
          <div class="field">
            <label for="p-servicio">¿Qué necesitas?</label>
            <select id="p-servicio" name="Servicio" required data-service-select>
              <option value="">Elige un servicio</option>
              ${groups}
              <option value="No lo tengo claro" data-slug="otro">No lo tengo claro / varios servicios</option>
            </select>
          </div>
          <div class="field" data-job-ref hidden><label for="p-trabajo">Quieres algo como <span class="opt">(puedes cambiarlo)</span></label><input id="p-trabajo" name="Trabajo de referencia" type="text" maxlength="120" disabled></div>
          <div class="field"><label for="p-descripcion">Cuéntanoslo</label><textarea id="p-descripcion" name="Descripcion" rows="4" placeholder="Qué quieres hacer, para qué es y, si lo sabes, el tamaño o la cantidad." data-service-example required></textarea></div>
          <details class="more">
            <summary>Añadir cantidad, medidas o fecha <span class="opt">(opcional)</span></summary>
            <div class="more-body">
              <div class="form-row">
                <div class="field"><label for="p-cantidad">Cantidad</label><input id="p-cantidad" name="Cantidad" type="text" placeholder="50 camisetas, 2 furgonetas…"></div>
                <div class="field"><label for="p-medidas">Medidas</label><input id="p-medidas" name="Medidas" type="text" placeholder="3 × 2 m…"></div>
              </div>
              <div class="form-row">
                <div class="field"><label for="p-fecha">Lo necesito para</label><input id="p-fecha" name="Fecha" type="date"></div>
                <div class="field"><label for="p-empresa">Empresa</label><input id="p-empresa" name="Empresa" type="text" autocomplete="organization"></div>
              </div>
            </div>
          </details>
          <div class="field"><label for="p-nombre">Tu nombre</label><input id="p-nombre" name="Nombre" type="text" autocomplete="name" required></div>
          ${channelFields("p")}
          ${privacyCheck(0, "p-privacidad")}
          <button class="btn btn-primary btn-block btn-lg" type="submit" data-submit>Enviar solicitud</button>
          ${formStatus()}
        </form>
      </div>
      <aside class="quote-aside">
        <h2>¿Tienes una foto o el logo?</h2>
        <p>Mándalos por WhatsApp o a <a href="mailto:${BRAND.email}">${esc(BRAND.email)}</a>. Un PDF, un AI, un SVG o una foto del móvil sirven para empezar.</p>
        <a class="btn btn-outline" href="${waHref("Hola, os envío fotos o el logo para un presupuesto.")}" target="_blank" rel="noopener">${WHATSAPP_SVG} Enviar por WhatsApp</a>
        <h2>Qué pasa después</h2>
        <ol class="rows is-numbered">
          <li><strong>Revisamos tu solicitud</strong><span>Si nos falta algún dato, te llamamos o escribimos.</span></li>
          <li><strong>Te enviamos el presupuesto</strong><span>Claro y detallado, sin compromiso.</span></li>
          <li><strong>Ves una prueba</strong><span>Si sigues adelante, te la enseñamos antes de producir.</span></li>
        </ol>
      </aside>
    </div>
  </section>`
  ].join("\n");

  write("presupuesto.html", page(0, {
    title: "Pedir presupuesto | Seriart — Rotulación, serigrafía y gran formato",
    description: "Solicita presupuesto sin compromiso a Seriart: rotulación de vehículos y negocios, vinilo, serigrafía o impresión de gran formato en Dénia, Alicante.",
    canonical: "presupuesto.html", current: "presupuesto", ogImage: CONTENT.about.homeImg, crumbs, noBar: true
  }, body));
})();

/* ===========================================================================
   /gracias.html, 404, legal
   =========================================================================== */
(function buildGracias() {
  const body = `  <section class="status-page">
    <div class="container">
      <span class="status-icon">${svgIcon("check", 34)}</span>
      <h1 data-thanks-title>Mensaje enviado</h1>
      <p data-thanks-text>Gracias por escribirnos. Te responderemos lo antes posible.</p>
      <div class="status-actions">
        <a class="btn btn-primary" href="${rel(0, "trabajos.html")}">Ver trabajos</a>
        <a class="btn btn-outline" href="${rel(0, "index.html")}">Volver al inicio</a>
      </div>
      <p class="status-note">¿Es urgente? Llámanos al <a href="tel:${BRAND.phoneHref}">${esc(BRAND.phoneDisplay)}</a> o escríbenos por <a href="${waHref()}" target="_blank" rel="noopener">WhatsApp</a>.</p>
    </div>
  </section>`;
  write("gracias.html", page(0, {
    title: "Mensaje enviado | Seriart", description: "Hemos recibido tu mensaje.",
    canonical: "gracias.html", noindex: true, noBar: true
  }, body));
})();

(function build404() {
  const body = `  <section class="status-page">
    <div class="container">
      <p class="status-code" aria-hidden="true">404</p>
      <h1>Página no encontrada</h1>
      <p>La página no existe: puede que el enlace esté mal escrito o que se haya movido.</p>
      <div class="status-actions">
        <a class="btn btn-primary" href="${rel(0, "index.html")}">Volver al inicio</a>
        <a class="btn btn-outline" href="${rel(0, "servicios.html")}">Ver servicios</a>
      </div>
    </div>
  </section>`;
  const html = page(0, {
    title: "Página no encontrada | Seriart", description: "La página que buscas no existe o se ha movido.",
    canonical: "404.html", noindex: true
  }, body);
  // GitHub Pages sirve este archivo en cualquier dirección mal escrita, también dentro
  // de carpetas, así que sus rutas tienen que partir de la raíz del dominio.
  write("404.html", html
    .replace(/(\s(?:href|src)=")(?!["#/]|[a-z]+:)/g, "$1/")
    .replace(/(\s(?:image)?srcset=")([^"]*)"/g, (m, a, list) => a + list.split(/,\s*/).map((u) => "/" + u).join(", ") + '"'));
})();

(function buildLegal() {
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Legal" }];
  const body = [
    pageHero(0, { crumbs, title: "Aviso legal, privacidad y cookies", lead: "Información sobre el uso de esta web y el tratamiento de tus datos.", cta: false }),
    `  <section class="section">
    <div class="container prose">
      <h2 id="aviso-legal">Aviso legal</h2>
      <p>Titular del sitio web: ${esc(BRAND.legalName || "Seriart")}${BRAND.taxId ? ", NIF/CIF " + esc(BRAND.taxId) : ""}. Domicilio: ${esc(BRAND.address)}. Email de contacto: ${esc(BRAND.email)}. Teléfono: ${esc(BRAND.phoneDisplay)}.</p>
      <p>Este sitio web tiene carácter informativo y comercial. El acceso y uso del mismo atribuye la condición de usuario e implica la aceptación de las condiciones aquí recogidas.</p>

      <h2 id="privacidad">Política de privacidad</h2>
      <p><strong>Responsable:</strong> Seriart, ${esc(BRAND.address)}, ${esc(BRAND.email)}.</p>
      <p><strong>Finalidad:</strong> responder a tus consultas y solicitudes de presupuesto enviadas desde los formularios, y gestionar la relación comercial que pueda derivarse.</p>
      <p><strong>Legitimación:</strong> tu consentimiento al enviar el formulario y, en su caso, la aplicación de medidas precontractuales.</p>
      <p><strong>Destinatarios:</strong> los formularios se envían a través de Web3Forms, un servicio que transmite el mensaje a nuestro correo electrónico. No cedemos tus datos a terceros salvo obligación legal.</p>
${BRAND.goatcounter ? `      <p><strong>Estadísticas de la web:</strong> contamos las visitas y los clics en WhatsApp, teléfono, email y formularios con GoatCounter, para saber qué páginas son útiles. Recoge la página vista, la web de procedencia, el navegador, el sistema, el tamaño de pantalla y el país o la región aproximada. No guarda la dirección IP ni nada que te identifique, y los datos se almacenan en servidores de Alemania y Finlandia.</p>
` : ""}      <p><strong>Conservación:</strong> mientras dure la relación comercial y durante los plazos legalmente exigidos.</p>
      <p><strong>Derechos:</strong> puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a ${esc(BRAND.email)}. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>

      <h2 id="cookies">Política de cookies</h2>
      <p>Esta web no utiliza cookies propias de análisis ni de publicidad, por eso no te mostramos ningún aviso de cookies al entrar.${BRAND.goatcounter ? " Las estadísticas de visitas se hacen sin cookies y sin guardar nada en tu navegador." : ""}</p>
      <ul>
        <li><strong>Mapa de la página de contacto:</strong> es una ilustración propia hecha con datos de OpenStreetMap. No carga nada de Google ni instala cookies.</li>
        <li><strong>WhatsApp y enlaces externos:</strong> al abrir WhatsApp, Google Maps u otros sitios externos se aplican las políticas de esos servicios.</li>
      </ul>

      <h2 id="imagenes">Fotografías y marcas</h2>
      <p>Las fotografías muestran trabajos y el taller de Seriart. Los logotipos y marcas que aparecen en ellas pertenecen a sus respectivos titulares. Tipografía Barlow, de Jeremy Tribby, bajo licencia SIL Open Font License.</p>
    </div>
  </section>`
  ].join("\n");
  write("legal.html", page(0, {
    title: "Aviso legal, privacidad y cookies | Seriart", description: "Aviso legal, política de privacidad y política de cookies de Seriart.",
    canonical: "legal.html", crumbs
  }, body));
})();

/* ===========================================================================
   sitemap.xml + robots.txt + runtime config
   =========================================================================== */
(function buildSeoFiles() {
  const pages = ["", "servicios.html", "trabajos.html", "nosotros.html", "contacto.html", "presupuesto.html", "legal.html"];
  if (CONTENT.project) pages.push(CONTENT.project.href);
  Object.keys(CATEGORY_CONTENT).forEach((slug) => pages.push("servicios/" + slug + ".html"));
  ALL_SUBSERVICES.forEach((s) => pages.push(subHref(s)));
  const urlset = pages.map((p) => `  <url><loc>${BRAND.siteUrl}/${p}</loc><changefreq>monthly</changefreq></url>`).join("\n");
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlset}\n</urlset>\n`);
  write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${BRAND.siteUrl}/sitemap.xml\n`);
  G.writeRuntimeConfig();
})();

/* ===========================================================================
   Static files → _site/
   =========================================================================== */
(function copyStatic() {
  const copy = (from, to) => {
    const src = path.join(ROOT, from);
    if (!fs.existsSync(src)) return;
    fs.cpSync(src, path.join(OUT, to || from), { recursive: true });
  };
  ["styles.css", "main.js", ".htaccess", "CNAME", "assets/fonts", BRAND.heroVideo.src || "assets/none",
    "assets/img/favicon.svg", "assets/img/logo-trim.png", "assets/img/logo-white.png", "assets/img/mapa-taller.svg"].forEach((f) => copy(f));
  /* Optimised WebP versions, only of the photos that some page shows */
  G.usedOpt.forEach((m) => {
    m.widths.forEach((w) => copy(path.join(".cache", "img", m.base + "-" + w + ".webp"), "assets/opt/" + m.base + "-" + w + ".webp"));
  });
  /* Originals only when a page links to them directly (no optimised version yet) */
  G.usedOriginals.forEach((f) => copy(f));
})();

console.log("Done: " + (ALL_SUBSERVICES.length + Object.keys(CATEGORY_CONTENT).length + (CONTENT.project ? 9 : 8)) + " páginas en _site/");
if (CONTENT.warnings.length) {
  console.log("\nAvisos del contenido (la web se ha generado igualmente):");
  CONTENT.warnings.forEach((w) => console.log("  - " + w));
}
