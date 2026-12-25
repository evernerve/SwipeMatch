// Re-creates the screenshots and demo video in docs/media from the running demo.
// Start `npm run demo` on fresh data, then: node scripts/demo/capture.mjs
// Needs Playwright (with Chromium) and ffmpeg.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const URL = process.env.DEMO_URL || 'http://localhost:5173';
const OUT = 'docs/media';
const TMP = '.capture';
mkdirSync(OUT, { recursive: true });
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP);

const browser = await chromium.launch({ args: ['--force-device-scale-factor=2', '--window-size=390,844'] });

async function phone(username) {
  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();
  await page.goto(URL);
  if (username) {
    await page.fill('input[autocomplete=username]', username);
    await page.fill('input[type=password]', 'demo-password');
    await page.click('form button[type=submit]');
    await page.waitForSelector('nav');
  }
  await page.waitForTimeout(1500);
  return page;
}

const pause = (page, ms = 1200) => page.waitForTimeout(ms);
const still = (page, name) =>
  page.screenshot({ path: `${TMP}/${name}.png`, style: '#finger { visibility: hidden }' });

// The dot that shows viewers where the finger is.
const showFinger = (page) =>
  page.evaluate(() => {
    const dot = document.createElement('div');
    dot.id = 'finger';
    dot.style.cssText =
      'position:fixed;z-index:9999;width:44px;height:44px;margin:-22px;border-radius:50%;background:rgba(17,24,39,.28);border:2px solid #fff;pointer-events:none;left:-99px;top:-99px';
    document.body.appendChild(dot);
    addEventListener('mousemove', (e) => {
      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
    }, true);
  });

async function tap(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 14 });
  await pause(page, 250);
  await page.mouse.down();
  await pause(page, 90);
  await page.mouse.up();
}

// Fails loudly if a gesture did not count, so the video never shows a swipe that did nothing.
async function swiped(page, gesture) {
  const counter = page.locator('text=items remaining');
  const before = await counter.textContent();
  await gesture();
  await page.waitForFunction(
    (old) => !document.body.innerText.includes(old),
    before,
    { timeout: 5000 }
  );
}

// A card only leaves if it is released while moving fast. Driving the pointer from
// inside the page keeps that speed steady even when capturing slows the browser down.
const drag = (page, dx) =>
  swiped(page, () =>
    page.evaluate(async (dx) => {
      const target = document.elementFromPoint(195, 420);
      const fire = (type, x, y) =>
        target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }));
      const wait = () => new Promise((resolve) => setTimeout(resolve, 20));
      fire('mousemove', 195, 420);
      fire('mousedown', 195, 420);
      for (let i = 1; i <= 14; i++) {
        await wait();
        fire('mousemove', 195 + (dx * i) / 14, 420 - 2 * i);
      }
      await wait();
      fire('mouseup', 195 + dx, 392);
    }, dx)
  );

const menu = async (page, path) => {
  await tap(page, 'button[aria-label="Toggle menu"]');
  await pause(page, 600);
  await tap(page, `nav a[href="${path}"]:visible`);
  await pause(page, 1200);
};

async function record(page) {
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', ({ data, sessionId, metadata }) => {
    frames.push({ data, time: metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 780, maxHeight: 1688 });
  return { frames, stop: () => cdp.send('Page.stopScreencast') };
}

// Frames arrive only when the screen changes, so give each one its real duration.
function encode(name, frames, start, end) {
  const list = frames.map((f, i) => {
    writeFileSync(`${TMP}/${name}-${i}.jpg`, Buffer.from(f.data, 'base64'));
    const from = i === 0 ? start : f.time;
    const to = i + 1 < frames.length ? frames[i + 1].time : end;
    return `file '${name}-${i}.jpg'\nduration ${Math.max(to - from, 0.001).toFixed(4)}`;
  });
  list.push(`file '${name}-${frames.length - 1}.jpg'`);
  writeFileSync(`${TMP}/${name}.txt`, list.join('\n'));
}

// ---- the video: Alex swipes while Sam watches the matches arrive ----
const alex = await phone('alex');
const sam = await phone('sam');
await menu(sam, '/matches');
await still(alex, 'discover');
await showFinger(alex);

