// Step 1 of the film: plays the real app on two phones and saves each take as numbered frames.
// Start `npm run demo` on fresh data, then: node scripts/demo/film/record.mjs [output folder]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Camera } from './stepped-clock.mjs';

const URL = process.env.DEMO_URL || 'http://localhost:5173';
const OUT = process.argv[2] || '.film/takes';
// Room for the status bar and home indicator that the film draws around the app.
const css = ':root { --safe-top: 54px !important; --safe-bottom: 22px !important; }';

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
async function phone(username) {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3 });
  const camera = await Camera.open(context, URL, { css });
  const { page } = camera;
  await page.fill('input[autocomplete=username]', username);
  await page.fill('input[type=password]', 'demo-password');
  await page.click('form button[type=submit]');
  await camera.until(() => document.querySelector('main h2'));
  await camera.skip(1);
  return camera;
}

const [alex, sam] = await Promise.all([phone('alex'), phone('sam')]);
const still = async (camera, name) => writeFileSync(`${OUT}/${name}.png`, await camera.picture('png'));
const tab = (camera, path) => camera.page.locator(`nav.fixed a[href="${path}"]`);
const button = (camera, name) => camera.page.getByRole('button', { name, exact: true });
const heading = (camera, text) => camera.until((t) => [...document.querySelectorAll('h1,h2')].some((h) => h.textContent.includes(t)), text);
// Start slowly, as a finger does, and leave fast.
const throwEase = (t) => (t < 0.55 ? 0.42 * (1 - (1 - t / 0.55) ** 2) : 0.42 + 0.58 * ((t - 0.55) / 0.45) ** 1.6);

// Sam starts fresh, so that the match in the film happens live on both phones.
await tab(sam, '/my-swipes').click();
await sam.until(() => document.body.innerText.includes('Reset all swipes'));
await sam.page.getByText('Reset all swipes and matches').click();
await button(sam, 'Reset All').click();
await sam.until(() => document.body.innerText.includes('start fresh'));
await tab(sam, '/').click();
await heading(sam, 'Rose Peak');
await sam.page.waitForTimeout(3200); // the confirmation toast closes on a real timer
await sam.skip(1);

await still(alex, 'discover');

// Take 1: Alex swipes, looks at the details, passes.
alex.start(`${OUT}/swipe`);
await alex.hold(0.5);
await alex.drag([190, 470], [372, 440], 0.75, throwEase);
await alex.hold(0.85);
await alex.page.mouse.click(196, 380);
await alex.hold(2);
await button(alex, 'Close details').click();
await alex.hold(0.75);
await alex.tap(button(alex, 'Like'));
await alex.hold(0.7);
await alex.drag([210, 470], [30, 450], 0.7, throwEase);
await alex.hold(0.8);
alex.stop();
await alex.page.waitForTimeout(500);

// Take 2: one tap to another category.
alex.start(`${OUT}/categories`);
await alex.hold(0.35);
for (const [name, title] of [['Movies', 'The Long Orbit'], ['TV', 'Low Tide'], ['Food', 'Noodle Harbour']]) {
  await alex.tap(button(alex, name));
  await heading(alex, title);
  await alex.hold(0.95);
}
alex.stop();
await alex.page.waitForTimeout(300);

// Take 3: Sam likes Rose Peak too. Both phones, frame for frame.
await button(alex, 'Hikes').click();
await heading(alex, 'Twin Falls');
await alex.skip(1);
alex.start(`${OUT}/match-alex`);
sam.start(`${OUT}/match-sam`);
sam.follower = alex;
await sam.hold(0.5);
await sam.drag([190, 470], [372, 440], 0.75, throwEase);
const matched = () => document.querySelector('[role=dialog]');
await Promise.all([sam.until(matched), alex.until(matched)]);
await sam.hold(3.85);
sam.follower = null;
alex.stop();
sam.stop();
await still(alex, 'match');

// Off camera: they agree on two more hikes, and Robin likes the last one.
const closeMatches = async (camera) => {
  await camera.page.waitForTimeout(400);
  while (await camera.page.locator('[role=dialog]').count()) {
    await button(camera, 'Keep swiping').click();
    await camera.skip(1.2);
  }
};
const choose = async (camera, choices) => {
  await closeMatches(camera);
  for (const choice of choices) {
    await button(camera, choice).click();
    await camera.skip(0.8);
    await closeMatches(camera);
  }
};
await choose(sam, ['Like', 'Pass', 'Like', 'Pass']);
await choose(alex, ['Like', 'Like']);
await closeMatches(alex);

// Take 4: the list they share.
alex.start(`${OUT}/matches`);
await alex.hold(0.3);
await alex.tap(tab(alex, '/matches'));
await alex.until(() => document.querySelectorAll('article img').length > 1);
await alex.page.waitForTimeout(300);
await alex.hold(0.9);
for (let i = 1; i <= 66; i++) {
  const t = i / 66;
  await alex.page.evaluate((y) => scrollTo(0, y), 262 * (t * t * (3 - 2 * t)));
  await alex.shoot();
}
await alex.hold(0.6);
alex.stop();

// Take 5: a friend request.
await alex.page.evaluate(() => scrollTo(0, 0));
await tab(alex, '/connections').click();
await heading(alex, 'Wants to connect');
await alex.skip(0.8);
await still(alex, 'friends');
alex.start(`${OUT}/friends`);
await alex.hold(0.5);
await alex.tap(button(alex, 'Accept'));
await alex.hold(0.7);
await alex.tap(button(alex, 'Accept').last());
await alex.until(() => document.body.innerText.includes('accepted'));
await alex.until(() => !document.body.innerText.includes('Wants to connect'));
await alex.hold(1.4);
alex.stop();

// Stills for pictures and the README.
await alex.page.waitForTimeout(3100);
await tab(alex, '/matches').click();
await alex.until(() => document.querySelectorAll('article img').length > 1);
await alex.skip(1);
await still(alex, 'matches');
await tab(alex, '/').click();
for (const [name, title] of [['Movies', 'The Long Orbit'], ['TV', 'Low Tide'], ['Food', 'Noodle Harbour']]) {
  await button(alex, name).click();
  await heading(alex, title);
  await alex.skip(1);
  await still(alex, name.toLowerCase());
}

await browser.close();
