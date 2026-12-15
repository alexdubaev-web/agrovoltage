import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { DIST, dom } from "./helpers/dist.mjs";

test("Из статьи можно открыть соседние материалы из ленты и вернуться к списку", () => {
  const page = (url) => dom(path.join(DIST, url, "index.html"));
  const feed = page("/stati/");
  const articles = [...feed.querySelectorAll(".post-card h2 a")].map((link) => link.getAttribute("href"));
  assert.ok(articles.length > 1);
  for (const [index, url] of articles.entries()) {
    const nav = page(url).querySelector('main nav[aria-label="Другие статьи"]');
    assert.ok(nav, url);
    assert.ok(nav.querySelector('a[href="/stati/"]'));
    for (const neighbour of [articles[index - 1], articles[index + 1]].filter(Boolean)) {
      assert.ok(nav.querySelector(`a[href="${neighbour}"]`), `${url} → ${neighbour}`);
    }
  }
});
