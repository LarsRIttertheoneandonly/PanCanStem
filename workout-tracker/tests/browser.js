// Opens the app's screens in Chromium, with a fixed clock and a stand-in for the Android side.
const test = require('node:test');
const path = require('path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '../android/app/src/main/assets/index.html');
const MONDAY = '2026-12-28T10:00:00';
let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(() => browser.close());

async function open(t, { time = MONDAY, viewport = { width: 411, height: 960 }, setup, dark } = {}) {
  const ctx = await browser.newContext({ viewport, colorScheme: dark ? 'dark' : 'light', locale: 'en-GB' });
  t.after(() => ctx.close());
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.clock.install({ time: new Date(time) });
  if (setup) await page.addInitScript(setup);
  await page.addInitScript({ path: path.join(__dirname, 'native-mock.js') });
  await page.goto(PAGE);
  return page;
}
const text = (page, sel) => page.locator(sel).first().innerText();
const docs = page => page.evaluate(() => JSON.parse(Native.load()));
const calls = (page, name) => page.evaluate(n => calls.filter(c => c[0] === n).map(c => c[1]), name);
const go = (page, tab) => page.click(`#nav [data-tab=${tab}]`);
module.exports = { open, text, docs, calls, go };
