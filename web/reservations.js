let lastPanel = "",
  lastTickets = "",
  checking = false;
if (!offline)
  setInterval(async () => {
    if (
      document.hidden ||
      checking ||
      $("#checkAction") ||
      !(managing()
        ? session && activeView === "queue"
        : box.open && box.dataset.watch === "tickets") ||
      document.activeElement?.tagName === "SELECT"
    )
      return;
    checking = true;
    try {
      if (managing()) await admin(true);
      else await mine(true);
    } catch (e) {
      if (managing() || box.open) fail(e);
    } finally {
      checking = false;
    }
  }, 10000);
let panelTab = "queue",
  panelFilter = "open",
  panelRevision,
  panelVersion = 0;
function slotPicker(free) {
  if (!free[hours.indexOf(time)])
    time = hours[free.findIndex((n) => n > 0)] || "";
  return `<fieldset class="times"><legend>${t("Hora · plazas libres|Hora · places lliures")}</legend>${hours.map((h, i) => `<label><input type="radio" name="slot" required value="${h}" ${time === h ? "checked" : ""} ${!free[i] ? "disabled" : ""} onchange="time=this.value"><span>${h}<small>${free[i] || t("Completo|Complet")}</small></span></label>`).join("")}</fieldset>`;
}
function remember(key) {
  if (!keys.includes(key)) keys.unshift(key);
  try {
    (offline ? localStorage : sessionStorage)["utoppingCafeKeys1" + offline] =
      JSON.stringify(keys);
  } catch {}
}
async function withdraw(k, id) {
  if (
    !confirm(
      t(
        "¿Cancelar esta reserva y liberar el cupo?|Vols cancel·lar aquesta reserva i alliberar la plaça?",
      ),
    )
  )
    return;
  await api("withdraw", { id, key: keys[k] });
  await mine();
}
async function moveBooking(k, id, target) {
  const key = keys[k];
  const { order } = await api("mine", { key });
  if (!order) throw Error("invalid");
  target = target || order.day;
  const { free, left, closed } = await api("public", { day: target });
  if (target === order.day && !closed) free[hours.indexOf(order.time)]++;
  const stock = target === order.day || order.q.every((v, i) => v <= left[i]);
  const allowed = !closed && stock && free.some(Boolean);
  if (target === order.day) time = order.time;
  show(
    "Cambiar reserva|Canviar reserva",
    `<div class="ticket">${ticket(order)}</div>
 <label>${t("Nueva fecha|Nova data")}<select id="newDate" onchange="moveBooking(${k},'${id}',this.value)">${days()
   .map(
     (d) =>
       `<option value="${d}" ${target === d ? "selected" : ""}>${date(d)}</option>`,
   )
   .join("")}</select></label>
 ${allowed ? `<form onsubmit="reschedule(event,${k},'${id}')">${slotPicker(free)}<p>${t("El equipo volverá a revisar la reserva.|L’equip tornarà a revisar la reserva.")}</p><button class="cta">${t("Guardar cambio|Desa el canvi")}</button></form>` : `<p>${t("Sin disponibilidad. Prueba otro día.|Sense disponibilitat. Prova un altre dia.")}</p>`}
 <button class="more" onclick="mine()">← ${t("Volver|Torna")}</button>`,
  );
}
async function reschedule(e, k, id) {
  e.preventDefault();
  await api("move", { day: $("#newDate").value, key: keys[k], time, id });
  await mine();
}
async function privateLink(k) {
  const url = location.origin + location.pathname + "#ticket=" + keys[k];
  const msg = t(
    "Enlace privado. Quien lo tenga puede gestionar esta reserva.|Enllaç privat. Qui el tingui pot gestionar aquesta reserva.",
  );
  try {
    await navigator.clipboard.writeText(url);
    $("#error").textContent = t("Copiado. |Copiat. ") + msg;
  } catch {
    prompt(msg, url);
  }
}
function actions(o) {
  const k = keys.indexOf(o.key);
  const edit = !o.state && o.stage !== "ready" && days().includes(o.day);
  return `<div class="links">${edit ? `<button onclick="moveBooking(${k},'${o.id}')">${t("Cambiar fecha u hora|Canvia la data o l’hora")}</button><button onclick="withdraw(${k},'${o.id}')">${t("Cancelar|Cancel·la")}</button>` : ""}
 ${!offline ? `<button onclick="privateLink(${k})">${t("Copiar enlace privado|Copia l’enllaç privat")}</button>` : ""}</div>`;
}
function panelCard(o) {
  const next =
    o.stage === "ready" ? "done" : o.stage === "accepted" ? "ready" : "accept";
  const label = {
    accept: "Confirmar",
    ready: "Marcar lista|Marca com a preparada",
    done: "Entregar|Lliura",
  };
  return `<div class="orderCard" id="order-${o.id}" tabindex="-1"><div class="row"><strong>${o.time}</strong><span class="badge" data-state="${o.state || o.stage || "pending"}">${state(o)}</span></div>
 <p><b>${esc(o.name)}</b> · #${o.id}</p><p>${summary(o)}</p>
 ${
   o.state === 0
     ? `<div class="links"><button class="cta" onclick="action('${next}','${o.id}')">${t(label[next])}</button>
 <button onclick="action('cancel','${o.id}')">${t("Cancelar|Cancel·la")}</button></div>`
     : ""
 }
 ${o.review && staffRole !== "bar" ? `<p>${"★".repeat(o.review.stars)} ${esc(o.review.text)}</p><button class="outline" onclick="action('${o.review.show ? "hide" : "publish"}','${o.id}')">${o.review.show ? t("Ocultar|Amaga") : t("Publicar")}</button>` : ""}</div>`;
}
async function admin(refresh = false) {
  if (!days(true).includes(day)) day = days()[0];
  const version = ++panelVersion;
  const data = await api("admin");
  if (version !== panelVersion || !managing()) return;
  if (
    refresh &&
    ($("#checkAction") ||
      activeView !== "queue" ||
      lastPanel === JSON.stringify(data))
  )
    return;
  const offset = refresh ? scrollY : 0;
  lastPanel = JSON.stringify(data);
  const { orders, quota, used, slots, slotUsed, closed, revision, pending } =
    data;
  panelRevision = revision;
  const open = orders.filter((o) => !o.state);
  const counts =
    pending ||
    mem.orders.reduce((s, o) => {
      if (!o.state) s[o.day] = (s[o.day] || 0) + 1;
      return s;
    }, {});
  const controls = `<div class="boardTop"><label>${t("Agenda · pedidos abiertos|Agenda · comandes obertes")}<select id="date" onchange="day=this.value;admin()">${days(
    true,
  )
    .map(
      (d) =>
        `<option value="${d}" ${d === day ? "selected" : ""}>${date(d)}${counts[d] ? " · " + counts[d] : ""}</option>`,
    )
    .join("")}</select></label>
</div>
 <div class="stats">${[
   [open.length, "Abiertas|Obertes"],
   [used.reduce((a, b) => a + b, 0), "Frutas|Fruites"],
   [orders.filter((o) => o.state === 1).length, "Entregadas|Lliurades"],
 ]
   .map(([n, s]) => `<div><b>${n}</b>${t(s)}</div>`)
   .join("")}</div>
 ${closed ? `<p>${t("Día cerrado para nuevas reservas|Dia tancat per a noves reserves")}</p>` : ""}
`;
  let body = "";
  if (panelTab === "limits") {
    const fields = (limits, usage, names, prefix) =>
      limits
        .map(
          (v, i) =>
            `<label>${names[i]} <small>(${usage[i]}/${v})</small><input type="number" min="${usage[i]}" max="99" required id="${prefix}${i}" value="${v}"></label>`,
        )
        .join("");
    body = `<form onsubmit="event.preventDefault();limit()">
 <label class="closeDay"><input type="checkbox" id="closed" ${closed ? "checked" : ""}>${t("Cerrar el día a nuevas reservas|Tanca el dia a noves reserves")}</label>
 <p>${t("Unidades por fruta · ocupadas / total|Unitats per fruita · ocupades / total")}</p><div class="quotas">${fields(
   quota,
   used,
   images.map((_, i) => fruit(i)),
   "c",
 )}</div>
 <p>${t("Pedidos por hora · ocupados / total|Comandes per hora · ocupades / total")}</p><div class="quotas">${fields(slots, slotUsed, hours, "h")}</div>
 <button class="cta">${t("Guardar cupos|Desa els límits")}</button></form>`;
  } else {
    const list =
      panelFilter === "open"
        ? open
        : panelFilter === "pending"
          ? open.filter((o) => !o.stage || o.stage === "pending")
          : panelFilter === "review"
            ? orders.filter((o) => o.review)
            : orders;
    body = `<div class="links">${[
      ["open", "Abiertas|Obertes"],
      ["pending", "Por confirmar|Per confirmar"],
      ["all", "Todas|Totes"],
      ["review", "Reseñas|Ressenyes"],
    ]
      .map(
        ([id, label]) =>
          `<button aria-pressed="${id === panelFilter}" onclick="panelFilter='${id}';admin()">${t(label)}</button>`,
      )
      .join("")}</div>
 <div class="orders">${list.map(panelCard).join("") || `<p>${t("No hay reservas en esta vista.|No hi ha reserves en aquesta vista.")}</p>`}</div>`;
  }
  drawPanel(panelTab, controls + body, refresh);
  if (refresh) window.scrollTo({ top: offset, behavior: "instant" });
}
async function limit() {
  const values = (arr, prefix) => arr.map((_, i) => +$("#" + prefix + i).value);
  await api("limit", {
    cap: values(images, "c"),
    slots: values(hours, "h"),
    closed: $("#closed").checked,
    revision: panelRevision,
  });
  await admin();
  $("#staffMessage").textContent = t("Cupos guardados.|Límits desats.");
}
async function action(op, id) {
  if (
    ["done", "cancel"].includes(op) &&
    !(await confirmPanel(
      op === "done"
        ? t(
            "¿Marcar el pedido como entregado?|Vols marcar la comanda com a lliurada?",
          )
        : t(
            "¿Cancelar la reserva y liberar el cupo?|Vols cancel·lar la reserva i alliberar la plaça?",
          ),
    ))
  )
    return;
  await api(op, { id });
  await admin();
}
box.addEventListener("close", () => box.removeAttribute("data-watch"));
if (!offline && /^#ticket=\w{32}$/.test(location.hash)) {
  const token = location.hash.slice(8);
  history.replaceState(null, "", location.pathname);
  api("mine", { key: token }).then(({ order }) => {
    if (order) {
      remember(token);
      mine();
    } else show("Reserva", t("Enlace no válido.|Enllaç no vàlid."));
  });
}
