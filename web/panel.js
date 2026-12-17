// Staff routes are pages. Customer dialogs are managed by the storefront only.
const staffRoot = $("#staff");
let staffName = "",
  overviewPeriod = 7,
  panelClient = null;
const destinations = {
  overview: [
    "Resumen|Resum",
    "M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z",
  ],
  queue: ["Reservas|Reserves", "M4 7h16l1 14H3L4 7ZM8 9V6a4 4 0 0 1 8 0v3"],
  limits: [
    "Cupos y horarios|Límits i horaris",
    "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M8 14h1m5 0h1m-7 3h1",
  ],
  clients: [
    "Clientes|Clients",
    "M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M9 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8Zm7-7a3.5 3.5 0 0 1 0 7m2 3q4 1 4 6",
  ],
  finance: [
    "Finanzas|Finances",
    "M20 8H5a2 2 0 1 1 0-4h13v4M3 6v12a2 2 0 0 0 2 2h15V8m1 4h-5a2 2 0 0 0 0 4h5z",
  ],
  analysis: ["Análisis|Anàlisi", "M3 3v18h18M8 16v-5m5 5V5m5 11V8"],
  stock: [
    "Inventario|Inventari",
    "m3 7 9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5m-9 5v10M7.5 4.5l9 5",
  ],
  club: [
    "Club Utopping",
    "M12 21S2 15 2 8a5.4 5.4 0 0 1 10-2.6A5.4 5.4 0 0 1 22 8c0 7-10 13-10 13Z",
  ],
  marketing: [
    "WhatsApp",
    "M4 17a9.5 9.5 0 1 1 4 3l-6 2 2-5ZM8 8h1l1 2-1 1q1.5 3 4 4l1-1 2 1v1q-1 2-5-1T8 8Z",
  ],
  team: [
    "Equipo|Equip",
    "M12 2q4 3 9 4v6q-1 7-9 10-8-3-9-10V6q5-1 9-4Zm-4 10 3 3 5-6",
  ],
};
const staffIcons = {
  exit: "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5",
  external: "M13 4h7v7m0-7L10 14m-1-9H4v15h15v-5",
  menu: "M3 5h18M3 12h18M3 19h18",
  refresh:
    "M20 10a8.3 8.3 0 0 0-15-3L3 10m0-6v6h6M4 14a8.3 8.3 0 0 0 15 3l2-3m0 6v-6h-6",
  next: "M5 12h14m-6-6 6 6-6 6",
  arrow: "m9 6 6 6-6 6",
  ticket: "M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4V5ZM15 5v2m0 4v2m0 4v2",
  cup: "M3 8h14v5a7 7 0 0 1-14 0V8Zm14 1h2a3 3 0 1 1-2 6M2 21h18M7 2v2m5-2v2",
  burst: "m4 10 4-6m3 10 9-5m-7 11 7 1",
  close: "m6 6 12 12M6 18 18 6",
};
function glyph(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${destinations[name]?.[1] || staffIcons[name]}"/></svg>`;
}
const brand = () =>
  `<div class="staffLogo" role="img" aria-label="Utopping">${$(".logo").innerHTML}</div>`;
const screenName = () => (staffRole === "owner" ? "Mohammed" : staffName);
const panelStatus = () =>
  '<div id="staffError" role="alert"></div><div id="staffMessage" role="status"></div>';
const panelLocale = () => (ca ? "ca-ES" : "es-ES");
const access = () =>
  `<button class="staffLocale" onclick="panelLanguage()" aria-label="ES / CA · ${t("Cambiar a catalán|Canvia al castellà")}">${ca ? "ES / <b>CA</b>" : "<b>ES</b> / CA"}</button>`;
