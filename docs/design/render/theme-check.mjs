import { chromium } from 'file:///C:/Users/Dodot/.agents/skills/stageshow/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage({ viewport: { width: 1180, height: 760 }, deviceScaleFactor: 2 });
const errs = [];
p.on('pageerror', e => errs.push(String(e)));
await p.goto('http://localhost:1420/', { waitUntil: 'domcontentloaded', timeout: 20000 });
await p.waitForTimeout(2500);
await p.screenshot({ path: 'D:/GitHub/TDList/docs/design/render/theme-light.png' });
const snap = () => p.evaluate(() => ({
  theme: document.querySelector('[data-testid=app-root]').dataset.theme,
  bg: getComputedStyle(document.body).backgroundColor,
  h1: getComputedStyle(document.querySelector('.td-topbar h1')).color,
  err: document.body.innerText.includes('Cannot read'),
}));
console.log('LIGHT', JSON.stringify(await snap()));
const buttons = await p.$$('button');
for (const btn of buttons) {
  const label = await btn.getAttribute('aria-label');
  if (label && label.includes('theme')) { await btn.click(); break; }
}
await p.waitForTimeout(700);
await p.screenshot({ path: 'D:/GitHub/TDList/docs/design/render/theme-dark.png' });
console.log('DARK', JSON.stringify(await snap()));
console.log('ERRS', JSON.stringify(errs.slice(0, 2)));
await b.close();
