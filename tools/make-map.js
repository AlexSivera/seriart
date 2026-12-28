/* Draws the illustrated map of the contact page from OpenStreetMap data.
   Only needed if the workshop moves or the neighbourhood changes a lot:

   1) Download the data around the workshop (south,west,north,east) to a temporary file:
      curl -A "map-demo/1.0" --data-urlencode 'data=[out:json][timeout:50];(way["building"](38.8330,0.0920,38.8500,0.1180);way["highway"](38.8330,0.0920,38.8500,0.1180);way["leisure"~"park|garden|pitch"](38.8330,0.0920,38.8500,0.1180);way["landuse"~"grass|recreation_ground"](38.8330,0.0920,38.8500,0.1180);nwr["historic"="castle"](38.8330,0.0920,38.8500,0.1180););out geom tags;' https://overpass-api.de/api/interpreter -o osm.json
   2) node tools/make-map.js osm.json
   3) node tools/build.js

   Writes assets/img/mapa-taller.svg and tools/mapa.json (positions of the pin and labels).
   Data © OpenStreetMap contributors (ODbL): the credit on the map must stay. */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const osm = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));

/* The address must match the one in content/sitio.json: if the workshop moves,
   build.js hides the map until this is drawn again. */
const SHOP = { address: "Ronda de les Muralles, 20", street: /^Ronda de les Muralles$/, lat: 38.84067, lon: 0.1021616 };
const BOX = { left: -440, right: 860, top: -430, bottom: 370 };   // metres around the workshop

const C = {
  ground: "#e6eef4", green: "#d3e4df", building: "#c6d8e5", castle: "#8fb4d0",
  minor: "#ffffff", foot: "#f4f8fb", major: "#ffffff", majorCase: "#9fbdd3", shop: "#1d3796"
};
/* Places people from Dénia use to find their way. side: which way the text runs. */
const PLACES = [
  { label: "Castillo", lat: 38.84301, lon: 0.10750, side: "left" },
  { label: "Ayuntamiento", lat: 38.84136, lon: 0.10593, side: "right", minor: true },
  { label: "Mercadona", lat: 38.84358, lon: 0.10309, side: "right" },
  { label: "Colegio Cervantes", lat: 38.83831, lon: 0.10299, side: "right" }
];
/* Street names, written along the street between two of its points (metres, y down) */
const STREETS = [
  { label: "Ronda de les Muralles", own: true, from: [190, -224], to: [325, -322] },
  { label: "Av. d’Alacant", from: [-154, 224], to: [104, 334] },
  { label: "Av. Miguel Hernández", from: [-123, -183], to: [3, -278] },
  { label: "C. Patricio Ferràndiz", from: [512, 253], to: [791, 59] }
];

const K = 111320, COS = Math.cos(SHOP.lat * Math.PI / 180);
const W = BOX.right - BOX.left, H = BOX.bottom - BOX.top;
const xy = (g) => [(g.lon - SHOP.lon) * K * COS, -(g.lat - SHOP.lat) * K];
const pct = ([x, y]) => ({ x: +((x - BOX.left) / W * 100).toFixed(2), y: +((y - BOX.top) / H * 100).toFixed(2) });

/* Relative coordinates in half metres keep the file small */
function draw(geometry, close) {
  const pts = geometry.map(xy);
  const M = 25;
  if (!pts.some(([x, y]) => x > BOX.left - M && x < BOX.right + M && y > BOX.top - M && y < BOX.bottom + M)) return "";
  let px, py, d = "";
  pts.forEach(([x, y], i) => {
    const X = Math.round(x * 2), Y = Math.round(y * 2);
    if (!i) d = "M" + X + " " + Y + "l";
    else if (X !== px || Y !== py) d += (d.endsWith("l") ? "" : " ") + (X - px) + " " + (Y - py);
    px = X; py = Y;
  });
  return d.replace(/ -/g, "-") + (close ? "z" : "");
}

/* The workshop's street as one single line, from the castle end to our end, so the
   page can draw it like a plotter would */
