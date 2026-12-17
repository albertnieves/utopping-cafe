function businessState() {
  return {
    version: 0,
    sales: {},
    rewards: [],
    campaigns: [],
    expenses: [],
    products: [530, 490, 590, 550, 650, 650, 650, 650, 650, 650].map(
      (price, i) => ({
        price,
        cost: [190, 160, 230, 220][i] ?? 280,
        stock: 0,
        min: 3,
      }),
    ),
  };
}
function unitsOf(o) {
  const units = Array(10).fill(0);
  if (o.basket) for (const [base, , , qty] of o.basket) units[base] += qty;
  else units.splice(4, 6, ...o.q);
  return units;
}
function saleOf(b, o, day) {
  const units = unitsOf(o);
  const sum = (k) => units.reduce((s, n, i) => s + n * b.products[i][k], 0);
  return { id: o.id, day, units, revenue: sum("price"), cost: sum("cost") };
}
function recordSale(b, o, day) {
  if (b.sales[o.id]) return;
  const sale = saleOf(b, o, day);
  b.sales[o.id] = sale;
  sale.units.forEach((n, i) => (b.products[i].stock -= n));
  b.version++;
}
function balances(b, orders) {
  return orders
    .filter((o) => o.state === 1)
    .map((o) => b.sales[o.id] || { ...saleOf(b, o, o.day), legacy: true });
}
function points(b, c, orders) {
  const spent = new Set(b.rewards.flatMap((r) => r.tickets));
  return orders
    .filter(
      (o) => o.state === 1 && c.tickets.includes(o.id) && !spent.has(o.id),
    )
    .map((o) => o.id);
}
function businessAction(b, clients, orders, a, today) {
  if (a.version !== b.version) throw Error("stale");
  const number = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  const valid = (v, n) => typeof v === "string" && v.trim() && v.length <= n;
  const c = clients.find((x) => x.id === a.id);
  let result = {};
  switch (a.op) {
    case "product": {
      const { index, stock, min, price, cost } = a;
      if (
        !number(index, 9) ||
        ![stock, min, price, cost].every((v) => number(v, 999999))
      )
        throw Error("invalid");
      b.products[index] = { stock, min, price, cost };
      break;
    }
    case "expense":
      if (!valid(a.label, 60) || !number(a.value, 100000000) || !a.value)
        throw Error("invalid");
      b.expenses.unshift({ label: a.label, value: a.value, day: today });
      break;
    case "redeem": {
      if (!c || c.revision !== a.revision) throw Error("stale");
      const tickets = points(b, c, orders).slice(0, 3);
      if (tickets.length !== 3) throw Error("invalid");
      b.rewards.unshift({ tickets, day: today });
      break;
    }
    case "campaign":
      if (!valid(a.message, 500) || !["all", "repeat"].includes(a.segment))
        throw Error("invalid");
      b.campaigns.unshift({
        message: a.message,
        segment: a.segment,
        day: today,
      });
      break;
    case "draft": {
      const campaign = b.campaigns[a.index];
      if (
        !number(a.index, b.campaigns.length - 1) ||
        !c ||
        c.revision !== a.revision ||
        !eligible(c, campaign, orders)
      )
        throw Error("invalid");
      return {
        url:
          "https://wa.me/" +
          c.phone.slice(1) +
          "?text=" +
          encodeURIComponent(
            campaign.message.replaceAll("{nombre}", () => c.name),
          ),
      };
    }
    default:
      throw Error("invalid");
  }
  b.version++;
  return result;
}
function eligible(c, campaign, orders) {
  return (
    !!c.consent &&
    /^\+[1-9]\d{7,14}$/.test(c.phone) &&
    (campaign.segment === "all" ||
      orders.filter((o) => o.state === 1 && c.tickets.includes(o.id)).length >=
        2)
  );
}
if (typeof module !== "undefined")
  module.exports = {
    businessState,
    recordSale,
    businessAction,
    balances,
    points,
  };