const left = await record(alex);
const right = await record(sam);
const start = Date.now() / 1000;
await pause(alex, 1500);
await drag(alex, 230); // Mirror Lake: Sam and Robin liked it too
await pause(alex, 2600);
await swiped(alex, () => tap(alex, 'button[title=Like]')); // Larch Ridge
await pause(alex, 1600);
await alex.mouse.click(195, 400); // turn over Sunrise Horn
await pause(alex, 2400);
await tap(alex, 'button:has-text("←") >> nth=-1');
await pause(alex, 900);
await drag(alex, 230);
await pause(alex, 2600);
await tap(alex, 'button:has-text("🎬")');
await pause(alex, 1500);
await drag(alex, 230);
await pause(alex, 1500);
await drag(alex, -230);
await pause(alex, 1500);
await menu(alex, '/matches');
await tap(alex, 'button:has-text("🏔️")');
await pause(alex, 2600);
const end = Date.now() / 1000;
await left.stop();
await right.stop();
encode('left', left.frames, start, end);
encode('right', right.frames, start, end);

// Headless capture at 2x runs slower than a real phone.
const SPEED = 1.5;
const label = (text, x) =>
  `drawtext=text='${text}':x=${x}-text_w/2:y=38:fontsize=38:fontcolor=white`;
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error',
  '-f', 'concat', '-safe', '0', '-i', `${TMP}/left.txt`,
  '-f', 'concat', '-safe', '0', '-i', `${TMP}/right.txt`,
  '-filter_complex',
  `color=c=0x0f172a:s=1760x1840:r=30[bg];[0:v]fps=30,scale=780:1688[l];[1:v]fps=30,scale=780:1688[r];` +
    `[bg][l]overlay=60:112:shortest=1[a];[a][r]overlay=920:112,${label('Alex swipes', 450)},${label('Sam sees matches live', 1310)},scale=880:920,setpts=PTS/${SPEED}[v]`,
  '-map', '[v]', '-t', ((end - start) / SPEED).toFixed(2), '-c:v', 'libx264', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
  `${OUT}/demo.mp4`,
]);
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-i', `${OUT}/demo.mp4`,
  '-vf', 'fps=10,scale=640:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=160[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4',
  `${OUT}/demo.gif`,
]);

// ---- stills of the remaining screens ----
await still(sam, 'sam-matches');
await still(alex, 'matches');
await menu(alex, '/');
await tap(alex, 'button:has-text("🏔️")');
await pause(alex);
await alex.mouse.click(195, 400);
await pause(alex);
await still(alex, 'details');
await tap(alex, 'button:has-text("←") >> nth=-1');
await tap(alex, 'button:has-text("🎬")');
await pause(alex);
await still(alex, 'movies');
await tap(alex, 'button:has-text("🍽️")');
await pause(alex);
await still(alex, 'restaurants');
await tap(alex, 'button:has-text("📺")');
await pause(alex);
await still(alex, 'tv');
await menu(alex, '/connections');
await still(alex, 'connections');
await menu(alex, '/my-swipes');
await tap(alex, 'button:has-text("🏔️")');
await pause(alex);
await still(alex, 'swipes');
const visitor = await phone(null);
await still(visitor, 'login');

// ---- framed composites: each row of phones on one backdrop ----
const { readFileSync } = await import('node:fs');
const wide = await (await browser.newContext({ viewport: null })).newPage();
async function compose(file, names) {
  const images = names
    .map((n) => `<img src="data:image/png;base64,${readFileSync(`${TMP}/${n}.png`).toString('base64')}">`)
    .join('');
  const cdp = await wide.context().newCDPSession(wide);
  const width = names.length * 300 + 60;
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height: 680, deviceScaleFactor: 2, mobile: false });
  await wide.setContent(
    `<body style="margin:0;height:680px;display:flex;align-items:center;justify-content:center;gap:28px;background:linear-gradient(135deg,#0f3d2e,#14233f)">
     <style>img{width:266px;border-radius:30px;border:7px solid #0b0f19;box-shadow:0 24px 48px #0008}</style>${images}</body>`
  );
  await wide.screenshot({ path: `${OUT}/${file}.png` });
  await cdp.detach();
}
await compose('hero', ['discover', 'details', 'sam-matches', 'movies']);
await compose('categories', ['discover', 'movies', 'tv', 'restaurants']);
await compose('social', ['login', 'connections', 'matches', 'swipes']);

await browser.close();
rmSync(TMP, { recursive: true, force: true });
console.log(`Media written to ${OUT}/`);