const own = [];
for (const e of osm.elements) {
  const t = e.tags || {};
  if (e.type === "way" && e.geometry && t.highway && !/footway|cycleway/.test(t.highway) && SHOP.street.test(t.name || "")) own.push(...e.geometry.map(xy));
}
const route = [own.reduce((a, b) => (b[1] > a[1] ? b : a))];
for (let left = own.slice(); left.length;) {
  const [x, y] = route[route.length - 1];
  const dist = (p) => Math.hypot(p[0] - x, p[1] - y);
  left = left.filter((p) => dist(p) > 14 && !route.some((r) => Math.hypot(p[0] - r[0], p[1] - r[1]) < 14));
  if (left.length) route.push(left.reduce((a, b) => (dist(b) < dist(a) ? b : a)));
}
const L = { green: "", building: "", castle: "", foot: "", minor: "", major: "", shop: "" };
let shopWay = null, best = Infinity;
for (const e of osm.elements) {
  if (e.type !== "way" || !e.geometry || !e.tags || !e.tags.building) continue;
  const d = Math.min(...e.geometry.slice(1).map((g, i) => {
    const [ax, ay] = xy(e.geometry[i]), [bx, by] = xy(g), l = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = l ? Math.max(0, Math.min(1, -(ax * (bx - ax) + ay * (by - ay)) / l)) : 0;
    return Math.hypot(ax + t * (bx - ax), ay + t * (by - ay));
  }));
  if (d < best) { best = d; shopWay = e; }
}
for (const e of osm.elements) {
  const t = e.tags || {};
  if (e.type === "relation" && t.historic === "castle") {
    (e.members || []).filter((m) => m.geometry && m.role === "outer").forEach((m) => { L.castle += draw(m.geometry, true); });
    continue;
  }
  if (e.type !== "way" || !e.geometry) continue;
  if (t.historic === "castle") L.castle += draw(e.geometry, true);
  else if (t.building) L[e === shopWay ? "shop" : "building"] += draw(e.geometry, true);
  else if (t.highway) {
    if (/proposed|construction|platform/.test(t.highway) || e.geometry.length < 2) continue;
    const kind = /primary|secondary|trunk|tertiary/.test(t.highway) ? "major"
      : /footway|path|steps|cycleway|track|corridor/.test(t.highway) ? "foot" : "minor";
    L[kind] += draw(e.geometry, false);
  } else if (t.leisure || t.landuse) L.green += draw(e.geometry, true);
}

const fill = (d, c) => (d ? `<path fill="${c}" d="${d}"/>\n` : "");
const line = (d, c, w) => (d ? `<path stroke="${c}" stroke-width="${w * 2}" d="${d}"/>\n` : "");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX.left * 2} ${BOX.top * 2} ${W * 2} ${H * 2}" width="${W}" height="${H}">
<path fill="${C.ground}" d="M${BOX.left * 2} ${BOX.top * 2}h${W * 2}v${H * 2}h${-W * 2}z"/>
${fill(L.green, C.green)}${fill(L.castle, C.castle)}<g fill="none" stroke-linecap="round" stroke-linejoin="round">
${line(L.foot, C.foot, 2)}${line(L.minor, C.minor, 6)}${line(L.major, C.majorCase, 13)}${line(L.major, C.major, 10)}</g>
${fill(L.building, C.building)}${fill(L.shop, C.shop)}</svg>
`;
fs.writeFileSync(path.join(ROOT, "assets/img/mapa-taller.svg"), svg);

const data = {
  direccion: SHOP.address, lat: SHOP.lat, lon: SHOP.lon, ancho: W, alto: H,
  taller: pct([0, 0]),
  calle: "M" + route.reverse().map((p) => p.map(Math.round).join(" ")).join("L"),
  vista: [BOX.left, BOX.top, W, H].join(" "),
  lugares: PLACES.map((p) => ({ nombre: p.label, ...pct(xy(p)), lado: p.side, ...(p.minor ? { secundario: true } : {}) })),
  calles: STREETS.map((s) => ({
    nombre: s.label, ...pct([(s.from[0] + s.to[0]) / 2, (s.from[1] + s.to[1]) / 2]),
    giro: +(Math.atan2(s.to[1] - s.from[1], s.to[0] - s.from[0]) * 180 / Math.PI).toFixed(1), ...(s.own ? { propia: true } : {})
  }))
};
fs.writeFileSync(path.join(__dirname, "mapa.json"), JSON.stringify(data, null, 2) + "\n");
console.log(`mapa-taller.svg: ${Math.round(svg.length / 1024)} KB · edificio del taller a ${best.toFixed(1)} m del portal`);
