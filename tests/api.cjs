const assert = require("node:assert/strict");
const { test } = require("node:test");
process.env.DB_FILE = ":memory:";
process.env.STAFF_PIN = require("node:crypto").randomUUID();
const server = require("../system/server.cjs");
let url;
const tomorrow = new Date(
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(
    new Date(),
  ) + "T12:00Z",
);
do {
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
} while (!(tomorrow.getUTCDay() % 6));
const day = tomorrow.toISOString().slice(0, 10);
let session;
const call = async (op, extra = {}) => {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(session ? { Cookie: session } : {}),
    },
    body: JSON.stringify({ day, op, ...extra }),
  });
  const data = await response.json();
  if (op === "login" && response.ok) {
    assert.equal(data.session, undefined);
    const cookie = response.headers.get("set-cookie");
    assert.match(cookie, /HttpOnly; SameSite=Strict/);
    return { ...data, session: cookie.split(";")[0] };
  }
  return data;
};
test("Cupos, reservas, pedidos, autorización y moderación", async (t) => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  url = base + "/api";
  for (const file of ["/", "/toppings.js", "/espresso.webp", "/logic.js"]) {
    assert.equal((await fetch(base + file)).status, 200);
  }
  for (const file of ["/server.cjs", "/data/utopping.sqlite", "/.git/config"]) {
    assert.equal((await fetch(base + file)).status, 404);
  }
  let pin = process.env.STAFF_PIN;
  assert.equal((await call("admin")).error, "auth");
  assert.equal((await call("login", { pin: "bad" })).error, "auth");
  session = (await call("login", { pin })).session;
  assert.ok(session);
  assert.deepEqual(await call("limit", { pin, cap: [1, 0, 0, 0, 0, 0] }), {});
  const orders = await Promise.all(
    ["a", "b"].map((k) =>
      call("book", {
        key: k.repeat(32),
        time: "10:00",
        name: "test",
        q: [1, 0, 0, 0, 0, 0],
      }),
    ),
  );
  assert.equal(orders.filter((o) => o.error === "stock").length, 1);
  let { id, key } = orders.find((o) => o.order).order;
  assert.equal((await call("public")).left[0], 0);
  assert.equal(
    (await call("limit", { pin, cap: [0, 0, 0, 0, 0, 0] })).error,
    "limit",
  );
  assert.deepEqual(await call("cancel", { pin, id }), {});
  assert.equal((await call("public")).left[0], 1);
  let o = (
    await call("book", {
      key: "c".repeat(32),
      time: "11:30",
      name: "test",
      q: [1, 0, 0, 0, 0, 0],
    })
  ).order;
  let review = { id: o.id, key: o.key, text: "demo", stars: 4 };
  assert.equal((await call("review", review)).error, "invalid");
  assert.equal((await call("done", { id: o.id })).error, "invalid");
  await call("accept", { id: o.id });
  await call("ready", { id: o.id });
  await call("done", { id: o.id });
  assert.deepEqual(await call("review", review), {});
  assert.equal((await call("public")).reviews.length, 0);
  await call("publish", { pin, id: o.id });
  assert.equal((await call("public")).reviews.length, 1);
  const pastry = {
    name: "Test",
    time: "16:30",
    mode: "pickup",
    q: Array(6).fill(0),
    key: "d".repeat(32),
    basket: [
      [0, 2, 1, 1],
      [2, 3, 7, 2],
    ],
  };
  assert.equal(
    (await call("book", { ...pastry, basket: [[4, 0, 0, 1]] })).error,
    "invalid",
  );
  const ticket = (await call("book", pastry)).order;
  assert.deepEqual(ticket.basket, pastry.basket);
  assert.equal((await call("book", pastry)).order.id, ticket.id);
  assert.equal((await call("admin", { pin })).orders.length, 3);
  assert.equal(
    (
      await call("book", {
        ...pastry,
        mode: "delivery",
        key: "e".repeat(32),
        zone: "A",
      })
    ).order.zone,
    "A",
  );

  await call("logout");
  assert.equal((await call("admin", { pin })).error, "auth");
});
