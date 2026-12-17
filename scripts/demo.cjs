const path = require("node:path");
const fs = require("node:fs");
const { days } = require("../web/logic.js");
const folder = path.join(__dirname, "../data");
fs.mkdirSync(folder, { recursive: true });
process.env.DB_FILE = path.join(folder, "negocio-demo.sqlite");
const db = require("../system/storage.cjs")(process.env.DB_FILE);
const dates = days(true);
const { orders, clients } = db.execute({ op: "crm", day: dates[15] }, true);
if (!orders.length && !clients.length)
  require("./sample.cjs")((a) => db.execute(a, true), dates);
db.close();
process.env.HOST = "127.0.0.1";
process.env.PORT = "3298";
process.env.STAFF_PIN = require("node:crypto").randomBytes(6).toString("hex");
const server = require("../system/server.cjs");
server.listen(3298, "127.0.0.1", () => {
  console.log("UTOPPING · http://127.0.0.1:3298/#crm");
  console.log(
    "Titular · deja el usuario vacío · PIN temporal",
    process.env.STAFF_PIN,
  );
});
