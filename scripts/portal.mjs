// Проверка портала на запущенном демо: node scripts/portal.mjs — галочки, корзина, файл, заказ, согласование, роли. Снимки в shots/.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { chromium } from "playwright-core";
const U = process.env.DEMO_URL ?? "http://localhost:3100/demo/b2b";
const part = process.env.PART; // 1 каталог, заказ и роли; 2 своя цена, согласование, чат, доставка, шаблоны; 3 телефон
if (!part) { // без номера все три части идут одновременно, каждая в своём браузере
  const codes = await Promise.all(["1", "2", "3"].map((x) => new Promise((done) => { const c = spawn(process.execPath, [process.argv[1]], { env: { ...process.env, PART: x } }); let out = ""; c.stdout.on("data", (d) => (out += d)); c.stderr.on("data", (d) => (out += d)); c.on("close", (code) => { console.log(`— часть ${x}\n${out.trim()}`); done(code); }); })));
  process.exit(codes.some(Boolean) ? 1 : 0);
}
const br = await chromium.launch({ channel: "chrome", headless: true });
const cx = await br.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }), p = await cx.newPage(), bad = [];
p.on("console", (m) => { if (m.type() === "error") bad.push(m.text()); }); p.on("pageerror", (e) => bad.push(String(e))); p.on("response", (r) => { if (r.status() >= 400) bad.push(r.status() + " " + r.url()); });
const n = (s) => Number(s.replace(/[^\d,]/g, "").replace(",", ".")), ok = (t) => console.log("✓", t), txt = (s) => p.locator(s).first().innerText();
const shot = (name, full = false) => p.screenshot({ path: `shots/${name}.png`, fullPage: full });
const go = async (u) => { await p.goto(U + u); await p.waitForTimeout(700); };
const role = async (r) => { await p.locator(".strip [role=group] button", { hasText: r }).click(); await p.waitForTimeout(600); };
const tot = async (t) => n(await p.locator(".tots div", { hasText: t }).first().locator("dd").innerText());
const cartN = () => p.locator(".clist li").count();
// путь на 2 минуты и подсказка
const tour = p.locator("aside.tour"), next = async () => { const b = tour.getByText("Дальше", { exact: true }); await b.waitFor(); await b.click(); };

