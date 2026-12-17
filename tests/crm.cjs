const test = require("node:test");
const assert = require("node:assert/strict");
const storage = require("../system/storage.cjs");
const { days, crmOps } = require("../web/logic.js");

test("CRM privado, alias repetidos, exclusividad de tickets y cambios simultáneos", (t) => {
  const db = storage(":memory:");
  t.after(() => db.close());
  const day = days()[0];
  const run = (op, args = {}, staff = true) =>
    db.execute({ day, op, ...args }, staff);
  for (const op of crmOps) assert.throws(() => run(op, {}, false), /auth/);
  const data = {
    name: "Sol",
    contact: "test@example.com",
    notes: "interno",
    due: day,
  };
  const { id } = run("saveClient", data);
  const second = run("saveClient", data);
  const key = "a".repeat(32);
  const { order } = run(
    "book",
    { key, name: "Sol", time: "10:00", q: [1, 0, 0, 0, 0, 0] },
    false,
  );
  const link = { id, revision: 1, ticket: order.id };
  run("linkTicket", link);
  assert.throws(() => run("linkTicket", { ...link, id: second.id }), /stale/);
  assert.throws(() => run("saveClient", { ...data, id, revision: 1 }), /stale/);
  assert.equal(run("crm").orders[0].key, undefined);
  assert.deepEqual(run("mine", { key }, false).order, order);
  run("unlinkTicket", { ...link, revision: 2 });
  run("linkTicket", { ...link, id: second.id });
  run("deleteClient", { id: second.id, revision: 2 });
  assert.equal(run("crm").clients.length, 1);
  assert.deepEqual(run("mine", { key }, false).order, order);
});
