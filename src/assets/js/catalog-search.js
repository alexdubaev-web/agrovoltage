// Поиск по каталогу без сервера: /katalog/index.json → [{slug,title,sku,category,price,inStock,url,image}].
// Ищет по названию, модели и артикулу, регистр и «ё» не важны, слова запроса должны встретиться все.

const INDEX_URL = "/katalog/index.json";

const norm = (s) => String(s ?? "").toLowerCase().replace(/ё/g, "е").trim();
// Артикул сравниваем без пробелов, дефисов и точек: «agv t 0101» найдёт «AGV-T-0101».
const compact = (s) => norm(s).replace(/а/g, "a").replace(/[\s\-_.\/]+/g, "");

export function searchCatalog(items, query) {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return (items || []).filter((item) => {
    const title = norm(item.title);
    const sku = norm(item.sku);
    const skuCompact = compact(item.sku);
    const models = (item.compatibility || []).map((model) => compact(model).replace("johndeere", "jd"));
    return words.every((w) => {
      const key = compact(w);
      return key && (title.includes(w) || sku.includes(w) || skuCompact.includes(key) ||
        models.some((m) => m.includes(key) || m.replace("jd", "johndeere").includes(key)));
    });
  });
}

// У индекса нет поля demo. Берём строки готового каталога вместе с пометками и picture.
function resultRow(doc, rows, item) {
  const source = rows.get(item.slug);
  if (source) {
    const row = source.cloneNode(true);
    row.hidden = false;
    return row;
  }
  // Индекс обновился раньше HTML. Даем ссылку для проверки вместо устаревшей цены.
  const row = doc.createElement("article");
  row.dataset.productCard = "";
  row.className = "parts-index-update";
  const link = doc.createElement("a");
  link.href = item.url;
  link.textContent = item.title + " · " + item.sku;
  row.append(link, " — уточните данные на странице детали.");
  return row;
}

export async function initCatalogSearch(doc = globalThis.document) {
  const form = doc?.querySelector("[data-catalog-search]");
  if (!form) return;
  const input = form.querySelector("input[name=q]");
  const results = doc.querySelector("[data-search-results]");
  const list = results.querySelector("[data-search-list]");
  const count = results.querySelector("[data-search-count]");
  const empty = results.querySelector("[data-search-empty]");
  const ask = results.querySelector("[data-search-ask]");
  const tip = results.querySelector("[data-search-tip]");
  const defaultTip = tip.textContent;
  const stock = results.querySelector("[data-stock-only]");
  const sort = results.querySelector("[data-sort]");
  const base = doc.querySelector("[data-catalog-browse]");
  const rows = new Map(Array.from(base.querySelectorAll("[data-add-to-cart]"), button =>
    [button.dataset.slug, button.closest("[data-product-card]")]));
  const win = doc.defaultView;
  let items;
  try {
    const response = await globalThis.fetch(INDEX_URL, { headers: { Accept: "application/json" } });
    if (response.ok) items = await response.json();
  } catch {
    // Без сети поиск всё ещё доступен по содержимому страницы.
  }
  if (!Array.isArray(items)) {
    items = Array.from(rows, ([slug, row]) => ({
      slug, title: row.querySelector("[data-add-to-cart]").dataset.title,
      sku: row.querySelector(".product-card__sku").textContent,
      compatibility: row.querySelector(".product-card__models").textContent.split(" · "),
      inStock: row.dataset.stock === "true",
      price: row.dataset.cost ? Number(row.dataset.cost) : null,
    }));
  }
  const run = () => {
    const q = input.value.trim();
    const matches = searchCatalog(items, q);
    const found = stock.checked ? matches.filter(i => i.inStock) : matches;
    if (sort.value !== "initial") found.sort((a, b) => {
      if (a.price == null || b.price == null) return Number(a.price == null) - Number(b.price == null);
      return sort.value === "desc" ? b.price - a.price : a.price - b.price;
    });
    base.hidden = Boolean(q);
    results.hidden = !q;
    list.replaceChildren(...found.map(i => resultRow(doc, rows, i)));
    list.hidden = found.length === 0;
    empty.hidden = !q || found.length > 0;
    tip.textContent = matches.length && !found.length ? "Снимите отметку «Только в наличии», чтобы увидеть детали под заказ." : defaultTip;
    count.textContent = "Найдено: " + found.length;
    ask.dataset.message = "Запрос по каталогу: " + q;
    if (win.location.protocol === "http:" || win.location.protocol === "https:") {
      const url = new URL(win.location.href);
      if (q) url.searchParams.set("q", q);
      else url.searchParams.delete("q");
      if (url.href !== win.location.href) win.history.replaceState(win.history.state, "", url);
    }
  };

  form.hidden = false;
  input.addEventListener("input", run);
  results.querySelector("[data-search-toolbar]").addEventListener("change", run);
  results.querySelector("[data-search-reset]").addEventListener("click", () => {
    input.value = "";
    stock.checked = false;
    sort.value = "initial";
    run();
    input.focus();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    run();
  });
  const q = new URLSearchParams(win.location.search).get("q");
  if (q) {
    input.value = q;
    run();
  }
}

if (globalThis.document && globalThis.window) initCatalogSearch();
