// После npm run build: node scripts/export-sites.mjs <новый каталог>
import { constants, copyFileSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { JSDOM } from "jsdom";
import { adaptPage } from "./sites-page.mjs";

const source = realpathSync("dist");
const origin = "https://agrovoltage.alexdubaev.chatgpt.site";
const home = new JSDOM(readFileSync(join(source, "index.html"), "utf8"));
const builtOrigin = new URL(home.window.document.querySelector('[rel="canonical"]').href).origin;
home.window.close();

if (process.argv.length !== 3) throw Error("Укажите отдельный каталог для экспорта");
const output = resolve(process.argv[2]);
if (output.startsWith(source + sep)) throw Error("Каталог экспорта должен быть вне dist");
mkdirSync(output, { recursive: true });
if (realpathSync(output).startsWith(source + sep) || readdirSync(output).length) {
  throw Error("Нужен пустой каталог вне dist");
}

// Не переносим содержимое dist целиком. Даже новые файлы JS требуют явного разрешения.
const page = /^(?:(?:uslugi|katalog|regiony|stati|korzina|kontakty|o-kompanii|dostavka|politika-konfidencialnosti|soglasie)\/(?:[\w-]+\/)*)?index\.html$|^404\.html$/;
const images = /^assets\/(?:brand|img|images\/(?:articles|categories|hero|og|products|services))\/[\w-]+\.(?:ico|png|jpe?g|avif|webp)$/;
const styles = /^assets\/(?:fonts\/[\w-]+\.woff2|css\/(?:main|pages|catalog)\.css)$/;
const scripts = /^assets\/js\/(?:cart|field|xray|catalog-search|consent)\.js$/;
const extras = new Set(["llms.txt", "sitemap.xml", "favicon.ico", "katalog/index.json"]);

let count = 0;
for (const file of readdirSync(source, { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const from = join(file.parentPath, file.name);
  const name = relative(source, from).split(sep).join("/");
  if (![page, images, styles, scripts].some(pattern => pattern.test(name)) && !extras.has(name)) continue;
  const to = join(output, name);
  mkdirSync(dirname(to), { recursive: true });
  if (page.test(name) || name === "llms.txt" || name === "sitemap.xml") {
    let text = readFileSync(from, "utf8").replaceAll(builtOrigin, origin);
    if (page.test(name)) {
      text = adaptPage(name, text);
      count++;
    } else if (name === "llms.txt") {
      text = text.replace(/: .*\[уточнить\].*/g, ". Возможность выезда уточните у мастера.");
    }
    if (/впиши|\[уточнить|в редакторе|заглушками|перезвоним|\/api\/|\/admin\//i.test(text)) {
      throw Error("Проверьте публичный текст и ссылки в " + name);
    }
    writeFileSync(to, text, { flag: "wx" });
  } else {
    copyFileSync(from, to, constants.COPYFILE_EXCL);
  }
}
// Eleventy копирует шрифты без сопроводительных лицензий.
for (const font of ["GolosText", "Oswald", "Unbounded"]) {
  const name = "assets/fonts/OFL-" + font + ".txt";
  copyFileSync(join("src", name), join(output, name), constants.COPYFILE_EXCL);
}
writeFileSync(join(output, "robots.txt"), "User-agent: *\nDisallow: /\n", { flag: "wx" });
copyFileSync(new URL("./sites-forms.js", import.meta.url), join(output, "assets/js/forms.js"), constants.COPYFILE_EXCL);
console.log(`Sites: ${count} страниц в ${output}`);