if (part === "1") {
// 0. путь на 2 минуты: пять раз «Дальше» от приглашения до счёта; сам нажал нужную кнопку — шаг тоже засчитан
const at = (n) => tour.getByText(`Шаг ${n} из 5`).waitFor();
await go("/"); await tour.getByText("Начать").click(); await at(1); await p.locator("[data-tour]").waitFor(); await shot("tour-1");
await p.locator(".hand").waitFor(); assert.equal(await p.locator(".find input").inputValue(), "ключ разводной"); await p.locator("[data-tour]").click(); await at(2); await p.waitForSelector(".up tbody tr"); assert.match(await txt(".sumline"), /Нашли 6 из 7/); await shot("tour-2");
await next(); await at(3); await shot("tour-3"); await next(); await at(4); await shot("tour-4"); await next(); await at(5); await next();
await p.waitForURL(/doc\/schet/); assert.match(await txt(".doc h1"), /Счёт на оплату/); await tour.getByText("Готово").waitFor(); await shot("tour-5"); ok("путь на 2 минуты: от поиска до счёта");
await go("/"); await p.locator(".to-tour").click(); await at(1); await go("/lk"); await tour.getByText("Вернуться к шагу").click(); await p.waitForURL(/\?q=/); await at(1);
await tour.getByText("Закончить").click(); assert.equal(await tour.count(), 0); ok("с пути можно уйти, вернуться и закончить его");
await go("/lk"); await p.getByText("Начать заново").click(); await p.waitForTimeout(600); await tour.getByText("Посмотрю сам").click();

// 1. галочки
await go("/?cat=1");
for (const u of ["/", "/?cat=1", "/?cat=7", "/?cat=9", "/promo", "/lk"]) { await go(u); assert.doesNotMatch(await p.locator("body").innerText(), /amazon|solimo|denali|\bumi\b|eono/i, "настоящая марка на " + u); }
await p.goto(U + "/sources"); assert.match(await p.locator("main").innerText(), /Amazon Berkeley Objects[^]*Creative Commons/); ok("марки вымышленные, источник фото назван");
if (U.includes("localhost")) { // на боевом адресе форма отправляет настоящую заявку
await go("/show"); await p.locator(".sh-f .btn").click(); assert.equal(await p.locator(".sh-f em").count(), 3);
await p.fill(".sh-f [name=name]", "Павел"); await p.locator(".sh-f [name=phone]").pressSequentially("89131234567"); await p.fill(".sh-f [name=goods]", "крепёж"); await p.locator(".sh-f .btn").click();
assert.match(await txt(".thanks"), /никуда не ушли/); ok("заявка проверяет поля и без адреса приёма ничего не отправляет");
}
await go("/?cat=1");
const ck = p.locator(".rows .ck input");
await ck.nth(0).check(); await ck.nth(3).click({ modifiers: ["Shift"] });
assert.match(await txt(".bulk p"), /Выбрано 4/); ok("галочки и промежуток с Shift");
await p.locator(".rows .row").nth(0).getByLabel("Больше").click();
await shot("select");
await p.locator(".bulk .add").click(); await p.waitForTimeout(200);
assert.equal(await p.locator(".bulk").count(), 0);
await p.locator(".pick-all input").check(); assert.match(await txt(".bulk p"), /Выбрано 50/);
await p.getByText("Снять выбор").click();
await ck.nth(0).check(); await ck.nth(1).check(); await p.locator(".bulk").getByText("В избранное").click();
await go("/cart"); assert.equal(await cartN(), 4); ok("четыре отмеченных товара в корзине");
assert.equal(n(await p.locator(".clist .qty input").first().inputValue()) > 1, true, "количество из строки");

// 2. список и акции
await p.locator("#list summary").click(); await p.getByText("Показать на примере").click(); await p.waitForSelector(".up tbody tr");
assert.match(await txt(".sumline"), /Нашли 6 из 7/); await shot("list");
await p.locator(".up .add").click(); await p.waitForTimeout(300);
assert.ok(await p.getByText("От 20 шт. −7%").count(), "цена от объёма"); ok("заявка списком: 6 из 7, скидка за объём");
await go("/promo"); for (let i = 0; i < 4; i++) await p.locator(".promos .add").nth(i).click(); await shot("promo", true);
await go("/cart"); assert.ok(await p.getByText("Подарок за 1 ₽").count()); assert.ok(await p.getByText("Набор −10%").count()); ok("подарок и набор посчитаны");
const parts = (await p.locator(".clist .cs b").allInnerTexts()).map(n).reduce((a, b) => a + b, 0), sum = n(await txt(".sum .big dd"));
assert.equal(parts, sum); await shot("checkout", true); ok("сумма строк равна итогу");

// 3. заказ → согласование → счёт → отгрузка → долг
await p.getByPlaceholder("необязательно, попадёт в документы").fill("Т-77"); await p.locator(".sum .add").click(); await p.waitForTimeout(300);
const no = (await txt("h1")).match(/№ (\d+)/)[1]; await shot("placed");
await go(`/lk/doc/schet/${no}`); assert.match(await txt("main"), /ещё не готов/); ok("до согласования счёта нет");
await go("/lk/money"); const debt0 = await tot("Долг"), rows = (await p.locator(".lkb table").first().locator("tbody td:last-child b").allInnerTexts()).map(n).reduce((a, b) => a + b, 0);
assert.equal(debt0, rows); assert.ok(debt0 > 0 && debt0 < await tot("Лимит")); await shot("money", true); ok("долг равен неоплаченным УПД");
await go("/lk"); await shot("lk", true);
await role("Менеджер"); await shot("manager", true); await go(`/lk/orders/${no}`);
await p.getByText("Согласовать и открыть счёт").click(); await p.getByText("Отгрузить", { exact: true }).click(); await p.waitForTimeout(200); await shot("manager-order", true);
await go("/lk/ships"); await p.getByLabel(`Накладная для заказа ${no}`).fill("12345"); await p.locator(`form:has([aria-label="Накладная для заказа ${no}"]) button`).click(); await shot("ships");
await role("Дилер"); await go(`/lk/orders/${no}`); assert.match(await txt(".lkb"), /12345/); await shot("order", true);
await go(`/lk/doc/schet/${no}`); assert.equal(n((await txt(".doc p.n b"))), sum); await shot("invoice", true);
await go("/lk/money"); assert.equal(await tot("Долг"), debt0 + sum); ok("после отгрузки долг вырос ровно на заказ");
await go(`/lk/doc/akt/365`); assert.equal(n((await p.locator(".doc tr:last-child td.n b").innerText())), debt0 + sum); ok("акт сверки сходится с долгом");

// 4. прайс: скачали, заполнили на двух листах, загрузили обратно
await go("/lk/price"); const [dl] = await Promise.all([p.waitForEvent("download"), p.locator(".price-box .add").click()]);
await dl.saveAs("data/price-test.xlsx");
const { unzipSync, zipSync, strFromU8, strToU8 } = await import("fflate"), z = unzipSync(new Uint8Array(fs.readFileSync("data/price-test.xlsx")));
const want = [];
for (const s of ["xl/worksheets/sheet4.xml", "xl/worksheets/sheet6.xml"]) { let k = 0; z[s] = strToU8(strFromU8(z[s]).replace(/<row r="(\d+)">((?:(?!<\/row>).)*?TK-(\d{6})(?:(?!<\/row>).)*?)<c r="H\1" s="5"\/>/g, (m, r, a, sku) => (k++ < 2 ? (want.push("TK-" + sku), `<row r="${r}">${a}<c r="H${r}" s="5"><v>10</v></c>`) : m))); }
assert.equal(want.length, 4); fs.writeFileSync("data/price-filled.xlsx", zipSync(z));
await go("/cart#list"); await p.locator("#list input[type=file]").setInputFiles("data/price-filled.xlsx"); await p.waitForSelector(".up tbody tr");
const got = await p.locator(".up tbody tr td:nth-child(2)").allInnerTexts(); assert.equal(got.length, 4); for (const w of want) assert.ok(got.some((g) => g.includes(w)), w); ok("прайс скачан, заполнен на двух листах и прочитан");

// 5. прочие разделы
await go("/lk/bought"); assert.ok(await p.locator(".due li").count() > 0); await shot("bought", true);
await go("/lk/fav"); await p.getByText("Сравнить").last().click(); await p.waitForTimeout(700); assert.ok(await p.locator(".cmp tbody tr").count() > 3); await shot("compare", true);
await go("/lk/company"); await p.getByLabel("Новый адрес").fill("г. Красноярск, ул. Новая, 5"); await p.locator("form.inl button").first().click(); await shot("company", true);
await go("/lk/orders"); const [x] = await Promise.all([p.waitForEvent("download"), p.getByText("Выгрузить в Excel").click()]); await x.saveAs("data/orders-test.xlsx"); await shot("orders", true);
await go("/lk/help"); await shot("help"); ok("разделы кабинета открываются");

// 6. менеджер: дилеры, просмотр без заказа, заказ за дилера; гость
await role("Менеджер"); await go("/lk/dealers"); await shot("dealers");
await p.getByText("Войти как дилер").nth(2).click(); await p.waitForTimeout(700); assert.ok(await p.locator(".spy").count());
await go("/?cat=2"); assert.ok(await p.locator(".rows .add").first().isDisabled()); ok("в режиме просмотра заказать нельзя");
await p.getByText("Вернуться к себе").click(); await p.waitForTimeout(600);
await p.getByText("Заказ за дилера").nth(1).click(); await p.waitForTimeout(900);
const pb = n(await txt(".rows .pr b")); await p.locator(".rows .add").first().click(); await go("/cart"); assert.equal(await cartN(), 1); await p.locator(".sum .add").click(); await p.waitForTimeout(300);
assert.match(await txt(".thanks"), /Счёт выставлен/); ok(`заказ за дилера по его цене ${pb} ₽, счёт сразу`);
await role("Гость"); await go("/"); await p.waitForTimeout(500); assert.equal(await p.locator(".rows .add").count(), 0); assert.equal(await p.locator(".gain").count(), 0); await shot("guest");
await go("/lk"); await p.locator(".sum .add").click(); await p.waitForTimeout(200); await role("Менеджер"); await go("/lk/requests"); await p.getByText("Открыть опт").first().click(); await go("/lk/dealers"); assert.ok(await p.getByText("Инструмент у дома").count()); ok("гость подал заявку, менеджер открыл опт");
await p.getByText("Начать заново").click(); await p.waitForTimeout(600); await go("/cart"); assert.equal(await cartN(), 0); ok("сброс");

}
if (part === "2") {
await go("/"); await tour.getByText("Посмотрю сам").click();
// 6а. своя цена: просьба из корзины → цена менеджера → заказ в одно нажатие
await go("/cart"); await p.getByText("Показать на примере").click(); await p.waitForSelector(".up tbody tr"); await p.locator(".up .add").click(); await p.waitForTimeout(300);
assert.ok(await p.getByText("Свою цену можно запросить").count() || await p.getByText("Запросить свою цену").count());
await p.locator(".clist .qty input").first().fill("200"); await p.locator(".clist .qty input").first().press("Enter"); await p.waitForTimeout(300);
const full = n(await txt(".sum .big dd")); assert.ok(full >= 30000, `сумма ${full}`);
await p.getByText("Запросить свою цену").click(); await p.locator(".bidask").getByText("7%").click(); await p.getByLabel("Почему просите скидку").fill("Берём на объект"); await shot("bid-ask", true); await p.getByText("Отправить запрос").click();
await p.waitForURL(/lk\/bids\/13/); await p.getByText("Ответить за менеджера").click(); await p.getByText("Отправить цену").waitFor(); await shot("bid-reply", true);
await p.locator(".tabs.flat").getByText("5%").click(); await p.getByText("Отправить цену").click(); await p.getByText("Посмотреть глазами дилера").click(); await p.waitForTimeout(300);
const deal = n(await txt(".bidgo p b")); assert.ok(deal < full && deal > full * 0.94, `${full} → ${deal}`); await shot("bid-deal", true);
await go("/lk"); assert.ok(await p.getByText("Менеджер ответил ценой").count()); await go("/lk/bids/13"); await p.getByText("Заказать по этой цене").click(); await p.waitForURL(/lk\/orders\//);
assert.equal(n((await txt(".head .tot")).split(", ")[1]), deal); assert.match(await txt(".lkb"), /Счёт на оплату/); assert.match(await txt(".goods"), /Цена по запросу № 13/); await shot("bid-order", true);
await go("/cart"); assert.equal(await cartN(), 0); await go("/lk/bids/13"); assert.equal(await p.getByText("Заказать по этой цене").count(), 0); ok("своя цена: просьба, ответ менеджера, заказ и счёт на ту же сумму");

// 6б. заказ выше лимита закупщика: руководитель → менеджер → счёт
await go("/"); await p.getByText("Начать заново").click(); await p.waitForTimeout(600); await tour.getByText("Посмотрю сам").click();
await role("Менеджер"); await go("/lk/orders"); const seen = await p.locator(".lkb").innerText(); assert.doesNotMatch(seen, /руководител/i); await role("Дилер");
const fill = async (q) => { await go("/lk"); await go("/cart#list"); await p.locator(".up textarea").fill(`TK-101430 ${q}`); await p.getByText("Найти в каталоге").click(); await p.waitForSelector(".up tbody tr"); await p.locator(".up .add").click(); await p.waitForTimeout(300); };
await fill(400); assert.match(await txt(".sum .add"), /Отправить руководителю/); await shot("boss-cart", true); await p.locator(".sum .add").click(); await p.waitForTimeout(300);
const bn = (await txt("h1")).match(/№ (\d+)/)[1]; assert.match(await txt("h1"), /ждёт руководителя/);
await role("Менеджер"); await go(`/lk/orders/${bn}`); assert.match(await txt("h1"), /не найден/); await go(`/lk/doc/schet/${bn}`); assert.match(await txt("main"), /ещё не готов/); await go("/lk"); await role("Дилер");
await go(`/lk/orders/${bn}`); await shot("boss-wait", true); await p.getByText("Ответить за руководителя").click(); await p.waitForTimeout(300); assert.ok(await p.locator(".spy").count()); await shot("boss-head", true);
await go("/lk"); assert.ok(await p.getByText("Ждут вашего подтверждения").count()); await shot("boss-home", true);
await go(`/lk/orders/${bn}`); await p.getByRole("button", { name: "Подтвердить заказ" }).click(); await p.waitForTimeout(300); assert.match(await txt(".steps .now"), /На согласовании/); assert.match(await txt(".lkb"), /Подтвердил руководитель: Марина Белова/);
await role("Менеджер"); await go(`/lk/orders/${bn}`); await p.getByText("Согласовать и открыть счёт").click(); await role("Дилер"); await go(`/lk/doc/schet/${bn}`); assert.match(await txt(".doc h1"), /Счёт/); ok("выше лимита закупщика: руководитель, потом менеджер, потом счёт");
await go("/lk/company"); assert.equal(await p.locator("input.max").count(), 0); await p.getByText("Войти как руководитель").click(); await p.locator("input.max").first().fill("20000"); await p.locator("input.max").first().press("Enter"); await p.waitForTimeout(200); await shot("boss-company", true);
await p.getByText("Вернуться к закупщику").click(); await fill(40); await p.locator(".sum .add").click(); await p.getByText("Ответить за руководителя").click(); await p.getByText("Вернуть закупщику").click(); await p.getByLabel("Почему возвращаете").fill("Хватит двадцати"); await p.getByText("Вернуть закупщику").click(); await p.waitForTimeout(300);
assert.match(await txt(".thanks"), /Хватит двадцати/); ok("лимит меняет только руководитель, заказ можно вернуть с причиной");
await fill(40); assert.match(await txt(".sum .add"), /Оформить заказ/); ok("руководитель заказывает без подтверждения");

// 6в. менеджер и чат: ответ по заказу, ненайденное из заявки, ответ за менеджера
await go("/"); await p.getByText("Начать заново").click(); await p.waitForTimeout(600); await tour.getByText("Посмотрю сам").click();
await go("/lk"); assert.match(await txt(".mgr .btn"), /Новых сообщений: 1/); await p.locator(".mgr .btn").click(); await p.waitForSelector(".msgs"); await p.waitForTimeout(400); assert.equal(await p.locator(".menu a", { hasText: "Мой менеджер" }).locator("i").count(), 0); await shot("chat", true);
await go("/lk/orders"); await p.locator(".orders tr", { hasText: "трек-номер" }).first().locator("a").first().click(); await p.getByText("Спросить менеджера об этом заказе").click(); await p.waitForSelector(".msgs"); await p.getByText("Когда отгрузка?").click();
await p.getByText("печатает").waitFor(); await p.waitForTimeout(1800); assert.match(await p.locator(".msg").last().innerText(), /отправили .*накладная \d+/s);
await go("/cart#list"); await p.getByText("Показать на примере").click(); await p.getByText("Спросить менеджера о ненайденном").click(); await p.waitForTimeout(1700); await go("/lk/chat"); assert.match(await txt(".msgs"), /домкрат гидравлический 3 т, 1 шт\./);
await p.getByLabel("Сообщение").fill("Успеете до пятницы?"); await p.getByRole("button", { name: "Отправить", exact: true }).click(); await p.getByText("ответить самому за менеджера").click(); await p.waitForTimeout(1800); await go("/lk/chat"); await shot("chat-list", true);
await p.locator(".talks a", { hasText: "Мастерская" }).click(); await p.waitForSelector(".msgs"); assert.match(await p.locator(".msg").last().innerText(), /Успеете до пятницы/); await p.getByText("Отгрузим завтра, накладную пришлю сюда.").click(); await shot("chat-staff", true);
await p.getByText("Посмотреть глазами дилера").click(); await p.waitForTimeout(400); await go("/lk/chat"); assert.match(await p.locator(".msg").last().innerText(), /Отгрузим завтра/); ok("чат: ответ по заказу, ненайденное менеджеру, ответ за менеджера");

// 6г. доставка и бумаги: сборка → отправлен → трек-номер → получен → акт о расхождениях уменьшает долг
await go("/"); await p.getByText("Начать заново").click(); await p.waitForTimeout(600); await tour.getByText("Посмотрю сам").click();
await go("/lk"); assert.deepEqual((await p.locator(".going .badge").allInnerTexts()).sort(), ["В пути", "Отправлен", "Сборка"]); await shot("going", true);
await fill(10); await p.locator(".sum .add").click(); await p.waitForTimeout(300); const dn = (await txt("h1")).match(/№ (\d+)/)[1], now = () => txt(".steps .now");
await role("Менеджер"); await go(`/lk/orders/${dn}`); await p.getByText("Согласовать и открыть счёт").click(); await p.getByText("Начать сборку").click(); await p.waitForTimeout(200); assert.match(await now(), /Сборка/);
await p.getByText("Отгрузить", { exact: true }).click(); await p.waitForTimeout(200); assert.match(await now(), /Отправлен/); await p.getByText("Прикрепить накладную").click(); await p.getByLabel(`Накладная для заказа ${dn}`).fill("40999111"); await p.locator(`form:has([aria-label="Накладная для заказа ${dn}"]) button`).click();
await role("Дилер"); await go(`/lk/orders/${dn}`); assert.match(await now(), /В пути/); assert.match(await txt(".cargo"), /40999111[^]*Принят на складе/); await shot("road", true);
await go(`/lk/doc/tn/${dn}`); assert.match(await txt(".doc h1"), /накладная № 40999111/); await shot("tn", true);
await go("/lk/money"); const was = await tot("Долг"); await go(`/lk/orders/${dn}`); await p.getByText("Груз получен").click(); await p.getByText("Заявить расхождение").click(); await p.getByLabel("Сколько штук").fill("2"); await p.getByText("Составить акт").click(); await p.waitForTimeout(1800);
await go(`/lk/doc/rash/${dn}`); const cut = n(await p.locator(".doc tbody td").last().innerText()); assert.match(await txt(".doc"), /Ждёт решения/);
await go("/lk"); await role("Менеджер"); await go(`/lk/orders/${dn}`); await p.getByText("Принять акт").click(); await p.waitForTimeout(200); await role("Дилер"); await go("/lk/money"); assert.equal(await tot("Долг"), was - cut);
await go("/lk/doc/akt/365"); assert.equal(n(await p.locator(".doc tr:last-child td.n b").innerText()), was - cut); ok("доставка по этапам, трек-номер, накладная, акт о расхождениях и сверка сходятся");
await go("/lk/docs"); await p.locator(".tabs button", { hasText: "Акты" }).click(); assert.equal(await p.locator(".docs tbody tr").count(), 1); await p.locator(".tabs button", { hasText: "Все" }).click(); await p.getByLabel("Поиск по документам").fill("40999111"); assert.equal(await p.locator(".docs tbody tr").count(), 1); await p.getByLabel("Поиск по документам").fill(""); await shot("docs", true);
for (const h of await p.locator(".docs tbody td:first-child a").evaluateAll((a) => a.slice(0, 12).map((x) => x.getAttribute("href")))) { await p.goto(new URL(h, U).href); await p.waitForSelector(".doc"); assert.doesNotMatch(await txt(".doc"), /ещё не готов/, h); } ok("документы из списка открываются");

// 6д. шаблоны: сохранить из корзины и из заказа, поправить, заказать одним нажатием
await go("/"); await p.getByText("Начать заново").click(); await p.waitForTimeout(600); await tour.getByText("Посмотрю сам").click();
await fill(10); await p.getByText("Сохранить как шаблон").click(); await p.getByLabel("Название шаблона").fill("Молотки"); await p.getByLabel("Название шаблона").press("Enter"); await p.waitForTimeout(200);
await go("/lk/sets"); assert.equal(await p.locator(".set-c").count(), 3); await shot("sets", true); const one = p.locator(".set-c", { hasText: "Молотки" });
await one.getByText("Изменить").click(); await one.locator(".q").fill("20"); await one.locator(".q").press("Enter"); await one.getByText("Готово").click(); const ss = n(await one.locator(".set-s b").innerText()); assert.equal(ss, 20 * 701);
await one.getByText("Заказать сейчас").click(); await p.waitForURL(/lk\/orders\//); assert.equal(n((await txt(".head .tot")).split(", ")[1]), ss); await go("/cart"); assert.equal(await cartN(), 1); ok("шаблон: заказ одним нажатием, корзина на месте");
await go("/lk/orders"); await p.locator(".orders a").nth(3).click(); await p.waitForTimeout(500); await p.getByText("Сохранить как шаблон").click(); await p.getByLabel("Название шаблона").fill("молотки"); await p.locator(".saveset .btn").click(); await go("/lk/sets"); assert.equal(await p.locator(".set-c").count(), 3); // то же имя — обновили
const first = p.locator(".set-c").first(); await first.getByText("Изменить").click(); await first.getByText("Удалить шаблон").click(); await p.waitForTimeout(200); assert.equal(await p.locator(".set-c").count(), 2); ok("шаблон из прошлого заказа, обновление и удаление");

// 6е. второй показ: сразу по кнопке «Дальше», потом повтор на уже потраченных данных
await go("/"); await p.getByText("Начать заново").click(); await p.waitForTimeout(600); await tour.getByText("Посмотрю сам").click();
await p.locator(".foot").getByText("Скидка, согласование").click();
for (const k of [1, 2, 3, 4]) { await tour.getByText(`Шаг ${k} из 4`).waitFor(); await next(); }
await tour.getByText("теперь попробуйте сами").waitFor(); assert.match(await txt(".msgs"), /Когда приедет груз\?/); assert.equal(await p.locator(".spy").count(), 0);
await go("/lk/orders"); assert.equal(await p.locator(".orders .badge.boss").count(), 0); await p.locator(".foot").getByText("Скидка, согласование").click();
await p.waitForURL(/lk\/bids\/11/); await tour.getByText("Шаг 1 из 4").waitFor(); await p.getByText("Заказать по этой цене").waitFor(); await tour.getByText("Закончить").click(); ok("второй показ: скидка, директор, груз, чат; повторный запуск собирает демо заново");

}
if (part === "3") {
// 7. телефон: лишней ширины нет
const m = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), q = await m.newPage();
q.on("pageerror", (e) => bad.push(String(e)));
await q.goto(U + "/"); await q.locator(".tour").getByText("Начать").click();
for (let i = 1; i < 6; i++) { await q.getByText(`Шаг ${i} из 5`).waitFor(); await q.locator("[data-tour]").waitFor(); await q.waitForTimeout(500);
  const [a, b] = await q.evaluate(() => [document.querySelector("[data-tour]").getBoundingClientRect().bottom, document.querySelector(".tour").getBoundingClientRect().top]); await q.screenshot({ path: `shots/m-tour-${i}.png` });
  assert.ok(a <= b, `шаг ${i}: подсказка закрывает кнопку, ${a} > ${b}`); assert.ok(await q.evaluate(() => document.documentElement.scrollWidth) <= 390); await q.locator(".tour").getByText("Дальше", { exact: true }).click(); }
await q.waitForURL(/doc\/schet/); ok("телефон: путь пройден, подсказка не закрывает кнопки");
await q.goto(U + "/lk"); await q.evaluate(() => localStorage.clear()); await q.goto(U + "/"); await q.locator(".tour").getByText("Посмотрю сам").click();
for (const u of ["/", "/?cat=1", "/promo", "/lk/bids", "/lk/bids/11", "/lk/chat", "/lk/docs", "/lk/sets", "/lk", "/lk/orders", "/lk/money", "/lk/bought", "/lk/company", "/lk/orders/3256", "/lk/fav", "/cart"]) {
  await q.goto(U + u); await q.waitForTimeout(700);
  if (u === "/?cat=1") { await q.locator(".rows .ck input").nth(0).check(); await q.locator(".rows .ck input").nth(1).check(); await q.waitForTimeout(150); await q.screenshot({ path: "shots/m-select.png" }); await q.locator(".bulk .add").click(); await q.waitForTimeout(200); }
  const w = await q.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert.ok(w[0] <= 390, `${u}: ширина ${w}`);
  if (["/lk", "/cart"].includes(u)) await q.screenshot({ path: `shots/m${u.replaceAll("/", "-")}.png`, fullPage: true });
}
ok("телефон: ширина в порядке");
assert.equal(await q.locator(".clist li").count(), 2);
await q.locator(".gobar a").click(); await q.waitForTimeout(300); await q.locator(".sum .add").click(); await q.waitForTimeout(300); assert.match(await q.locator("h1").innerText(), /оформлен/);
await q.locator(".dock a", { hasText: "Заказы" }).click(); await q.waitForSelector(".orders tbody tr"); await q.locator(".dock a", { hasText: "Каталог" }).click(); await q.waitForSelector(".cats-s"); await q.locator(".cats-s li button").nth(5).click(); await q.waitForTimeout(500); assert.match(await q.locator("h1").innerText(), /Лампы/);
await q.locator(".vw").click(); assert.equal(await q.locator(".rows.m-list").count(), 1); await q.locator(".dock a", { hasText: "Главная" }).click(); await q.waitForTimeout(500); await q.waitForSelector(".banners");
await q.locator(".again-s button").first().click(); await q.waitForTimeout(200); assert.equal(await q.locator(".dock i").innerText(), "1"); ok("телефон: заказ, нижнее меню, разделы, дозаказ с главной");
}
if (part === "1") for (const f of ["price-test", "price-filled", "orders-test"]) if (!process.env.KEEP) fs.rmSync(`data/${f}.xlsx`, { force: true });
assert.deepEqual(bad, []); ok("ошибок в браузере нет");
await br.close();
