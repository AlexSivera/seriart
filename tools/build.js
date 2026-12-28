"use strict";
/* Builds the whole static site into _site/. Run with: node tools/build.js
   (run tools/optimize-images.js first whenever photos change).
   Content comes from content/*.json — see tools/content.js. */
const fs = require("fs");
const path = require("path");
const G = require("./generate-site.js");
const { esc, rel, write, waHref, pic, imgLargest, svgIcon, WHATSAPP_SVG, page, pageHero, sectionHead, arrowLink,
  introBlock, benefitsRow, galleryBlock, processBlock, faqBlock, relatedBlock, contactCta, BRAND, CATEGORIES,
  CONTENT, ROOT, OUT, ratio, focus, justified, photoRows, workCard } = G;

console.log("Building Seriart static site...\n");
fs.rmSync(OUT, { recursive: true, force: true });

const CATEGORY_CONTENT = {};
CONTENT.categories.forEach((c) => { CATEGORY_CONTENT[c.slug] = c; });
const ALL_SUBSERVICES = CONTENT.services;
const svc = (slug) => ALL_SUBSERVICES.find((s) => s.slug === slug) || {};
const subHref = (s) => s.cat.slug + "/" + s.slug + ".html";
/* Sections backed by editable lists are left out when the list is empty */
const when = (cond, html) => (cond ? html : "");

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
function formStatus() {
  return `<div class="form-status" data-form-status role="status" aria-live="polite"></div>`;
}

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
  const body = [
    pageHero(1, {
      crumbs, kicker: cat.label, title: esc(sub.title), lead: sub.lead, image: sub.heroImg, imageAlt: sub.heroAlt,
      cta: { href: rel(1, "presupuesto.html") + "?servicio=" + sub.slug, label: "Pedir presupuesto" },
      secondary: { href: rel(1, "trabajos.html"), label: "Ver trabajos" }
    }),
    introBlock(1, { heading: "Cómo lo hacemos", paragraphs: sub.intro, types: sub.types, listTitle: "Tipos de trabajo" }),
    when(cat.benefits.length, benefitsRow(1, cat.benefits)),
    when(sub.gallery.length, galleryBlock(1, { heading: "Trabajos de " + sub.label.toLowerCase(), images: sub.gallery, group: sub.slug })),
    when(sub.faqs.length, faqBlock(1, sub.faqs)),
    relatedBlock(1, "Otros servicios de " + cat.label.toLowerCase(), siblings),
    contactCta(1, { title: "¿Hablamos de tu proyecto de " + sub.label.toLowerCase() + "?", service: sub.slug })
  ].join("\n");
  write(subHref(sub), page(1, {
    title: sub.metaTitle, description: sub.metaDescription, canonical: subHref(sub), current: "servicios",
    ogImage: sub.heroImg, preload: sub.heroImg, preloadSizes: "(min-width: 960px) 46vw, 100vw"
  }, body));
});

/* ===========================================================================
   Category overview pages (depth 1) — servicios/rotulacion.html etc.
   =========================================================================== */
Object.keys(CATEGORY_CONTENT).forEach(function (slug) {
  const cat = CATEGORY_CONTENT[slug];
  const subs = ALL_SUBSERVICES.filter((s) => s.cat.slug === slug);
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Servicios", href: "servicios.html" }, { label: cat.label }];
  const cards = subs.map((s) => `<a class="svc-card reveal" href="${rel(1, subHref(s))}">
        <span class="svc-card-media">${pic(1, s.heroImg, "", { sizes: "(min-width: 960px) 30vw, (min-width: 640px) 45vw, 100vw", attrs: focus(s.heroImg) })}</span>
        <span class="svc-card-body">
          <h3>${esc(s.label)}</h3>
          <span>${esc(s.lead)}</span>
          <span class="link-arrow">Ver servicio ${svgIcon("arrow", 18)}</span>
        </span>
      </a>`).join("");

  const body = [
    pageHero(1, {
      crumbs, kicker: "Servicios", title: esc(cat.title), lead: cat.lead, image: cat.heroImg, imageAlt: cat.heroAlt,
      cta: { href: rel(1, "presupuesto.html") + "?servicio=" + slug, label: "Pedir presupuesto" }
    }),
    `  <section class="section">
    <div class="container">
      ${sectionHead({ kicker: cat.label, title: "Elige lo que necesitas" })}
      <div class="svc-grid">${cards}</div>
    </div>
  </section>`,
    introBlock(1, { heading: "Un taller, todo el proceso", paragraphs: cat.intro, types: cat.types, kicker: "Cómo trabajamos", listTitle: "Lo que hacemos" }),
    when(cat.benefits.length, benefitsRow(1, cat.benefits)),
    when(cat.gallery.length, galleryBlock(1, { heading: "Algunos trabajos", images: cat.gallery, group: slug })),
    processBlock(1, { alt: true }),
    contactCta(1, { title: "Hablemos de tu proyecto de " + cat.label.toLowerCase(), service: slug })
  ].join("\n");

  write("servicios/" + slug + ".html", page(1, {
    title: cat.metaTitle, description: cat.metaDescription, canonical: "servicios/" + slug + ".html", current: "servicios",
    ogImage: cat.heroImg, preload: cat.heroImg, preloadSizes: "(min-width: 960px) 46vw, 100vw"
  }, body));
});

