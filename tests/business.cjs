const test = require("node:test");
const assert = require("node:assert/strict");
const storage = require("../system/storage.cjs");
const { days, apply } = require("../web/logic.js");
const { balances, points } = require("../web/business.js");
test("Entregas, coste histórico, canje único y baja de WhatsApp", (t) => {
  const db = storage(":memory:");
  t.after(() => db.close());
  const day = days()[0];
  const run = (op, args = {}) => db.execute({ op, day, ...args }, true);
  require("../scripts/sample.cjs")((a) => db.execute(a, true), days(true));
  const { clients, orders, business: b } = run("crm");
  const c = clients.find((c) => c.name === "Laia");
  assert.equal(balances(b, orders).length, 7);
  assert.equal(b.products[0].stock, 2);
  assert.equal(points(b, c, orders).length, 3);
  const redeem = { id: c.id, revision: c.revision, version: b.version };
  run("redeem", redeem);
  assert.throws(() => run("redeem", redeem), /stale/);
  assert.throws(
    () => run("redeem", { ...redeem, version: b.version + 1 }),
    /invalid/,
  );
  run("product", {
    index: 0,
    stock: 10,
    price: 999,
    cost: 400,
    min: 1,
    version: b.version + 1,
  });
  const updated = run("crm").business;
  assert.deepEqual(balances(updated, orders), balances(b, orders));
  run("campaign", {
    message: "Hola {nombre}",
    segment: "repeat",
    version: updated.version,
  });
  const draft = { ...redeem, index: 0, version: updated.version + 1 };
  assert.throws(() => run("draft", draft), /invalid/);
  const data = { ...c, phone: "+12025550123" };
  run("saveClient", { ...data, consent: "on" });
  draft.revision++;
  assert.match(run("draft", draft).url, /Hola%20Laia/);
  run("saveClient", { ...data, revision: draft.revision });
  draft.revision++;
  assert.throws(() => run("draft", draft), /invalid/);
});
test("Permisos de barra, responsable y revocación inmediata", async (t) => {
  process.env.DB_FILE = ":memory:";
  process.env.STAFF_PIN = crypto.randomUUID();
  const server = require("../system/server.cjs");
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const call = async (op, session = "", args = {}) => {
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: session,
        },
        body: JSON.stringify({ op, day: days()[0], ...args }),
      },
    );
    const data = await response.json();
    if (op === "login" && response.ok) {
      assert.equal(data.session, undefined);
      const cookie = response.headers.get("set-cookie");
      assert.match(cookie, /HttpOnly; SameSite=Strict/);
      return { ...data, session: cookie.split(";")[0] };
    }
    return data;
  };
  const owner = (await call("login", "", { pin: process.env.STAFF_PIN }))
    .session;
  assert.deepEqual(await call("session"), {});
  assert.deepEqual(await call("session", owner), {
    role: "owner",
    username: "",
  });
  for (const role of ["bar", "manager"]) {
    const password = crypto.randomUUID();
    await call("saveEmployee", owner, { role, username: role, password });
    const { session } = await call("login", "", {
      username: role,
      pin: password,
    });
    assert.ok(session);
    assert.deepEqual(await call("session", session), { role, username: role });
    assert.ok((await call("admin", session)).orders);
    assert.equal((await call("employees", session)).error, "forbidden");
    assert.equal(
      (await call("crm", session)).error,
      role === "bar" ? "forbidden" : undefined,
    );
    await call("removeEmployee", owner, { username: role });
    assert.equal((await call("admin", session)).error, "auth");
    assert.deepEqual(await call("session", session), {});
  }
  await call("logout", owner);
  assert.deepEqual(await call("session", owner), {});
  assert.equal((await call("crm", owner)).error, "auth");
});

test("El resumen de la demo separa las entregas de las reservas abiertas", () => {
  const dates = days(true);
  const preview = { cap: {}, orders: [] };
  require("../scripts/sample.cjs")(
    (a) => apply(preview, a, true),
    dates,
    preview,
  );
  const sales = balances(preview.business, preview.orders);
  assert.deepEqual(sales.map((s) => s.day).sort(), dates.slice(8, 15));
  assert.equal(
    sales.reduce((sum, s) => sum + s.revenue, 0),
    5790,
  );
  const open = preview.orders.filter((o) => !o.state);
  assert.equal(open.length, 5);
  assert.equal(open.filter((o) => o.stage === "pending").length, 3);
  assert.ok(open.every((o) => o.day === dates[15]));
  assert.equal(preview.clients.length, 4);
});
