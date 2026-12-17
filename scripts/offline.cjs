const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const web = path.join(root, "web");
const read = (file) => fs.readFileSync(path.join(web, file), "utf8");
let page = read("index.html").replace(
  '<link rel=stylesheet href="style.css">',
  () =>
    "<style>" +
    read("style.css") +
    "</style><script>window.single=true</script>",
);
page = page.replace(
  '<link rel=stylesheet href="panel.css">',
  () => "<style>" + read("panel.css") + "</style>",
);
page = page.replace(
  /<script src="([\w.-]+)"><\/script>/g,
  (_, file) =>
    "<script>" +
    read(file).replaceAll("</script>", "<\\/script>") +
    "</script>",
);
const files = fs
  .readdirSync(web)
  .filter((name) => /\.(webp|woff2|svg|mp4)$/.test(name));
const data = new Map(
  files.map((file) => [
    file,
    "data:" +
      (file.endsWith(".woff2")
        ? "font/woff2"
        : file.endsWith(".svg")
          ? "image/svg+xml"
          : file.endsWith(".mp4")
            ? "video/mp4"
            : "image/webp") +
      ";base64," +
      fs.readFileSync(path.join(web, file)).toString("base64"),
  ]),
);
page = page.replace(/\b[a-z0-9]+\.(?:webp|woff2|svg|mp4)\b/g, (name) => {
  if (!data.has(name)) throw new Error("Falta " + name);
  return data.get(name);
});
const licenses = path.join(root, "licenses");
for (const file of fs.readdirSync(licenses).sort()) {
  page += "<!--" + fs.readFileSync(path.join(licenses, file), "utf8") + "-->";
}
fs.mkdirSync(path.join(root, "dist"), { recursive: true });
fs.writeFileSync(path.join(root, "dist/Utopping.html"), page);
const seed = require("./sample.cjs");
const demo = page
  .replace("<body>", '<body class="managing">')
  .replace(
    "window.single=true",
    () => "window.single=true;window.crmDemo=" + seed.toString(),
  );
fs.writeFileSync(path.join(root, "dist/Utopping-CRM.html"), demo);
