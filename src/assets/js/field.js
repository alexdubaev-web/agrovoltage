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
  const update = () => {
    const cost = estimateCost(box.querySelector("[data-km]").value, box.querySelector("[data-hours]").value,
      box.dataset.travel, box.dataset.hour);
    output.value = cost === null ? "Проверьте значения" : price.format(cost) + " ₽";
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

export function startField(doc) {
  doc.querySelectorAll("[data-estimate]").forEach(estimate);
  doc.querySelectorAll("[data-toolbar]").forEach(toolbar);
  for (const point of doc.querySelectorAll("[data-point]")) {
    point.addEventListener("click", event => {
      const button = doc.querySelector('button[data-xray-symptom][data-system="' + point.dataset.point + '"]');
      if (!button) return;
      event.preventDefault();
      button.click();
      button.focus({preventScroll:true});
      doc.querySelector(".diagnostic").scrollIntoView?.({block:"center"});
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
  doc.addEventListener("click", event => {
    if (toggle?.checked && !event.target.closest(".site-header")) toggle.checked = false;
  });
}
if (typeof document !== "undefined") startField(document);
