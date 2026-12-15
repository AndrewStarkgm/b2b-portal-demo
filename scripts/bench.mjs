// Время от действия до нарисованного списка в настоящем Chrome с задержкой сети.
// node scripts/bench.mjs [задержка, мс] [touch]   — touch: без наведения, как на телефоне
import { chromium } from "playwright-core";
const LAT = Number(process.argv[2] ?? 90), TOUCH = process.argv[3] === "touch";
const URL_ = process.env.DEMO_URL ?? "http://localhost:3100/demo/b2b";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const cdp = await page.context().newCDPSession(page);
await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: LAT, downloadThroughput: (50e6 / 8), uploadThroughput: (20e6 / 8) });
await page.addInitScript(() => { window.__s = []; addEventListener("b2b-shot", (e) => window.__s.push({ ...e.detail, kind: window.__kind ?? "загрузка", q: document.querySelector(".find input").value })); });
const all = [], wait = (ms) => page.waitForTimeout(ms);
const kind = (k) => page.evaluate((x) => { window.__kind = x; }, k);
const flush = async () => { all.push(...await page.evaluate(() => window.__s.splice(0))); };
async function click(sel, i = 0) {
  const el = page.locator(sel).nth(i);
  if (!(await el.count()) || !(await el.isVisible()) || !(await el.isEnabled())) return;
  await el.scrollIntoViewIfNeeded();
  if (TOUCH) { const b = await el.boundingBox(); await page.mouse.move(700, 5); await page.mouse.move(b.x + b.width / 2 - 8, b.y + b.height / 2 - 2); await page.mouse.down(); await wait(80); await page.mouse.up(); }
  else { const b = await el.boundingBox(); await page.mouse.move(b.x + b.width / 2 - 8, b.y + b.height / 2 - 2, { steps: 3 }); await wait(130 + Math.random() * 140); await page.mouse.down(); await page.mouse.up(); }
  await wait(650);
}
for (let round = 0; round < 3; round++) {
  await page.goto(URL_); await wait(900);
  for (const c of [1, 3, 4, 6, 8]) {
    await kind("раздел"); await click(".tree > div > button", c - 1);
    await kind("вид"); await click(".subs button", round % 4);
    await kind("фильтр"); await click(".vals button:not(.more)", 1 + round); await click(".vals button:not(.more)", 3 + round);
    await click("fieldset.opts label input", 0);
    await click("fieldset.opts:last-of-type label input", round);
    await kind("сброс фильтра"); await click(".chips button", 0);
    await flush();
  }
  await kind("цена и порядок");
  await page.locator(".tools select")[TOUCH ? "focus" : "hover"](); await wait(400); await page.locator(".tools select").selectOption("cheap"); await wait(500);
  await page.locator(".ctx select").first()[TOUCH ? "focus" : "hover"](); await wait(400); await page.locator(".ctx select").first().selectOption("snab"); await wait(500);
  await flush();
  await kind("печать"); await page.goto(URL_); await wait(1500); await kind("печать"); // поиск по всему каталогу
  for (const q of ["дверная ручка", "лампа gu10", "перчатки xl", "ключ разводной", "TK-1012"]) {
    await page.locator(".find input").fill(""); await wait(500); await page.evaluate(() => window.__s.splice(0));
    await page.locator(".find input").pressSequentially(q, { delay: 170 }); await wait(500); await flush();
  }
}
const st = (a) => { const t = a.map((x) => x.total).sort((x, y) => x - y), p = (k) => Math.round(t[Math.min(t.length - 1, Math.floor(t.length * k))]); return { действий: a.length, "половина до": p(0.5), "95% до": p(0.95), худшее: p(1), "в 100 мс": Math.round((t.filter((x) => x <= 100).length / t.length) * 100) + "%", "заранее": Math.round((a.filter((x) => x.from === "mem").length / a.length) * 100) + "%" }; };
console.log(`задержка сети ${LAT} мс, ${TOUCH ? "без наведения" : "с мышью"}`);
console.table({ ...Object.fromEntries([...new Set(all.map((x) => x.kind))].map((k) => [k, st(all.filter((x) => x.kind === k))])), ВСЕГО: st(all) });
if (process.env.MISS) console.log(all.filter((x) => x.total > 100).map((x) => `${x.kind}:«${x.q}» ${Math.round(x.total)}/${x.engine}`).join("\n"));
const e = all.map((x) => x.engine).sort((a, b) => a - b);
console.log("сервер вместе с поиском: половина до", e[e.length >> 1], "мс, 95% до", e[Math.floor(e.length * 0.95)], "мс");
await browser.close();
