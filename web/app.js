const $ = (s) => document.querySelector(s),
  box = $("dialog"),
  offline = location.protocol === "file:" || window.single,
  images = [
    "mango.webp",
    "fruit0.webp",
    "fruit1.webp",
    "lemon.webp",
    "fruit2.webp",
    "fruit3.webp",
  ];
const storeKey = window.crmDemo ? "utoppingCRMPreview2" : "utoppingCafeDB1";
let ca = false,
  day = days()[0],
  session = "",
  mem = { cap: {}, orders: [] },
  keys = [],
  carousel,
  quantity = images.map(() => 0),
  requestKey = "",
  nickname = "",
  time = hours[0];
try {
  if (offline) mem = JSON.parse(localStorage[storeKey]) || mem;
  else if (localStorage.utoppingCafeKeys1false) {
    const previous = JSON.parse(localStorage.utoppingCafeKeys1false);
    const active = JSON.parse(sessionStorage.utoppingCafeKeys1false || "[]");
    sessionStorage.utoppingCafeKeys1false = JSON.stringify(
      [...new Set([...active, ...previous])].filter(
        (k) => typeof k === "string" && /^\w{32}$/.test(k),
      ),
    );
    localStorage.removeItem("utoppingCafeKeys1false");
  }
  keys =
    JSON.parse(
      (offline ? localStorage : sessionStorage)["utoppingCafeKeys1" + offline],
    ) || [];
} catch {}
const t = (s) => s.split("|")[+ca] ?? s,
  fruit = (i) =>
    t(
      [
        "Mango",
        "Pistacho|Festuc",
        "Frambuesa|Gerd",
        "Limón|Llimona",
        "Maracuyá|Maracujà",
        "Cacahuete|Cacauet",
      ][i],
    ),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const date = (d) =>
  new Date(d + "T12:00Z").toLocaleDateString(ca ? "ca-ES" : "es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
const summary = (o) =>
  o.basket
    ? receipt(o)
    : o.q
        .map((v, i) => (v ? v + " × " + fruit(i) : ""))
        .filter(Boolean)
        .join(" · ");
const state = (o) =>
  t(
    [
      o.stage === "ready"
        ? "Preparada|Preparada"
        : o.stage === "accepted"
          ? "Confirmada"
          : "Pendiente de confirmación|Pendent de confirmació",
      o.mode === "delivery" ? "Entregado|Lliurat" : "Recogida|Recollida",
      "Cancelada|Cancel·lada",
    ][o.state],
  );
const selectDay = (fn) =>
  `<label>${t("Día de recogida|Dia de recollida")}<select id="date" onchange="day=this.value;${fn}">${days(
    fn === "admin()",
  )
    .map(
      (d) =>
        `<option value="${d}" ${d === day ? "selected" : ""}>${date(d)}</option>`,
    )
    .join("")}</select></label>`;
function fail(e) {
  if (managing() && e.message === "auth" && session) expirePanel();
  const target = managing() ? $("#staffError") : $("#error");
  if (!target) return;
  target.textContent = t(
    {
      stale:
        "El panel ha cambiado. Actualiza antes de continuar.|El tauler ha canviat. Actualitza abans de continuar.",
      locked:
        "Ya no se puede modificar. Contacta con la cafetería.|Ja no es pot modificar. Contacta amb la cafeteria.",
      full: "Franja completa. Elige otra fecha u hora.|Franja completa. Tria una altra data o hora.",
      rate: "Demasiados intentos. Espera un minuto.|Massa intents. Espera un minut.",
      date: "Fecha no disponible. Elige otro día.|Data no disponible. Tria un altre dia.",
      stock:
        "Cupo insuficiente. Vuelve a elegir las unidades.|No hi ha prou unitats. Torna a triar.",
      limit:
        "El cupo debe cubrir las unidades reservadas y recogidas.|Cal cobrir les unitats reservades i recollides.",
      auth: "Acceso incorrecto o caducado.|Accés incorrecte o caducat.",
      forbidden: "Sin permiso.|Sense permís.",
      invalid:
        "Revisa los datos o actualiza el panel.|Revisa les dades o actualitza el tauler.",
    }[e.message] ||
      "No se pudo completar. Vuelve a intentarlo.|No s’ha pogut completar. Torna-ho a provar.",
  );
  if (managing()) target.scrollIntoView({ block: "nearest" });
}
window.addEventListener("unhandledrejection", (e) => {
  if (!managing() && !box.open) show("Utopping", "");
  fail(e.reason);
});
async function api(op, args = {}) {
  const a = { op, day, ...args };
  if (["book", "review"].includes(op)) a.website = $(".trap")?.value || "";
  if (["mine", "public", "review"].includes(op) && !days().includes(day))
    a.day = days()[0];
  if (offline) {
    const data = apply(mem, a, true);
    try {
      localStorage[storeKey] = JSON.stringify(mem);
    } catch {}
    return data;
  }

  const r = await fetch("/api", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials:
      session || op === "login" || op === "session" ? "same-origin" : "omit",
    body: JSON.stringify(a),
  });
  const data = await r.json();
  if (data.error) throw Error(data.error);
  return data;
}
function show(title, s) {
  box.removeAttribute("data-watch");
  $("#title").textContent = t(title);
  $("#content").innerHTML = s;
  $("#error").textContent = "";
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
function menu(i) {
  const products = [
    [
      "Croissants",
      "Prueba el de pistacho, con crema por dentro y un toque crujiente por encima.|Tasta el de festuc, amb crema per dins i un toc cruixent per sobre.",
    ],
    [
      "Fresas|Maduixes",
      "Fresas frescas en vaso, listas para ponerles tu topping favorito.|Maduixes fresques en got, a punt per posar-hi el teu topping preferit.",
    ],
    [
      "Cheesecake",
      "Tarta de queso cremosa para compartir con el café.|Pastís de formatge cremós per compartir amb el cafè.",
    ],
  ];
  $("#menu").innerHTML = products
    .map(
      ([s], j) =>
        `<button aria-pressed="${i === j}" onclick="menu(${j})">${t(s)}</button>`,
    )
    .join("");
  $("#desc").textContent = t(products[i][1]);
  $("#custom").dataset.base = [0, 2, 3][i];
  $("#menuPhoto").dataset.item = i;
  $("#menuPhoto").setAttribute("aria-label", t(products[i][0]));
}
function language(toggle = true) {
  if (toggle) ca = !ca;
  document.documentElement.lang = ca ? "ca" : "es";
  document.title = ca
    ? "Utopping · Viladecans | Cafè Mieludo i fruites gelades"
    : "Utopping · Viladecans | Café Mieludo y frutas heladas";
  document
    .querySelectorAll('a[href^="/"][onclick^="legalLink"]')
    .forEach(
      (a) =>
        (a.href =
          (ca ? "/ca/" : "/") + a.getAttribute("href").split("/").pop()),
    );
  $(".art > img").alt = t(
    "Café Mieludo en una taza naranja de Utopping|Cafè Mieludo en una tassa taronja d’Utopping",
  );
  $("#lang").innerHTML = ca ? "ES / <b>CA</b>" : "<b>ES</b> / CA";
  document
    .querySelectorAll("[data-t]")
    .forEach((e) => (e.textContent = t(e.dataset.t)));
  $("#cards").innerHTML = images
    .map(
      (src, i) =>
        `<article><button onclick="book(${i})"><img src="${src}" style="object-position:${i ? "center" : "85% center"}" loading="lazy" decoding="async" alt="${t("Fruta helada de|Fruita gelada de")} ${fruit(i)}"></button><div class="row"><h3>${fruit(i)}</h3><button class="outline" style="width:auto" onclick="book(${i})">${t("Reservar|Reserva")} ↗</button></div></article>`,
    )
    .join("");
  if (carousel) carousel.reInit();
  else
    carousel = EmblaCarousel($(".viewport"), { align: "start", loop: false });
  menu(0);
  mix();
  opinions();
}
async function opinions() {
  const { reviews } = await api("public");
  $("#quotes").innerHTML =
    reviews
      .map(
        (r) =>
          `<div class="ticket"><b>${"★".repeat(r.stars)}</b><p>${esc(r.text)}</p><small>${t("Recogida de demostración|Recollida de demostració")}</small></div>`,
      )
      .join("") ||
    `<h3>${t("¿Ya has venido?|Ja has vingut?")}</h3><p>${t("Tu opinión cuenta. Después de recoger tu reserva, abre tu ticket para dejar una reseña.|La teva opinió compta. Després de recollir la reserva, obre el tiquet per deixar una ressenya.")}</p>`;
  $("#quotes").innerHTML +=
    `<button class="outline" onclick="mine()">${t("Mis reservas|Les meves reserves")} ↗</button>`;
}
function book(i) {
  measure("reserve");
  quantity = images.map(() => 0);
  if (i !== undefined) quantity[i] = 1;
  requestKey = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  if (!days().includes(day)) day = days()[0];
  choose();
}
let available, slotsLeft;
async function choose() {
  const d = day;
  const { left, free, closed } = await api("public");
  if (d !== day) return;
  slotsLeft = free;
  available = left;
  quantity = quantity.map((q, i) => Math.min(q, left[i]));
  show(
    "Reserva tus frutas|Reserva les teves fruites",
    `<p>${t("1 de 2 · Recogida en Sant Isidre, 14|1 de 2 · Recollida a Sant Isidre, 14")}</p>${selectDay("choose()")}${closed || !free.some(Boolean) ? `<p class="notice">${t("Sin turnos disponibles. Elige otro día.|Sense torns disponibles. Tria un altre dia.")}</p>` : ""}<div id="items"></div><button id="next" class="cta" onclick="details()"></button><small>${t("Demo · Sin pedidos ni pagos reales.|Demo · Sense comandes ni pagaments reals.")}</small> <button class="more" onclick="mine()">${t("Mis reservas|Les meves reserves")}</button>`,
  );
  items();
}
function items() {
  $("#items").innerHTML = quantity
    .map(
      (q, i) =>
        `<div class="row item"><img src="${images[i]}" alt="${fruit(i)}"><div><b>${fruit(i)}</b><small>${available[i] ? available[i] + " " + t("disponibles") : t("Agotado|Esgotat")}</small></div><div class="step"><button aria-label="− ${fruit(i)}" ${q ? "" : "disabled"} onclick="quantity[${i}]--;items()">−</button>${q}<button aria-label="+ ${fruit(i)}" ${q >= Math.min(10, available[i]) ? "disabled" : ""} onclick="quantity[${i}]++;items()">+</button></div></div>`,
    )
    .join("");
  $("#next").disabled = !quantity.some(Boolean) || !slotsLeft.some(Boolean);
  $("#next").textContent = t("Elegir hora|Triar hora") + " →";
}
function details() {
  show(
    "Elige hora|Tria hora",
    `<p>2 / 2 · ${date(day)}<br>${summary({ q: quantity })}</p><form onsubmit="submitOrder(event)"><input name="website" class="trap" tabindex="-1" aria-hidden="true" autocomplete="off">${slotPicker(slotsLeft)}<label>${t("Alias para la recogida|Àlies per a la recollida")}<input id="name" maxlength="28" value="${esc(nickname)}" placeholder="Alex" required oninput="nickname=this.value"></label><p>${t("Usa un alias de prueba. Esta demo no envía pedidos al local.|Utilitza un àlies de prova. Aquesta demo no envia comandes al local.")}</p><button class="cta">${t("Confirmar reserva de prueba|Confirmar reserva de prova")}</button></form><button class="more" onclick="choose()">← ${t("Cambiar frutas|Canviar fruites")}</button>`,
  );
}
async function submitOrder(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button");
  btn.disabled = true;
  try {
    const { order } = await api("book", {
      key: requestKey,
      name: nickname,
      q: [...quantity],
      time,
    });
    measure("confirmed");
    remember(order.key);
    nickname = "";
    await mine();
  } catch (err) {
    btn.disabled = false;
    if (["stock", "full"].includes(err.message)) await choose();
    fail(err);
  }
}
function ticket(o) {
  return `<b>#${esc(o.id)} · ${state(o)}</b><p>${esc(o.name)} · ${date(o.day)} · ${esc(o.time)}<br>${summary(o)}</p>`;
}
async function mine(refresh = false) {
  const marker = refresh ? box.dataset.watch : null;
  const list = (await Promise.all(keys.map((key) => api("mine", { key }))))
    .map((r) => r.order)
    .filter(Boolean);
  if (
    refresh &&
    (!box.open ||
      box.dataset.watch !== marker ||
      JSON.stringify(list) === lastTickets)
  )
    return;
  const offset = refresh ? box.scrollTop : 0;
  lastTickets = JSON.stringify(list);
  show(
    "Mis reservas|Les meves reserves",
    `<button class="more" onclick="mine()">↻ ${t("Actualizar estado|Actualitza l’estat")}</button><p>Utopping · Sant Isidre, 14 · Viladecans<br>${t("Ticket de prueba sin validez comercial|Tiquet de prova sense validesa comercial")}</p>` +
      list
        .map(
          (o) =>
            `<div class="ticket">${ticket(o)}${actions(o)}${o.state === 1 && !o.review ? `<button class="outline" onclick="review('${o.id}',${keys.indexOf(o.key)})">${t("Escribir reseña|Escriure ressenya")}</button>` : o.review ? t("Opinión enviada|Opinió enviada") : ""}</div>`,
        )
        .join("") +
      (list.length
        ? `<button class="cta" onclick="print()">${t("Guardar PDF|Desar PDF")}</button>`
        : t("Sin reservas.|Sense reserves.")) +
      `<button class="more" onclick="book()">${t("Nueva reserva|Nova reserva")}</button>`,
  );
  box.dataset.watch = "tickets";
  box.scrollTop = offset;
}
function review(id, k) {
  show(
    "Tu opinión|La teva opinió",
    `<form onsubmit="event.preventDefault();sendReview('${id}',${k})"><input name="website" class="trap" tabindex="-1" aria-hidden="true" autocomplete="off"><p>${t("Se publicará sin tu alias tras la revisión. Evita datos personales.|Es publicarà sense àlies després de la revisió. Evita dades personals.")}</p><select aria-label="Estrellas / Estrelles" id="stars">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${"★".repeat(n)}</option>`).join("")}</select><textarea aria-label="Reseña / Ressenya" id="txt" rows="4" required maxlength="250"></textarea><button class="cta">${t("Enviar reseña|Enviar ressenya")}</button></form>`,
  );
}
async function sendReview(id, k) {
  await api("review", {
    id,
    key: keys[k],
    stars: +$("#stars").value,
    text: $("#txt").value,
  });
  mine();
}
const choices = [
  ["Croissant", "Donut", "Vaso de fresas|Got de maduixes", "Cheesecake"],
  [
    "Pistacho|Festuc",
    "Chocolate blanco|Xocolata blanca",
    "Kinder",
    "Chocolate y avellana|Xocolata i avellana",
    "Dulce de leche|Dolç de llet",
    "Lotus",
  ],
  [
    "Kataifi",
    "Oreo",
    "Lotus",
    "Kit Kat",
    "Lacasitos",
    "Chips Ahoy",
    "Filipinos",
    "M&M’s",
    "Nubes|Núvols",
    "Chispitas|Encenalls",
    "Coco rallado|Coco ratllat",
  ],
];
const preferences = [
  [2, 1],
  [1, 9],
  [3, 7],
  [4, 2],
];
const photo = $("#pastry"),
  compact = matchMedia("(max-width:980px)");
function placePhoto() {
  (compact.matches ? $("#mini") : $("#stage")).prepend(photo);
}
placePhoto();
compact.addEventListener("change", placePhoto);
const garnish = createGarnish($("#sprinkles"));
let selected = [0, ...preferences[0]],
  basket = [],
  count = 1,
  mode = "pickup",
  zone = "A",
  pastryKey = "";
function managing() {
  return document.body.classList.contains("managing");
}
function staffRoute() {
  return (
    location.pathname === "/panel" ||
    /^#(?:crm|panel)(?:\/|$)/.test(location.hash) ||
    (window.crmDemo && !location.hash)
  );
}
let storeStarted = false;
function startStore() {
  document.body.classList.remove("managing");
  language(false);
  if (storeStarted) return;
  storeStarted = true;
  startMotion();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $(".copy").animate(
      [
        { opacity: 0, transform: "translateY(25px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 650, easing: "ease-out" },
    );
  }
}
if (staffRoute()) document.body.classList.add("managing");
else startStore();

function price(lines) {
  return (
    (
      lines.reduce(
        (sum, [base, , , n]) => sum + n * [530, 490, 590, 550][base],
        0,
      ) / 100
    )
      .toFixed(2)
      .replace(".", ",") + " €"
  );
}
function combo(line) {
  return (
    line[3] +
    " × " +
    line
      .slice(0, 3)
      .map((v, i) => t(choices[i][v]))
      .join(" + ")
  );
}
function receipt(o) {
  return (
    "<strong>" +
    (o.mode === "delivery"
      ? t("Domicilio de prueba|Domicili de prova") +
        " " +
        esc(o.zone) +
        " · Carrer de la Demo, " +
        ("ABC".indexOf(o.zone) + 1) +
        " · Viladecans"
      : t("Recogida en tienda|Recollida a la botiga")) +
    "</strong><br>" +
    o.basket.map(combo).join("<br>") +
    "<br>" +
    t("Subtotal orientativo|Subtotal orientatiu") +
    " · " +
    price(o.basket)
  );
}
function pos(i, cols, rows) {
  return (
    ((i % cols) * 100) / (cols - 1) +
    "% " +
    (Math.floor(i / cols) * 100) / (rows - 1) +
    "%"
  );
}
function mix() {
  $("#options").innerHTML = choices
    .map(
      (list, i) =>
        `<div class="picks pick${i}"><strong>${t(["01 · Elige la base|01 · Tria la base", "02 · Elige la crema|02 · Tria la crema", "03 · Un topping crujiente|03 · Un topping cruixent"][i])}</strong>${list.map((v, j) => `<button aria-pressed="${selected[i] === j}" onclick="pick(${i},${j})">${i === 0 ? `<i data-base="${j}"></i>` : i ? `<i style="background-position:${i === 1 ? pos(j, 3, 2) : pos(j, 4, 3)}"></i>` : ""}${t(v)}</button>`).join("")}</div>`,
    )
    .join("");
  recipe();
  renderBag();
}
function pick(i, j) {
  if (selected[i] === j) return;
  if (i === 0) {
    preferences[selected[0]] = selected.slice(1);
    selected = [j, ...preferences[j]];
  } else selected[i] = j;
  for (const k of i === 0 ? [0, 1, 2] : [i]) {
    const group = $("#options .pick" + k);
    group
      .querySelector("[aria-pressed=true]")
      .setAttribute("aria-pressed", false);
    group
      .querySelectorAll("button")
      [selected[k]].setAttribute("aria-pressed", true);
  }
  recipe();
}
function recipe() {
  const [base, cream, crunch] = selected;
  $("#options").dataset.base = base;
  photo.dataset.base = base;
  photo.style.backgroundPosition = pos(cream, 3, 2);
  photo.setAttribute("aria-label", combo([...selected, 1]));
  garnish(base, crunch);
  $("#mini strong").textContent = combo([...selected, 1]).slice(4);
  $("#result").innerHTML =
    `<b>${combo([...selected, count])}</b><div class="row"><div class="step"><button aria-label="−" onclick="count--;recipe()" ${count === 1 ? "disabled" : ""}>−</button>${count}<button aria-label="+" onclick="count++;recipe()" ${count === 10 ? "disabled" : ""}>+</button></div><button id="add" class="cta" onclick="addLine()" ${basket.length >= 12 ? "disabled" : ""}>${t("Añadir|Afegeix")} · ${price([[...selected, count]])}</button></div>`;
}
function addLine() {
  if (basket.length >= 12) return;
  basket.push([...selected, count]);
  count = 1;
  recipe();
  renderBag();
  $("#bag").scrollIntoView({ block: "nearest" });
}
function renderBag() {
  $("#bag").innerHTML = basket.length
    ? `<h3>${t("Tu pedido|La teva comanda")}</h3>${basket.map((l, i) => `<div class="row"><span>${combo(l)} · ${price([l])}</span><button aria-label="${t("Quitar|Treu")} ${i + 1}" onclick="basket.splice(${i},1);renderBag();recipe()">×</button></div>`).join("")}<button class="cta" onclick="checkout(true)">${t("Elegir entrega|Tria el lliurament")} · ${price(basket)} →</button>`
    : "";
}
async function checkout(start = false) {
  if (start) {
    pastryKey = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    if (!days().includes(day)) day = days()[0];
  }
  const d = day;
  const { free } = await api("public");
  if (d !== day) return;
  const home = mode === "delivery";
  show(
    "Tu pedido|La teva comanda",
    `<div class="picks pick0"><button aria-pressed="${!home}" onclick="mode='pickup';checkout()">${t("Recoger en tienda|Recollir a la botiga")}</button><button aria-pressed="${home}" onclick="mode='delivery';checkout()">${t("A domicilio|A domicili")}</button></div>
 <div class="ticket">${basket.map(combo).join("<br>")}<br><b>Subtotal · ${price(basket)}</b></div>
 ${home ? `<a class="cta" target="_blank" rel="noopener" href="https://www.just-eat.es/restaurants-utopping-viladecans/menu">${t("Pedir en Just Eat ↗|Demana a Just Eat ↗")}</a><small>${t("Comprueba la carta en Just Eat. Las fresas y el cheesecake solo están disponibles en esta demo. El carrito no se transfiere.|Comprova la carta a Just Eat. Les maduixes i el cheesecake només estan disponibles en aquesta demo. La cistella no es transfereix.")}</small><br><a class="more" target="_blank" rel="noopener" href="https://www.ubereats.com/es/search?q=utopping">${t("Buscar en Uber Eats ↗|Cercar a Uber Eats ↗")}</a>` : "Sant Isidre, 14 · Viladecans"}
 <p>${t("Simulación sin cobro ni envío al local. Usa un alias ficticio.|Simulació sense cobrament ni enviament al local. Fes servir un àlies fictici.")}</p>
 <form onsubmit="sendBakery(event)"><input name="website" class="trap" tabindex="-1" aria-hidden="true" autocomplete="off">${home ? `<label>${t("Dirección de prueba|Adreça de prova")}<select id="zone" onchange="zone=this.value">${["A", "B", "C"].map((v, i) => `<option value="${v}" ${zone === v ? "selected" : ""}>${v} · Carrer de la Demo, ${i + 1} · Viladecans</option>`).join("")}</select></label>` : ""}
 ${selectDay("checkout()").replace(t("Día de recogida|Dia de recollida"), t("Fecha|Data"))}
 ${free.some(Boolean) ? slotPicker(free) : t("Sin turnos. Elige otro día.|Sense torns. Tria un altre dia.")}
 <label>${t("Alias|Àlies")}<input id="name" required maxlength="28" value="${esc(nickname)}" oninput="nickname=this.value"></label>
 <button class="cta" ${free.some(Boolean) ? "" : "disabled"}>${t("Confirmar pedido de prueba|Confirma la comanda de prova")}</button></form>
 <button class="more" onclick="box.close()">← ${t("Editar pedido|Edita la comanda")}</button>`,
  );
}
async function sendBakery(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button");
  btn.disabled = true;
  try {
    const { order } = await api("book", {
      key: pastryKey,
      name: nickname,
      time,
      q: images.map(() => 0),
      basket: basket.map((l) => [...l]),
      mode,
      zone,
    });
    measure("confirmed");
    remember(order.key);
    nickname = "";
    basket = [];
    renderBag();
    recipe();
    await mine();
  } catch (err) {
    btn.disabled = false;
    if (err.message === "full") await checkout();
    fail(err);
  }
}

function startMotion() {
  const bean = $("#bean"),
    art = $(".art"),
    photo = $(".art > img"),
    video = $("#ripples"),
    control = $(".scrolltip"),
    hero = $("#inicio"),
    track = $(".runway"),
    reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let phase = 0,
    target = 0,
    threshold,
    unit;
  let previousY = scrollY,
    lastTime,
    frame,
    timeout;
  let released = false,
    landed = false,
    take = 0;

  // Anchor the shot to the pixels of the photo, including its letterboxing.
  // Both layers inherit the camera move, so zoom never shifts the impact.
  function measure() {
    const w = art.clientWidth,
      h = art.clientHeight;
    unit = Math.min(w / 1536, h / 1024);
    const x = w / 2 + 116 * unit,
      y = h / 2 - 66 * unit;
    Object.assign(video.style, {
      left: x - 240 * unit + "px",
      top: y - 240 * unit + "px",
      width: 480 * unit + "px",
      height: 384 * unit + "px",
    });
    Object.assign(bean.style, {
      left: x + "px",
      top: y + "px",
      width: 199 * unit + "px",
    });
    // The cup and the bean activate the same accessible replay control.
    Object.assign($(".drop-area").style, {
      left: x - 235 * unit + "px",
      top: y - 405 * unit + "px",
      width: 470 * unit + "px",
      height: 720 * unit + "px",
    });
    threshold = Math.max(
      1,
      (track.offsetHeight + hero.parentElement.offsetTop) * 0.54,
    );
    scroll();
    if (!landed) position();
  }

  function prepare() {
    if (reduce.matches || video.hasAttribute("src")) return;
    video.muted = true;
    video.preload = "auto";
    video.src = video.dataset.src;
  }

  function reset() {
    take++;
    clearTimeout(timeout);
    video.pause();
    video.style.opacity = 0;
    if (video.readyState) video.currentTime = 0;
    hero.classList.remove("closeup");
    control.disabled = false;
    control.classList.remove("replay");
    landed = released = false;
    phase = 0;
  }

  function finish() {
    if (!landed) return;
    take++;
    clearTimeout(timeout);
    video.pause();
    video.style.opacity = bean.style.opacity = 0;
    hero.classList.remove("closeup");
    control.classList.add("replay");
    control.disabled = false;
  }

  // Seamless handoff 100 ms before contact. Keep the bean in place until
  // a decoded frame is available, even on a slow first visit.
  function impact() {
    landed = true;
    const id = ++take;
    const reveal = () => {
      if (id !== take) return;
      clearTimeout(timeout);
      // Some mobile browsers pause a playing video when it leaves the
      // viewport without firing "ended". Never leave the replay locked.
      timeout = setTimeout(finish, 2800);
      bean.style.opacity = 0;
      video.style.opacity = 1;
    };
    const sink = () => {
      if (id !== take) return;
      bean.animate(
        [
          { transform: bean.style.transform, opacity: 1 },
          {
            transform: "translate(-50%, -50%) rotate(230deg) scale(.43)",
            opacity: 0,
          },
        ],
        { duration: 155, easing: "ease-in" },
      );
      finish();
    };
    timeout = setTimeout(sink, 1200);
    video.play().then(reveal, () => {
      // Low-power mobile browsers can reject muted autoplay. Seek only
      // when the previous frame is ready instead of queuing stale seeks.
      if (id !== take) return;
      if (video.error) return sink();
      let start;
      function seek(now) {
        if (id !== take) return;
        if (video.readyState >= 2 && !video.seeking) {
          if (!start) {
            start = now;
            reveal();
          }
          const t = (now - start) / 1000;
          if (t >= video.duration) return finish();
          video.currentTime = t;
        }
        requestAnimationFrame(seek);
      }
      requestAnimationFrame(seek);
    });
  }

  function position() {
    // At phase 1 these match bean() at t = -0.10 in the renderer.
    const dx = 11.5 * phase + 24 * Math.sin(Math.PI * phase);
    const dy = -322 + 214.4 * phase ** 2 * (1 + 0.36 * (1 - phase));
    // Let spin and perspective settle before crossing into the shot.
    const angle = -42 + 244.2 * phase + 145.2 * phase ** 2 * (1 - phase);
    const scale = 1 - (101.5 * phase + 89 * phase ** 2 * (1 - phase)) / 199;
    bean.style.transform = `translate(-50%, -50%) translate(${dx * unit}px,${dy * unit}px) rotate(${angle}deg) scale(${scale})`;
    bean.style.opacity = 1;
    hero.classList.toggle("closeup", phase > 0.35);
  }

  function paint(now) {
    frame = 0;
    if (landed || reduce.matches) return;
    const step = Math.min(50, Math.max(0, now - lastTime)) / 500;
    lastTime = now;
    // Once released, gravity carries the last third even if scrolling stops.
    const goal = released ? 1 : target * 0.67;
    phase += Math.max(-step, Math.min(step, goal - phase));
    position();
    if (phase === 1) impact();
    else if (phase !== goal) frame = requestAnimationFrame(paint);
  }

  function update() {
    if (frame || landed || reduce.matches) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(paint);
  }
  function release() {
    prepare();
    released = true;
    // Warm up the composited video layer during the fall. A fully hidden
    // video can lose the opening frames while the browser allocates it.
    video.style.opacity = 0.003;
    control.disabled = true;
    update();
  }
  function scroll() {
    if (reduce.matches || managing()) return;
    target = Math.min(1, Math.max(0, scrollY / threshold));
    if (target < 0.7 && scrollY < previousY && released) reset();
    previousY = scrollY;
    if (released) return;
    if (target > 0) prepare();
    if (target === 1) release();
    else update();
  }
  control.addEventListener("click", () => {
    if (landed) reset();
    release();
  });
  video.addEventListener("ended", finish);
  window.addEventListener("scroll", scroll, { passive: true });
  reduce.addEventListener("change", () => {
    reset();
    if (!reduce.matches) measure();
  });
  const resize = new ResizeObserver(measure);
  resize.observe(art);
  resize.observe(track);
  measure();
  if (!navigator.connection?.saveData) {
    if (photo.complete) prepare();
    else photo.addEventListener("load", prepare, { once: true });
  }

  const enter = new IntersectionObserver((entries) =>
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      enter.unobserve(target);
      if (reduce.matches) return;
      target.animate(
        [
          { opacity: 0.3, transform: "translateY(25px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 540, easing: "ease-out" },
      );
    }),
  );
  document
    .querySelectorAll("section h2,.steps,#menuPhoto")
    .forEach((el) => enter.observe(el));
}
