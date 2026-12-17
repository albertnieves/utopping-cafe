const choiceKey = "utopping.stats.v1";
let allowed = false,
  viewSent = false;
function measure(event) {
  if (
    offline ||
    !allowed ||
    location.hash === "#crm" ||
    location.hash === "#panel"
  )
    return;
  if (event === "visit" && viewSent) return;
  if (event === "visit") viewSent = true;
  fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op: "metric", event }),
    credentials: "omit",
    keepalive: true,
  }).catch(() => {});
}
function setStatistics(answer) {
  allowed = answer;
  try {
    localStorage.setItem(
      choiceKey,
      JSON.stringify({ answer, until: Date.now() + 180 * 86400000 }),
    );
  } catch {}
  $("#consent").hidden = true;
  measure("visit");
}
function cookieSettings() {
  $("#consent").hidden = false;
  $("#consent button").focus({ preventScroll: true });
}
function legalLink(e, page) {
  if (!offline) return;
  e.preventDefault();
  const { title, paragraphs } = legalContent(page, ca);
  show(
    title,
    paragraphs
      .map(([heading, body]) => `<h3>${esc(heading)}</h3><p>${esc(body)}</p>`)
      .join(""),
  );
}
if (!offline) {
  window.addEventListener("storage", (e) => {
    if (e.key === choiceKey || e.key === null) {
      allowed = false;
      try {
        const next = JSON.parse(e.newValue);
        allowed = next?.until > Date.now() && next.answer === true;
      } catch {}
    }
  });
  let choice;
  try {
    choice = JSON.parse(localStorage.getItem(choiceKey));
  } catch {}
  if (choice?.until > Date.now()) {
    allowed = choice.answer === true;
    measure("visit");
  } else $("#consent").hidden = false;
}
document.addEventListener(
  "submit",
  (e) => {
    const form = e.target;
    if (
      form.querySelector("[name=website]")?.value ||
      Array.from(form.elements).some(
        (field) =>
          field.required &&
          typeof field.value === "string" &&
          !field.value.trim(),
      )
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
      fail(Error("invalid"));
    }
  },
  true,
);
