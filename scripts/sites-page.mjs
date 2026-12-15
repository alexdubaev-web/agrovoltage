import { JSDOM } from "jsdom";

// Одни и те же фразы встречаются в тексте, атрибутах и FAQPage.
const wording = [
  ["Оставить заявку", "Подготовить заявку"],
  ["оставьте заявку", "подготовьте заявку"],
  ["позвоните или оставьте форму — модель машины и что не работает", "назовите по телефону модель машины и опишите поломку"],
  ["или заполните форму. Перезвоним в рабочее время.", "и опишите поломку. Текст заявки можно заранее подготовить и скопировать на сайте."],
  ["Да, генератор, стартер или блок управления можно передать отдельно. Как упаковать и отправить — в разделе «Доставка».", "Уточните у мастера, можно ли передать узел отдельно и как его упаковать."],
  ["Да, снятые генераторы и стартеры принимаем отдельно. Условия — в разделе «Доставка».", "Возможность и условия передачи генератора согласуйте с мастером."],
  ["Да, снятый блок можно передать отдельно. Как — в разделе «Доставка».", "До отправки уточните у мастера возможность приёма и требования к упаковке."],
  ["Обычная проверка — от одного до трёх часов.", "Время зависит от неисправности."],
  ["Обычно от одного до трёх рабочих дней.", "Уточните срок у мастера после диагностики."],
  ["[уточнить] Срок и условия гарантии записываем в акт.", "Уточните у мастера, предусмотрена ли гарантия для вашей работы и на каких условиях."],
  ["[уточнить] Зачтётся ли диагностика в ремонт, скажем до начала работ.", "До начала работ уточните у мастера, входит ли диагностика в стоимость ремонта."],
  ["Диагностика на выезде или при передаче машины — [уточнить]", "Согласование места диагностики с мастером"],
  ["Ремонт обмоток [уточнить]", "Оценка возможности ремонта обмоток"],
  ["Ремонт цепи питания блока управления [уточнить объём]", "Ремонт цепи питания блока управления в согласованном объёме"],
  ["Решаем: ремонт на месте или другой вариант — [уточнить]", "Определяем, возможен ли ремонт на месте"],
  ["Где пройдёт ремонт — [уточнить].", "Место ремонта согласуйте с мастером."],
  ["Выезжаем к технике или принимаем её — [уточнить].", "Место ремонта согласуйте с мастером."],
  ["Выезд к машине согласуем по телефону, условия [уточнить].", "Возможность и условия выезда уточните по телефону."],
  ["Тестовая карточка: артикул, цена и наличие условные, их меняют в редакторе.", "Артикул, цена и наличие приведены для примера."],
  ["Перед заказом менеджер сверит совместимость по VIN или серийному номеру машины.", "Сверьте совместимость с мастером по серийному номеру машины."],
];

const documents = {
  "dostavka/index.html": {
    description: "Как согласовать получение запчастей для John Deere в Ставропольском и Краснодарском краях. Что уточнить перед передачей узла на ремонт.",
    lead: "Перед поездкой или отправкой детали позвоните мастеру и согласуйте способ передачи.",
    body: `<h2>Как получить запчасти</h2>
      <p>Назовите населённый пункт и артикул. Уточните, возможна ли доставка или самовывоз, сколько это стоит и где можно получить заказ.</p>
      <h2>Сроки и оплата</h2>
      <p>Наличие, срок получения и способ оплаты уточните у мастера. Онлайн-оплаты на сайте нет.</p>
      <h2>Как передать узел на ремонт</h2>
      <ol><li>Назовите модель машины, маркировку узла и признаки неисправности.</li>
      <li>Уточните, можно ли передать узел отдельно.</li>
      <li>Согласуйте место, время и упаковку до отправки.</li></ol>`,
  },
  "politika-konfidencialnosti/index.html": {
    description: "Как сайт АГРОВОЛЬТАЖ работает с текстом заявки и составом корзины. Где хранятся выбранные детали и что происходит при копировании и звонке.",
    lead: "Текст заявки вы готовите в своём браузере. Для связи с мастером позвоните по телефону.",
    body: `<h2>Текст заявки</h2>
      <p>Форма не отправляет сообщение мастеру. При копировании текст попадает в буфер обмена вашего устройства. Не указывайте личные данные в описании поломки.</p>
      <h2>Корзина</h2>
      <p>Браузер сохраняет выбранные детали и количество на устройстве. Удалите позиции из корзины или очистите данные сайта в браузере.</p>
      <h2>Поиск и карта</h2>
      <p>Запрос по каталогу виден в адресной строке и может сохраниться в истории браузера. Карта на странице контактов загружается с сайта Яндекса по нажатию кнопки.</p>`,
  },
  "soglasie/index.html": {
    description: "Как подготовить заявку на ремонт техники John Deere или список запчастей. Какие данные копируются на устройстве и как связаться с мастером.",
    lead: "Для подготовки текста заявки не требуется вводить имя и телефон.",
    body: `<h2>Что происходит при копировании</h2>
      <p>Вы копируете описание задачи и, при заказе из корзины, список выбранных запчастей с количеством. Сайт не отправляет эти сведения мастеру.</p>
      <h2>Как передать заявку</h2>
      <p>Позвоните мастеру. Вы сами решаете, какие сведения сообщить при разговоре. Копирование текста не означает согласия на обработку персональных данных.</p>`,
  },
  "kontakty/index.html": {
    description: "Телефон мастера по электрике и кондиционерам John Deere в Ставропольском и Краснодарском краях. Что подготовить к звонку и как согласовать выезд.",
  },
  "korzina/index.html": {
    description: "Проверьте количество запчастей для техники John Deere и скопируйте состав заказа. Наличие, совместимость и стоимость уточните у мастера по телефону.",
  },
};

