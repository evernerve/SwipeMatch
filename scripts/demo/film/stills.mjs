// Renders the hero, the App Store panels and the social preview from the recorded takes.
//   node scripts/demo/film/stills.mjs [output folder] [only these views]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { serve } from './server.mjs';

const OUT = process.argv[2] || '.film/stills';
const only = process.argv[3]?.split(',');
const jobs = [
  ['hero', 'hero-light', 2000, 900, 'light'],
  ['hero', 'hero-dark', 2000, 900, 'dark'],
  ['social', 'social-preview', 1280, 640],
  ...[1, 2, 3, 4, 5, 6].map((n) => [`store-${n}`, `store/${n}`, 1290, 2796]),
].filter(([view]) => !only || only.includes(view));

mkdirSync(`${OUT}/store`, { recursive: true });
const { url, close } = await serve();
const browser = await chromium.launch();
await Promise.all(jobs.map(async ([view, name, width, height, theme = 'light']) => {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (error) => { throw error; });
  await page.goto(`${url}/scripts/demo/film/stills.html?view=${view}&theme=${theme}`);
  await page.waitForFunction(() => window.ready);
  await page.screenshot({ path: `${OUT}/${name}.png`, omitBackground: true });
}));
await browser.close();
close();
