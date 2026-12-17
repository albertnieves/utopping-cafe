const site = require("./site.cjs");
const requests = new Map();
function throttle(ip, a) {
  const budget = {
    book: 12,
    review: 8,
    withdraw: 20,
    move: 20,
    metric: 60,
    login: 20,
  };
  const key = ip + "-" + a.op;
  if (!Object.hasOwn(budget, a.op)) return;
  const now = Date.now();
  for (const [k, v] of requests) if (v.until <= now) requests.delete(k);
  const bucket = requests.get(key) || { count: 0, until: now + 60000 };
  requests.set(key, bucket);
  if (++bucket.count > budget[a.op]) throw Error("rate");
}
const http = require("node:http"),
  fs = require("node:fs"),
  storage = require("./storage.cjs"),
  { staffOps } = require("../web/logic.js"),
  crypto = require("node:crypto"),
  path = require("node:path");
const web = path.resolve(__dirname, "../web");
const data = path.resolve(__dirname, "../data");
if (!process.env.DB_FILE) fs.mkdirSync(data, { recursive: true });
const pin =
  process.env.STAFF_PIN ||
  require("node:crypto").randomBytes(6).toString("hex");
const db = storage(process.env.DB_FILE || path.join(data, "utopping.sqlite"));
const sessions = new Map(),
  failures = new Map();
setInterval(() => {
  const now = Date.now();
  for (const map of [failures, requests, sessions])
    for (const [k, v] of map) if ((v.expires ?? v.until) <= now) map.delete(k);
}, 10000).unref();
function login(ip, code, username = "") {
  const now = Date.now();
  for (const [k, v] of failures) if (v.until <= now) failures.delete(k);
  for (const [k, v] of sessions) if (v.expires <= now) sessions.delete(k);
  const attempts = failures.get(ip) || { count: 0, until: now + 60000 };
  if (attempts.count >= 6) throw Error("rate");
  const role =
    username === ""
      ? typeof code === "string" &&
        Buffer.byteLength(code) === Buffer.byteLength(pin) &&
        crypto.timingSafeEqual(Buffer.from(code), Buffer.from(pin))
        ? "owner"
        : null
      : db.employees.verify(username, code);
  if (!role) {
    attempts.count++;
    failures.set(ip, attempts);
    throw Error("auth");
  }
  failures.delete(ip);
  const session = crypto.randomBytes(32).toString("hex");
  sessions.set(session, { username, role, expires: now + 8 * 3600000 });
  return { session, role };
}
const files = fs
  .readdirSync(web)
  .filter((n) =>
    /^(panel\.js|panel\.css|favicon\.svg|splash\.mp4|compartir\.jpg|legal\.js|notice\.js|business\.js|dashboard\.js|crm\.js|clients\.js|reservations\.js|toppings\.js|app\.js|logic\.js|style\.css|embla-carousel\.umd\.js|[a-z0-9]+\.(webp|woff2))$/.test(
      n,
    ),
  );
async function handler(req, res) {
  if (site.prod) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests",
    );
  }
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  if (
    req.url === "/api" &&
    req.method === "POST" &&
    req.headers["content-type"] === "application/json"
  ) {
    res.setHeader("Content-Type", "application/json");
    try {
      let data = "";
      req.setEncoding("utf8");
      for await (const s of req) {
        data += s;
        if (data.length > 4096) throw Error("invalid");
      }
      const a = JSON.parse(data);
      if (!a || typeof a.op !== "string") throw Error("invalid");
      if (
        req.headers["sec-fetch-site"] === "cross-site" ||
        (site.prod && req.headers.origin && req.headers.origin !== site.base)
      )
        throw Error("forbidden");
      throttle(req.socket.remoteAddress, a);
      if (a.website) throw Error("invalid");
      const session = req.headers.cookie?.match(
        /(?:^|; *)utStaff=([0-9a-f]{64})(?:;|$)/,
      )?.[1];
      const cookie = (value, ttl) =>
        res.setHeader(
          "Set-Cookie",
          "utStaff=" +
            value +
            "; HttpOnly; SameSite=Strict; Path=/api; Max-Age=" +
            ttl +
            (site.prod ? "; Secure" : ""),
        );
      const user = sessions.get(session);
      const staff = !!user && user.expires > Date.now();
      if (
        staff &&
        user.role === "bar" &&
        ![
          "session",
          "login",
          "logout",
          "admin",
          "accept",
          "ready",
          "done",
          "cancel",
          "public",
          "book",
          "mine",
          "withdraw",
          "move",
          "review",
        ].includes(a.op)
      )
        throw Error("forbidden");
      if (staffOps.includes(a.op) && !staff) throw Error("auth");
      let result;
      if (a.op === "session") {
        result = staff ? { role: user.role, username: user.username } : {};
      } else if (a.op === "metric") result = db.metric(a.event);
      else if (a.op === "login") {
        const logged = login(req.socket.remoteAddress, a.pin, a.username);
        sessions.delete(session);
        cookie(logged.session, 28800);
        result = { role: logged.role };
      } else if (
        ["employees", "saveEmployee", "removeEmployee"].includes(a.op)
      ) {
        if (!staff || user.role !== "owner") throw Error("forbidden");
        if (a.op !== "employees") {
          db.employees.change(a);
          for (const [key, value] of sessions)
            if (value.username === a.username) sessions.delete(key);
        }
        result = { employees: db.employees.list() };
      } else if (a.op === "logout") {
        sessions.delete(session);
        cookie("", 0);
        result = {};
      } else result = db.execute(a, staff);
      res.end(JSON.stringify(result));
    } catch (e) {
      const status = {
        auth: 401,
        forbidden: 403,
        rate: 429,
        stale: 409,
        stock: 409,
        full: 409,
        locked: 409,
        invalid: 400,
        date: 400,
        limit: 409,
      };
      if (e.message === "rate") res.setHeader("Retry-After", "60");
      const known = Object.hasOwn(status, e.message);
      res.statusCode = known
        ? status[e.message]
        : e instanceof SyntaxError
          ? 400
          : 500;
      if (res.statusCode === 500)
        console.error("Error interno de reservas", e.code);
      res.end(
        JSON.stringify({
          error: known
            ? e.message
            : res.statusCode === 400
              ? "invalid"
              : "internal",
        }),
      );
    }
    return;
  }
  return site.route(req, res, web, files);
}
const server = site.prod
  ? require("node:https").createServer(
      {
        key: fs.readFileSync(process.env.TLS_KEY),
        cert: fs.readFileSync(process.env.TLS_CERT),
        minVersion: "TLSv1.2",
      },
      handler,
    )
  : http.createServer(handler);
if (require.main === module) {
  const host = process.env.HOST || "127.0.0.1";
  if (site.prod)
    http
      .createServer(site.redirect)
      .listen(Number(process.env.HTTP_PORT || 80), host);
  server.listen(
    Number(process.env.PORT || (site.prod ? 443 : 3286)),
    host,
    () => {
      console.log(
        "UTOPPING · " +
          (site.prod
            ? site.base
            : "http://" + host + ":" + server.address().port),
      );
      if (!process.env.STAFF_PIN)
        console.log("PIN del panel de demostración", pin);
    },
  );
}
module.exports = server;
