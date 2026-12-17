const fs = require("node:fs"),
  path = require("node:path"),
  { gzipSync } = require("node:zlib");
const legal = require("../web/legal.js");
const prod = process.env.NODE_ENV === "production";
const {
  PUBLIC_URL,
  LEGAL_OWNER: owner,
  LEGAL_NIF: nif,
  LEGAL_ADDRESS: address,
  PRIVACY_EMAIL: email,
  STAFF_PIN,
  TLS_KEY,
  TLS_CERT,
} = process.env;
const base = new URL(
  PUBLIC_URL || "http://127.0.0.1:" + (process.env.PORT || 3286),
).origin;
const configured =
  PUBLIC_URL === base &&
  base.startsWith("https://") &&
  [owner, nif, address, email].every((v) => v?.trim()) &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
if (
  prod &&
  (!configured ||
    !TLS_KEY ||
    !TLS_CERT ||
    !STAFF_PIN ||
    STAFF_PIN.trim().length < 16)
)
  throw Error(
    "Falta configuración de producción. Consulta docs/publicacion.md",
  );
const indexable = prod && process.env.ENABLE_INDEX === "yes";
const esc = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const pages = ["/privacidad", "/terminos", "/cookies"];
const home = fs.readFileSync(
  path.resolve(__dirname, "../web/index.html"),
  "utf8",
);
const compressed = new Map();
function send(req, res, body, type, key) {
  res.setHeader("Content-Type", type);
  if (
    /\bgzip\b/.test(req.headers["accept-encoding"] || "") &&
    /^(text|application)/.test(type)
  ) {
    res.setHeader("Content-Encoding", "gzip");
    if (!compressed.has(key)) compressed.set(key, gzipSync(body));
    body = compressed.get(key);
  }
  res.setHeader("Vary", "Accept-Encoding");
  res.end(body);
}
// Safari probes the first two bytes before requesting the rest of the clip.
function sendVideo(req, res, filename) {
  const { size } = fs.statSync(filename);
  let start = 0,
    end = size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  res.setHeader("Content-Type", "video/mp4");
  res.setHeader("Accept-Ranges", "bytes");
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else start = Math.max(0, size - Number(range[2]));
    if (start > end) {
      res.writeHead(416, { "Content-Range": "bytes */" + size });
      return res.end();
    }
    res.statusCode = 206;
    res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  res.setHeader("Content-Length", end - start + 1);
  if (req.method === "HEAD") return res.end();
  const stream = fs.createReadStream(filename, { start, end });
  res.on("close", () => stream.destroy());
  stream.on("error", () => res.destroy()).pipe(res);
}
function route(req, res, web, files) {
  const url = req.url.split("?")[0];
  const ca = url.startsWith("/ca/");
  const page = ca ? url.slice(3) : url;
  const origin = esc(base);
  const routes = ["/", ...pages, ...pages.map((p) => "/ca" + p)];
  if (!indexable) res.setHeader("X-Robots-Tag", "noindex, nofollow");
  if (url === "/robots.txt")
    return send(
      req,
      res,
      "User-agent: *\n" +
        (indexable
          ? "Allow: /\nDisallow: /api\nDisallow: /panel\nSitemap: " +
            origin +
            "/sitemap.xml"
          : "Disallow: /") +
        "\n",
      "text/plain; charset=utf-8",
      url,
    );
  if (url === "/sitemap.xml")
    return send(
      req,
      res,
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        routes.map((r) => "<url><loc>" + origin + r + "</loc></url>").join("") +
        "</urlset>",
      "application/xml",
      url,
    );
  if (url === "/index.html") {
    res.writeHead(308, { Location: "/" });
    return res.end();
  }
  if (url === "/panel") {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    return send(
      req,
      res,
      home
        .replace(/<title>.*?<\/title>/, "<title>Utopping · Panel</title>")
        .replace("<body>", '<body class="managing">'),
      "text/html; charset=utf-8",
      url,
    );
  }
  if (url === "/") {
    const html = home.replace(
      "</title>",
      `</title><link rel="canonical" href="${origin}/"><meta property="og:url" content="${origin}/"><meta property="og:image" content="${origin}/compartir.jpg"><meta name="twitter:image" content="${origin}/compartir.jpg">`,
    );
    return send(req, res, html, "text/html; charset=utf-8", url);
  }
  const file = url.slice(1);
  if (files.includes(file)) {
    const mime = {
      js: "text/javascript",
      svg: "image/svg+xml",
      jpg: "image/jpeg",
      css: "text/css",
      woff2: "font/woff2",
      webp: "image/webp",
    }[file.split(".").pop()];
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    if (file === "splash.mp4") return sendVideo(req, res, path.join(web, file));
    return send(req, res, fs.readFileSync(path.join(web, file)), mime, url);
  }
  const found = pages.includes(page);
  const { title, paragraphs } = found
    ? legal(page.slice(1), ca, { owner, nif, address, email })
    : {
        title:
          "404 · " +
          (ca ? "Aquesta pàgina no existeix" : "Esta página no existe"),
        paragraphs: [],
      };
  if (!found) {
    res.statusCode = 404;
    res.setHeader("X-Robots-Tag", "noindex");
  }
  const links = found
    ? `<a href="${ca ? "" : "/ca"}${page}">${ca ? "Castellano" : "Català"}</a>`
    : "";
  const description = found
    ? title + " · UTOPPING Viladecans. " + paragraphs[1][1].split(". ")[0]
    : "UTOPPING · Viladecans";
  const html = `<!doctype html><html lang="${ca ? "ca" : "es"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | UTOPPING Viladecans</title><meta name="description" content="${esc(description)}"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/style.css"></head><body><article class="policy"><div class="row"><a href="/">← UTOPPING</a>${links}</div><h1>${title}</h1>${found ? "<strong>" + (ca ? "Esborrany de demostració" : "Borrador de demostración") + "</strong>" : ""}${paragraphs.map(([heading, body]) => `<h2>${esc(heading)}</h2><p>${esc(body)}</p>`).join("")}<a class="cta" href="/">${ca ? "Torna al cafè" : "Volver al café"}</a></article></body></html>`;
  return send(
    req,
    res,
    html,
    "text/html; charset=utf-8",
    found ? url : "404" + ca,
  );
}
function redirect(req, res) {
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(403);
    return res.end();
  }
  res.writeHead(308, { Location: base + req.url.replace(/^\/*/, "/") });
  res.end();
}
module.exports = { route, prod, base, redirect };
