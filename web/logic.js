function days(history = false) {
  const now = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Europe/Madrid",
    }).format(new Date()),
    d = new Date(now + "T12:00Z"),
    dates = [];
  if (history) {
    for (let i = 14; i >= 0; i--)
      dates.push(
        new Date(d.getTime() - 86400000 * i).toISOString().slice(0, 10),
      );
  }
  while (dates.length < (history ? 22 : 7)) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() % 6) dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}
const hours = ["10:00", "11:30", "16:30", "18:00", "19:00"];
const bizOps = ["product", "expense", "redeem", "campaign", "draft"];
const crmOps = [
  ...bizOps,
  "crm",
  "saveClient",
  "linkTicket",
  "unlinkTicket",
  "deleteClient",
];
const staffOps = [
  ...crmOps,
  "admin",
  "limit",
  "cancel",
  "accept",
  "ready",
  "done",
  "publish",
  "hide",
];
const allOps = [
  ...staffOps,
  "book",
  "public",
  "mine",
  "withdraw",
  "move",
  "review",
];
function apply(db, a, staff = false) {
  if (!allOps.includes(a.op)) throw Error("invalid");
  if (staffOps.includes(a.op) && !staff) throw Error("auth");

  if (crmOps.includes(a.op)) {
    const biz =
      typeof module !== "undefined"
        ? require("./business.js")
        : { businessState, businessAction };
    const business = (db.business ??= biz.businessState());
    if (bizOps.includes(a.op))
      return biz.businessAction(
        business,
        (db.clients ??= []),
        db.orders,
        a,
        days(true)[14],
      );
    const manage =
      typeof module !== "undefined" ? require("./crm.js") : manageClients;
    const result = manage((db.clients ??= []), db.orders, a);
    if (a.op === "crm") result.business = business;
    return result;
  }
  const { day, op, id, key } = a,
    valid = days();
  if (
    !days(true).includes(day) ||
    (["book", "move"].includes(op) && !valid.includes(day))
  )
    throw Error("date");
  const orders = db.orders,
    order = orders.find((o) => o.id === id),
    quota = db.cap[day] || [8, 6, 5, 7, 5, 4];
  const check = (q, n) =>
    Array.isArray(q) &&
    q.length === 6 &&
    q.every((v) => Number.isInteger(v) && v >= 0 && v <= n);
  const used = quota.map((v, i) =>
    orders.reduce(
      (s, o) => s + (o.day === day && o.state !== 2 ? o.q[i] : 0),
      0,
    ),
  );
  const left = quota.map((v, i) => v - used[i]);
  const slotUsed = hours.map(
    (h) =>
      orders.filter((o) => o.day === day && o.time === h && o.state !== 2)
        .length,
  );
  const slots =
    db.slots?.[day] || hours.map((_, i) => Math.max(6, slotUsed[i]));
  const free = slots.map((v, i) => v - slotUsed[i]);
  const closed = !!db.closed?.[day];
  const revision = db.revisions?.[day] || 0;
  function capacity(q, ignore) {
    const same = ignore?.day === day;
    const index = hours.indexOf(a.time);
    if (index < 0) throw Error("invalid");
    if (closed || free[index] + Number(same && ignore.time === a.time) <= 0)
      throw Error("full");
    if (q.some((v, i) => v > left[i] + (same ? ignore.q[i] : 0)))
      throw Error("stock");
  }
  if (op === "book") {
    if (
      !hours.includes(a.time) ||
      !check(a.q, 10) ||
      (a.basket === undefined
        ? !a.q.some(Boolean)
        : a.q.some(Boolean) ||
          !Array.isArray(a.basket) ||
          !a.basket.length ||
          a.basket.length > 12 ||
          !a.basket.every(
            (line) =>
              Array.isArray(line) &&
              line.length === 4 &&
              line.every(
                (v, i) =>
                  Number.isInteger(v) &&
                  v >= (i === 3 ? 1 : 0) &&
                  v <= [3, 5, 10, 10][i],
              ),
          ) ||
          !["pickup", "delivery"].includes(a.mode) ||
          (a.mode === "delivery" && !["A", "B", "C"].includes(a.zone))) ||
      typeof a.name !== "string" ||
      !a.name.trim() ||
      /[\u0000-\u001f\u007f]|https?:\/\//i.test(a.name) ||
      a.name.length > 28 ||
      !/^\w{32}$/.test(String(key)) ||
      typeof key !== "string"
    )
      throw Error("invalid");
    let old = orders.find((o) => o.key === key);
    if (old) return { order: old };
    capacity(a.q);
    const o = {
      day,
      id: Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) =>
        b.toString(16).padStart(2, "0"),
      )
        .join("")
        .toUpperCase(),
      key,
      name: a.name.trim(),
      time: a.time,
      q: a.q,
      ...(a.basket
        ? {
            basket: a.basket,
            mode: a.mode,
            zone: a.mode === "delivery" ? a.zone : null,
          }
        : {}),
      state: 0,
      stage: "pending",
      createdAt: Date.now(),
    };
    orders.push(o);
    return { order: o };
  }
  if (op === "limit") {
    if (!check(a.cap, 99) || used.some((v, i) => v > a.cap[i]))
      throw Error("limit");
    if (a.revision !== undefined && a.revision !== revision)
      throw Error("stale");
    if (
      a.slots !== undefined &&
      (!Array.isArray(a.slots) ||
        a.slots.length !== hours.length ||
        a.slots.some(
          (v, i) => !Number.isInteger(v) || v < slotUsed[i] || v > 99,
        ))
    )
      throw Error("limit");
    if (a.closed !== undefined && typeof a.closed !== "boolean")
      throw Error("invalid");
    db.cap[day] = a.cap;
    (db.slots ??= {})[day] = a.slots ?? slots;
    (db.closed ??= {})[day] = a.closed ?? closed;
    (db.revisions ??= {})[day] = revision + 1;
  }
  if (["move", "withdraw"].includes(op)) {
    if (
      !order ||
      !key ||
      order.key !== key ||
      order.state !== 0 ||
      order.stage === "ready" ||
      !valid.includes(order.day)
    )
      throw Error("locked");
    if (op === "move") {
      capacity(order.q, order);
      order.day = day;
      order.time = a.time;
      order.stage = "pending";
    } else order.state = 2;
    order.updatedAt = Date.now();
    return { order };
  }
  if (
    ["accept", "ready", "cancel", "done", "publish", "hide", "review"].includes(
      op,
    )
  ) {
    if (!order) throw Error("invalid");
    if (op !== "review" && order.day !== day) throw Error("stale");
    order.updatedAt = Date.now();
    if (op === "review") {
      if (
        !key ||
        order.key !== key ||
        order.state !== 1 ||
        order.review ||
        typeof a.text !== "string" ||
        !a.text.trim() ||
        /https?:\/\/|www\./i.test(a.text) ||
        a.text.length > 250 ||
        ![1, 2, 3, 4, 5].includes(a.stars)
      )
        throw Error("invalid");
      order.review = { text: a.text.trim(), stars: a.stars, show: false };
    } else if (op === "publish" || op === "hide") {
      if (!order.review) throw Error("invalid");
      order.review.show = op === "publish";
    } else {
      if (order.state !== 0) throw Error("invalid");
      if (op === "accept" && (!order.stage || order.stage === "pending"))
        order.stage = "accepted";
      else if (op === "ready" && order.stage === "accepted")
        order.stage = "ready";
      else if (op === "cancel" || (op === "done" && order.stage === "ready"))
        order.state = op === "cancel" ? 2 : 1;
      else throw Error("invalid");
    }
  }
  if (op === "done") {
    const biz =
      typeof module !== "undefined"
        ? require("./business.js")
        : { businessState, recordSale };
    biz.recordSale(
      (db.business ??= biz.businessState()),
      order,
      days(true)[14],
    );
  }
  if (op === "mine") return { order: orders.find((o) => o.key === key && key) };
  if (op === "admin")
    return {
      quota,
      slots,
      slotUsed,
      closed,
      revision,
      used,
      orders: orders
        .filter((o) => o.day === day)
        .map(({ key, ...o }) => o)
        .sort((a, b) => a.time.localeCompare(b.time)),
    };
  if (op === "public")
    return {
      left: closed ? left.map(() => 0) : left,
      free: closed ? free.map(() => 0) : free,
      closed,
      reviews: orders
        .filter((o) => o.review?.show)
        .map((o) => o.review)
        .reverse()
        .slice(0, 8),
    };
  return {};
}
if (typeof module !== "undefined")
  module.exports = { apply, staffOps, crmOps, bizOps, days, hours };
