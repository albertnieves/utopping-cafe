if (window.crmDemo && !mem.clients && !mem.orders.length) {
  window.crmDemo((a) => apply(mem, a, true), days(true));
}
let directory, current;
function clearCRM() {
  directory = current = null;
  if ($("#crm")) $("#content").replaceChildren();
}
const dueNow = (c) => c.due && c.due <= days(true)[14];
function crmPage(html) {
  show(
    "UTOPPING · CRM",
    '<section id="crm">' + businessNav() + html + "</section>",
  );
  box.classList.add("board");
}
async function openCRM(id, view = "clients") {
  const version = ++panelVersion;
  box.removeAttribute("data-watch");
  try {
    const data = await api("crm");
    if (version !== panelVersion) return;
    directory = data;
  } catch (e) {
    if (e.message === "auth") {
      session = "";
      clearCRM();
      await admin();
    }
    throw e;
  }
  activeView = view;
  if (view !== "clients") return dashboard(view);
  if (id && directory.clients.some((c) => c.id === id)) return profile(id);
  const { clients, orders } = directory;
  crmPage(`<div class="links"><button onclick="admin()">← ${t("Reservas y cupos|Reserves i límits")}</button><button onclick="openCRM()">↻ ${t("Actualizar|Actualitza")}</button></div>
 <div class="stats"><div><b>${clients.length}</b>${t("Clientes|Clients")}</div><div><b>${clients.filter(dueNow).length}</b>${t("Por contactar|Per contactar")}</div><div><b>${orders.filter((o) => !clients.some((c) => c.tickets.includes(o.id))).length}</b>${t("Sin vincular|Sense vincular")}</div></div>
 <div class="row"><h3>${t("Clientes|Clients")}</h3><button class="cta" onclick="profile()">+ ${t("Nueva ficha|Nova fitxa")}</button></div>
 <input id="findClient" type="search" placeholder="${t("Buscar por nombre, contacto o ticket|Cerca per nom, contacte o tiquet")}" oninput="listClients()">
 <label><input id="follow" type="checkbox" onchange="listClients()"> ${t("Seguimientos de hoy y atrasados|Seguiments d’avui i endarrerits")}</label>
 <div id="people"></div><small>${t("Demo · Usa solo datos ficticios. Los recordatorios son internos.|Demo · Fes servir només dades fictícies. Els recordatoris són interns.")}</small>`);
  listClients();
}
function listClients() {
  const q = $("#findClient").value.toLowerCase().trim().replace(/^#/, "");
  const rows = directory.clients
    .filter(
      (c) =>
        (!$("#follow").checked || dueNow(c)) &&
        [c.name, c.contact, ...c.tickets].join(" ").toLowerCase().includes(q),
    )
    .sort((a, b) => (a.due || "z").localeCompare(b.due || "z"));
  $("#people").innerHTML =
    rows
      .map(
        (c) =>
          `<button onclick="profile('${c.id}')"><i>${esc(c.name[0].toUpperCase())}</i><span><strong>${esc(c.name)}</strong><small>${c.contact ? esc(c.contact) + " · " : ""}${c.tickets.length} ${c.tickets.length === 1 ? "ticket" : "tickets"}</small></span><em class="${dueNow(c) ? "urgent" : ""}">${c.due ? date(c.due) : ""} ›</em></button>`,
      )
      .join("") || `<p>${t("Sin resultados|Sense resultats")}</p>`;
}
function profile(id) {
  const { clients, orders } = directory;
  current = clients.find((c) => c.id === id) || {};
  const c = current;
  const available = orders.filter(
    (o) => !clients.some((x) => x.tickets.includes(o.id)),
  );
  crmPage(`<div class="links"><button onclick="openCRM()">← ${t("Clientes|Clients")}</button></div>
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
  await openCRM(result.id);
  if ($("#crm"))
    $("#crm form").insertAdjacentHTML(
      "beforebegin",
      `<strong role="status">✓ ${t("Ficha guardada|Fitxa desada")}</strong>`,
    );
}
async function changeProfile(op, ticket) {
  if (
    op === "deleteClient"
      ? !confirm(
          t(
            "¿Eliminar la ficha y conservar los pedidos?|Vols eliminar la fitxa i conservar les comandes?",
          ),
        )
      : !ticket
  )
    return;
  const { id, revision } = current;
  await api(op, { id, revision, ticket });
  await openCRM(id);
}
if (window.crmDemo || ["#crm", "#panel"].includes(location.hash)) {
  if (offline && location.hash !== "#panel") openCRM();
  else admin();
}
