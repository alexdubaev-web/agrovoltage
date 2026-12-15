import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { startField } from "../src/assets/js/field.js";
import { initXray } from "../src/assets/js/xray.js";
import { DIST } from "./helpers/dist.mjs";
import path from "node:path";

test("Выбор узла обновляет подпись даже при закрытом списке, закрытие возвращает фокус", () => {
  const { window } = new JSDOM(readFileSync(path.join(DIST, "index.html"), "utf8"));
  const doc = window.document;
  startField(doc);
  initXray(window);
  const selector = doc.querySelector(".hero details");
  assert.ok(selector, "список симптомов в первом экране");
  const summary = selector.querySelector("summary");
  summary.click();
  selector.querySelector('[data-system="charge"]').click();
  assert.equal(selector.open, false);
  assert.match(summary.textContent, /Не заряжает АКБ/);
  doc.querySelector('[data-xray-node] button[data-system="harness"]').click();
  assert.match(summary.textContent, /Повреждён жгут/);
  doc.querySelector(".diagnostic-close").click();
  assert.equal(doc.activeElement, summary);
  assert.equal(doc.querySelector("#diagnostic").hidden, true);
  window.close();
});

test("Смета принимает десятичную запятую и обозначает поле с ошибкой до исправления", () => {
  const { window } = new JSDOM(readFileSync(path.join(DIST, "index.html"), "utf8"));
  const doc = window.document;
  startField(doc);
  const km = doc.querySelector("[data-km]");
  const hours = doc.querySelector("[data-hours]");
  const sum = doc.querySelector("[data-estimate] output");
  const input = value => {
    hours.value = value;
    hours.dispatchEvent(new window.Event("input", { bubbles: true }));
  };
  km.value = "12";
  for (const invalid of ["", "-1", "3,4,5"]) {
    input(invalid);
    assert.equal(hours.getAttribute("aria-invalid"), "true");
    assert.doesNotMatch(sum.value, /₽/);
  }
  input("1,5");
  assert.notEqual(hours.getAttribute("aria-invalid"), "true");
  assert.equal(sum.value.replace(/\s/g,""), "5670₽");
  window.close();
});

test("При открытии заявки фон недоступен, после закрытия фокус возвращается к вызову", async () => {
  const { window } = new JSDOM(readFileSync(path.join(DIST, "index.html"), "utf8"), { url: "https://example.test/" });
  const doc = window.document;
  startField(doc);
  const trigger = doc.querySelector(".hero [data-lead-open]");
  const navigate = link => new Promise(resolve => {
    window.addEventListener("hashchange", resolve, { once: true });
    link.click();
  });
  await navigate(trigger);
  assert.ok(doc.querySelector("main").hasAttribute("inert"));
  await navigate(doc.querySelector(".modal__close"));
  assert.equal(doc.querySelector("main").hasAttribute("inert"), false);
  assert.equal(doc.activeElement, trigger);
  window.close();
});

test("Меню остаётся открытым в шапке и закрывается при переходе фокуса из корзины к диагностике", () => {
  const { window } = new JSDOM(readFileSync(path.join(DIST, "index.html"), "utf8"));
  const doc = window.document;
  startField(doc);
  const toggle = doc.querySelector("#nav-toggle");
  toggle.focus();
  toggle.click();
  doc.querySelector("header nav a").focus();
  doc.querySelector("header a[href='/korzina/']").focus();
  assert.equal(toggle.checked, true);
  const point = doc.querySelector("main [data-point]");
  point.focus();
  assert.equal(toggle.checked, false);
  assert.equal(doc.activeElement, point);
  window.close();
});