function panelLogin() {
  document.title = t("Acceso del equipo|Accés de l’equip") + " · Utopping";
  staffRoot.classList.remove("menuOpen");
  staffRoot.innerHTML = `<div class="accessPage" role="main"><div class="accessForm">
    <div class="between">${brand()}${access()}</div>
    <h1>${t("Acceso del equipo|Accés de l’equip")}</h1>
    <p>${t("Para entrar como titular, deja el usuario vacío y utiliza el PIN del servidor.|Per entrar com a titular, deixa l’usuari buit i utilitza el PIN del servidor.")}</p>
    <form onsubmit="signIn(event)">
    <label>${t("Usuario del equipo|Usuari de l’equip")}<input id="username" autocomplete="username" maxlength="31"></label>
    <label>${t("PIN o contraseña|PIN o contrasenya")}<input type="password" id="passcode" autocomplete="current-password" maxlength="100" required></label>
    ${panelStatus()}
    <button class="cta">${t("Entrar al panel|Entra al tauler")}${glyph("next")}</button></form>
    <button class="backWeb" onclick="returnStore()">← ${t("Volver a la web|Torna al web")}</button></div>
    <div class="accessArt"></div></div>`;
}
async function signIn(event) {
  event.preventDefault();
  const version = ++panelVersion;
  $("#staffError").textContent = "";
  const username = $("#username").value.trim();
  const submit = event.target.querySelector("button");
  submit.disabled = true;
  try {
    const result = await api("login", { username, pin: $("#passcode").value });
    if (version !== panelVersion || !managing()) return;
    staffRole = result.role;
    staffName = username;
    session = true;
    await renderRoute();
  } catch (e) {
    if (managing()) fail(e);
  } finally {
    submit.disabled = false;
  }
}
function expirePanel() {
  cancelCheck();
  panelVersion++;
  clearCRM();
  lastPanel = staffName = session = "";
  staffRole = "bar";
  activeView = "";
  panelFilter = "open";
  panelClient = null;
  day = days()[0];
  panelLogin();
}
async function logOut() {
  if (offline) return returnStore();
  if (session) await api("logout");
  expirePanel();
}
async function returnStore() {
  if (!offline && session) await logOut();
  writeRoute(offline ? "#inicio" : "/", false);
  await renderRoute();
}
function writeRoute(url, replace) {
  try {
    history[replace ? "replaceState" : "pushState"](null, "", url);
  } catch (error) {
    // Some local file viewers restrict the History API even for fragment links.
    if (!offline || error.name !== "SecurityError" || !url.startsWith("#"))
      throw error;
    if (replace) location.replace(url);
    else location.hash = url;
  }
}
function allowedView(view) {
  if (staffRole === "bar") return "queue";
  if (
    !Object.hasOwn(destinations, view) ||
    (view === "team" && staffRole !== "owner")
  )
    return "overview";
  return view;
}
function panelURL(view, id) {
  const suffix = view === "overview" ? "" : "/" + view + (id ? "/" + id : "");
  return offline
    ? "#panel" + suffix
    : "/panel" + (suffix ? "#" + suffix.slice(1) : "");
}
async function visitPanel(view, id = null, replace = false) {
  view = allowedView(view);
  if (view !== "clients") id = null;
  const url = panelURL(view, id);
  if (url !== (offline ? location.hash : location.pathname + location.hash))
    writeRoute(url, replace);
  panelClient = id;
  if (!days(true).includes(day)) day = days()[0];
  if (view === "queue" || view === "limits") {
    panelTab = view;
    if (activeView !== view) panelFilter = "open";
    activeView = view;
    await admin();
  } else {
    activeView = view;
    await openCRM(id, view);
  }
}
async function renderRoute() {
  const version = ++panelVersion;
  cancelCheck();
  if (!staffRoute()) {
    if (!managing()) return;
    if (!offline && session) await logOut();
    clearCRM();
    staffRoot.replaceChildren();
    staffRoot.hidden = true;
    startStore();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }
  if (box.open) box.close();
  document.body.classList.add("managing");
  staffRoot.hidden = false;
  document.documentElement.lang = ca ? "ca" : "es";
  if (!offline && !session) {
    panelLogin();
    const saved = await api("session");
    if (version !== panelVersion || !saved.role) return;
    session = true;
    staffRole = saved.role;
    staffName = saved.username;
  }
  let [view, id] = location.hash
    .slice(1)
    .replace(/^panel\/?/, "")
    .split("/");
  if (view === "crm") view = "clients";
  if (!offline && location.hash === "#panel") view = "queue";
  await visitPanel(
    view || "overview",
    id === "new" || /^[a-f0-9]{24}$/.test(id) ? id : null,
    true,
  );
}
function panelLanguage() {
  ca = !ca;
  document.documentElement.lang = ca ? "ca" : "es";
  if (!offline && !session) return panelLogin();
  return visitPanel(activeView, panelClient, true);
}
function panelNavigation(view) {
  const groups = [
    ["Gestión|Gestió", ["overview", "queue", "limits", "clients"]],
    ["Negocio|Negoci", ["finance", "analysis", "stock"]],
    ["Relaciones|Relacions", ["club", "marketing", "team"]],
  ];
  const role = t(
    { owner: "Titular", manager: "Responsable", bar: "Barra" }[staffRole],
  );
  return `<aside class="staffSide">
   <div class="sideBrand">${brand()}<span>Viladecans</span></div>
   <div id="panelMenu" role="navigation" aria-label="${t("Panel de gestión|Tauler de gestió")}">
   ${groups
     .map(([group, items]) => {
       const list = items.filter((key) => allowedView(key) === key);
       if (!list.length) return "";
       return (
         `<div class="sideLabel">${t(group)}</div>` +
         list
           .map(
             (key) =>
               `<button data-view="${key}" ${view === key ? 'aria-current="page"' : ""} onclick="visitPanel('${key}')">${glyph(key)}${t(destinations[key][0])}</button>`,
           )
           .join("")
       );
     })
     .join("")}</div>
   <div class="sideUser">
     <i>${esc(screenName().slice(0, 1).toUpperCase())}</i>
     <div><b>${esc(screenName())}</b><small>${role}</small></div>
     <button title="${t("Salir del panel|Surt del tauler")}" aria-label="${t("Salir del panel|Surt del tauler")}" onclick="logOut()">${glyph("exit")}</button>
   </div></aside>`;
}
function drawPanel(view, html, refresh = false) {
  if (!managing()) return;
  activeView = view;
  if (refresh && $("#staffBody")) {
    $("#staffBody").innerHTML = html;
    return;
  }
  cancelCheck();
  staffRoot.classList.remove("menuOpen");
  const title = t(destinations[view][0]);
  const today = new Date(days(true)[14] + "T12:00Z").toLocaleDateString(
    panelLocale(),
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Europe/Madrid",
    },
  );
  document.title = title + " · Utopping";
  staffRoot.innerHTML = `${panelNavigation(view)}
   <div class="staffMain" role="main">
     <div class="staffBar">
       <button class="menuToggle" aria-expanded="false" aria-controls="panelMenu" onclick="togglePanelMenu()" aria-label="${t("Menú del panel|Menú del tauler")}">${glyph("menu", 23)}</button>
       <div class="storeTag"><span class="storeName">${glyph("cup")}Utopping Café</span>${brand()} ${offline ? `<small>Demo</small>` : ""}</div>
       ${access()}
       <button onclick="returnStore()" class="viewWeb">${t("Ver web|Veure web")} ${glyph("external", 17)}</button>
     </div>
     <div class="staffInner">
       <div class="staffHeading">
         <div><h1 tabindex="-1">${view === "overview" ? `Hola, ${esc(screenName())}${glyph("burst", 29)}` : title}</h1>
         <div class="staffDate">${today}</div></div>
         <button class="reloadStaff" onclick="refreshStaff()" aria-label="${t("Actualizar|Actualitza")}">${glyph("refresh", 17)}<span>${t("Actualizar|Actualitza")}</span></button>
       </div>
       ${panelStatus()}<div id="staffBody">${html}</div>
     </div>
   </div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
  $("#staff h1").focus({ preventScroll: true });
}
async function refreshStaff() {
  await visitPanel(activeView, panelClient, true);
  const el = $("#staffMessage");
  if (el) {
    el.textContent = t("Datos actualizados|Dades actualitzades");
    setTimeout(() => (el.textContent = ""), 2200);
  }
}
function togglePanelMenu() {
  const expanded = staffRoot.classList.toggle("menuOpen");
  if (expanded) window.scrollTo({ top: 0, behavior: "instant" });
  $(".menuToggle").setAttribute("aria-expanded", expanded);
  $(".menuToggle").innerHTML = glyph(expanded ? "close" : "menu", 23);
}
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if ($("#checkAction")) cancelCheck();
    else if (staffRoot.classList.contains("menuOpen")) togglePanelMenu();
  }
});

function periodDays(n) {
  const end = Date.parse(days(true)[14]);
  return Array.from({ length: n }, (_, i) =>
    new Date(end - (n - i - 1) * 86400000).toISOString().slice(0, 10),
  );
}
function graph(sales, dates) {
  const points = dates.map((day) =>
    sales.reduce((total, s) => (s.day === day ? total + s.revenue : total), 0),
  );
  const step = Math.max(100, Math.ceil(Math.max(...points) / 400) * 100);
  const coords = points.map((cents, i) => [
    (100 * i) / (points.length - 1),
    100 - (100 * cents) / (step * 4),
  ]);
  const path = coords
    .map(([x, y], i) => {
      if (!i) return "M0 " + y;
      const [prev, height] = coords[i - 1];
      const mid = (prev + x) / 2;
      return `C${mid} ${height} ${mid} ${y} ${x} ${y}`;
    })
    .join(" ");
  return `<div class="plot">
   ${Array.from({ length: 5 }, (_, i) => `<div class="line" style="top:${i * 25}%"><span>${((4 - i) * step) / 100} €</span></div>`).join("")}
   <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
     <defs><linearGradient id="salesFill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ff7629" stop-opacity=".32"/><stop offset="1" stop-color="#ff8b3a" stop-opacity=".025"/></linearGradient></defs>
     <path d="${path} L100 100H0Z" fill="url(#salesFill)"/>
     <path d="${path}" fill="none" stroke="#eb5a10" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round"/>
   </svg>
   ${coords
     .map(([x, y], i) => {
       const short = new Date(dates[i] + "T12:00Z").toLocaleDateString(
         panelLocale(),
         { day: "numeric", month: "short" },
       );
       const label = date(dates[i]) + " · " + euro(points[i]);
       return (
         `<div class="point ${x < 18 ? "first" : x > 82 ? "last" : ""}" tabindex="0" role="img" aria-label="${label}" style="left:${x}%;top:${y}%;width:${Math.min(11, 95 / points.length)}%"><span>${label}</span></div>` +
         (i % (dates.length === 7 ? 1 : dates.length === 14 ? 2 : 5) === 0 ||
         (i === dates.length - 1 && dates.length !== 14)
           ? `<span class="xLabel" style="left:${x}%">${short.replace(".", "")}</span>`
           : "")
       );
     })
     .join("")}
 </div>`;
}
function productPic(i) {
  if (i >= 4) return `<img class="foodPic" alt="" src="${images[i - 4]}">`;
  return `<span class="foodPic" aria-hidden="true" data-base="${i}"></span>`;
}
function topSales(sales) {
  const ranked = directory.business.products
    .map((_, i) => ({ i, units: sales.reduce((n, s) => n + s.units[i], 0) }))
    .filter((p) => p.units > 0)
    .sort((a, b) => b.units - a.units)
    .slice(0, 4);
  return (
    ranked
      .map(
        ({ i, units }) => `<div class="topProduct">${productPic(i)}
  <div><b>${productName(i)}</b><div class="productBar"><i style="width:${(100 * units) / ranked[0].units}%"></i></div></div><strong>${units} <small>ud.</small></strong></div>`,
      )
      .join("") ||
    `<p>${t("Aún no hay entregas en este periodo.|Encara no hi ha lliuraments en aquest període.")}</p>`
  );
}
async function openAgenda(date, filter = "open", id) {
  day = date;
  panelFilter = filter;
  activeView = "queue";
  await visitPanel("queue");
  const order = id && $("#order-" + id);
  if (order) {
    order.focus({ preventScroll: true });
    order.scrollIntoView({ block: "center" });
  }
}
function inventoryRows(b, orders) {
  const pending = b.products.map(() => 0);
  for (const o of orders)
    if (!o.state) unitsOf(o).forEach((q, i) => (pending[i] += q));
  return b.products
    .map((p, i) => ({
      ...p,
      i,
      pending: pending[i],
      low: p.stock - pending[i] <= p.min,
    }))
    .sort((a, b) => b.low - a.low);
}
function overview() {
  const { clients, orders, business } = directory;
  const dates = periodDays(overviewPeriod);
  const sales = balances(business, orders).filter(
    (s) => s.day >= dates[0] && s.day <= dates.at(-1),
  );
  const revenue = sales.reduce((n, s) => n + s.revenue, 0);
  const availableDays = days(true);
  const open = orders
    .filter((o) => !o.state && availableDays.includes(o.day))
    .sort((a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time));
  const upcoming = open.filter((o) => o.day >= dates.at(-1));
  const pending = open.filter((o) => !o.stage || o.stage === "pending");
  const stock = inventoryRows(business, orders).filter((p) => p.low);
  const due = clients.filter(dueNow);
  const stats = [
    [
      "finance",
      "Ventas|Vendes",
      euro(revenue),
      sales.length + " " + ticketLabel(sales.length),
      "period=overviewPeriod;visitPanel('finance')",
    ],
    [
      "queue",
      "Reservas abiertas|Reserves obertes",
      open.length,
      pending.length + " " + t("por confirmar|per confirmar"),
      "openAgenda('" + (open[0]?.day || days()[0]) + "')",
    ],
    [
      "clients",
      "Clientes|Clients",
      clients.length,
      due.length + " " + t("por contactar|per contactar"),
      "visitPanel('clients')",
    ],
    [
      "ticket",
      "Ticket medio|Tiquet mitjà",
      sales.length ? euro(revenue / sales.length) : "—",
      t("Últimos |Últims ") + overviewPeriod + t(" días| dies"),
      "period=overviewPeriod;visitPanel('analysis')",
    ],
  ];
  const attention = [
    [
      "queue",
      "Por confirmar|Per confirmar",
      pending.length,
      "openAgenda('" + (pending[0]?.day || days()[0]) + "','pending')",
    ],
    [
      "stock",
      "Reponer stock|Reposar estoc",
      stock.length,
      "visitPanel('stock')",
    ],
    ["clients", "Seguimientos|Seguiments", due.length, "dueClients()"],
  ];
  drawPanel(
    "overview",
    `
   <div class="kpis">${stats.map(([icon, name, value, hint, fn]) => `<button onclick="${fn}"><span class="kpiIcon tone-${icon}">${glyph(icon, 21)}</span><span>${t(name)}</span><b>${value}</b><small>${hint}</small></button>`).join("")}</div>
   <div class="overviewGrid">
   <div class="panelCard"><div class="between"><h2>${t("Evolución de ventas|Evolució de vendes")}</h2><select aria-label="${t("Periodo de ventas|Període de vendes")}" onchange="overviewPeriod=+this.value;overview()">${[7, 14, 30].map((n) => `<option value="${n}" ${n === overviewPeriod ? "selected" : ""}>${t("Últimos |Últims ")}${n}${t(" días| dies")}</option>`).join("")}</select></div>
   ${graph(sales, dates)}</div>
   <div class="panelCard"><div class="between"><h2>${t("Más vendidos|Més venuts")}</h2><button class="jump" aria-label="${t("Ver análisis|Veure anàlisi")}" onclick="period=overviewPeriod;visitPanel('analysis')">${glyph("next")}</button></div><div class="topList">${topSales(sales)}</div></div>
   <div class="panelCard"><div class="between"><h2>${t("Próximas reservas|Properes reserves")}</h2><button class="jump" onclick="openAgenda('${upcoming[0]?.day || days()[0]}')">${t("Ver todas|Veure-les totes")}${glyph("next", 16)}</button></div>
   <div class="upcoming">${
     upcoming
       .slice(0, 5)
       .map(
         (o) =>
           `<button onclick="openAgenda('${o.day}','open','${o.id}')"><span><b>${o.time}</b><small>${date(o.day)}</small></span><span><b>${esc(o.name)}</b><small>${o.basket ? o.basket.map((line) => line[3] + " × " + productName(line[0])).join(" · ") : summary(o)}</small></span><span class="badge" data-state="${o.stage}">${o.stage === "pending" ? t("Pendiente|Pendent") : state(o)}</span>${glyph("arrow", 16)}</button>`,
       )
       .join("") ||
     `<p>${t("No hay próximas reservas.|No hi ha reserves properes.")}</p>`
   }</div></div>
   <div class="panelCard attention"><h2>${t("Tareas pendientes|Tasques pendents")}</h2>
   ${attention.map(([icon, label, total, fn]) => `<button onclick="${fn}"><i class="kpiIcon tone-${icon}">${glyph(icon)}</i>${t(label)}<b>${total}</b>${glyph("arrow", 16)}</button>`).join("")}
   </div></div>
  `,
  );
}
async function dueClients() {
  await visitPanel("clients");
  if ($("#follow")) {
    $("#follow").checked = true;
    listClients();
  }
}
let cancelCheck = () => {};
function confirmPanel(message) {
  cancelCheck();
  return new Promise((resolve) => {
    const focus = document.activeElement || staffRoot;
    const block =
      focus.closest(".orderCard,.bizCard,form,.links") || $("#staffBody");
    const prompt = document.createElement("div");
    prompt.id = "checkAction";
    prompt.setAttribute("role", "group");
    prompt.setAttribute("aria-label", message);
    prompt.innerHTML = `<span>${esc(message)}</span><button type="button" class="outline">${t("Volver|Torna")}</button><button type="button" class="cta">${t("Confirmar|Confirma")}</button>`;
    function end(answer) {
      prompt.remove();
      cancelCheck = () => {};
      if (focus.isConnected) focus.focus({ preventScroll: true });
      resolve(answer);
    }
    cancelCheck = () => end(false);
    prompt.querySelector(".outline").onclick = cancelCheck;
    prompt.querySelector(".cta").onclick = () => end(true);
    block.append(prompt);
    prompt.querySelector(".outline").focus();
  });
}
if (offline) $("#staffLink").href = "#panel";
$("#staffLink").addEventListener("click", (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  writeRoute(panelURL("overview"), false);
  renderRoute();
});
window.addEventListener("popstate", renderRoute);
if (window.crmDemo && !mem.clients && !mem.orders.length) {
  window.crmDemo((a) => apply(mem, a, true), days(true), mem);
}
if (staffRoute()) renderRoute();
