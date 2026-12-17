const test = require("node:test");
const assert = require("node:assert/strict");
process.env.DB_FILE = ":memory:";
process.env.STAFF_PIN = crypto.randomUUID();
const server = require("../system/server.cjs");
const { days } = require("../web/logic.js");
test("SEO, enlaces locales, políticas, 404, métricas privadas y límites", async (t) => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  const page = await fetch(base + "/?utm_source=prueba");
  assert.match(page.headers.get("x-robots-tag"), /noindex/);
  const html = await page.text();
  assert.ok(!html.includes(process.env.STAFF_PIN));
  for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (url.startsWith("#"))
      assert.ok(html.includes('id="' + url.slice(1) + '"'));
    else if (!url.includes(":"))
      assert.equal((await fetch(new URL(url, base))).status, 200, url);
  }
  for (const url of [
    "/sitemap.xml",
    "/robots.txt",
    "/ca/terminos",
    "/ca/privacidad",
    "/ca/cookies",
    "/compartir.jpg",
  ])
    assert.equal((await fetch(base + url)).status, 200);
  const missing = await fetch(base + "/ruta-inexistente");
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /Volver al café/);
  const call = (op, args = {}, cookie = "") =>
    fetch(base + "/api", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ op, day: days()[0], ...args }),
    });
  assert.equal((await call("metric", { event: "email" })).status, 400);
  await call("metric", { event: "visit" });
  const auth = await call("login", { pin: process.env.STAFF_PIN });
  const crm = await (
    await call("crm", {}, auth.headers.get("set-cookie").split(";")[0])
  ).json();
  assert.deepEqual(crm.metrics, [
    { day: days(true)[14], event: "visit", n: 1 },
  ]);
  assert.equal((await call("crm")).status, 401);
  assert.equal((await call("book", { website: "spam" })).status, 400);
  for (let i = 0; i < 11; i++) await call("book");
  assert.equal((await call("book")).status, 429);
});
