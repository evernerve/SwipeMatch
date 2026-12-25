// Step 2 of the film: draws every frame of film.html and joins them into one video.
//   node scripts/demo/film/render.mjs out.mp4            the whole film
//   node scripts/demo/film/render.mjs --at 6,8.5 out     single frames, out-6.png, out-8.5.png
//   PAGE=loop.html SCALE=2 WORKERS=4 FROM=5 TO=12        optional
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { serve } from './server.mjs';

const { PAGE = 'film.html', SCALE = 1, WORKERS = 4, FPS = 60, CRF = 16 } = process.env;
const { url, close } = await serve();

const browsers = [];
// Every page gets its own browser: pages of one browser share a single drawing process.
async function open() {
  const browser = await chromium.launch();
  browsers.push(browser);
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: Number(SCALE) });
  page.on('pageerror', (error) => { throw error; });
  await page.goto(`${url}/scripts/demo/film/${PAGE}`);
  await page.waitForFunction(() => window.ready);
  return page;
}

const args = process.argv.slice(2);
if (args[0] === '--at') {
  const page = await open();
  for (const t of args[1].split(',')) {
    await page.evaluate((s) => window.render(s), Number(t));
    await page.screenshot({ path: `${args[2]}-${t}.png` });
  }
} else {
  const output = args[0];
  const probe = await open();
  const { duration, size } = await probe.evaluate(() => ({ duration: window.DURATION, size: window.SIZE || [1920, 1080] }));
  await probe.close();
  const from = Math.round((process.env.FROM || 0) * FPS);
  const to = Math.round((process.env.TO || duration) * FPS);
  const each = Math.ceil((to - from) / WORKERS);
  // Each worker draws one stretch of the film and encodes it almost without loss.
  const parts = await Promise.all(Array.from({ length: Number(WORKERS) }, async (_, w) => {
    const file = `${output}.part${w}.mkv`;
    const page = await open();
    await page.setViewportSize({ width: size[0], height: size[1] });
    // Pictures come back at 1x unless a scaled clip is asked for.
    const clip = SCALE == 1 ? {} : { clip: { x: 0, y: 0, width: size[0], height: size[1], scale: Number(SCALE) } };
    const cdp = await page.context().newCDPSession(page);
    const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', '-pix_fmt', 'yuvj420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let frame = from + w * each; frame < Math.min(from + (w + 1) * each, to); frame++) {
      await page.evaluate((s) => window.render(s), frame / FPS);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true, ...clip });
      if (!ffmpeg.stdin.write(Buffer.from(data, 'base64'))) await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
    }
    ffmpeg.stdin.end();
    await new Promise((resolve) => ffmpeg.on('close', resolve));
    return file;
  }));
  writeFileSync(`${output}.txt`, parts.map((file) => `file '${file.split('/').pop()}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${output}.txt`,
    '-vf', 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(CRF),
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', output]);
  for (const file of [...parts, `${output}.txt`]) rmSync(file);
}
await Promise.all(browsers.map((browser) => browser.close()));
close();
