"use strict";
/* Loads the editable content (content/*.json, edited from Pages CMS) and
   normalises it for the templates. The site structure — which services exist
   and their URLs — lives here in code; everything else comes from the JSON.

   Editors are not developers, so this loader never throws on bad content:
   missing images or empty fields are skipped with a warning and the build
   carries on. */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const warnings = [];
function warn(msg) { warnings.push(msg); }

/* Fixed structure: category → services (order = order on the site) */
const STRUCTURE = [
  { slug: "rotulacion", subs: ["vehiculos", "rotulos-negocios", "letras-corporeas", "escaparates", "vinilos", "cascos-motos", "senaletica"] },
  { slug: "serigrafia", subs: ["textil", "ropa-laboral", "merchandising", "trofeos-placas"] },
  { slug: "gran-formato", subs: ["lonas", "banners", "roll-ups", "carteleria", "etiquetas"] }
];

/* Portfolio categories (keys must match the select in .pages.yml) */
const WORK_CATEGORIES = [
  { key: "vehiculos", label: "Vehículos", filter: "Vehículos" },
  { key: "fachadas", label: "Fachadas y letras", filter: "Fachadas y letras" },
  { key: "escaparates", label: "Escaparates y vinilo", filter: "Escaparates y vinilo" },
  { key: "serigrafia", label: "Serigrafía y textil", filter: "Serigrafía" },
  { key: "gran-formato", label: "Gran formato", filter: "Gran formato" },
  { key: "competicion", label: "Competición", filter: "Competición" }
];

function readJson(rel, fallback) {
  const file = path.join(ROOT, rel);
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    warn(rel + ": no se pudo leer (" + e.message.split("\n")[0] + ")");
    return fallback;
  }
}
const str = (v) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());
const arr = (v) => (Array.isArray(v) ? v : []);
const paragraphs = (v) => str(v).split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);

/* "/assets/uploads/foto.jpg" (as written by Pages CMS) → "assets/uploads/foto.jpg",
   or null (with a warning) when empty or the file doesn't exist. */
function media(value, where) {
  let p = str(value);
  if (!p) return null;
  try { p = decodeURI(p); } catch (e) { /* keep as written */ }
  p = p.replace(/^\/+/, "").replace(/\\/g, "/");
  if (!fs.existsSync(path.join(ROOT, p))) { warn(where + ": no existe el archivo " + p); return null; }
  return p;
}

function textItems(list, a, b) {
  return arr(list).map((it) => ({ title: str(it && it[a]), desc: str(it && it[b]) })).filter((it) => it.title);
}
function gallery(list, where) {
  return arr(list).map((it, i) => {
    const src = media(it && it.imagen, where + " (galería, foto " + (i + 1) + ")");
    return src ? { src, alt: str(it.pie) || "Trabajo de Seriart" } : null;
  }).filter(Boolean);
}

function loadPage(rel, slug, fallbackName) {
  const d = readJson(rel, {});
  const nombre = str(d.nombre) || fallbackName;
  const seo = d.seo || {};
  return {
    slug,
    label: nombre,
    title: str(d.titulo) || nombre,
    lead: str(d.entradilla),
    heroImg: media(d.foto, rel + " (foto principal)"),
    heroAlt: str(d.pieFoto),
    introTitle: str(d.subtitulo),
    intro: paragraphs(d.texto),
    types: textItems(d.tipos, "titulo", "texto"),
    gallery: gallery(d.galeria, rel),
    faqs: arr(d.preguntas).map((q) => ({ q: str(q && q.pregunta), a: str(q && q.respuesta) })).filter((q) => q.q && q.a),
    priceFactors: textItems(d.precio, "titulo", "texto"),
    benefits: textItems(d.ventajas, "titulo", "texto"),
    metaTitle: str(seo.titulo) || nombre + " en Dénia — Seriart",
    metaDescription: str(seo.descripcion) || str(d.entradilla)
  };
}

