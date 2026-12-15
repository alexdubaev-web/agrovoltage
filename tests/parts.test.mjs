import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { initCatalogSearch } from "../src/assets/js/catalog-search.js";
import { init as initCart } from "../src/assets/js/cart.js";
import { startField } from "../src/assets/js/field.js";

const read = (file) => readFileSync(new URL("../dist/" + file, import.meta.url), "utf8");

test("Каталог сохраняет маркировку, совместимость и фильтры в результатах поиска", async (t) => {
  const { window } = new JSDOM(read("katalog/index.html"), { url: "http://localhost/katalog/" });
  t.after(() => window.close());
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => JSON.parse(read("katalog/index.json")) }));
  const doc = window.document;
  startField(doc);
  await initCatalogSearch(doc);
  const input = doc.querySelector("#catalog-q");
  const results = doc.querySelector("[data-search-results]");
  const query = (value) => {
    input.value = value;
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  };
  query("RE259375А");
  const rows = results.querySelectorAll("[data-product-card]");
  assert.equal(rows.length, 1);
  assert.match(rows[0].textContent, /Демо/);
  assert.match(rows[0].textContent, /John Deere 7830/);
  assert.match(rows[0].textContent, /John Deere 8430/);
  assert.match(rows[0].textContent, /пример/i);
  query("жгут");
  const sort = results.querySelector("[data-sort]");
  sort.value = "desc";
  sort.dispatchEvent(new window.Event("change", { bubbles: true }));
  const prices = [...results.querySelectorAll("[data-add-to-cart]")].map(b => Number(b.dataset.price));
  assert.ok(prices.length > 1);
  assert.deepEqual(prices, [...prices].sort((a, b) => b - a));
  results.querySelector("[data-stock-only]").click();
  query("AN303020A");
  assert.equal(results.querySelector("[data-search-empty]").hidden, false);
  assert.match(results.querySelector("[data-search-ask]").dataset.message, /AN303020A/);
  results.querySelector("[data-search-reset]").click();
  assert.equal(input.value, "");
  assert.equal(doc.querySelector("[data-catalog-browse]").hidden, false);
  assert.equal(doc.activeElement, input);
});

test("На странице детали фото помечено как пример, без фото можно вручную скопировать артикул", (t) => {
  const part = (sku) => {
    const { window } = new JSDOM(read("katalog/zhguty-i-razemy/" + sku + "/index.html"));
    t.after(() => window.close());
    startField(window.document);
    Object.assign(globalThis, { window, document: window.document });
    initCart();
    delete globalThis.window;
    delete globalThis.document;
    return window.document.querySelector("[data-product]");
  };
  const shared = part("re259375a");
  assert.match(shared.querySelector(".product__media").textContent, /пример/i);
  assert.match(shared.textContent, /уточните|подтвердит/i);
  const missing = part("an303020a");
  assert.match(missing.querySelector(".product__media").textContent, /нет фото|фото нет/i);
  const copy = missing.querySelector("[data-copy-sku]");
  assert.equal(copy.hidden, false);
  copy.click();
  assert.equal(missing.ownerDocument.getSelection().toString(), "AN303020A");
});


test("В корзине фокус остаётся на шаге количества, переход назад обновляет итог", async (t) => {
  const { window } = new JSDOM(read("korzina/index.html"), { url: "http://localhost/korzina/" });
  const doc = window.document;
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => JSON.parse(read("katalog/index.json")) }));
  Object.assign(globalThis, { window, document: doc, localStorage: window.localStorage });
  t.after(() => {
    window.close();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.localStorage;
  });
  const save = qty => window.localStorage.setItem("agv.cart.v1", JSON.stringify({ items: [{ slug: "re259375a", qty }] }));
  save(1);
  const cart = await import("../src/assets/js/cart.js?focus");
  await cart.ready;
  const plus = doc.querySelector('[data-qty-step="1"]');
  plus.focus();
  plus.click();
  assert.equal(doc.querySelector("[data-cart-total]").textContent, "26 100 ₽");
  assert.equal(doc.activeElement.dataset.qtyStep, "1");
  save(3);
  window.dispatchEvent(new window.PageTransitionEvent("pageshow", { persisted: true }));
  assert.equal(doc.querySelector("[data-cart-total]").textContent, "39 150 ₽");
  assert.equal(JSON.parse(doc.querySelector("#lead-order").dataset.cartItems)[0].qty, 3);
});
