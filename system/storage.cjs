const { DatabaseSync } = require("node:sqlite");
const manageClients = require("../web/crm.js");
const { businessState, businessAction } = require("../web/business.js");
const { apply, days, crmOps, bizOps } = require("../web/logic.js");
const { createHash } = require("node:crypto");
const digest = (key) => createHash("sha256").update(key).digest("hex");

function storage(filename) {
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA busy_timeout=5000;PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS reservations (
 id TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, day TEXT NOT NULL,
 details TEXT NOT NULL, visible INTEGER NOT NULL DEFAULT 0
 );
 CREATE INDEX IF NOT EXISTS reservation_day ON reservations(day);
 CREATE INDEX IF NOT EXISTS reservation_review ON reservations(visible);
 CREATE TABLE IF NOT EXISTS metrics(day TEXT,event TEXT,n INTEGER NOT NULL,PRIMARY KEY(day,event));
 CREATE TABLE IF NOT EXISTS business(id INTEGER PRIMARY KEY, payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS employees(username TEXT PRIMARY KEY, role TEXT, salt TEXT, hash TEXT);
 CREATE TABLE IF NOT EXISTS clients(id TEXT PRIMARY KEY, profile TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS schedule(day TEXT PRIMARY KEY, settings TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY, stamp INTEGER NOT NULL, action TEXT NOT NULL, day TEXT NOT NULL, reservation TEXT);`);
  const insert = db.prepare(
    "INSERT INTO reservations(id,token,day,details,visible) VALUES(?,?,?,?,?)",
  );
  const update = db.prepare(
    "UPDATE reservations SET day=?,details=?,visible=? WHERE id=?",
  );
  const schedule = db.prepare("INSERT OR REPLACE INTO schedule VALUES(?,?)");
  const record = db.prepare(
    "INSERT INTO events(stamp,action,day,reservation) VALUES(?,?,?,?)",
  );
  const daily = db.prepare("SELECT details FROM reservations WHERE day=?");
  const find = db.prepare("SELECT details FROM reservations WHERE token=?");
  const published = db.prepare(
    "SELECT details FROM reservations WHERE visible=1 ORDER BY rowid DESC LIMIT 8",
  );
  const read = db.prepare("SELECT settings FROM schedule WHERE day=?");
  const week = db.prepare(
    "SELECT day,count(*) as total FROM reservations WHERE day BETWEEN ? AND ? AND json_extract(details,'$.state')=0 GROUP BY day",
  );
  function saveNew(o) {
    const { key, ...data } = o;
    insert.run(
      o.id,
      digest(key),
      o.day,
      JSON.stringify(data),
      Number(!!o.review?.show),
    );
  }
  function transaction(write, fn) {
    db.exec(write ? "BEGIN IMMEDIATE" : "BEGIN");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  transaction(true, () => {
    if (
      db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name='demo'",
        )
        .get()
    ) {
      const legacy = JSON.parse(
        db.prepare("SELECT state FROM demo WHERE id=1").get().state,
      );
      legacy.orders.forEach(saveNew);
      for (const [date, cap] of Object.entries(legacy.cap))
        schedule.run(date, JSON.stringify({ cap }));
      db.exec("ALTER TABLE demo RENAME TO demo_archive");
    }
  });
  function loadBusiness() {
    const row = db.prepare("SELECT payload FROM business WHERE id=1").get();
    return row ? JSON.parse(row.payload) : businessState();
  }
  function saveBusiness(b) {
    db.prepare("INSERT OR REPLACE INTO business VALUES(1,?)").run(
      JSON.stringify(b),
    );
  }
  function execute(a, staff) {
    const { op, day, key } = a;
    if (typeof day !== "string" || !days(true).includes(day))
      throw Error("date");
    if (crmOps.includes(op)) {
      if (!staff) throw Error("auth");
      return transaction(op !== "crm", () => {
        const clients = db
          .prepare("SELECT profile FROM clients ORDER BY rowid DESC")
          .all()
          .map((row) => JSON.parse(row.profile));
        const orders =
          op === "crm" || op === "linkTicket" || bizOps.includes(op)
            ? db
                .prepare(
                  "SELECT details FROM reservations ORDER BY day DESC,rowid DESC",
                )
                .all()
                .map((row) => JSON.parse(row.details))
            : [];
        if (bizOps.includes(op)) {
          const b = loadBusiness();
          const result = businessAction(b, clients, orders, a, days(true)[14]);
          if (op !== "draft") saveBusiness(b);
          return result;
        }
        const result = manageClients(clients, orders, a);
        if (op === "crm") {
          result.business = loadBusiness();
          result.metrics = db
            .prepare("SELECT day,event,n FROM metrics ORDER BY day DESC")
            .all();
        }
        if (op === "deleteClient")
          db.prepare("DELETE FROM clients WHERE id=?").run(a.id);
        else if (op !== "crm")
          db.prepare("INSERT OR REPLACE INTO clients VALUES(?,?)").run(
            result.id,
            JSON.stringify(clients.find((c) => c.id === result.id)),
          );
        return result;
      });
    }
    const write = !["admin", "mine", "public"].includes(op);
    return transaction(write, () => {
      const settings = JSON.parse(read.get(day)?.settings || "{}");
      const state = {
        orders: [],
        cap: { [day]: settings.cap },
        slots: { [day]: settings.slots },
        closed: { [day]: settings.closed },
        revisions: { [day]: settings.revision },
      };
      const customer = ["mine", "withdraw", "move", "review"].includes(op);
      if (!customer || op === "move")
        state.orders = daily.all(day).map((r) => JSON.parse(r.details));
      if (customer || op === "book") {
        if (typeof key !== "string" || !/^\w{32}$/.test(key))
          throw Error("invalid");
        const row = find.get(digest(key));
        if (row) {
          const existing = JSON.parse(row.details);
          if (op === "book") return { order: { ...existing, key } };
          if (existing.id !== a.id && op !== "mine") throw Error("invalid");
          state.orders = state.orders.filter((o) => o.id !== existing.id);
          state.orders.push({ ...existing, key });
        } else if (op !== "book" && op !== "mine") throw Error("invalid");
      }
      if (op === "done") state.business = loadBusiness();
      const result = apply(state, a, staff);
      if (op === "done") saveBusiness(state.business);
      if (op === "admin") {
        const dates = days(true);
        result.pending = Object.fromEntries(
          week.all(dates[0], dates.at(-1)).map((r) => [r.day, r.total]),
        );
      }
      if (op === "public")
        result.reviews = published
          .all()
          .map((r) => JSON.parse(r.details).review);
      if (!write) return result;
      if (op === "book") saveNew(result.order);
      else if (op === "limit")
        schedule.run(
          day,
          JSON.stringify({
            cap: a.cap,
            slots: state.slots[day],
            closed: state.closed[day],
            revision: state.revisions[day],
          }),
        );
      else {
        const { key: secret, ...o } = state.orders.find((o) => o.id === a.id);
        update.run(o.day, JSON.stringify(o), Number(!!o.review?.show), o.id);
      }
      record.run(
        Date.now(),
        op,
        day,
        result.order?.id || (op === "limit" ? null : a.id),
      );
      return result;
    });
  }
  return {
    execute,
    metric(event) {
      if (!["visit", "reserve", "confirmed"].includes(event))
        throw Error("invalid");
      db.prepare(
        "INSERT INTO metrics VALUES(?,?,1) ON CONFLICT(day,event) DO UPDATE SET n=n+1",
      ).run(days(true)[14], event);
      return {};
    },
    employees: require("./employees.cjs")(db),
    close: () => db.close(),
  };
}
module.exports = storage;
