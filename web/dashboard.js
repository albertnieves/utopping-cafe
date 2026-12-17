let staffRole = "owner",
  activeView = "clients",
  period = 30;
const euro = (n) =>
  (n / 100).toLocaleString(ca ? "ca-ES" : "es-ES", {
    style: "currency",
    currency: "EUR",
  });
const productName = (i) => (i < 4 ? t(choices[0][i]) : fruit(i - 4));
function businessNav() {
  const tabs = {
    clients: "Clientes|Clients",
    finance: "Finanzas|Finances",
    analysis: "Análisis|Anàlisi",
    stock: "Inventario|Inventari",
    club: "Club",
    marketing: "WhatsApp",
    ...(staffRole === "owner" ? { team: "Equipo|Equip" } : {}),
  };
  return `<div class="bizNav">${Object.entries(tabs)
    .map(
      ([v, label]) =>
        `<button aria-pressed="${v === activeView}" onclick="openCRM(null,'${v}')">${t(label)}</button>`,
    )
    .join("")}</div>`;
}
function clubCard(c) {
  const count = points(directory.business, c, directory.orders).length;
  return `<div class="bizCard"><strong>${esc(c.name)} · ${count} ${t("puntos|punts")}</strong><progress value="${Math.min(count, 3)}" max="3"></progress>${count >= 3 ? `<button class="outline" onclick="redeem('${c.id}',${c.revision})">${t("Canjear un café · 3 puntos|Bescanvia un cafè · 3 punts")}</button>` : ""}</div>`;
}
async function redeem(id, revision) {
  if (
    confirm(
      t(
        "¿Entregar un café y gastar 3 puntos?|Vols lliurar un cafè i gastar 3 punts?",
      ),
    )
  ) {
    await api("redeem", { id, revision, version: directory.business.version });
    await openCRM(activeView === "clients" ? id : null, activeView);
  }
}
function metric(label, value) {
  return `<div><small>${t(label)}</small><b>${value}</b></div>`;
}
function rank(rows) {
  return rows.length
    ? rows
        .map(
          ([name, value]) =>
            `<div class="bizRank"><span>${esc(name)}</span><b>${value}</b><progress value="${value}" max="${rows[0][1]}"></progress></div>`,
        )
        .join("")
    : `<p>${t("Sin entregas|Sense lliuraments")}</p>`;
}
async function dashboard(view) {
  const { business: b, orders, clients } = directory;
  const now = days(true)[14];
  const from = new Date(Date.parse(now) - (period - 1) * 86400000)
    .toISOString()
    .slice(0, 10);
  const within = (s) => !period || (s.day >= from && s.day <= now);
  const sales = balances(b, orders).filter(within);
  const expenses = b.expenses.filter(within);
  const sum = (arr, key) => arr.reduce((s, o) => s + o[key], 0);
  const revenue = sum(sales, "revenue"),
    cost = sum(sales, "cost"),
    fees = sum(expenses, "value");
  let html = "";
  if (["finance", "analysis"].includes(view)) {
    html = `<label>${t("Periodo|Període")}<select onchange="period=+this.value;dashboard(activeView)">${[1, 7, 30, 0].map((n, i) => `<option value="${n}" ${n === period ? "selected" : ""}>${t(["Hoy|Avui", "7 días|7 dies", "30 días|30 dies", "Histórico|Històric"][i])}</option>`).join("")}</select></label>`;
    if (view === "finance") {
      html += `<div class="bizMoney">${metric("Ventas|Vendes", euro(revenue))}${metric("Coste directo|Cost directe", euro(cost))}${metric("Gastos|Despeses", euro(fees))}${metric("Resultado estimado|Resultat estimat", euro(revenue - cost - fees))}</div>
 <p>${sales.length} tickets · ${t("Media|Mitjana")} ${euro(sales.length ? revenue / sales.length : 0)} · ${t("Margen bruto|Marge brut")} ${revenue ? (((revenue - cost) * 100) / revenue).toFixed(1).replace(".", ",") + " %" : "—"}</p>
 <small>${t("Entregas valoradas con tarifas internas de prueba. Sin impuestos ni verificación de cobro.|Lliuraments valorats amb tarifes internes de prova. Sense impostos ni verificació de cobrament.")} ${sales.some((s) => s.legacy) ? t("Histórico anterior estimado a precios actuales.|Històric anterior estimat a preus actuals.") : ""}</small>
 <form class="bizCard" onsubmit="submitBiz(event,'expense')"><label>${t("Gasto de hoy|Despesa d’avui")}<input name="label" required maxlength="60"></label><label>€<input type="number" step=".01" min=".01" required name="value"></label><button class="cta">${t("Registrar gasto|Registra la despesa")}</button></form>
 ${expenses.map((e) => `<p>${e.day} · ${esc(e.label)} · ${euro(e.value)}</p>`).join("")}`;
    } else {
      if (directory.metrics) {
        const total = (key) =>
          directory.metrics
            .filter((m) => m.event === key && within(m))
            .reduce((n, m) => n + m.n, 0);
        html += `<h3>${t("Web · solo con permiso|Web · només amb permís")}</h3><div class="stats">${metric("Visitas|Visites", total("visit"))}${metric("Abrir reserva|Obrir reserva", total("reserve"))}${metric("Confirmaciones|Confirmacions", total("confirmed"))}</div>`;
      }
      const sorted = (rows) =>
        rows.filter((r) => r[1]).sort((a, b) => b[1] - a[1]);
      const products = sorted(
        b.products.map((_, i) => [
          productName(i),
          sales.reduce((s, o) => s + o.units[i], 0),
        ]),
      );
      const visitors = sorted(
        clients.map((c) => [
          c.name,
          sales.filter((o) => c.tickets.includes(o.id)).length,
        ]),
      );
      html += `<h3>${t("Unidades vendidas|Unitats venudes")}</h3>${rank(products)}<h3>${t("Clientes recurrentes|Clients recurrents")} · ${visitors.filter((r) => r[1] >= 2).length}</h3><small>${t("Tickets entregados por ficha · recurrente desde 2|Tiquets lliurats per fitxa · recurrent a partir de 2")}</small>${rank(visitors)}`;
    }
  }
  if (view === "stock") {
    const inventory = b.products
      .map((p, i) => {
        const pending = orders
          .filter((o) => o.state === 0)
          .reduce((s, o) => s + unitsOf(o)[i], 0);
        return { ...p, i, pending, low: p.stock - pending <= p.min };
      })
      .sort((a, b) => b.low - a.low);
    html =
      `<h3>${t("Alertas de reposición|Alertes de reposició")} · ${inventory.filter((p) => p.low).length}</h3><small>${t("Disponible = existencias menos pedidos abiertos. Los cupos diarios se ajustan aparte.|Disponible = existències menys comandes obertes. Els límits diaris s’ajusten a part.")}</small>` +
      inventory
        .map(
          (p) =>
            `<details class="bizCard"><summary><b>${productName(p.i)}</b> · ${p.stock - p.pending} ${t("disponibles")}${p.low ? ` <em>${t("Reponer|Reposa")}</em>` : ""}</summary><p>${p.pending} ${t("reservadas|reservades")}</p><form onsubmit="submitBiz(event,'product',${p.i})">${["stock", "min", "price", "cost"].map((key, i) => `<label>${t(["Existencias|Existències", "Mínimo|Mínim", "Precio interno €|Preu intern €", "Coste €|Cost €"][i])}<input type="number" name="${key}" required step="${i >= 2 ? ".01" : 1}" min="0" value="${p[key] / (i >= 2 ? 100 : 1)}"></label>`).join("")}<button class="cta">${t("Guardar|Desa")}</button></form></details>`,
        )
        .join("");
  }
  if (view === "club")
    html = `<h3>Club UTOPPING</h3><p>${t("1 entrega vinculada = 1 punto. 3 puntos = 1 café.|1 lliurament vinculat = 1 punt. 3 punts = 1 cafè.")}</p>${clients.map(clubCard).join("")}<small>${t("Cafés canjeados|Cafès bescanviats")} · ${b.rewards.length}</small>`;
  if (view === "marketing")
    html = `<h3>WhatsApp</h3><p>${t("Solo contactos autorizados. Revisa cada borrador y envía manualmente.|Només contactes autoritzats. Revisa cada esborrany i envia manualment.")}</p>
 <form onsubmit="submitBiz(event,'campaign')"><label>${t("Mensaje|Missatge")} · {nombre}<textarea name="message" maxlength="500" required></textarea></label><select name="segment"><option value="all">${t("Todos con permiso|Tots amb permís")}</option><option value="repeat">${t("Recurrentes con permiso|Recurrents amb permís")}</option></select><button class="cta">${t("Crear campaña|Crea campanya")}</button></form>${b.campaigns
   .map((m, i) => {
     const recipients = clients.filter((c) => eligible(c, m, orders));
     return `<article class="bizCard"><b>${m.day} · ${recipients.length} ${t("destinatarios|destinataris")}</b><p>${esc(m.message)}</p>${recipients.map((c) => `<button class="outline" onclick="draftWA(${i},'${c.id}',${c.revision})">${esc(c.name)} ↗</button>`).join("")}</article>`;
   })
   .join("")}`;
  if (view === "team") {
    if (offline)
      html = `<p>${t("Las cuentas individuales requieren el servidor. Inicia npm start y entra con el PIN del titular.|Els comptes individuals requereixen el servidor. Inicia npm start i entra amb el PIN del titular.")}</p>`;
    else {
      const { employees } = await api("employees");
      if (!box.open || view !== activeView || !session) return;
      html = `<h3>${t("Equipo|Equip")}</h3><p>${t("Barra gestiona pedidos. Responsable accede además al CRM y los cupos. Solo el titular administra cuentas.|Barra gestiona comandes. Responsable també accedeix al CRM i als límits. Només el titular administra comptes.")}</p>${employees.map((e) => `<div class="bizCard">${esc(e.username)} · ${e.role === "bar" ? "Barra" : "Responsable"} <button class="outline" onclick="removeStaff('${e.username}')">${t("Revocar|Revoca")}</button></div>`).join("")}
 <form onsubmit="submitBiz(event,'saveEmployee')"><label>${t("Usuario|Usuari")}<input name="username" required pattern="[a-zA-Z0-9_][a-zA-Z0-9_.\\-]{2,30}"></label><label>${t("Contraseña · mínimo 10 caracteres|Contrasenya · mínim 10 caràcters")}<input name="password" type="password" autocomplete="new-password" minlength="10" required></label><select name="role"><option value="bar">Barra</option><option value="manager">Responsable</option></select><button class="cta">${t("Crear o reemplazar cuenta|Crea o substitueix el compte")}</button></form>`;
    }
  }
  crmPage(html);
}
async function submitBiz(e, op, index) {
  e.preventDefault();
  const fields = Object.fromEntries(new FormData(e.target));
  for (const k of ["price", "cost", "value"])
    if (k in fields) fields[k] = Math.round(Number(fields[k]) * 100);
  for (const k of ["stock", "min"])
    if (k in fields) fields[k] = Number(fields[k]);
  if (
    op === "saveEmployee" &&
    !confirm(
      t(
        "¿Guardar acceso y reemplazar si ya existe?|Vols desar l’accés i substituir-lo si ja existeix?",
      ),
    )
  )
    return;
  await api(op, { ...fields, index, version: directory.business.version });
  await openCRM(null, activeView);
}
async function removeStaff(username) {
  if (!confirm(t("¿Revocar acceso?|Vols revocar l’accés?"))) return;
  await api("removeEmployee", { username });
  await openCRM(null, "team");
}
async function draftWA(index, id, revision) {
  const { url } = await api("draft", {
    index,
    id,
    revision,
    version: directory.business.version,
  });
  window.open(url, "_blank", "noopener,noreferrer");
}
