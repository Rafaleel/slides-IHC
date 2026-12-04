// Embedded offline fonts (bundled into singlefile dist/index.html)
import '@fontsource/atkinson-hyperlegible-next/latin-400.css';
import '@fontsource/atkinson-hyperlegible-next/latin-500.css';
import '@fontsource/atkinson-hyperlegible-next/latin-600.css';
import '@fontsource/atkinson-hyperlegible-next/latin-700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';

// Offline KaTeX styles (fonts bundled by Vite)
import 'katex/dist/katex.min.css';

import './styles.css';
import './xray.css';
import { renderAllKatex } from './katex-render.js';
import { initDeck } from './engine.js';
import { slideBuilders } from './slides/index.js';
import { initLobby } from './lobby.js';
import { compileAllGL } from './gl/core.js';
import { prepareTransitionGL } from './gl/transitions.js';

renderAllKatex();

// Scenes measure layout: fonts must be ready before timelines are built.
const painted = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
let done = false;
const ready = () => {
  if (done) return;
  done = true;
  document.body.classList.add('ready');
  setTimeout(() => {
    document.querySelector('#loading')?.remove();
    window.__deck?.opened();
  }, 450);
};
// Never trap the screen if something stalls.
setTimeout(ready, 45000);

Promise.all([...document.fonts].map((f) => f.load().catch(() => {})))
  .then(painted)
  .then(() => initLobby(initDeck(slideBuilders)))
  .then(() => compileAllGL())
  .then(() => prepareTransitionGL())
  .then(painted)
  .finally(ready);
