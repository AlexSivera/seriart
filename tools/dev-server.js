/* Dev-only static file server for local preview of the built site (_site/).
   Run `node tools/build.js` first. Usage: node tools/dev-server.js [port] */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const root = path.join(__dirname, "..", "_site");
const port = Number(process.argv[2] || process.env.PORT || 8765);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
  ".webm": "video/webm"
};

http.createServer(function (req, res) {
  let reqPath = decodeURIComponent((req.url || "/").split("?")[0]);
  if (reqPath.endsWith("/")) reqPath += "index.html";
  let filePath = path.normalize(path.join(root, reqPath));

  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, function (err, data) {
    if (err) {
      fs.readFile(path.join(root, "404.html"), function (err2, data404) {
        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        res.end(err2 ? "Not found: " + reqPath : data404);
      });
      return;
    }
    const ext = path.extname(filePath);
    const headers = { "Content-Type": TYPES[ext] || "application/octet-stream" };
    /* Same compression as GitHub Pages, so local speed tests are realistic */
    if (/\.(html|css|js|json|svg|xml|txt)$/.test(ext) && /gzip/.test(req.headers["accept-encoding"] || "")) {
      headers["Content-Encoding"] = "gzip";
      data = zlib.gzipSync(data);
    }
    res.writeHead(200, headers);
    res.end(data);
  });
}).listen(port, function () {
  console.log("Seriart dev server running at http://localhost:" + port);
});
