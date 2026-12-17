function manageClients(clients, orders, a) {
  const { op, id, revision, ticket } = a;
  const client = clients.find((c) => c.id === id);
  const linked = (code) => clients.find((c) => c.tickets.includes(code));
  if (op === "crm")
    return {
      clients,
      orders: orders.map(
        ({ id, name, day, time, state, stage, q, basket, mode, zone }) => ({
          id,
          name,
          day,
          time,
          state,
          stage,
          q,
          basket,
          mode,
          zone,
        }),
      ),
    };
  if (
    (op !== "saveClient" || id !== undefined) &&
    (!client || client.revision !== revision)
  )
    throw Error("stale");
  if (op === "deleteClient") {
    clients.splice(clients.indexOf(client), 1);
    return {};
  }
  if (op === "linkTicket") {
    if (!orders.some((o) => o.id === ticket) || linked(ticket))
      throw Error("stale");
    client.tickets.push(ticket);
  } else if (op === "unlinkTicket") {
    if (linked(ticket) !== client) throw Error("stale");
    client.tickets = client.tickets.filter((code) => code !== ticket);
  } else if (op === "saveClient") {
    const { name, contact, notes, due } = a;
    if (
      [name, contact, notes, due].some(
        (v, i) => typeof v !== "string" || v.length > [48, 90, 600, 10][i],
      ) ||
      !name.trim() ||
      (due &&
        (!/^\d{4}-\d\d-\d\d$/.test(due) ||
          !Number.isFinite(Date.parse(due)) ||
          new Date(due).toISOString().slice(0, 10) !== due))
    )
      throw Error("invalid");
    const phone = a.phone ?? "";
    if (
      typeof phone !== "string" ||
      (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) ||
      (!phone && a.consent)
    )
      throw Error("invalid");
    const consent =
      a.consent === "on"
        ? (client?.phone === phone && client.consent) ||
          new Date().toISOString()
        : null;
    const fields = {
      phone,
      consent,
      name: name.trim(),
      contact: contact.trim(),
      notes: notes.trim(),
      due,
    };
    if (!client) {
      const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (v) =>
        v.toString(16).padStart(2, "0"),
      ).join("");
      clients.unshift({ id, ...fields, tickets: [], revision: 1 });
      return { id };
    }
    Object.assign(client, fields);
  } else throw Error("invalid");
  client.revision++;
  return { id };
}
if (typeof module !== "undefined") module.exports = manageClients;