/* ===========================================================================
   /servicios.html (depth 0)
   =========================================================================== */
(function buildServicios() {
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Servicios" }];
  const rows = CATEGORIES.map(function (nav, i) {
    const cat = CATEGORY_CONTENT[nav.slug];
    const links = nav.items.map((it) => `<li><a href="${rel(0, it.href)}">${esc(it.label)} ${svgIcon("arrow", 16)}</a></li>`).join("");
    return `<article class="cat-row${i % 2 ? " is-flipped" : ""}">
        <a class="cat-row-media reveal-wipe" href="${rel(0, nav.overview)}" tabindex="-1" aria-hidden="true">${pic(0, cat.heroImg, "", { sizes: "(min-width: 960px) 50vw, 100vw" })}</a>
        <div class="cat-row-body reveal">
          <p class="kicker">0${i + 1}</p>
          <h2><a href="${rel(0, nav.overview)}">${esc(nav.label)}</a></h2>
          <p>${esc(cat.lead)}</p>
          <ul class="cat-links">${links}</ul>
          ${arrowLink(rel(0, nav.overview), "Ver " + nav.label.toLowerCase())}
        </div>
      </article>`;
  }).join("");

  const body = [
    pageHero(0, {
      crumbs, kicker: "Servicios", title: "Rotulación, vinilo, serigrafía y gran formato",
      lead: "Todo lo que tu marca necesita para verse, diseñado, fabricado e instalado desde nuestro taller de Dénia."
    }),
    `  <section class="section">
    <div class="container cat-rows">${rows}</div>
  </section>`,
    processBlock(0, { alt: true }),
    contactCta(0, { title: "¿No sabes exactamente qué necesitas?", text: "Cuéntanos la idea tal cual la tienes en la cabeza y te orientamos sobre materiales, tamaños y presupuesto." })
  ].join("\n");

  write("servicios.html", page(0, {
    title: "Servicios | Rotulación, vinilo, serigrafía y gran formato en Dénia — Seriart",
    description: "Rotulación de vehículos y negocios, vinilo, serigrafía textil, ropa laboral e impresión de gran formato en Dénia, Alicante. Un solo taller para todo tu proyecto.",
    canonical: "servicios.html", current: "servicios", ogImage: CATEGORY_CONTENT.rotulacion.heroImg
  }, body));
})();

/* ===========================================================================
   Home (depth 0)
   =========================================================================== */
/* Before / after slider. Works with mouse, touch and keyboard (main.js) */
function compareBlock(c) {
  const sizes = "(min-width: 1280px) 1200px, 94vw";
  return `  <section class="section section-alt">
    <div class="container">
      ${sectionHead({ kicker: "Antes y después", title: esc(c.title), text: c.text, split: true })}
      <figure class="compare-figure reveal">
        <div class="compare" data-compare style="--r:${ratio(c.after).toFixed(4)}">
          ${pic(0, c.after, c.caption + ", después de rotularlo", { sizes })}
          ${pic(0, c.before, c.caption + ", antes de rotularlo", { sizes, cls: "compare-before" })}
          <span class="compare-label is-before" aria-hidden="true">Antes</span><span class="compare-label is-after" aria-hidden="true">Después</span>
          <span class="compare-line" aria-hidden="true"><span>${svgIcon("prev", 18)}${svgIcon("next", 18)}</span></span>
          <input class="compare-range" type="range" min="0" max="100" value="50" aria-label="Comparar antes y después">
        </div>
        ${c.caption ? `<figcaption>${esc(c.caption)}</figcaption>` : ""}
      </figure>
    </div>
  </section>`;
}

/* Featured project: dark band with its four cover photos */
function projectBlock(p) {
  const href = rel(0, p.href);
  const photos = p.cover.length ? p.cover : p.blocks[0].photos;
  return `  <section class="section section-dark">
    <div class="container">
      <div class="project-head">
        <div>
          <p class="kicker">${esc([p.kind, p.client].filter(Boolean).join(" "))}</p>
          <h2><a href="${href}">${esc(p.title)}</a></h2>
        </div>
        <div>
          <p class="section-lead">${esc(p.lead)}</p>
          <a class="btn btn-light" href="${href}">Ver el proyecto completo ${svgIcon("arrow", 18)}</a>
        </div>
      </div>
      ${justified(photos, (im, cls, style, sizes) => `<a class="photo reveal-wipe${cls}" style="${style}" href="${href}">${pic(0, im.src, "", { sizes })}<span class="photo-cap">${esc(im.alt)}</span></a>`, 3.4)}
    </div>
  </section>`;
}

