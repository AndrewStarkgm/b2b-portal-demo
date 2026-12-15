// Снимки главных экранов: node scripts/looks.mjs → shots/l-*.png
import { chromium } from "playwright-core";
const U = process.env.DEMO_URL ?? "http://localhost:3100/demo/b2b", b = await chromium.launch({ channel: "chrome" });
const go = async (p, n, u, y = 0, f) => { await p.goto(U + u); await p.waitForTimeout(700); if (f) await f(p); await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(400); await p.screenshot({ path: `shots/l-${n}.png` }); };
const d = await b.newPage({ viewport: { width: 1440, height: 1000 } });
const add = async (p) => { for (const i of [0, 1]) await p.locator(".rows .add").nth(i).click(); await p.locator(".rows .ck").nth(2).click(); await p.waitForTimeout(300); };
await go(d, "d1", "/"); await go(d, "d2", "/?cat=1", 0, add); await go(d, "d3", "/cart"); await go(d, "d4", "/lk"); await go(d, "d5", "/lk/orders");
const m = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true })).newPage();
await go(m, "m1", "/"); await go(m, "m2", "/", 800); await go(m, "m3", "/?cat=1"); await go(m, "m4", "/lk"); await go(m, "m5", "/?cat=1", 200, add); await go(m, "m6", "/cart"); await go(m, "m7", "/lk/orders"); await go(m, "m8", "/promo");
await b.close();
