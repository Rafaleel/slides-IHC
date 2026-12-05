// Gera dist/apresentacao.pdf (um slide por página, estado final; antes/depois ocupa duas) e as miniaturas da tela de entrada.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser } from './scripts/browser.mjs';

const distHtml = path.resolve('dist/index.html');
if (!fs.existsSync(distHtml)) throw new Error('dist/index.html não existe: rode `npm run build`.');
const thumbs = path.resolve('dist/miniaturas');
fs.mkdirSync(thumbs, { recursive: true });

const browser = await launchBrowser({ gl: true });
const errors = [];

async function openDeck(query) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce' });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${pathToFileURL(distHtml).href}${query}`, { waitUntil: 'load' });
  await page.addStyleTag({ content: '#toast{display:none}' });
  await page.waitForFunction(() => window.__deck && !document.querySelector('#loading'), null, { timeout: 60000 });
  return page;
}

let page = await openDeck('?present&still');
const hasGL = await page.evaluate(() => Boolean(window.__deck.gl));
if (!hasGL) {
  // Sem GPU disponível: reabre explicitamente com ?nogl para nunca gerar página em branco.
  console.warn('[export] WebGL indisponível nesta máquina; exportando pelo plano B (?nogl).');
  await page.close();
  page = await openDeck('?present&still&nogl');
}

const slides = await page.evaluate(() => window.__deck.getSlidesMeta());
const shots = [];
const pages = []; // PDF pages: slides with a then → now wipe also print the "then" state
async function capture(s, step) {
  await page.evaluate(([i, step]) => {
    // os slides que terminam dentro da cena vão ao PDF pela versão convencional (a página)
    window.__deck.modo(document.querySelectorAll('#stage > .slide')[i].dataset.fim3d === '1');
    window.__deck.go(i, step, true);
    window.__deck.renderNow?.();
  }, [s.index, step]);
  await page.waitForTimeout(250);
  await page.evaluate(() => window.__deck.renderNow?.());
  return (await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64');
}
for (const s of slides) {
  const wipes = await page.evaluate((i) => Boolean(document.querySelectorAll('#stage > .slide')[i].querySelector('.xr-swap')), s.index);
  if (wipes) pages.push(await capture(s, s.maxStep - 1));
  shots.push(await capture(s, s.maxStep));
  pages.push(shots.at(-1));
}

const small = await browser.newPage({ viewport: { width: 288, height: 162 } });
for (const [i, data] of shots.entries()) {
  await small.setContent(`<body style="margin:0"><img style="width:100%" src="data:image/jpeg;base64,${data}">`);
  await small.screenshot({ path: path.join(thumbs, `${String(i + 1).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 80 });
}

const sheet = await browser.newPage();
await sheet.setContent(
  `<title>Acessibilidade em Plataformas de IA Generativa — IHC</title>` +
  `<style>@page{size:1600px 900px;margin:0}body{margin:0}img{display:block;width:1600px;height:900px;break-after:page}</style>` +
    pages.map((d) => `<img src="data:image/jpeg;base64,${d}">`).join('')
);
await sheet.pdf({ path: 'dist/apresentacao.pdf', preferCSSPageSize: true, printBackground: true });
await browser.close();
if (errors.length) throw new Error(errors.join('\n'));
console.log(`PDF com ${pages.length} páginas (${hasGL ? 'WebGL' : 'plano B'}) e miniaturas em dist/`);
