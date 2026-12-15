// На Sites нет обработчика заявок. Содержимое полей остаётся на устройстве.
const modal = document.getElementById("lead-modal");
const copies = new WeakMap();

function clearStatus(form) {
  copies.delete(form);
  form.elements.message.removeAttribute("aria-invalid");
  const status = form.querySelector("[role=status]");
  status.replaceChildren();
  delete status.dataset.state;
}

function pageContext() {
  const product = document.querySelector("#lead-product, #lead-service, #lead-region, #lead-article, #lead-category");
  const query = document.querySelector("#catalog-q")?.value.trim();
  if (query) return "Запрос по каталогу: " + query;
  return product?.elements.message.defaultValue || document.querySelector("#diagnostic:not([hidden]) [data-xray-cta]")?.dataset.message || "";
}

document.addEventListener("click", event => {
  const opener = event.target.closest("[data-lead-open]");
  if (!opener) return;
  const text = opener.dataset.message || opener.dataset.service || pageContext();
  modal.elements.message.value = text;
  modal.elements.message.defaultValue = text;
  clearStatus(modal);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && location.hash === "#zayavka") {
    document.querySelector("#zayavka [data-lead-close]").click();
  }
});

function orderLines(form) {
  const rows = [...document.querySelectorAll("[data-cart-item]")];
  const items = JSON.parse(form.dataset.cartItems || "[]");
  return items.map(({ slug, title, qty }) => {
    const row = rows.find(node => node.dataset.cartItem === slug);
    const sku = row?.querySelector(".cart-item__sku")?.textContent.replace(/^Арт\. /, "");
    const detail = sku && !title.includes(sku) ? title + " (арт. " + sku + ")" : title;
    return detail + " × " + qty;
  });
}

for (const form of document.querySelectorAll(".lead-form")) {
  const message = form.elements.message;
  const status = form.querySelector("[role=status]");
  if (form.dataset.leadForm === "order") {
    new MutationObserver(() => {
      if (form.dataset.cartItems !== copies.get(form)?.items) clearStatus(form);
    }).observe(form, { attributeFilter: ["data-cart-items"] });
  }
  form.addEventListener("submit", event => event.preventDefault());
  message.addEventListener("input", () => clearStatus(form));
  form.querySelector("[data-copy]").addEventListener("click", async () => {
    clearStatus(form);
    // Ответ буфера может прийти уже после правки заявки или повторного клика.
    const copy = { items: form.dataset.cartItems };
    copies.set(form, copy);
    const body = message.value.trim();
    const parts = orderLines(form);
    if (body) parts.push(body);
    const text = parts.join("\n");
    if (!text) {
      status.dataset.state = "error";
      status.textContent = "Сначала опишите задачу.";
      message.setAttribute("aria-invalid", "true");
      message.focus();
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      if (copies.get(form) !== copy) return;
      status.textContent = "Текст скопирован. Заявка не отправлена.";
    } catch {
      if (copies.get(form) !== copy) return;
      const manual = document.createElement("textarea");
      manual.className = "field__input";
      manual.setAttribute("aria-label", "Текст для ручного копирования");
      manual.readOnly = true;
      manual.rows = 4;
      manual.value = text;
      status.replaceChildren("Скопируйте выделенный текст вручную.", manual);
      manual.focus();
      manual.select();
    }
  });
}
