// Публичные цены берём из настроек, введённые расстояния не удваиваем.
export function estimateCost(km, hours, travelRate, hourlyRate) {
  const values = [km, hours, travelRate, hourlyRate];
  if (!values.every(x => String(x ?? "").trim() && Number.isFinite(+x) && +x >= 0)) return null;
  const amount = km * travelRate + hours * hourlyRate;
  return Number.isSafeInteger(Math.round(amount * 100)) ? Math.round(amount * 100) / 100 : null;
}

function estimate(box) {
  const output = box.querySelector("output");
  const price = new Intl.NumberFormat("ru-RU", {maximumFractionDigits: 2});
  const distance = box.querySelector("[data-km]");
  const hours = box.querySelector("[data-hours]");
  const decimal = field => {
    const value = field.value.trim().replace(",", ".");
    const valid = /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) && Number.isFinite(+value);
    field.setAttribute("aria-invalid", String(!valid));
    return valid ? +value : null;
  };
  const update = () => {
    const cost = estimateCost(decimal(distance), decimal(hours), box.dataset.travel, box.dataset.hour);
    output.value = cost === null ? "Введите путь и часы числами от нуля" : price.format(cost) + " ₽";
    output.classList.toggle("estimate__error", cost === null);
  };
  box.addEventListener("input", update);
  update();
  box.hidden = false;
}

function toolbar(bar) {
  const grid = bar.nextElementSibling;
  const cards = Array.from(grid.children);
  bar.addEventListener("change", () => {
    const mode = bar.querySelector("select").value;
    const stock = bar.querySelector("input").checked;
    const ordered = cards.slice();
    if (mode !== "initial") ordered.sort((a,b) => {
      const first = a.dataset.cost, second = b.dataset.cost;
      if (!first || !second) return Number(!first) - Number(!second);
      return mode === "asc" ? first - second : second - first;
    });
    let count = 0;
    for (const card of ordered) {
      card.hidden = stock && card.dataset.stock !== "true";
      if (!card.hidden) count++;
      grid.append(card);
    }
    bar.querySelector("[role=status]").textContent = count ? "Показано " + count + " из " + cards.length : "Только под заказ";
  });
  bar.hidden = false;
}

function modalFocus(doc) {
  const win = doc.defaultView;
  const modal = doc.querySelector("#zayavka");
  if (!modal) return;
  let opener;
  const background = [...doc.body.children].filter(el => el !== modal && !el.hasAttribute("inert"));
  const sync = () => {
    const active = win.location.hash === "#zayavka" || modal.classList.contains("is-open");
    for (const el of background) el.toggleAttribute("inert", active);
    if (active) {
      if (!modal.contains(doc.activeElement)) modal.querySelector(".modal__close")?.focus({ preventScroll: true });
    } else if (opener) {
      opener.focus({ preventScroll: true });
      opener = null;
    }
  };
  doc.addEventListener("click", event => {
    const link = event.target.closest?.('[data-lead-open][href="#zayavka"]');
    if (link) opener = link;
  });
  win.addEventListener("hashchange", sync);
  new win.MutationObserver(sync).observe(modal, { attributes: true, attributeFilter: ["class"] });
  sync();
}

function quickContact(doc) {
  const observer = doc.defaultView.IntersectionObserver;
  const hero = doc.querySelector(".hero");
  const bar = doc.querySelector(".contact-fab");
  if (!observer || !hero || !bar) return;
  // Не дублируем кнопки звонка и заявки на первом экране.
  new observer(([entry]) => { bar.hidden = entry.isIntersecting; }).observe(hero);
}

export function startField(doc) {
  modalFocus(doc);
  quickContact(doc);
  doc.querySelectorAll("[data-estimate]").forEach(estimate);
  doc.querySelectorAll("[data-toolbar]").forEach(toolbar);
  for (const point of doc.querySelectorAll("[data-point]")) {
    point.addEventListener("click", event => {
      const button = doc.querySelector('button[data-xray-symptom][data-system="' + point.dataset.point + '"]');
      if (!button) return;
      event.preventDefault();
      button.click();
    });
  }
  for (const button of doc.querySelectorAll("[data-copy-sku]")) {
    if (!doc.defaultView.navigator.clipboard) continue;
    button.hidden = false;
    button.addEventListener("click", async () => {
      try {
        await doc.defaultView.navigator.clipboard.writeText(button.dataset.copySku);
        button.textContent = "Артикул скопирован";
      } catch {
        button.textContent = "Скопируйте вручную";
        const selection = doc.getSelection();
        const range = doc.createRange();
        const line = button.previousElementSibling.firstChild;
        const from = line.textContent.indexOf(button.dataset.copySku);
        if (from === -1) return;
        range.setStart(line, from);
        range.setEnd(line, from + button.dataset.copySku.length);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
  }
  const toggle = doc.querySelector(".nav-toggle");
  doc.addEventListener("keydown", event => {
    if (event.key === "Escape" && toggle?.checked) {
      toggle.checked = false;
      toggle.focus();
    }
  });
  const closeMenuOutsideHeader = event => {
    if (toggle?.checked && !event.target.closest(".site-header")) toggle.checked = false;
  };
  doc.addEventListener("click", closeMenuOutsideHeader);
  doc.addEventListener("focusin", closeMenuOutsideHeader);
}
if (typeof document !== "undefined") startField(document);
