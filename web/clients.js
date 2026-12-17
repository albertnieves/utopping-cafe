let directory, current;
function clearCRM() {
  directory = current = null;
}
const dueNow = (c) => c.due && c.due <= days(true)[14];
function crmPage(html) {
  drawPanel(activeView, '<div id="crm">' + html + "</div>");
}
async function openCRM(id, view = "clients") {
  const version = ++panelVersion;
  const data = await api("crm");
  if (version !== panelVersion || !managing()) return;
  directory = data;
  activeView = view;
  if (view === "overview") return overview();
  if (view !== "clients") return dashboard(view);
  if (id === "new") return profile();
  if (id && directory.clients.some((c) => c.id === id)) return profile(id);
  const { clients, orders } = directory;
  crmPage(`<div class="stats"><div><b>${clients.length}</b>${t("Clientes|Clients")}</div><div><b>${clients.filter(dueNow).length}</b>${t("Por contactar|Per contactar")}</div><div><b>${orders.filter((o) => !clients.some((c) => c.tickets.includes(o.id))).length}</b>${t("Sin vincular|Sense vincular")}</div></div>
 <div class="row"><h3>${t("Directorio|Directori")}</h3><button class="cta" onclick="visitPanel('clients','new')">+ ${t("Nueva ficha|Nova fitxa")}</button></div>
 <div class="filters"><input aria-label="${t("Buscar clientes|Cerca clients")}" id="findClient" type="search" placeholder="${t("Buscar por nombre, contacto o ticket|Cerca per nom, contacte o tiquet")}" oninput="listClients()">
 <label><input id="follow" type="checkbox" onchange="listClients()"> ${t("Seguimientos de hoy y atrasados|Seguiments d’avui i endarrerits")}</label></div>
 <div id="people"></div><small>${t("Demo · Usa solo datos ficticios. Los recordatorios son internos.|Demo · Fes servir només dades fictícies. Els recordatoris són interns.")}</small>`);
  listClients();
}
function listClients() {
  const q = $("#findClient").value.toLowerCase().trim().replace(/^#/, "");
  const rows = directory.clients
    .filter(
      (c) =>
        (!$("#follow").checked || dueNow(c)) &&
        [c.name, c.contact, c.phone, ...c.tickets]
          .join(" ")
          .toLowerCase()
          .includes(q),
    )
    .sort((a, b) => (a.due || "z").localeCompare(b.due || "z"));
  const amounts = new Map(
    balances(directory.business, directory.orders).map((s) => [
      s.id,
      s.revenue,
    ]),
  );
  const heading = `<div class="clientColumns"><span>${t("Cliente|Client")}</span><span>${t("Entregas|Lliuraments")}</span><span>${t("Ventas|Vendes")}</span><span>${t("Seguimiento|Seguiment")}</span></div>`;
  $("#people").innerHTML = rows.length
    ? heading +
      rows
        .map((c) => {
          const paid = c.tickets.filter((id) => amounts.has(id));
          const total = paid.reduce((sum, id) => sum + amounts.get(id), 0);
          return `<button onclick="visitPanel('clients','${c.id}')">
        <span class="clientIdentity"><i>${esc(c.name[0].toUpperCase())}</i><span><strong>${esc(c.name)}</strong><small>${esc(c.contact || c.phone || "—")}</small></span></span>
        <span class="clientCount">${paid.length}<small> ${t(paid.length === 1 ? "entrega|lliurament" : "entregas|lliuraments")}</small></span>
        <span class="clientTotal">${euro(total)}</span>
        <em class="${dueNow(c) ? "urgent" : ""}">${c.due ? date(c.due) : "—"} ${glyph("arrow", 16)}</em></button>`;
        })
        .join("")
    : `<p>${t("Sin resultados|Sense resultats")}</p>`;
}
function profile(id) {
  const { clients, orders } = directory;
  current = clients.find((c) => c.id === id) || {};
  const c = current;
  const available = orders.filter(
    (o) => !clients.some((x) => x.tickets.includes(o.id)),
  );
  crmPage(`<div class="links"><button onclick="visitPanel('clients')">← ${t("Clientes|Clients")}</button></div>
 <h3>${id ? esc(c.name) : t("Nueva ficha|Nova fitxa")}</h3>
 <form onsubmit="saveProfile(event)">
 <label>${t("Nombre o alias|Nom o àlies")}<input name="name" maxlength="48" required value="${esc(c.name || "")}"></label>
 <label>${t("Contacto de prueba|Contacte de prova")}<input name="contact" maxlength="90" value="${esc(c.contact || "")}"></label>
 <label>WhatsApp (+34…)<input name="phone" type="tel" value="${esc(c.phone || "")}" oninput="this.form.elements.consent.checked=false"></label>
 <label><input type="checkbox" name="consent" ${c.consent ? "checked" : ""}> ${t("Autorización expresa para ofertas de WhatsApp|Autorització expressa per a ofertes de WhatsApp")} ${c.consent ? esc(c.consent.slice(0, 10)) : ""}</label>
 <label>${t("Preferencias y notas internas|Preferències i notes internes")}<textarea name="notes" rows="2" maxlength="600">${esc(c.notes || "")}</textarea></label>
 <label>${t("Próximo seguimiento|Pròxim seguiment")}<input type="date" name="due" value="${c.due || ""}"></label>
 <button class="cta">${t("Guardar ficha|Desa la fitxa")}</button></form>
 ${
   !id
     ? ""
     : `${clubCard(c)}<h3>${t("Historial|Historial")} · ${c.tickets.length}</h3>
 ${orders
   .filter((o) => c.tickets.includes(o.id))
   .map(
     (o) =>
       `<article class="orderCard"><b>#${o.id} · ${o.day} · ${o.time}</b> · ${state(o)}<p>${summary(o)}</p><button class="outline" onclick="changeProfile('unlinkTicket','${o.id}')">${t("Desvincular|Desvincula")}</button></article>`,
   )
   .join("")}
 ${available.length ? `<label>${t("Tickets sin vincular · comprueba el código|Tiquets sense vincular · comprova el codi")}<select id="ticketChoice"><option value="">—</option>${available.map((o) => `<option value="${o.id}">#${o.id} · ${esc(o.name)} · ${o.day} · ${o.time}</option>`).join("")}</select></label><button class="outline" onclick="changeProfile('linkTicket',$('#ticketChoice').value)">${t("Vincular ticket|Vincula el tiquet")}</button>` : ""}
 <div class="links"><button onclick="changeProfile('deleteClient')">${t("Eliminar ficha|Elimina la fitxa")}</button></div>`
 }`);
}
async function saveProfile(e) {
  e.preventDefault();
  const { id, revision } = current;
  const result = await api("saveClient", {
    id,
    revision,
    ...Object.fromEntries(new FormData(e.target)),
  });
  await visitPanel("clients", result.id, true);
  if ($("#crm"))
    $("#crm form").insertAdjacentHTML(
      "beforebegin",
      `<strong role="status">✓ ${t("Ficha guardada|Fitxa desada")}</strong>`,
    );
}
async function changeProfile(op, ticket) {
  if (
    op === "deleteClient"
      ? !(await confirmPanel(
          t(
            "¿Eliminar la ficha y conservar los pedidos?|Vols eliminar la fitxa i conservar les comandes?",
          ),
        ))
      : !ticket
  )
    return;
  const { id, revision } = current;
  await api(op, { id, revision, ticket });
  await visitPanel("clients", op === "deleteClient" ? null : id, true);
}
