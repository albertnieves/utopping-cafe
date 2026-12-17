function seed(run, dates) {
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
      key: crypto.randomUUID().replaceAll("-", ""),
      q: [0, 1, 2, 3, 4, 5].map((x) => Number(x === i && i !== 1)),
      ...(i === 1 ? { basket: [[0, 1, 2, 1]], mode: "pickup" } : {}),
    }).order;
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
        key: crypto.randomUUID().replaceAll("-", ""),
        q: [0, 0, 0, 0, 0, 0],
        time: order.time,
        basket: [[i, 1, 2, n + 1]],
        mode: "pickup",
      }).order;
      run({ op: "linkTicket", day, id, revision: 2 + n, ticket: item.id });
      for (const op of ["accept", "ready", "done"])
        run({ op, day, id: item.id });
    }
  }
}
module.exports = seed;
