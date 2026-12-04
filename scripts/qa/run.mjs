// Automated QA for dist/index.html (both WebGL and --nogl Plan B).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser } from '../browser.mjs';

const nogl = process.argv.includes('--nogl');
const distHtml = path.resolve('dist/index.html');
if (!fs.existsSync(distHtml)) throw new Error('dist/index.html missing — run `npm run build` first.');

const sizeMB = fs.statSync(distHtml).size / (1024 * 1024);
if (sizeMB >= 8) throw new Error(`dist/index.html is ${sizeMB.toFixed(2)} MB (limit: 8 MB)`);

const browser = await launchBrowser({ gl: !nogl });
const errors = [];
const fail = (msg) => {
  throw new Error(`[QA ${nogl ? 'Plan B' : 'WebGL'}] ${msg}`);
};

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  const query = nogl ? '?nogl' : '';
  await page.goto(`${pathToFileURL(distHtml).href}${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__deck && !document.querySelector('#loading'), null, { timeout: 60000 });

  const initial = await page.evaluate(() => ({
    isLobby: document.body.classList.contains('lobby'),
    totalThumbs: document.querySelectorAll('#thumbs button').length,
    lockedCount: document.querySelectorAll('#thumbs button.is-locked').length,
    firstLocked: document.querySelector('#thumbs button:first-child')?.classList.contains('is-locked'),
    fallbackSlides: document.querySelectorAll('.slide.fallback').length,
    hasGL: Boolean(window.__deck.gl),
    bodyNoGL: document.body.classList.contains('no-gl'),
    coverStageVisible: (() => {
      const el = document.querySelector('#cover .gl-stage');
      if (!el) return false;
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.9;
    })(),
    planBBadgeVisible: getComputedStyle(document.querySelector('#cover .plan-b-badge')).display !== 'none',
  }));

  if (!initial.isLobby) fail('expected lobby mode on default load');
  if (initial.fallbackSlides > 0) fail(`${initial.fallbackSlides} slide(s) fell back due to initialization error`);
  if (initial.totalThumbs < 2) fail('expected thumbnails in #thumbs');
  if (initial.firstLocked || initial.lockedCount !== initial.totalThumbs - 1) {
    fail(`unexpected initial lock state: ${JSON.stringify(initial)}`);
  }
  if (nogl) {
    if (initial.hasGL || !initial.bodyNoGL) fail('WebGL should be disabled and body.no-gl active under --nogl');
    if (!initial.planBBadgeVisible) fail('Plan B badge should be visible under --nogl');
  } else {
    if (!initial.hasGL) fail('expected WebGL active in default mode');
    if (!initial.coverStageVisible) fail('cover 3D .gl-stage is not visible in WebGL mode');
  }

  // Open left stack drawer and verify modal behavior + Escape close
  await page.click('#tech-toggle');
  await page.waitForTimeout(200);
  const drawerOpen = await page.evaluate(() => ({
    open: document.querySelector('#tech-drawer')?.classList.contains('is-open'),
    stageInert: Boolean(document.querySelector('#stage')?.inert),
  }));
  if (!drawerOpen.open || !drawerOpen.stageInert) fail(`drawer failed to open cleanly: ${JSON.stringify(drawerOpen)}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  if (await page.evaluate(() => document.querySelector('#tech-drawer')?.classList.contains('is-open'))) {
    fail('Escape did not close tech drawer');
  }

  // Navigate across all slides and verify progressive unlock + dark 3D scenes / Plan B
  const meta = await page.evaluate(() => window.__deck.getSlidesMeta());
  const darkSlides = [];
  for (const s of meta) {
    await page.evaluate(([i, maxStep]) => window.__deck.go(i, maxStep, true), [s.index, s.maxStep]);
    await page.waitForTimeout(120);
    const sceneCheck = await page.evaluate((idx) => {
      const slideEl = document.querySelectorAll('#stage > .slide')[idx];
      const stageEl = slideEl?.querySelector('.gl-stage.is-fullscreen');
      const planBEl = slideEl?.querySelector('.plan-b-only');
      if (!stageEl && !planBEl) return null;
      const stageVisible = (() => {
        if (!stageEl) return false;
        const cs = getComputedStyle(stageEl);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.9;
      })();
      return {
        id: slideEl.id,
        darkBody: document.body.classList.contains('dark-slide'),
        stageVisible,
        planBVisible: planBEl ? getComputedStyle(planBEl).display !== 'none' : false,
      };
    }, s.index);
    if (sceneCheck) {
      darkSlides.push({ index: s.index, id: sceneCheck.id });
      if (nogl) {
        if (!sceneCheck.planBVisible) fail(`slide "${sceneCheck.id}" Plan B content should be visible under --nogl`);
      } else {
        if (!sceneCheck.darkBody || !sceneCheck.stageVisible) {
          fail(`slide "${sceneCheck.id}" dark fullscreen 3D stage not active: ${JSON.stringify(sceneCheck)}`);
        }
      }
    }
  }
  if (darkSlides.length < 1) fail('expected at least one dark fullscreen 3D slide');

  const lockedAfter = await page.evaluate(() => document.querySelectorAll('#thumbs button.is-locked').length);
  if (lockedAfter !== 0) fail(`expected all thumbnails unlocked after visiting all slides, got ${lockedAfter} locked`);

  // Verify Plan B toggle (E key) on the first dark 3D slide when in WebGL mode
  if (!nogl) {
    const firstDark = darkSlides[0];
    await page.evaluate((idx) => window.__deck.go(idx, 0, true), firstDark.index);
    await page.waitForTimeout(100);
    await page.keyboard.press('e');
    await page.waitForTimeout(150);
    const afterE = await page.evaluate((id) => ({
      noGL: document.body.classList.contains('no-gl'),
      planBVisible: getComputedStyle(document.querySelector(`#${id} .plan-b-only`)).display !== 'none',
    }), firstDark.id);
    if (!afterE.noGL || !afterE.planBVisible) fail(`E key did not activate Plan B on #${firstDark.id}: ${JSON.stringify(afterE)}`);
    await page.keyboard.press('e');
    await page.waitForTimeout(150);
  }

  // Verify fullscreen entry
  await page.click('#lb-full');
  await page.waitForTimeout(200);
  if (await page.evaluate(() => document.body.classList.contains('lobby'))) {
    fail('Fullscreen button did not leave lobby mode');
  }

  await page.close();
} finally {
  await browser.close();
}

if (errors.length) fail(`runtime errors:\n${errors.join('\n')}`);
console.log(`QA OK (${nogl ? 'Plan B (--nogl)' : 'WebGL'}) · dist/index.html ${sizeMB.toFixed(2)} MB`);
