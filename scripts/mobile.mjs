// Снимки на телефоне: node scripts/mobile.mjs <папка>
import fs from "node:fs";
import { chromium } from "playwright-core";
const dir = process.argv[2] ?? "shots/mobile";
fs.mkdirSync(dir, { recursive: true });
const U = process.env.DEMO_URL ?? "http://localhost:3100/demo/b2b";
const pages = { home: "/", section: "/?cat=1", list: "/?cat=1&sub=103", promo: "/promo", cart: "/cart", lk: "/lk", orders: "/lk/orders", bought: "/lk/bought", money: "/lk/money", company: "/lk/company" };
const br = await chromium.launch({ channel: "chrome", headless: true });
const cx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, locale: "ru-RU" }), p = await cx.newPage();
for (const [k, u] of Object.entries(pages)) {
  try {
    await p.goto(U + u, { waitUntil: "load", timeout: 45000 }); await p.waitForTimeout(700);
    await p.screenshot({ path: `${dir}/${k}.png` });
    if (k === "home" || k === "section" || k === "lk") { await p.evaluate(() => scrollTo(0, 800)); await p.waitForTimeout(700); await p.screenshot({ path: `${dir}/${k}-2.png` }); await p.evaluate(() => scrollTo(0, 1650)); await p.waitForTimeout(700); await p.screenshot({ path: `${dir}/${k}-3.png` }); }
    console.log(k, p.url());
  } catch (e) { console.log(k, "не снялось:", String(e).slice(0, 120)); }
}
{ // состояния: отмечено, список, разделы, корзина с товаром, заказ, менеджер
  const s = (n) => p.screenshot({ path: `${dir}/${n}.png` }), go = async (u) => { await p.goto(U + u); await p.waitForTimeout(700); };
  await go("/?cat=1"); await p.locator(".vw").click(); await p.locator(".rows .ck input").nth(0).check(); await p.locator(".rows .ck input").nth(1).check(); await p.evaluate(() => scrollTo(0, 330)); await p.waitForTimeout(300); await s("view-list");
  await p.locator(".bulk .add").click(); await go("/cart"); await s("cart-full"); await go("/#cats"); await s("cats"); await go("/lk/orders"); await p.locator(".orders a").nth(3).click(); await p.waitForTimeout(700); await s("order");
  await p.evaluate(() => scrollTo(0, 0)); await p.locator(".strip button", { hasText: "Менеджер" }).click(); await go("/lk"); await s("m-home"); await go("/lk/dealers"); await s("dealers");
}
await br.close();
