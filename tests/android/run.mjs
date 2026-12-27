// Drives the debug app on a connected Android emulator, against the demo data.
// Run by .github/workflows/android-test.yml.
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { _android, chromium } from 'playwright';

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
const until = async (ready, message) => {
  for (let i = 0; i < 40; i++) {
    if (await ready()) return;
    await wait(500);
  }
  throw new Error(message);
};
const button = (name) => page.getByRole('button', { name, exact: true });
const tab = (path) => page.locator(`nav a[href="${path}"]:visible`).first().click();
// The title of the card a finger would touch
const card = () => page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('.origin-bottom')?.querySelector('h2')?.textContent);
const inFront = async () => (await sh('dumpsys activity activities')).match(/ResumedActivity.*/)?.[0] ?? '';

console.log('Android', await sh('getprop ro.build.version.release'), '|', await sh('dumpsys webviewupdate | grep "Current WebView package"'));

await step('opens on the login page', async () => {
  // The emulator draws in software, so fewer pixels keep the animations moving.
  await sh('wm size 720x1600');
  await sh('wm density 280');
  await sh(`am start -W -n ${pkg}/.MainActivity`);
  page = await (await device.webView({ pkg }, { timeout: 60000 })).page();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.waitForSelector('input[autocomplete=username]');
  await wait(1500);
  await shot('login');
});

await step('hosts a Wi-Fi room that a browser joins and matches in', async () => {
  await page.click('a[href="#wifi"]');
  await page.fill('#wifi-name', 'Alex');
  await button('Start a room').click();
  await page.waitForSelector('text=Scan to join');
  await wait(1500);
  await shot('wifi-room');
  const code = (await page.locator('[role=dialog] .tracking-widest').textContent()).trim();
  await button('Start swiping').click();

  // The runner reaches the emulator through a forwarded port instead of a real Wi-Fi
  execSync('adb forward tcp:8787 tcp:8787');
  const browser = await chromium.launch({ channel: 'chrome' });
  const guest = await browser.newPage({ viewport: { width: 412, height: 842 } });
  await guest.route(/^https:/, (route) => route.abort()); // no internet
  await guest.goto(`http://127.0.0.1:8787/#${code}`);
  await guest.fill('#wifi-name', 'Sam');
  await guest.getByRole('button', { name: 'Join', exact: true }).click();
  await guest.click('button[title=Like]');
  await page.waitForSelector('[aria-label="People in this room"] .bg-coral-500');
  await button('Like').click();
  await Promise.all([page, guest].map((phone) => phone.waitForSelector("text=It's a match")));
  await wait(3000);
  await shot('wifi-match');
  await button('See your matches').click();
  await page.waitForSelector('article');
  await shot('wifi-matches');

  await page.click('[aria-label="People in this room"]');
  await button('End the room').click();
  await page.waitForSelector('input[autocomplete=username]');
  await guest.waitForSelector('text=Lost the room', { timeout: 30000 });
  await browser.close();
});

await step('logs in', async () => {
  await page.fill('input[autocomplete=username]', 'alex');
  await page.fill('input[type=password]', 'demo-password');
  await page.click('form button[type=submit]');
  await page.waitForSelector('button[title=Like]:enabled');
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await wait(4000);
  await shot('deck');
});

await step('a finger swipe moves to the next card', async () => {
  const before = await card();
  await sh('input swipe 430 700 40 700 250');
  await until(async () => (await card()) !== before, `still showing ${before}`);
  await wait(1000);
  await shot('swiped');
});

await step('liking the same hikes as a friend makes a match', async () => {
  for (let i = 0; i < 5 && !(await page.locator('[role=dialog]').count()); i++) {
    await button('Like').click();
    await page.waitForSelector('[role=dialog]', { timeout: 6000 }).catch(() => {});
  }
  check(await page.locator('[role=dialog]').count(), 'no match appeared');
  await wait(4000);
  await shot('match');
  const width = await page.evaluate(() => document.querySelector('[role=dialog]').offsetWidth);
  check(width === 411 || width === 412, `the match screen is ${width}px wide`);
  while (await page.locator('[role=dialog]').count()) {
    await button('Keep swiping').click();
    await wait(3000);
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

await step('the copy button works', async () => {
  await tab('/');
  await page.click('button[title="Add your own"]');
  await button('AI helper').click();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await button('Copy Prompt').click();
  await wait(1000);
  check(!errors.some((e) => e.startsWith('Failed to copy')), errors.join());
});

await step('web links open in the browser', async () => {
  await page.evaluate(() => void window.open('https://example.com', '_blank', 'noopener,noreferrer'));
  await until(async () => !(await inFront()).includes(pkg), 'the app is still in front');
});

await step('nothing crashed', async () => {
  const crash = await sh('logcat -d -b crash');
  check(!crash.includes(pkg), crash.slice(0, 600));
});

await device.close();
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
