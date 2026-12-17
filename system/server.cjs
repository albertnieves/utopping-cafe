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
    /^(index\.html|business\.js|dashboard\.js|crm\.js|clients\.js|reservations\.js|toppings\.js|app\.js|logic\.js|style\.css|embla-carousel\.umd\.js|[a-z0-9]+\.(webp|ttf))$/.test(
      n,
    ),
  );
const server = http.createServer(async (req, res) => {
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
      const session = req.headers.authorization?.match(
        /^Bearer ([0-9a-f]{64})$/,
      )?.[1];
      const user = sessions.get(session);
      const staff = !!user && user.expires > Date.now();
      if (
        staff &&
        user.role === "bar" &&
        ![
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
      if (a.op === "login")
        result = login(req.socket.remoteAddress, a.pin, a.username);
      else if (["employees", "saveEmployee", "removeEmployee"].includes(a.op)) {
        if (!staff || user.role !== "owner") throw Error("forbidden");
        if (a.op !== "employees") {
          db.employees.change(a);
          for (const [key, value] of sessions)
            if (value.username === a.username) sessions.delete(key);
        }
        result = { employees: db.employees.list() };
      } else if (a.op === "logout") {
        sessions.delete(session);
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
  const file = req.url === "/" ? "index.html" : req.url.slice(1);
  if (!files.includes(file)) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    "Content-Type",
    {
      js: "text/javascript",
      html: "text/html",
      css: "text/css",
      ttf: "font/ttf",
      webp: "image/webp",
    }[file.split(".").pop()],
  );
  res.end(fs.readFileSync(path.join(web, file)));
});
if (require.main === module) {
  const host = process.env.HOST || "127.0.0.1";
  server.listen(Number(process.env.PORT || 3286), host, () => {
    console.log("UTOPPING · http://" + host + ":" + server.address().port);
    console.log("PIN del panel de demostración", pin);
  });
}
module.exports = server;