(function buildHome() {
  const video = BRAND.heroVideo;
  const hasVideo = Boolean(video.src);

  const hero = `  <section class="hero${hasVideo ? " has-video" : ""}">
    <div class="hero-media">
      ${pic(0, video.poster, hasVideo ? "Rotulación de un vehículo comercial" : video.caption, { eager: true, sizes: "100vw", cls: "hero-poster", attrs: focus(video.poster) })}
      ${hasVideo ? `<video class="hero-video" data-hero-video muted loop playsinline preload="none" aria-hidden="true">
        <source src="${rel(0, video.src)}" type="${/\.webm$/i.test(video.src) ? "video/webm" : "video/mp4"}">
      </video>` : ""}
      <div class="hero-shade" aria-hidden="true"></div>
    </div>
    <div class="container hero-inner">
      <div class="hero-copy">
        <p class="hero-kicker">Dénia · Alicante — desde ${BRAND.founded}</p>
        <h1 class="hero-title"><span class="hero-line">Rotulación y vinilo</span> <span class="hero-line">profesional <span class="hero-mark">en Dénia</span></span></h1>
        <p class="hero-lead">Vehículos, fachadas, escaparates, ropa laboral y gran formato. Diseñamos, fabricamos e instalamos desde nuestro propio taller.</p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="${rel(0, "presupuesto.html")}">Pedir presupuesto</a>
          <a class="btn btn-light btn-lg" href="${rel(0, "trabajos.html")}">Ver trabajos</a>
        </div>
      </div>
      ${hasVideo ? `<div class="hero-video-ui">
        <button class="hero-video-toggle" type="button" data-hero-video-toggle aria-label="Pausar vídeo">
          <span class="i-pause">${svgIcon("pause", 18)}</span><span class="i-play">${svgIcon("play", 18)}</span>
        </button>
        <span>${esc(video.caption)}</span>
      </div>` : video.caption ? `<p class="hero-caption">${esc(video.caption)}</p>` : ""}
    </div>
    <div class="hero-facts">
      <ul class="container">
        <li><strong>Desde ${BRAND.founded}</strong><span>más de 20 años en Dénia</span></li>
        <li><strong>Taller propio</strong><span>sin intermediarios</span></li>
        <li><strong>Instalación incluida</strong><span>vehículo, fachada o local</span></li>
        <li><strong>Toda España</strong><span>envíos e instalaciones</span></li>
      </ul>
    </div>
  </section>`;

  const tiles = [
    /* Photos follow each service's main photo, so changing it in the panel updates the home too */
    { label: "Rotulación de vehículos", desc: "Furgonetas, coches y flotas. Integral o parcial, con vinilo de calidad profesional.", href: "rotulacion/vehiculos.html", img: svc("vehiculos").heroImg, size: "xl" },
    { label: "Rótulos y fachadas", desc: "Rótulos, banderolas y cajones luminosos.", href: "rotulacion/rotulos-negocios.html", img: svc("rotulos-negocios").heroImg, size: "wide" },
    { label: "Escaparates y vinilo", href: "rotulacion/escaparates.html", img: svc("escaparates").heroImg, size: "sm" },
    { label: "Letras corpóreas", href: "rotulacion/letras-corporeas.html", img: svc("letras-corporeas").heroImg, size: "sm" },
    { label: "Serigrafía y ropa laboral", desc: "Camisetas, uniformes y merchandising.", href: "servicios/serigrafia.html", img: svc("ropa-laboral").heroImg, size: "wide" },
    { label: "Gran formato", desc: "Lonas, banners, roll-ups y cartelería.", href: "servicios/gran-formato.html", img: CATEGORY_CONTENT["gran-formato"].heroImg, size: "wide" }
  ].map((t) => `<a class="tile tile-${t.size} reveal-wipe" href="${rel(0, t.href)}">
        ${pic(0, t.img, "", { sizes: t.size === "xl" ? "(min-width: 960px) 50vw, 100vw" : t.size === "wide" ? "(min-width: 960px) 50vw, 100vw" : "(min-width: 960px) 25vw, 50vw", attrs: focus(t.img) })}
        <span class="tile-body">
          <strong>${esc(t.label)}</strong>
          ${t.desc ? `<span>${esc(t.desc)}</span>` : ""}
        </span>
        <span class="tile-arrow">${svgIcon("arrow", 20)}</span>
      </a>`).join("");

  /* Works marked "mostrar en inicio" first, topped up with the rest, max 6 */
  const homeWorks = CONTENT.works.filter((w) => w.home).concat(CONTENT.works.filter((w) => !w.home)).slice(0, 6);
  const works = justified(homeWorks, (w, cls, style, sizes) => workCard(0, w, "home-" + homeWorks.indexOf(w), { cls, style, sizes }), 2.6);

  const sectors = ["Hostelería", "Comercio", "Construcción", "Transporte y reparto", "Eventos", "Clubes y asociaciones", "Administración"];

  const body = [
    hero,
    `  <section class="section">
    <div class="container">
      ${sectionHead({ kicker: "Qué hacemos", title: "Todo lo que tu marca necesita para verse", text: "Del vinilo de una furgoneta a la lona de una fachada: lo diseñamos, lo fabricamos y lo instalamos nosotros.", split: true })}
      <div class="bento">${tiles}</div>
      <div class="section-foot">${arrowLink(rel(0, "servicios.html"), "Ver todos los servicios")}</div>
    </div>
  </section>`,
    when(CONTENT.compare, CONTENT.compare && compareBlock(CONTENT.compare)),
    when(CONTENT.project, CONTENT.project && projectBlock(CONTENT.project)),
    when(homeWorks.length, `  <section class="section">
    <div class="container">
      ${sectionHead({ kicker: "Trabajos", title: "Recién salido del taller", link: arrowLink(rel(0, "trabajos.html"), "Ver todos los trabajos", "section-head-link") })}
      ${works}
    </div>
  </section>`),
    processBlock(0, { alt: true }),
    `  <section class="section">
    <div class="container about-split">
      <div class="about-media reveal-wipe">${pic(0, CONTENT.about.homeImg, "Taller de Seriart en Dénia", { sizes: "(min-width: 960px) 50vw, 100vw" })}</div>
      <div class="about-copy reveal">
        <p class="kicker">El taller</p>
        <h2>Un taller de Dénia con más de 20 años de oficio</h2>
        <p>Desde ${BRAND.founded} ayudamos a empresas, comercios y particulares a mejorar su imagen. Un mismo equipo controla cada encargo, del diseño a la instalación, así que siempre sabes con quién hablar.</p>
        <ul class="checklist is-compact">
          <li>${svgIcon("check", 20)}<div><strong>Diseño, fabricación e instalación</strong></div></li>
          <li>${svgIcon("check", 20)}<div><strong>Materiales profesionales para exterior</strong></div></li>
          <li>${svgIcon("check", 20)}<div><strong>Tiradas cortas y pedidos grandes</strong></div></li>
        </ul>
        <p class="sectors"><span>Trabajamos para</span> ${sectors.map(esc).join(" · ")}</p>
        ${arrowLink(rel(0, "nosotros.html"), "Conocer el taller")}
      </div>
    </div>
  </section>`,
    contactCta(0)
  ].join("\n");

  write("index.html", page(0, {
    title: "Seriart | Rotulación, vinilo y serigrafía en Dénia, Alicante",
    description: "Rotulación de vehículos y negocios, vinilo, serigrafía textil y gran formato en Dénia, Alicante. Diseño, fabricación e instalación desde 2002.",
    canonical: "", current: "inicio", overHero: true, bodyClass: "is-home",
    ogImage: video.poster, preload: video.poster, preloadSizes: "100vw"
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
    return workCard(0, it, "trabajo-" + i, { filter: true, cls: wide ? " is-wide" : "", sizes: wide ? "(min-width: 960px) 62vw, 100vw" : "(min-width: 960px) 30vw, 46vw" });
  }).join("");
  const P = CONTENT.project;
  const featured = P ? `<a class="project-card reveal" href="${rel(0, P.href)}">
        <span class="project-card-media">${(P.cover.length ? P.cover : P.blocks[0].photos).slice(0, 3).map((im) => `<span>${pic(0, im.src, "", { sizes: "(min-width: 960px) 20vw, 33vw" })}</span>`).join("")}</span>
        <span class="project-card-body">
          <span class="tag">${esc([P.kind, P.client].filter(Boolean).join(" "))}</span>
          <strong>${esc(P.title)}</strong>
          <span>${esc(P.lead)}</span>
          <span class="link-arrow">Ver el proyecto completo ${svgIcon("arrow", 18)}</span>
        </span>
      </a>` : "";

  const filters = [{ key: "all", filter: "Todos" }].concat(CONTENT.WORK_CATEGORIES.filter((c) => items.some((it) => it.cat === c.key)))
    .map((f) => ({ key: f.key, label: f.filter })).map((f, i) => `<button class="chip${i === 0 ? " is-active" : ""}" type="button" data-filter="${f.key}" aria-pressed="${i === 0}">${esc(f.label)}</button>`).join("");

  const body = [
    pageHero(0, {
      crumbs, kicker: "Trabajos", title: "Trabajos realizados",
      lead: "Una muestra de lo que sale de nuestro taller: vehículos, fachadas, escaparates, textil y gran formato para clientes de Dénia y de toda España."
    }),
    `  <section class="section">
    <div class="container">
      ${featured}
      <div class="filter-bar" data-filter-bar role="group" aria-label="Filtrar trabajos por tipo">${filters}</div>
      <div class="works-grid" data-filter-grid>${grid}</div>
      <p class="filter-empty" data-filter-empty${items.length ? " hidden" : ""}>Todavía no hay trabajos publicados en esta categoría.</p>
    </div>
  </section>`,
    contactCta(0, { title: "¿Quieres un resultado así?", text: "Cuéntanos tu proyecto y te decimos cómo lo haríamos y cuánto costaría." })
  ].join("\n");

  write("trabajos.html", page(0, {
    title: "Trabajos realizados | Rotulación y serigrafía — Seriart Dénia",
    description: "Trabajos de rotulación de vehículos, fachadas, escaparates, serigrafía textil y gran formato realizados por Seriart en Dénia, Alicante.",
    canonical: "trabajos.html", current: "trabajos", ogImage: items.length ? items[0].src : undefined
  }, body));
})();

/* ===========================================================================
   /trabajos/<cliente>.html — featured project (depth 1)
   =========================================================================== */
(function buildProject() {
  const p = CONTENT.project;
  if (!p) return;
  const body = [
    pageHero(1, {
      crumbs: [{ label: "Inicio", href: "index.html" }, { label: "Trabajos", href: "trabajos.html" }, { label: p.client }],
      kicker: [p.kind, p.client].filter(Boolean).join(" "), title: esc(p.title), lead: p.lead, image: p.heroImg, imageAlt: p.heroAlt,
      secondary: { href: rel(1, "trabajos.html"), label: "Otros trabajos" }
    }),
    ...p.blocks.map((b, i) => `  <section class="section${i % 2 ? " section-alt" : ""}">
    <div class="container">
      ${sectionHead({ title: esc(b.title), text: b.text, split: true })}
      ${photoRows(1, b.photos, "proyecto", { captions: true, target: 2.9 })}
    </div>
  </section>`),
    contactCta(1, { title: "¿Abres un negocio o cambias de imagen?", text: "Cuéntanos qué espacios hay que señalizar y preparamos una propuesta para todo el conjunto." })
  ].join("\n");
  write(p.href, page(1, {
    title: p.metaTitle, description: p.metaDescription, canonical: p.href, current: "trabajos",
    ogImage: p.heroImg, preload: p.heroImg, preloadSizes: "(min-width: 960px) 46vw, 100vw"
  }, body));
})();

/* ===========================================================================
   /nosotros.html (depth 0)
   =========================================================================== */
(function buildNosotros() {
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Nosotros" }];
  const A = CONTENT.about; // content/nosotros.json
  const areas = A.areas.map((a) => `<article class="area reveal">
        <div class="area-media">${pic(0, a.img, "", { sizes: "(min-width: 960px) 30vw, 100vw", attrs: focus(a.img) })}</div>
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.desc)}</p>
      </article>`).join("");

  const workshop = photoRows(0, A.workshop.map((src) => ({ src, alt: "El taller de Seriart en Dénia" })), "taller");
  const T = CONTENT.site.techniques;

  const body = [
    pageHero(0, {
      crumbs, kicker: "Nosotros", title: "Un taller de Dénia con más de 20 años de oficio",
      lead: "Desde 2002 ayudamos a empresas, comercios y particulares a mejorar su imagen con rotulación, vinilo, serigrafía e impresión de gran formato.",
      image: A.heroImg, imageAlt: "Letras recién pintadas en el taller"
    }),
    `  <section class="section">
    <div class="container story">
      <div class="story-copy reveal">
        <p class="kicker">Nuestra historia</p>
        <h2>${esc(A.storyTitle)}</h2>
        ${A.story.map((p) => `<p>${esc(p)}</p>`).join("\n        ")}
      </div>
      <dl class="story-facts reveal">
        <div><dt>${BRAND.founded}</dt><dd>Año en que abrimos el taller en Dénia</dd></div>
        <div><dt>${ALL_SUBSERVICES.length}</dt><dd>Servicios de rotulación, serigrafía y gran formato</dd></div>
        <div><dt>1</dt><dd>Único interlocutor para todo tu proyecto</dd></div>
      </dl>
    </div>
  </section>`,
    when(A.areas.length, `  <section class="section section-alt">
    <div class="container">
      ${sectionHead({ kicker: "Cómo nos organizamos", title: "Un mismo equipo, de principio a fin" })}
      <div class="areas">${areas}</div>
    </div>
  </section>`),
    when(A.workshop.length, `  <section class="section">
    <div class="container">
      ${sectionHead({ kicker: "El taller", title: "Nuestro espacio de trabajo", text: "Impresión textil, corte de vinilo e impresión de gran formato bajo el mismo techo: así controlamos cada fase sin depender de terceros." })}
      ${workshop}
    </div>
  </section>`),
    when(T.length, `  <section class="section section-alt">
    <div class="container about-split">
      <div class="about-media reveal-wipe">${pic(0, BRAND.heroVideo.poster, "La furgoneta de Seriart", { sizes: "(min-width: 960px) 50vw, 100vw" })}</div>
      <div class="about-copy reveal">
        <p class="kicker">Técnicas</p>
        <h2>Lo llevamos escrito en la furgoneta</h2>
        <ul class="tech-list">${T.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        ${arrowLink(rel(0, "servicios.html"), "Ver los servicios")}
      </div>
    </div>
  </section>`),
    contactCta(0, { title: "Pásate por el taller", text: "Estamos en " + BRAND.street + ", " + BRAND.city + ". " + BRAND.hours + (BRAND.hoursNote ? " (" + BRAND.hoursNote.toLowerCase() + ")" : "") + ". O escríbenos y hablamos de tu proyecto." })
  ].join("\n");

  write("nosotros.html", page(0, {
    title: "Nosotros | Taller de rotulación y serigrafía en Dénia — Seriart",
    description: "Seriart es un taller de rotulación, vinilo, serigrafía e impresión de gran formato en Dénia, Alicante, con más de 20 años de experiencia.",
    canonical: "nosotros.html", current: "nosotros", ogImage: A.heroImg,
    preload: A.heroImg, preloadSizes: "(min-width: 960px) 46vw, 100vw"
  }, body));
})();

/* ===========================================================================
   /contacto.html (depth 0)
   =========================================================================== */
(function buildContacto() {
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Contacto" }];
  const mapsLink = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(BRAND.address);
  const mapEmbed = "https://www.google.com/maps?q=" + encodeURIComponent(BRAND.address) + "&output=embed";
  const body = [
    pageHero(0, {
      crumbs, kicker: "Contacto", title: "Hablemos de tu proyecto",
      lead: "Llámanos, escríbenos por WhatsApp o pásate por el taller. Si ya sabes lo que necesitas, pide presupuesto directamente.",
      cta: { href: rel(0, "presupuesto.html"), label: "Pedir presupuesto" }
    }),
    `  <section class="section">
    <div class="container contact-grid">
      <div class="contact-methods">
        <a class="method reveal" href="${waHref()}" target="_blank" rel="noopener">
          <span class="method-icon is-wa">${WHATSAPP_SVG}</span>
          <span><strong>WhatsApp</strong><span>${esc(BRAND.whatsappDisplay)} · la forma más rápida</span></span>${svgIcon("arrow", 18)}
        </a>
        <a class="method reveal" href="tel:${BRAND.phoneHref}">
          <span class="method-icon">${svgIcon("phone", 22)}</span>
          <span><strong>Teléfono</strong><span>${esc(BRAND.phoneDisplay)}</span></span>${svgIcon("arrow", 18)}
        </a>
        <a class="method reveal" href="mailto:${BRAND.email}">
          <span class="method-icon">${svgIcon("mail", 22)}</span>
          <span><strong>Email</strong><span>${esc(BRAND.email)}</span></span>${svgIcon("arrow", 18)}
        </a>
        <div class="method is-static reveal">
          <span class="method-icon">${svgIcon("pin", 22)}</span>
          <span><strong>Taller</strong><span>${esc(BRAND.address)}</span></span>
        </div>
        <div class="method is-static reveal">
          <span class="method-icon">${svgIcon("clock", 22)}</span>
          <span><strong>Horario</strong><span>${esc(BRAND.hours)}${BRAND.hoursNote ? ". " + esc(BRAND.hoursNote) : ""}.</span></span>
        </div>
      </div>
      <div class="form-card reveal">
        <h2>Escríbenos</h2>
        <p class="form-intro">Para un presupuesto detallado, mejor usa el <a href="${rel(0, "presupuesto.html")}">formulario de presupuesto</a>.</p>
        <form class="form" data-form data-form-kind="contacto" data-thanks="gracias.html" action="https://api.web3forms.com/submit" method="POST" novalidate>
          ${formHidden("Nuevo mensaje desde la web (contacto)")}
          <div class="form-row">
            <div class="field"><label for="c-nombre">Nombre</label><input id="c-nombre" name="Nombre" type="text" autocomplete="name" required></div>
            <div class="field"><label for="c-telefono">Teléfono <span class="opt">(opcional)</span></label><input id="c-telefono" name="Telefono" type="tel" autocomplete="tel"></div>
          </div>
          <div class="field"><label for="c-email">Email</label><input id="c-email" name="email" type="email" autocomplete="email" required></div>
          <div class="field"><label for="c-mensaje">Mensaje</label><textarea id="c-mensaje" name="Mensaje" rows="5" required></textarea></div>
          ${privacyCheck(0, "c-privacidad")}
          <button class="btn btn-primary btn-block btn-lg" type="submit" data-submit>Enviar mensaje</button>
          ${formStatus()}
        </form>
      </div>
    </div>
  </section>`,
    `  <section class="section section-alt">
    <div class="container">
      ${sectionHead({ kicker: "Cómo llegar", title: "El taller, en el centro de Dénia", text: BRAND.address })}
      <div class="map-facade reveal" data-map data-map-src="${esc(mapEmbed)}">
        <div class="map-facade-inner">
          <span class="map-pin">${svgIcon("pin", 28)}</span>
          <p><strong>${esc(BRAND.street)}</strong><br>${esc(BRAND.postalCode)} ${esc(BRAND.city)} (${esc(BRAND.province)})</p>
          <div class="map-actions">
            <button class="btn btn-primary" type="button" data-map-load>Ver mapa aquí</button>
            <a class="btn btn-outline" href="${mapsLink}" target="_blank" rel="noopener">Abrir en Google Maps</a>
          </div>
          <p class="map-note">Al cargar el mapa, Google puede instalar cookies propias.</p>
        </div>
      </div>
    </div>
  </section>`
  ].join("\n");

  write("contacto.html", page(0, {
    title: "Contacto | Seriart — Taller de rotulación en Dénia, Alicante",
    description: "Contacta con Seriart: taller en Ronda de les Muralles 20, Dénia (Alicante). Teléfono, WhatsApp, email y horario.",
    canonical: "contacto.html", current: "contacto", ogImage: CONTENT.about.homeImg
  }, body));
})();

/* ===========================================================================
   /presupuesto.html (depth 0)
   =========================================================================== */
(function buildPresupuesto() {
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Presupuesto" }];
  const groups = Object.keys(CATEGORY_CONTENT).map(function (slug) {
    const c = CATEGORY_CONTENT[slug];
    const opts = ALL_SUBSERVICES.filter((s) => s.cat.slug === slug)
      .map((s) => `<option value="${esc(c.label)} — ${esc(s.label)}" data-slug="${s.slug}">${esc(s.label)}</option>`).join("");
    return `<optgroup label="${esc(c.label)}"><option value="${esc(c.label)} (varios)" data-slug="${slug}">${esc(c.label)}: varios trabajos</option>${opts}</optgroup>`;
  }).join("");

  const body = [
    pageHero(0, {
      crumbs, kicker: "Presupuesto", title: "Pide presupuesto sin compromiso",
      lead: "Cuéntanos qué necesitas. Cuantos más detalles nos des (medidas, cantidad, fecha), más ajustado será el presupuesto.",
      cta: false
    }),
    `  <section class="section">
    <div class="container quote-grid">
      <div class="form-card reveal">
        <form class="form" data-form data-form-kind="presupuesto" data-thanks="gracias.html" action="https://api.web3forms.com/submit" method="POST" novalidate>
          ${formHidden("Nueva solicitud de presupuesto desde la web")}
          <fieldset>
            <legend><span>1</span> Tus datos</legend>
            <div class="form-row">
              <div class="field"><label for="p-nombre">Nombre</label><input id="p-nombre" name="Nombre" type="text" autocomplete="name" required></div>
              <div class="field"><label for="p-empresa">Empresa <span class="opt">(opcional)</span></label><input id="p-empresa" name="Empresa" type="text" autocomplete="organization"></div>
            </div>
            <div class="form-row">
              <div class="field"><label for="p-email">Email</label><input id="p-email" name="email" type="email" autocomplete="email" required></div>
              <div class="field"><label for="p-telefono">Teléfono</label><input id="p-telefono" name="Telefono" type="tel" autocomplete="tel" required></div>
            </div>
          </fieldset>
          <fieldset>
            <legend><span>2</span> Tu proyecto</legend>
            <div class="field">
              <label for="p-servicio">¿Qué necesitas?</label>
              <select id="p-servicio" name="Servicio" required data-service-select>
                <option value="">Elige un servicio</option>
                ${groups}
                <option value="No lo tengo claro" data-slug="otro">No lo tengo claro / varios servicios</option>
              </select>
            </div>
            <div class="field"><label for="p-descripcion">Descríbelo</label><textarea id="p-descripcion" name="Descripcion" rows="5" placeholder="Por ejemplo: rotular los laterales y la puerta trasera de una Renault Kangoo con nuestro logo y teléfono." required></textarea></div>
            <div class="form-row is-three">
              <div class="field"><label for="p-cantidad">Cantidad <span class="opt">(opcional)</span></label><input id="p-cantidad" name="Cantidad" type="text" placeholder="50 camisetas, 2 furgonetas…"></div>
              <div class="field"><label for="p-medidas">Medidas <span class="opt">(opcional)</span></label><input id="p-medidas" name="Medidas" type="text" placeholder="3 × 2 m…"></div>
              <div class="field"><label for="p-fecha">Lo necesito para <span class="opt">(opcional)</span></label><input id="p-fecha" name="Fecha" type="date"></div>
            </div>
            <div class="field">
              <span class="label">¿Cómo prefieres que te contestemos?</span>
              <div class="radio-row">
                <label class="radio"><input type="radio" name="Contactar por" value="Email" checked> Email</label>
                <label class="radio"><input type="radio" name="Contactar por" value="Teléfono"> Teléfono</label>
                <label class="radio"><input type="radio" name="Contactar por" value="WhatsApp"> WhatsApp</label>
              </div>
            </div>
          </fieldset>
          ${privacyCheck(0, "p-privacidad")}
          <button class="btn btn-primary btn-block btn-lg" type="submit" data-submit>Enviar solicitud</button>
          ${formStatus()}
        </form>
      </div>
      <aside class="quote-aside">
        <div class="aside-card reveal">
          <h2>Qué pasa después</h2>
          <ol class="mini-steps">
            <li><strong>Revisamos tu solicitud</strong><span>Si nos falta algún dato, te llamamos o escribimos.</span></li>
            <li><strong>Te enviamos el presupuesto</strong><span>Claro y detallado, sin compromiso.</span></li>
            <li><strong>Diseño y prueba</strong><span>Si sigues adelante, preparamos una prueba antes de producir.</span></li>
          </ol>
        </div>
        <div class="aside-card reveal">
          <h2>¿Tienes logo o diseño?</h2>
          <p>Envíanoslo por WhatsApp o email después de mandar el formulario (PDF, AI, SVG o una foto nos sirve para empezar).</p>
          <a class="btn btn-outline btn-block" href="${waHref("Hola, os envío el logo/diseño para el presupuesto.")}" target="_blank" rel="noopener">${WHATSAPP_SVG} Enviar por WhatsApp</a>
        </div>
      </aside>
    </div>
  </section>`
  ].join("\n");

  write("presupuesto.html", page(0, {
    title: "Pedir presupuesto | Seriart — Rotulación, serigrafía y gran formato",
    description: "Solicita presupuesto sin compromiso a Seriart: rotulación de vehículos y negocios, vinilo, serigrafía o impresión de gran formato en Dénia, Alicante.",
    canonical: "presupuesto.html", current: "presupuesto", ogImage: CONTENT.about.homeImg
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
    canonical: "gracias.html", noindex: true
  }, body));
})();

(function build404() {
  const body = `  <section class="status-page">
    <div class="container">
      <p class="status-code">404</p>
      <h1>Esta página no existe</h1>
      <p>Puede que el enlace esté mal escrito o que la página se haya movido.</p>
      <div class="status-actions">
        <a class="btn btn-primary" href="${rel(0, "index.html")}">Volver al inicio</a>
        <a class="btn btn-outline" href="${rel(0, "servicios.html")}">Ver servicios</a>
      </div>
    </div>
  </section>`;
  write("404.html", page(0, {
    title: "Página no encontrada | Seriart", description: "La página que buscas no existe o se ha movido.",
    canonical: "404.html", noindex: true
  }, body));
})();

(function buildLegal() {
  const crumbs = [{ label: "Inicio", href: "index.html" }, { label: "Legal" }];
  const body = [
    pageHero(0, { crumbs, kicker: "Legal", title: "Aviso legal, privacidad y cookies", lead: "Información sobre el uso de esta web y el tratamiento de tus datos.", cta: false }),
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
      <p><strong>Conservación:</strong> mientras dure la relación comercial y durante los plazos legalmente exigidos.</p>
      <p><strong>Derechos:</strong> puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a ${esc(BRAND.email)}. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>

      <h2 id="cookies">Política de cookies</h2>
      <p>Esta web no utiliza cookies propias de análisis ni de publicidad, por eso no te mostramos ningún aviso de cookies al entrar.</p>
      <ul>
        <li><strong>Mapa de Google:</strong> en la página de contacto el mapa solo se carga si pulsas «Ver mapa aquí». En ese momento Google puede instalar sus propias cookies, sujetas a su política de privacidad.</li>
        <li><strong>WhatsApp y enlaces externos:</strong> al abrir WhatsApp, Google Maps u otros sitios externos se aplican las políticas de esos servicios.</li>
      </ul>

      <h2 id="imagenes">Fotografías y marcas</h2>
      <p>Las fotografías muestran trabajos y el taller de Seriart. Los logotipos y marcas que aparecen en ellas pertenecen a sus respectivos titulares. Tipografía Barlow, de Jeremy Tribby, bajo licencia SIL Open Font License.</p>
    </div>
  </section>`
  ].join("\n");
  write("legal.html", page(0, {
    title: "Aviso legal, privacidad y cookies | Seriart", description: "Aviso legal, política de privacidad y política de cookies de Seriart.",
    canonical: "legal.html"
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
    "assets/img/favicon.svg", "assets/img/logo-trim.png", "assets/img/logo-white.png"].forEach((f) => copy(f));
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
