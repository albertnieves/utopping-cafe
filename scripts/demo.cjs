const path = require("node:path");
const fs = require("node:fs");
const { days } = require("../web/logic.js");
const folder = path.join(__dirname, "../data");
fs.mkdirSync(folder, { recursive: true });
process.env.DB_FILE = path.join(folder, "negocio-demo.sqlite");
const db = require("../system/storage.cjs")(process.env.DB_FILE);
const dates = days(true);
const { orders, clients } = db.execute({ op: "crm", day: dates[15] }, true);
if (!orders.length && !clients.length) {
  const history = require("./sample.cjs")((a) => db.execute(a, true), dates);
  // Only the newly generated sandbox tickets are backdated. No API accepts sale dates.
  const { DatabaseSync } = require("node:sqlite");
  const demo = new DatabaseSync(process.env.DB_FILE);
  demo.exec("BEGIN IMMEDIATE");
  try {
    const move = demo.prepare(
      "UPDATE reservations SET day=?, details=json_set(details,'$.day',?) WHERE id=?",
    );
    const dateSale = demo.prepare(
      "UPDATE business SET payload=json_set(payload,?,?) WHERE id=1",
    );
    for (const [id, day] of Object.entries(history)) {
      move.run(day, day, id);
      dateSale.run("$.sales." + id + ".day", day);
    }
    demo.exec("COMMIT");
  } finally {
    demo.close();
  }
}
db.close();
process.env.HOST = "127.0.0.1";
process.env.PORT = "3298";
process.env.STAFF_PIN = require("node:crypto").randomBytes(6).toString("hex");
const server = require("../system/server.cjs");
server.listen(3298, "127.0.0.1", () => {
  console.log("UTOPPING · http://127.0.0.1:3298/panel");
  console.log(
    "Titular · deja el usuario vacío · PIN temporal",
    process.env.STAFF_PIN,
  );
});
