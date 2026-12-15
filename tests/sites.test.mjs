import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { after, before, test } from "node:test";
import { JSDOM } from "jsdom";

const origin = "https://agrovoltage.alexdubaev.chatgpt.site";
const output = mkdtempSync(join(tmpdir(), "agv-sites-"));
const read = (file) => readFileSync(join(output, file), "utf8");
const inventory = (dir) => readdirSync(dir, { recursive: true }).map(name => name.split(sep).join("/")).sort();

before(() => execFileSync(process.execPath, [resolve("scripts/export-sites.mjs"), output]));
after(() => rmSync(output, { recursive: true, force: true }));

test("Sites сохраняет публичные URL, закрывает индексацию и исключает серверную часть и редакторские пометки", () => {
  const files = inventory(output);
  const pages = files.filter(path => path.endsWith(".html"));
  assert.deepEqual(pages, inventory("dist").filter(path => path.endsWith(".html") && !path.startsWith("admin/")));
  assert.match(read("robots.txt"), /^User-agent: \*\s+Disallow: \/\s*$/);
  const forbidden = /впиши|\[уточнить|в редакторе|заглушк|черновик|перезвоним|отправить (?:заказ|заявку)|заказ отправлен|заказ уходит|от одного до трёх|localhost|\/api\/|\/admin\/|mailto:|мессенджер MAX|>MAX<|почта, MAX/i;
  for (const file of files) {
    assert.doesNotMatch(file, /^(admin|api|storage|backend)(\/|$)|(^|\/)\.|\.(?:php|ya?ml|log|map)$/i);
    if (/\.(?:html|js|json|xml|txt)$/.test(file)) {
      const match = read(file).match(file.endsWith(".js") ? /\/api\/|\/admin\/|\.php\b/ : forbidden);
      assert.ok(!match, file + " " + match?.[0]);
    }
  }
  assert.ok(read("sitemap.xml").includes(origin + "/katalog/"));
  for (const font of ["GolosText", "Oswald", "Unbounded"]) {
    assert.match(read("assets/fonts/OFL-" + font + ".txt"), /SIL OPEN FONT LICENSE/i);
  }
  const catalog = JSON.parse(read("katalog/index.json"));
  assert.deepEqual(catalog.filter(p => p.sku === "RE259375A").map(p => [p.price, p.compatibility]), [[13050, ["John Deere 7830", "John Deere 8430"]]]);
  for (const file of pages) {
    const dom = new JSDOM(read(file));
    const doc = dom.window.document;
    try {
      const url = origin + "/" + file.replace(/index\.html$/, "");
      assert.equal(doc.querySelector('[rel="canonical"]').href, url);
      assert.equal(doc.querySelector('[property="og:url"]').content, url);
      assert.equal(doc.querySelector('[name="robots"]').content, "noindex,nofollow");
      const desc = doc.querySelector('[name="description"]').content;
      assert.ok(desc.length >= 120 && desc.length <= 160, file + " " + desc.length);
      assert.equal(doc.querySelector('[property="og:description"]').content, desc);
      assert.equal(doc.querySelector('[name="twitter:description"]').content, desc);
      const data = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(node => JSON.parse(node.textContent));
      const org = data.find(ld => ld["@graph"])["@graph"].find(item => item["@type"] === "Organization");
      assert.deepEqual(org.areaServed.map(area => area.name), ["Ставропольский край", "Краснодарский край"]);
      const faq = data.find(ld => ld["@type"] === "FAQPage");
      if (faq) assert.deepEqual(faq.mainEntity.map(q => q.acceptedAnswer.text),
        [...doc.querySelectorAll(".faq__answer")].map(node => node.textContent.trim()), file);
      assert.ok(doc.querySelector('header form[action="/katalog/"] [name=q]'), file);
      assert.ok(doc.querySelector("#lead-modal"), file);
      for (const form of doc.querySelectorAll(".lead-form")) {
        assert.equal(form.getAttribute("method"), "dialog", file);
        assert.ok(!form.hasAttribute("action") && !form.querySelector("input"));
        assert.ok(form.querySelector('button[type="button"][data-copy]'));
        assert.ok(form.querySelector('a[href="tel:+79620011990"]'));
      }
      for (const node of doc.querySelectorAll("[src], [href], [srcset]")) {
        const paths = [node.getAttribute("src"), node.getAttribute("href"), ...(node.getAttribute("srcset") || "").split(",").map(src => src.trim().split(" ")[0])];
        for (const path of paths) {
          if (!path?.startsWith("/")) continue;
          const local = path.slice(1).split(/[?#]/)[0].replace(/(^$|\/$)/, "$1index.html");
          assert.ok(files.includes(local), file + " → " + path);
        }
      }
    } finally {
      dom.window.close();
    }
  }
});

function openPage(t, path) {
  const dom = new JSDOM(read(path + "index.html"), { url: origin + "/" + path, runScripts: "outside-only" });
  t.after(() => dom.window.close());
  dom.window.eval(read("assets/js/forms.js"));
  return dom.window;
}

test("Sites показывает ошибку пустой заявки и переносит в окно контекст услуги, артикула и запроса", async (t) => {
  const catalog = JSON.parse(read("katalog/index.json"));
  const part = catalog.find(p => p.sku === "RE259375A");
  const win = openPage(t, "");
  const empty = win.document.querySelector("#lead-home");
  empty.querySelector("[data-copy]").click();
  assert.equal(win.document.activeElement.tagName, "TEXTAREA");
  assert.ok(empty.querySelector("[role=status]").textContent);
  for (const [path, selector, expected] of [
    ["uslugi/remont-elektriki/", "main [data-service]", "Ремонт электрооборудования сельхозтехники"],
    [part.url.slice(1), ".contact-fab [data-lead-open]", "RE259375A"],
    ["katalog/", "[data-search-ask]", "FINDME"],
  ]) {
    const page = openPage(t, path);
    const doc = page.document;
    const link = doc.querySelector(selector);
    if (path === "katalog/") link.dataset.message = "Запрос по каталогу: FINDME";
    const opened = new Promise(resolve => page.addEventListener("hashchange", resolve, { once: true }));
    link.click();
    await opened;
    const modal = doc.querySelector("#lead-modal");
    assert.ok(modal.elements.message.value.includes(expected), path);
    let copied;
    page.navigator.clipboard = { async writeText(text) { copied = text; } };
    modal.querySelector("[data-copy]").click();
    await new Promise(resolve => setImmediate(resolve));
    assert.ok(copied.includes(expected));
    assert.match(modal.querySelector("[role=status]").textContent, /скопирован/i);
    const closed = new Promise(resolve => page.addEventListener("hashchange", resolve, { once: true }));
    doc.dispatchEvent(new page.KeyboardEvent("keydown", { key: "Escape" }));
    await closed;
    assert.notEqual(page.location.hash, "#zayavka");
  }
});

test("Sites копирует исправленную заявку без удалённого артикула", async (t) => {
  const page = openPage(t, "katalog/");
  const link = page.document.querySelector("[data-search-ask]");
  link.dataset.message = "Запрос по каталогу: RE259375B";
  link.click();
  const form = page.document.querySelector("#lead-modal");
  assert.equal(form.elements.message.value, link.dataset.message);
  const corrected = "Запрос по каталогу: RE259375A";
  form.elements.message.value = corrected;
  form.elements.message.dispatchEvent(new page.Event("input"));
  let copied;
  page.navigator.clipboard = { async writeText(text) { copied = text; } };
  form.querySelector("[data-copy]").click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(copied, corrected);
});

test("Sites копирует количество и артикул из корзины и выделяет заказ вручную при отказе буфера", async (t) => {
  const page = openPage(t, "korzina/");
  const form = page.document.querySelector("#lead-order");
  const button = form.querySelector("[data-copy]");
  const comment = "Проверить для JD 7830";
  const cart = JSON.stringify([{ slug: "re259375a", title: "Жгут передней фары RE259375A", qty: 3 }]);
  form.dataset.cartItems = cart;
  form.elements.message.value = comment;
  let copied;
  page.navigator.clipboard = { async writeText(text) { copied = text; } };
  button.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(copied, "Жгут передней фары RE259375A × 3\n" + comment);
  page.navigator.clipboard = { async writeText() { throw Error("Нет доступа"); } };
  button.click();
  await new Promise(resolve => setImmediate(resolve));
  const manual = form.querySelector("[role=status] textarea");
  assert.ok(manual.readOnly);
  assert.equal(manual.value, copied);
  assert.equal(manual.selectionEnd - manual.selectionStart, copied.length);
  assert.equal(form.dataset.cartItems, cart);
  assert.equal(form.elements.message.value, comment);
});

test("Sites убирает старый текст ручного копирования при изменении количества и сохраняет комментарий", async (t) => {
  const page = openPage(t, "korzina/");
  const form = page.document.querySelector("#lead-order");
  const button = form.querySelector("[data-copy]");
  const status = form.querySelector("[role=status]");
  const items = qty => JSON.stringify([{ slug: "relay", title: "Реле", qty }]);
  form.dataset.cartItems = items(1);
  form.elements.message.value = "Для JD 7830";
  button.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(status.querySelector("textarea").value, "Реле × 1\nДля JD 7830");
  form.dataset.cartItems = items(2);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(status.childNodes.length, 0);
  assert.equal(form.elements.message.value, "Для JD 7830");
  button.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(status.querySelector("textarea").value, "Реле × 2\nДля JD 7830");
});

test("Sites игнорирует запоздалый ответ буфера обмена после удаления позиции заказа", async (t) => {
  const page = openPage(t, "korzina/");
  const form = page.document.querySelector("#lead-order");
  form.elements.message.value = "Для JD 7830";
  for (const denied of [false, true]) {
    const pending = Promise.withResolvers();
    page.navigator.clipboard = { writeText: () => pending.promise };
    form.dataset.cartItems = JSON.stringify([{ slug: "relay", title: "Реле", qty: 1 }]);
    form.querySelector("[data-copy]").click();
    form.dataset.cartItems = "[]";
    await new Promise(resolve => setImmediate(resolve));
    if (denied) pending.reject(Error("Нет доступа"));
    else pending.resolve();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(form.querySelector("[role=status]").childNodes.length, 0);
    assert.equal(form.elements.message.value, "Для JD 7830");
  }
});
