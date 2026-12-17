function seed(run, dates, preview) {
  // A week of fictitious deliveries, kept separate from bookings still open.
  const history = {};
  const deliveryDates = [10, 12, 14, 8, 9, 13, 11];
  const day = dates[15];
  const runBiz = (op, args) =>
    run({
      op,
      day,
      ...args,
      version: run({ op: "crm", day }).business.version,
    });
  const b = run({ op: "crm", day }).business;
  b.products.forEach((p, index) =>
    runBiz("product", { ...p, index, stock: index === 0 ? 8 : 12 }),
  );
  runBiz("expense", { label: "Envases", value: 350 });
  for (const [i, name] of ["Laia", "Pol", "Júlia", "Marc", "Nora"].entries()) {
    const order = run({
      day,
      op: "book",
      name,
      time: ["10:00", "11:30", "16:30", "18:00", "19:00"][i],
      key: Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join(""),
      q: [0, 1, 2, 3, 4, 5].map((x) => Number(x === i && i !== 1)),
      ...(i === 1 ? { basket: [[0, 1, 2, 1]], mode: "pickup" } : {}),
    }).order;
    if (i === 1 || i === 3) run({ op: "accept", day, id: order.id });
    if (i === 3) run({ op: "ready", day, id: order.id });
    if (i === 4) continue;
    const { id } = run({
      day,
      op: "saveClient",
      name,
      contact: name.toLowerCase() + "@example.com",
      notes: [
        "Prefiere mango",
        "Croissant para llevar",
        "Recoger por la tarde",
        "",
      ][i],
      due: [dates[14], dates[15], "", dates[17]][i],
    });
    run({ op: "linkTicket", day, id, revision: 1, ticket: order.id });
    for (let n = 0; n < [3, 2, 1, 1][i]; n++) {
      const item = run({
        op: "book",
        day,
        name,
        key: Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
          b.toString(16).padStart(2, "0"),
        ).join(""),
        q: [0, 0, 0, 0, 0, 0],
        time: order.time,
        basket: [[i, 1, 2, n + 1]],
        mode: "pickup",
      }).order;
      run({ op: "linkTicket", day, id, revision: 2 + n, ticket: item.id });
      for (const op of ["accept", "ready", "done"])
        run({ op, day, id: item.id });
      history[item.id] = dates[deliveryDates.shift()];
    }
  }
  if (preview) {
    for (const order of preview.orders) {
      if (history[order.id]) {
        order.day = history[order.id];
        preview.business.sales[order.id].day = order.day;
      }
    }
  }
  return history;
}
module.exports = seed;