function load() {
  /* Site-wide data */
  const s = readJson("content/sitio.json", {});
  const dir = s.direccion || {};
  const digits = (v) => str(v).replace(/\D/g, "");
  const phone = digits(s.telefono);
  const wa = digits(s.whatsapp);
  const portada = s.portada || {};
  const empresa = s.empresa || {};
  const site = {
    email: str(s.email),
    phoneDisplay: str(s.telefono),
    phoneHref: phone ? (str(s.telefono).startsWith("+") ? "+" + phone : "+34" + phone) : "",
    whatsappDisplay: str(s.whatsapp),
    whatsappNumber: wa ? (wa.length === 9 ? "34" + wa : wa) : "",
    street: str(dir.calle),
    postalCode: str(dir.codigoPostal),
    city: str(dir.ciudad) || "Dénia",
    province: str(dir.provincia) || "Alicante",
    hours: str(s.horario),
    hoursNote: str(s.horarioNota),
    legalName: str(empresa.nombreFiscal),
    taxId: str(empresa.nif),
    social: ["instagram", "facebook"].map((k) => ({ key: k, url: str((s.redes || {})[k]) })).filter((r) => /^https?:\/\//.test(r.url)),
    logos: arr(s.logos).map((l) => ({ name: str(l && l.nombre), src: media(l && l.logo, "Datos generales (logos de clientes)") })).filter((l) => l.name && l.src),
    techniques: arr(s.tecnicas).map(str).filter(Boolean),
    /* Kept in config.json, outside the panel: Pages CMS drops hidden fields on save */
    web3formsKey: str(readJson("config.json", {}).web3formsKey),
    goatcounter: str(readJson("config.json", {}).goatcounter).toLowerCase().replace(/[^a-z0-9-]/g, ""),
    heroVideo: {
      src: media(portada.video, "Datos generales (vídeo de portada)") || "",
      poster: media(portada.imagen, "Datos generales (imagen de portada)") || "assets/uploads/furgoneta-seriart.jpg",
      caption: str(portada.textoVideo)
    }
  };
  site.address = [site.street, [site.postalCode, site.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") + " (" + site.province + ")";

  /* Services */
  const categories = STRUCTURE.map((c) => {
    const cat = loadPage("content/categorias/" + c.slug + ".json", c.slug, c.slug);
    cat.subs = c.subs.map((slug) => {
      const sub = loadPage("content/servicios/" + slug + ".json", slug, slug);
      sub.cat = cat;
      return sub;
    });
    return cat;
  });
  const services = categories.reduce((all, c) => all.concat(c.subs), []);

  /* Portfolio */
  const catKeys = WORK_CATEGORIES.map((c) => c.key);
  const works = arr(readJson("content/trabajos.json", [])).map((w, i) => {
    const src = media(w && w.imagen, "Trabajos (nº " + (i + 1) + ")");
    if (!src) {
      if (!str(w && w.imagen)) warn("Trabajos (nº " + (i + 1) + "): no tiene foto y no se muestra");
      return null;
    }
    const key = catKeys.indexOf(str(w.categoria)) !== -1 ? str(w.categoria) : "vehiculos";
    const cat = WORK_CATEGORIES.find((c) => c.key === key);
    return { src, title: str(w.titulo) || cat.label, cat: key, tag: cat.label, home: Boolean(w.inicio),
      /* Race number: competition works that have one get a big number on the home */
      number: str(w.dorsal).slice(0, 3),
      /* More photos of the same job: they open together in the lightbox */
      photos: gallery(w.fotos, "Trabajos (nº " + (i + 1) + ")") };
  }).filter(Boolean);

  /* About page */
  const n = readJson("content/nosotros.json", {});
  const about = {
    heroImg: media(n.fotoCabecera, "Nosotros (foto de cabecera)"),
    homeImg: media(n.fotoInicio, "Nosotros (foto de la página de inicio)"),
    storyTitle: str(n.historiaTitulo) || "Nuestra historia",
    story: paragraphs(n.historia),
    areas: arr(n.areas).map((a, i) => ({
      title: str(a && a.titulo), desc: str(a && a.texto), img: media(a && a.imagen, "Nosotros (área " + (i + 1) + ")")
    })).filter((a) => a.title),
    workshop: arr(n.fotosTaller).map((f, i) => media(f, "Nosotros (foto del taller " + (i + 1) + ")")).filter(Boolean)
  };

  /* Featured project (home section + its own page) and before/after slider.
     Both are left out of the site when their photos or titles are missing. */
  const pr = readJson("content/proyecto.json", {});
  const client = str(pr.cliente);
  const blocks = arr(pr.bloques).map((b, i) => ({
    title: str(b && b.titulo), text: str(b && b.texto), photos: gallery(b && b.fotos, "Proyecto destacado (bloque " + (i + 1) + ")")
  })).filter((b) => b.title && b.photos.length);
  const project = client && str(pr.titulo) && blocks.length ? {
    client, kind: str(pr.tipo), title: str(pr.titulo), lead: str(pr.entradilla),
    href: "trabajos/" + (client.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "proyecto") + ".html",
    heroImg: media(pr.foto, "Proyecto destacado (foto principal)") || blocks[0].photos[0].src, heroAlt: str(pr.pieFoto),
    cover: gallery(pr.portada, "Proyecto destacado (fotos para el inicio)"), blocks,
    metaTitle: str((pr.seo || {}).titulo) || client + " — Seriart",
    metaDescription: str((pr.seo || {}).descripcion) || str(pr.entradilla)
  } : null;
  const ad = readJson("content/antes-despues.json", {});
  const compare = { title: str(ad.titulo), text: str(ad.texto), pairs: arr(ad.coches).map((p, i) => ({
    name: str(p && p.nombre), before: media(p && p.antes, "Antes y después (nº " + (i + 1) + ", antes)"), after: media(p && p.despues, "Antes y después (nº " + (i + 1) + ", después)")
  })).filter((p) => p.name && p.before && p.after) };

  return { site, categories, services, works, about, project, compare: compare.pairs.length ? compare : null, WORK_CATEGORIES, warnings };
}

module.exports = { load, STRUCTURE, WORK_CATEGORIES, warnings };
