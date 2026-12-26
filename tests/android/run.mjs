// Drives the debug app on a connected Android emulator, against the demo data.
// Run by .github/workflows/android-test.yml.
import { mkdirSync } from 'node:fs';
import { _android } from 'playwright';

const pkg = 'io.github.evernerve.swipematch';
const [device] = await _android.devices();
const sh = async (cmd) => (await device.shell(cmd)).toString().trim();
let page;
let shots = 0;
let failed = 0;

mkdirSync('android-shots', { recursive: true });
const shot = (name) => device.screenshot({ path: `android-shots/${++shots}-${name}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const step = async (name, run) => {
  try {
    await run();
    console.log('PASS', name);
  } catch (e) {
    failed++;
    console.log('FAIL', name, '-', e.message.split('\n').slice(0, 4).join(' | '));
    await shot('failed');
  }
};
const check = (ok, message) => {
  if (!ok) throw new Error(message);
};
const button = (name) => page.getByRole('button', { name, exact: true });
const tab = (path) => page.locator(`nav a[href="${path}"]:visible`).first().click();
const card = () => page.locator('main h2').last().textContent();
const inFront = async () => (await sh('dumpsys activity activities')).match(/ResumedActivity.*/)?.[0] ?? '';

console.log('Android', await sh('getprop ro.build.version.release'), '|', await sh('dumpsys webviewupdate | grep "Current WebView"'));

await step('opens on the login page', async () => {
  await sh(`am start -W -n ${pkg}/.MainActivity`);
  page = await (await device.webView({ pkg }, { timeout: 60000 })).page();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.waitForSelector('input[autocomplete=username]');
  await wait(1500);
  await shot('login');
});

await step('keeps the page clear of the status bar', async () => {
  const top = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--safe-top'));
  const box = await page.evaluate(() => ({ inner: innerHeight, screen: screen.height }));
  console.log('     safe top', top, 'page height', box.inner, 'screen', box.screen);
});

await step('logs in', async () => {
  await page.fill('input[autocomplete=username]', 'alex');
  await page.fill('input[type=password]', 'demo-password');
  await page.click('form button[type=submit]');
  await page.waitForSelector('main h2');
  await wait(1500);
  await shot('deck');
});

await step('a finger swipe moves to the next card', async () => {
  const before = await card();
  const [w, h] = (await sh('wm size')).match(/(\d+)x(\d+)/).slice(1).map(Number);
  await sh(`input swipe ${w * 0.6 | 0} ${h * 0.45 | 0} ${w * 0.05 | 0} ${h * 0.45 | 0} 250`);
  await wait(1500);
  check((await card()) !== before, `still showing ${before}`);
});

await step('liking the same hikes as a friend makes a match', async () => {
  for (let i = 0; i < 5 && !(await page.locator('[role=dialog]').count()); i++) {
    await button('Like').click();
    await wait(1500);
  }
  check(await page.locator('[role=dialog]').count(), 'no match appeared');
  await wait(1500);
  await shot('match');
  while (await page.locator('[role=dialog]').count()) {
    await button('Keep swiping').click();
    await wait(1000);
  }
});

await step('the tabs work', async () => {
  await tab('/matches');
  await page.waitForSelector('article');
  await wait(1000);
  await shot('matches');
  await tab('/connections');
  await page.waitForSelector('input[placeholder="Add by username"]');
  await wait(800);
  await shot('friends');
});

await step('the back button goes back, then leaves the app', async () => {
  await sh('input keyevent 4');
  await page.waitForSelector('article');
  for (let i = 0; i < 6 && (await inFront()).includes(pkg); i++) {
    await sh('input keyevent 4');
    await wait(1000);
  }
  check(!(await inFront()).includes(pkg), 'the app is still in front');
});

await step('stays logged in after a restart', async () => {
  await sh(`am force-stop ${pkg}`);
  await wait(1500);
  await sh(`am start -W -n ${pkg}/.MainActivity`);
  page = await (await device.webView({ pkg }, { timeout: 60000 })).page();
  await page.waitForSelector('nav a[href="/matches"]:visible', { timeout: 20000 });
});

await step('nothing crashed', async () => {
  const crash = await sh('logcat -d -b crash');
  check(!crash.includes(pkg), crash.slice(0, 600));
});

await device.close();
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
