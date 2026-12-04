// Validates slide IDs, step/click counts against data-notes, and generates script.md.
// Usage: npm run check [-- --write]
import fs from 'node:fs';

const html = fs.readFileSync('index.html', 'utf8');
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const attr = (s, n) => s.match(new RegExp(`\\s${n}="([^"]*)"`))?.[1];
const slides = [...html.matchAll(/<section class="slide[^"]*"([^>]*)>([\s\S]*?)<\/section>/g)].map(([, head, body]) => {
  const notes = decode(attr(head, 'data-notes') || '');
  const [m, s] = (attr(head, 'data-t') || '0:00').split(':').map(Number);
  const steps = [...(head + body).matchAll(/data-(?:s|max)="(\d+)"/g)].map((x) => +x[1]);
  return {
    id: attr(head, 'id'),
    backup: /\sdata-backup/.test(head),
    notes,
    sec: m * 60 + s,
    max: Math.max(0, ...steps),
    clicks: (notes.match(/\[(click|clique|\d+)\]/g) || []).length,
    words: notes.replace(/\[[^\]]*\]/g, (x) => (/^\[(click|clique|\d+)\]$/.test(x) ? '' : x)).split(/\s+/).filter(Boolean).length,
  };
});

const scriptMd =
  '# Speaker Script\n\n' +
  slides.map((s, i) => `## ${s.backup ? 'Backup · ' : ''}Slide ${i + 1} (${s.id})\n\n${s.notes}`).join('\n\n') +
  '\n';

if (process.argv.includes('--write')) fs.writeFileSync('script.md', scriptMd);

const main = slides.filter((s) => !s.backup);
const total = main.reduce((a, s) => a + s.sec, 0);
const words = main.reduce((a, s) => a + s.words, 0);
const errors = [];

const seenIds = new Set();
slides.forEach((s, i) => {
  if (!s.id) errors.push(`slide ${i + 1}: missing id`);
  else if (seenIds.has(s.id)) errors.push(`slide ${i + 1}: duplicate id "${s.id}"`);
  else seenIds.add(s.id);
  if (!s.backup && s.max !== s.clicks) {
    errors.push(`slide ${i + 1} (${s.id}): ${s.max} steps, ${s.clicks} clicks in data-notes`);
  }
});

console.log(`${main.length} slides + ${slides.length - main.length} backups · ${(total / 60).toFixed(1)} min · ${words} words`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('OK');
