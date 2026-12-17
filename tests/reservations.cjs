const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const storage = require("../system/storage.cjs");
const { days } = require("../web/logic.js");
const [day, later] = days();
const book = {
  op: "book",
  day,
  name: "Sol",
  time: "10:00",
  key: "a".repeat(32),
  q: [1, 0, 0, 0, 0, 0],
};
const limit = {
  op: "limit",
  day,
  slots: [1, 0, 1, 1, 1],
  cap: [2, 0, 0, 0, 0, 0],
};
test("La última plaza se comparte entre frutas y postres. Cancelar devuelve ambos cupos", (t) => {
  const db = storage(":memory:");
  t.after(db.close);
  const run = db.execute;
  run(limit, true);
  const { order } = run(book);
  const pastry = {
    ...book,
    key: "b".repeat(32),
    q: Array(6).fill(0),
    mode: "pickup",
    basket: [[0, 2, 1, 1]],
  };
  assert.throws(() => run(pastry), /full/);
  assert.throws(() => run({ ...limit, slots: [0, 0, 1, 1, 1] }, true), /limit/);
  assert.throws(
    () => run({ op: "withdraw", day, id: order.id, key: pastry.key }),
    /invalid/,
  );
  run({ op: "withdraw", day, id: order.id, key: book.key });
  assert.equal(run({ op: "public", day }).left[0], 2);
  run(pastry);
  assert.equal(run({ op: "public", day }).free[0], 0);
});
test("Cambios atómicos, cierre, estado y conflictos entre dos ediciones del panel", (t) => {
  const db = storage(":memory:");
  t.after(db.close);
  const run = db.execute;
  const { order } = run(book);
  const move = {
    op: "move",
    day: later,
    time: "10:00",
    key: book.key,
    id: order.id,
  };
  run({ ...limit, day: later, closed: true, revision: 0 }, true);
  assert.throws(() => run(move), /full/);
  assert.throws(
    () => run({ ...limit, day: later, revision: 0 }, true),
    /stale/,
  );
  run({ ...limit, day: later, closed: false, cap: Array(6).fill(0) }, true);
  assert.throws(() => run(move), /stock/);
  assert.equal(run({ op: "mine", day, key: book.key }).order.day, day);
  run({ ...limit, day: later }, true);
  run(move);
  assert.equal(run({ op: "public", day }).left[0], 8);
  assert.equal(run({ op: "public", day: later }).left[0], 1);
  assert.throws(() => run({ op: "accept", day: later, id: order.id }), /auth/);
  for (const op of ["accept", "ready"])
    run({ op, day: later, id: order.id }, true);
  assert.throws(() => run(move), /locked/);
  assert.throws(() => run({ ...move, op: "withdraw" }), /locked/);
  assert.equal(run({ op: "admin", day: later }, true).orders[0].key, undefined);
});
test("Migra una base anterior y conserva las reservas tras reiniciar", (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "utopping-test-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, "test.sqlite");
  const old = new DatabaseSync(file);
  old.exec("CREATE TABLE demo(id INTEGER PRIMARY KEY,state TEXT)");
  old
    .prepare("INSERT INTO demo VALUES(1,?)")
    .run(
      JSON.stringify({
        orders: [{ ...book, state: 0, id: "ABC12345" }],
        cap: { [day]: limit.cap },
      }),
    );
  old.close();
  const first = storage(file);
  assert.equal(first.execute({ op: "public", day }).left[0], 1);
  const second = first.execute({ ...book, key: "d".repeat(32) }).order;
  first.close();
  const next = storage(file);
  assert.equal(
    next.execute({ op: "mine", day, key: second.key }).order.id,
    second.id,
  );
  assert.equal(
    next.execute({ op: "mine", day, key: book.key }).order.id,
    "ABC12345",
  );
  assert.equal(next.execute({ op: "public", day }).left[0], 0);
  next.close();
});
