import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { estimateCost, startField } from "../src/assets/js/field.js";
import { initXray } from "../src/assets/js/xray.js";
import { readFileSync } from "node:fs";

const page = (route) => new JSDOM(readFileSync(new URL("../dist/" + route + "index.html", import.meta.url), "utf8"));

test("Смета считает только указанные километры и нормо-часы, НДС включён", () => {
  assert.equal(estimateCost(12,1.5,35,3500),5670);
  assert.equal(estimateCost(0,0,35,3500),0);
  assert.equal(estimateCost("0.5","2","35","3500"),7017.5);
  for (const invalid of ["", " ", null, NaN, -2, Infinity, "3ч"]) {
    assert.equal(estimateCost(invalid,1,35,3500),null);
    assert.equal(estimateCost(50,invalid,35,3500),null);
  }
  const { window } = page("");
  const doc = window.document;
  startField(doc);
  const input = doc.querySelector("[data-hours]");
  input.value = 2;
  input.dispatchEvent(new window.Event("input", {bubbles:true}));
  assert.equal(doc.querySelector("[data-estimate] output").value.replace(/\s/g,""),"8750₽");
  window.close();
});

test("Все точки на фото открывают соответствующую диагностику", () => {
  const { window } = page("");
  const doc = window.document;
  startField(doc);
  initXray(window);
  const points = doc.querySelectorAll("[data-point]");
  assert.equal(points.length,3);
  for (const point of points) {
    point.click();
    assert.equal(doc.getElementById("diagnostic").hidden,false);
    assert.equal(doc.querySelector("[data-xray-symptom][aria-pressed=true]").dataset.system,point.dataset.point);
  }
  window.close();
});

test("Сортировка сохраняет исходный порядок при сбросе, наличие фильтрует без удаления карточек", () => {
  const { window } = page("katalog/");
  const doc = window.document;
  startField(doc);
  const bar = doc.querySelector("[data-toolbar]");
  const grid = bar.nextElementSibling;
  const initial = Array.from(grid.children);
  const select = bar.querySelector("select");
  bar.querySelector("input").click();
  assert.ok(initial.some(c => c.hidden));
  for (const card of initial) assert.equal(card.hidden,card.dataset.stock !== "true");
  for (const mode of ["asc","desc","initial"]) {
    select.value = mode;
    select.dispatchEvent(new window.Event("change", {bubbles:true}));
    if (mode === "initial") break;
    const prices = [...grid.children].filter(c=>c.dataset.cost).map(c=>+c.dataset.cost);
    assert.deepEqual(prices,prices.slice().sort((a,b)=>mode==="asc"?a-b:b-a));
  }
  assert.deepEqual(Array.from(grid.children),initial);
  window.close();
});