function adaptForm(form, phone) {
  const field = form.querySelector("textarea").closest(".field");
  const area = field.querySelector("textarea");
  area.rows = 3;
  area.setAttribute("aria-describedby", form.id + "-status");
  field.querySelector(".field__error").remove();
  if (form.id === "lead-modal") field.querySelector("label").textContent = "Модель машины и задача";
  const title = form.querySelector(".lead-form__title");
  const order = form.dataset.leadForm === "order";
  form.removeAttribute("action");
  form.setAttribute("method", "dialog");
  form.replaceChildren(field);
  if (title) form.prepend(title);
  if (form.id !== "lead-modal") {
    const hint = form.ownerDocument.createElement("p");
    hint.className = "muted";
    hint.textContent = order ? "Скопируйте список деталей с количеством. Заказ принимаем по телефону." : "Скопируйте текст для звонка. Заявки принимаем по телефону.";
    form.append(hint);
  }
  form.insertAdjacentHTML("beforeend", `<button type="button" class="btn btn--primary" data-copy>${order ? "Скопировать заказ" : "Скопировать заявку"}</button>
    <div class="form-status" role="status" id="${form.id}-status" aria-live="polite"></div>`);
  const call = phone.cloneNode(true);
  call.className = "btn btn--ghost";
  call.textContent = "Позвонить";
  form.append(call);
}

export function adaptPage(name, html) {
  for (const [before, after] of wording) html = html.replaceAll(before, after);
  const dom = new JSDOM(html);
  const doc = dom.window.document;
  const find = (selector) => doc.querySelector(selector);
  if (!find('meta[name="robots"]')) doc.head.insertAdjacentHTML("beforeend", '<meta name="robots">');
  find('meta[name="robots"]').content = "noindex,nofollow";
  const page = documents[name];
  if (page) {
    for (const meta of doc.querySelectorAll('meta[name="description"], [property="og:description"], [name="twitter:description"]')) {
      meta.content = page.description;
    }
    if (page.body) {
      find("main .lead").textContent = page.lead;
      find(".doc-body").innerHTML = page.body;
    }
  }

  const footer = find(".site-footer__bottom p");
  if (footer.querySelector(".placeholder")) footer.textContent = footer.textContent.split(" Оператор:")[0];
  if (name === "kontakty/index.html") {
    find(".contact-list").innerHTML = "<div><dt>Место и время встречи</dt><dd>Согласуйте с мастером по телефону до поездки.</dd></div>";
  }
  if (name === "o-kompanii/index.html") {
    const placeholder = find(".doc-body .placeholder");
    if (placeholder) placeholder.closest("p").textContent = "Реквизиты для оформления документов уточните по телефону.";
  }
  if (find("#places-title") && find("#places-title + ul").textContent.includes("[уточнить]")) {
    find("#places-title + ul").outerHTML = "<p>Назовите мастеру ближайший населённый пункт и место, где стоит техника. Уточните возможность выезда и расстояние по телефону.</p>";
  }

  // Условные цены и иллюстрации не должны стать предложением о продаже в поисковой выдаче.
  for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
    const ld = JSON.parse(script.textContent);
    for (const entry of ld["@graph"] || []) {
      if (entry.address?.streetAddress?.startsWith("[")) delete entry.address.streetAddress;
    }
    if (ld["@type"] === "Product" && find("[data-product] .badge--demo")) {
      if (html.includes("Артикул, цена и наличие приведены для примера.")) delete ld.offers;
      if (ld.offers) delete ld.offers.availability;
      delete ld.image;
    }
    if (ld["@type"] === "Service" && find(".service-page .badge--demo")) delete ld.offers;
    script.textContent = JSON.stringify(ld).replaceAll("<", "\\u003c");
  }

  find("[data-cart-sent]")?.remove();
  const phone = find(".modal__lead a[href^='tel:']");
  phone.parentElement.replaceChildren("Скопируйте текст для звонка. Заявки принимаем по телефону ", phone, ".");
  for (const form of doc.querySelectorAll(".lead-form")) adaptForm(form, phone);
  const result = dom.serialize();
  dom.window.close();
  return result;
}
