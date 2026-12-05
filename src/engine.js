import gsap from 'gsap';
import { audio } from './audio.js';
import { createStudyController } from './study.js';
import { createSyncController } from './sync.js';
import { isGLActive, renderNow, resizeAllGL, toggleGL } from './gl/core.js';
import { passagem } from './passagens/index.js';
import { attachTransitionGL, clearTransitionGL } from './gl/transitions.js';

const $ = (q, r = document) => r.querySelector(q);
const $$ = (q, r = document) => [...r.querySelectorAll(q)];

/** Versão convencional (botão "Ver em 2D"): sem 3D e sem animação, cada clique já assentado. */
let convencional = false;
const prefersReducedMotion = () =>
  convencional || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/**
 * Builds a clean default reversible GSAP timeline for any slide
 * that doesn't have a custom builder yet.
 */
function buildDefaultTimeline(slide, maxStep) {
  const tl = gsap.timeline({ paused: true });
  tl.addLabel('step-0', 0);

  for (let s = 1; s <= maxStep; s++) {
    const els = $$(`[data-s="${s}"]`, slide);
    if (els.length) {
      gsap.set(els, { opacity: 0, y: 18 });
      tl.to(els, {
        opacity: 1,
        y: 0,
        duration: 0.42,
        stagger: 0.07,
        ease: 'power3.out',
      });
    } else {
      tl.to({}, { duration: 0.01 });
    }
    tl.addLabel(`step-${s}`);
  }
  return tl;
}

/**
 * Prepends the arrival animation (header, then body) before `step-0`.
 * Builders that already define `intro-start` keep their own.
 */
function addIntro(slide, tl) {
  if (typeof tl.labels['intro-start'] === 'number') return;
  // A builder with its own content before `step-0` runs it together with the header.
  if (!tl.labels['step-0']) tl.shiftChildren(0.9, true);
  const kids = [...slide.children].filter(
    (el) =>
      !el.matches('.kick, h2, [data-s], [data-intro="off"]') && getComputedStyle(el).opacity !== '0'
  );
  const from = (els, vars, at) => {
    if (els.length) tl.from(els, { ease: 'power3.out', ...vars }, at);
  };
  from($$(':scope > .kick', slide), { opacity: 0, x: -28, duration: 0.45 }, 0);
  from($$(':scope > h2', slide), { opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)', duration: 0.6 }, 0.08);
  from(kids, { opacity: 0, y: 30, duration: 0.55, stagger: 0.09 }, 0.28);
  tl.addLabel('intro-start', 0);
}

/**
 * Computes max step for a slide from data-max and [data-s].
 */
function computeMaxStep(slide) {
  let m = +(slide.dataset.max || 0);
  $$('[data-s]', slide).forEach((el) => {
    m = Math.max(m, +el.dataset.s || 0);
  });
  return m;
}

/**
 * Fallback DOM state applicator in case a slide timeline throws.
 */
function applyFallbackStep(slide, s) {
  slide.classList.add('fallback');
  $$('[data-s]', slide).forEach((e) => e.classList.toggle('in', +e.dataset.s <= s));
  if (slide.querySelector('.dg')) {
    $$('.bx', slide).forEach((b) => {
      const n = +b.dataset.n;
      b.classList.toggle('seen', n < s || s === 0);
      b.classList.toggle('lit', n === s);
    });
    $$('.cap [data-only]', slide).forEach((c) => {
      c.classList.toggle('show', +c.dataset.only === s);
    });
  }
}

export function initDeck(customBuilders = {}) {
  const slides = $$('.slide');
  const stage = $('#stage');
  const bar = $('#bar');
  const pg = $('#pg');
  const soundInd = $('#sound-ind');

  let cur = 0;
  let step = 0;
  const BASE_SPEED = 1.3; // pedido do autor: animações mais calmas
  let spd = BASE_SPEED; // smaller = faster; larger = slower
  let jb = '';
  let pw = null;
  let activeStepTween = null;
  let percurso = null;

  function concluirPassagem() {
    if (!percurso) return;
    const { tr } = percurso;
    const fim = tr.reversed() ? 0 : 1;
    tr.progress(fim);
    // GSAP não dispara callback se a tecla chega antes do primeiro quadro.
    if (percurso?.tr === tr) tr.eventCallback(fim ? 'onComplete' : 'onReverseComplete')();
  }

  function navegarDurantePassagem(sentido) {
    if (!percurso) return false;
    const { tr, dir, origem, destino } = percurso;
    if (sentido === (tr.reversed() ? -dir : dir)) {
      concluirPassagem();
      return false;
    }
    const voltando = sentido !== dir;
    [cur, step] = voltando ? origem : destino;
    stopLoop();
    tr.reversed(voltando);
    if (voltando && tr.time() === 0) concluirPassagem();
    updatePresenterUI();
    scheduleAutoIfNeeded();
    return true;
  }
  let autoTimer = null;
  let replayTimer = null;
  let replayTarget = 0;
  const params = new URLSearchParams(location.search);
  let autoMode = params.has('auto');
  // `?present` (used by the video, PDF and tests) and `?auto` skip the lobby.
  const hasLobby = !autoMode && !params.has('present');
  document.body.classList.toggle('lobby', hasLobby);

  const timelines = new Map();
  const mainCount = slides.filter((s) => !s.hasAttribute('data-backup')).length;
  const sec = $('#sec');
  const wipeLine = $('#wipe');
  const secs = (t = '0:0') => t.split(':').reduce((m, x) => m * 60 + +x, 0);
  const totalMin = Math.round(slides.slice(0, mainCount).reduce((a, s) => a + secs(s.dataset.t), 0) / 60);
  const maxSteps = slides.map(computeMaxStep);

  // Build timelines for each slide safely
  slides.forEach((slide, idx) => {
    const slideNum = idx + 1;
    const m = maxSteps[idx];
    try {
      const builder = customBuilders[slide.id];
      const tl = builder ? builder(slide, m) : buildDefaultTimeline(slide, m);
      if (tl) {
        addIntro(slide, tl);
        tl.seek('step-0', false);
        timelines.set(idx, tl);
      }
    } catch (err) {
      console.error(`[deck] Falha ao inicializar animação do slide ${slideNum}:`, err);
      slide.classList.add('fallback');
    }
  });

  // Fit 1600x900 stage cleanly to viewport (reserving right rail when Study Drawer is open)
  const fit = () => {
    // In the lobby the stage sits inside the preview frame; presenting, it fills the window.
    const inLobby = document.body.classList.contains('lobby');
    const frame = inLobby && $('#frame');
    const studyW =
      !inLobby && document.body.classList.contains('study-open') && window.innerWidth >= 900
        ? Math.min(430, Math.round(window.innerWidth * 0.34))
        : 0;
    const box = frame
      ? frame.getBoundingClientRect()
      : { left: 0, top: 0, width: window.innerWidth - studyW, height: window.innerHeight };
    const s = Math.min(box.width / 1600, box.height / 900);
    stage.style.left = `${box.left + box.width / 2}px`;
    stage.style.top = `${box.top + box.height / 2}px`;
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
    resizeAllGL(s);
  };
  const study = createStudyController(slides, mainCount, () => {
    requestAnimationFrame(fit);
    sync?.privacyChanged();
  });
  window.addEventListener('resize', fit);
  // The frame changes size when thumbnails and fonts load.
  if ($('#frame')) new ResizeObserver(fit).observe($('#frame'));
  fit();

  const toast = (msg) => {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      t.style.opacity = '0';
    }, 1400);
  };

  let sync = null;

  // Populate full script modal (T)
  const scriptEl = $('#script');
  if (scriptEl) {
    scriptEl.innerHTML =
      `<h1>Roteiro de fala</h1><p style="color:#564e42">Tempo estimado total ≈ ${totalMin} min. Esc fecha. [clique] ou [n] indica quando avançar.</p>` +
      slides
        .map(
          (s, i) =>
            `<h3>${i + 1}. ${(s.querySelector('h2,h1') || {}).textContent || ''} <span style="font:14px var(--M);color:#8f97a3">≈ ${s.dataset.t || ''}</span></h3><p>${s.dataset.notes || ''}</p>`
        )
        .join('');
  }

  function updatePresenterUI() {
    const sl = slides[cur];
    const m = maxSteps[cur];
    const nextSl = slides[cur + 1];
    const nextTitle = nextSl
      ? `${cur + 2}. ${(nextSl.querySelector('h2,h1') || {}).textContent || ''}`
      : 'Fim da apresentação';

    onChange?.(cur);
    study.update(sl, cur);
    sync?.broadcast(cur, step);
    document.body.classList.toggle('dark-slide', Boolean(sl.querySelector('.gl-stage.is-fullscreen')) || sl.classList.contains('tema-escuro'));
    document.body.classList.toggle('dark-css', sl.classList.contains('tema-escuro'));
    if (pg) {
      pg.textContent = cur < mainCount ? `${cur + 1} / ${mainCount}` : `backup ${cur - mainCount + 1}`;
    }
    if (sec) sec.textContent = sl.dataset.sec ? ` · ${sl.dataset.sec}` : '';
    if (bar) {
      const pct = Math.min(100, ((cur + (m ? step / m : 1)) / mainCount) * 100);
      gsap.to(bar, {
        width: `${pct}%`,
        duration: prefersReducedMotion() ? 0 : 0.45 * spd,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }

    const nt = sl.dataset.notes || '';
    const header = `<b>Slide ${cur + 1}/${slides.length}${m ? ` · passo ${step}/${m}` : ''} · ≈ ${sl.dataset.t || ''}</b>`;
    const notesEl = $('#notes');
    if (notesEl) notesEl.innerHTML = `${header}<br>${nt}`;

    if (pw && !pw.closed) {
      pw.document.body.innerHTML = `
        <div style="font-family:system-ui,sans-serif;background:#16130f;color:#ebe6d9;min-height:100vh;padding:24px;box-sizing:border-box;display:flex;flex-direction:column;gap:18px">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #342e24;padding-bottom:12px">
            <div style="font-size:20px;color:#7fd1c1;font-weight:700">Slide ${cur + 1}/${slides.length}${m ? ` · passo ${step}/${m}` : ''}</div>
            <div style="font-size:15px;color:#a89f91">Tempo estimado: ≈ ${sl.dataset.t || '—'}</div>
          </div>
          <div style="font-size:24px;line-height:1.58;flex:1">${nt}</div>
          <div style="background:#242019;border:1px solid #3a3328;border-radius:12px;padding:14px 18px">
            <div style="font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#7fd1c1;margin-bottom:6px">Próximo slide</div>
            <div style="font-size:18px;color:#f4f1ea;font-weight:600">${nextTitle}</div>
          </div>
        </div>
      `;
    }

    try {
      history.replaceState(null, '', `#${cur + 1}`);
    } catch {
      // ignore
    }
  }

  function tweenSlideStep(slideIdx, targetStep, immediate = false, intro = false) {
    const sl = slides[slideIdx];
    const tl = timelines.get(slideIdx);

    if (!tl) {
      applyFallbackStep(sl, targetStep);
      return;
    }

    try {
      if (activeStepTween) {
        activeStepTween.kill();
        activeStepTween = null;
      }
      const label = `step-${targetStep}`;
      const target = tl.labels[label];
      if (intro && !prefersReducedMotion()) {
        tl.seek('intro-start', false);
        activeStepTween = tl.tweenTo(label, {
          duration: target * spd,
          delay: 0.28 * spd,
          ease: 'none',
        });
      } else if (immediate || prefersReducedMotion() || typeof target !== 'number') {
        tl.seek(label, false);
      } else {
        // A click during the previous step finishes it at once, so the new one starts right away.
        if (target > tl.time()) {
          const previous = tl.labels[`step-${targetStep - 1}`];
          if (tl.time() < previous) tl.seek(previous, false);
        }
        // Forward plays at the authored pace; rewinding is capped so ← stays snappy.
        const dist = target - tl.time();
        // uma cena refeita pode pedir mais que 4,5 s por clique (`data-teto`)
        const dur = dist >= 0 ? Math.min(dist, +sl.dataset.teto || 4.5) : Math.min(-dist, 0.6);
        activeStepTween = tl.tweenTo(label, { duration: Math.max(0.2, dur) * spd, ease: 'none' });
      }
    } catch (err) {
      console.error(`[deck] Erro ao animar passo ${targetStep} do slide ${slideIdx + 1}:`, err);
      applyFallbackStep(sl, targetStep);
    }
  }

  // Slides with `deckLoop` keep moving while on screen, from the step in `data-loop-step` on
  // (never under reduced motion). On the cover that step is 1: nothing moves until the first →.
  let loop = null;
  function stopLoop() {
    loop?.revert(); // back to the state the slide timeline left, not to the loop's first frame
    loop = null;
  }
  function syncLoop() {
    const slide = slides[cur];
    const start = +(slide.dataset.loopStep || 0);
    if (!slide.deckLoop || step < start || prefersReducedMotion()) {
      stopLoop();
      return;
    }
    if (loop) return;
    // A loop that starts on arrival waits for the intro; one started by a click is immediate.
    const wait = start ? 0.15 : (timelines.get(cur)?.labels['step-0'] || 0) + 0.4;
    loop = slide.deckLoop().delay(wait * spd);
  }

  document.addEventListener('deck-plano-b', () => {
    concluirPassagem();
    if (loop) {
      const tempo = loop.time();
      stopLoop();
      syncLoop();
      loop?.time(tempo);
    }
  });

  function go(targetIdx, targetStep = 0, immediate = false) {
    clearTimeout(replayTimer);
    replayTimer = null;
    concluirPassagem();
    const nextIdx = Math.max(0, Math.min(slides.length - 1, targetIdx));
    const nextStep = Math.max(0, Math.min(targetStep, maxSteps[nextIdx]));
    const prevIdx = cur;
    const dir = nextIdx >= prevIdx ? 1 : -1;

    const prevStep = step;

    const prevSlide = slides[prevIdx];
    const nextSlide = slides[nextIdx];

    const vizinhos = Math.abs(nextIdx - prevIdx) === 1;
    const par = passagem(prevSlide, nextSlide, dir);
    const chegouAoItem = dir > 0 ? prevStep === maxSteps[prevIdx] : nextStep === maxSteps[nextIdx];
    const origem = !immediate && !prefersReducedMotion() && vizinhos && chegouAoItem && isGLActive()
      ? par?.preparar(prevSlide, dir)
      : null;
    cur = nextIdx;
    step = nextStep;
    if (prevIdx !== nextIdx) stopLoop();

    // An interrupted transition must not leave offsets or masks behind.
    clearTransitionGL();
    slides.forEach((s) => {
      s.classList.remove('wiping');
      s.style.maskImage = '';
      gsap.set(s, { clearProps: 'clipPath,zIndex,x,y,z,scale,rotateX,rotateY,transformOrigin,transformPerspective,transformStyle,backfaceVisibility,filter' });
    });
    gsap.set(wipeLine, { autoAlpha: 0 });

    if (prevIdx !== nextIdx) {
      if (!immediate) audio.playSlide(dir > 0);

      slides.forEach((s, idx) => {
        if (idx !== prevIdx && idx !== nextIdx) {
          s.classList.remove('on');
          gsap.set(s, { autoAlpha: 0 });
        }
      });

      const intro = !immediate && dir > 0 && nextStep === 0 && !(origem && par.assenta);
      nextSlide.classList.add('on');
      tweenSlideStep(nextIdx, nextStep, true, intro);
      let limpar = null;
      const done = () => {
        limpar?.();
        percurso = null;
        clearTransitionGL();
        syncLoop();
        prevSlide.classList.remove('on');
        nextSlide.classList.remove('wiping');
        gsap.set([prevSlide, nextSlide], { clearProps: 'clipPath,zIndex,x,y,z,scale,rotateX,rotateY,transformOrigin,transformPerspective,transformStyle,backfaceVisibility,filter' });
        gsap.set(prevSlide, { autoAlpha: 0 });
        gsap.set(wipeLine, { autoAlpha: 0 });
      };

      if (immediate || prefersReducedMotion()) {
        gsap.set(nextSlide, { autoAlpha: 1 });
        done();
      } else {
        const tr = gsap.timeline({ onComplete: done });
        const darkSwitch =
          Boolean(nextSlide.querySelector('.gl-stage.is-fullscreen')) !==
          Boolean(prevSlide.querySelector('.gl-stage.is-fullscreen'));
        let kind = (dir > 0 ? nextSlide : prevSlide).dataset.transition || (darkSwitch ? 'wipe' : '');
        // Lâminas e hexágonos só existem no WebGL; no plano B viram a varredura comum.
        const cover = ['shutter', 'shatter', 'dive', 'dive-chip', 'dive-motor'].includes(kind);
        if (!vizinhos || par || (cover && !isGLActive())) kind = 'wipe';
        gsap.set(nextSlide, { zIndex: 2 });
        if (origem) {
          limpar = origem.attach(tr, prevSlide, nextSlide, dir, par.duracao * spd);
          if (limpar) kind = 'registrada';
        }
        if (cover && kind !== 'wipe' && !limpar) {
          // A tela é coberta, o slide troca escondido no meio e a cena nova se revela.
          const d = ({ dive: 1.9, 'dive-chip': 1.9, 'dive-motor': 1.9 }[kind] || 1.2) * spd;
          gsap.set(nextSlide, { autoAlpha: 0 });
          attachTransitionGL(tr, { mode: kind, dir, duration: d });
          tr.to(prevSlide, { scale: 1.06, duration: d / 2, ease: 'power2.in' }, 0);
          tr.set(prevSlide, { autoAlpha: 0 }, d / 2);
          tr.set(nextSlide, { autoAlpha: 1 }, d / 2);
          tr.fromTo(nextSlide, { scale: 1.08 }, { scale: 1, duration: d / 2, ease: 'power2.out', immediateRender: false }, d / 2);
          tr.set({}, {}, d);
        } else if (kind === 'wipe') {
          const d = 0.8 * spd;
          nextSlide.classList.add('wiping');
          gsap.set(nextSlide, { autoAlpha: 1 });
          // entre slides claros (a visão plana dos pipelines) a varredura também é clara
          const paper = [prevSlide, nextSlide].some((s) => s.dataset.flat === '1');
          // next to an X-ray slide the #wipe beam is the whole transition: no GL band over it
          const xray = [prevSlide, nextSlide].some((s) => s.classList.contains('xr'));
          wipeLine.classList.toggle('xr', xray);
          if (!xray) {
            attachTransitionGL(tr, { mode: 'wipe', dir, duration: d, ...(paper && { colorA: 0x9fcfc5, colorB: 0xfffdf8 }) });
          }
          tr.fromTo(
            nextSlide,
            { clipPath: dir > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)' },
            { clipPath: 'inset(0 0% 0 0%)', duration: d, ease: 'power2.inOut' },
            0
          );
          tr.fromTo(
            wipeLine,
            { autoAlpha: 1, x: dir > 0 ? 0 : 1600 },
            { x: dir > 0 ? 1600 : 0, duration: d, ease: 'power2.inOut' },
            0
          );
        } else if (kind === 'clock') {
          // giro de cronômetro revela a cena
          const d = 1.0 * spd;
          nextSlide.classList.add('wiping');
          gsap.set(nextSlide, { autoAlpha: 1 });
          const sweep = { a: 0 };
          const paint = () => {
            const mask = sweep.a >= 360 ? '' : `conic-gradient(#000 ${sweep.a}deg, transparent ${sweep.a}deg)`;
            nextSlide.style.maskImage = mask;
          };
          paint();
          tr.fromTo(sweep, { a: 0 }, { a: 360, duration: d, ease: 'power2.inOut', onUpdate: paint }, 0);
        } else if (kind === 'zoom') {
          tr.to(prevSlide, { autoAlpha: 0, scale: dir > 0 ? 1.18 : 0.86, duration: 0.4 * spd, ease: 'power2.in' }, 0);
          tr.fromTo(
            nextSlide,
            { autoAlpha: 0, scale: dir > 0 ? 0.86 : 1.18 },
            { autoAlpha: 1, scale: 1, duration: 0.6 * spd, ease: 'power3.out' },
            0.22 * spd
          );
        } else if (!limpar) {
          // The old slide is gone before the new header shows, so titles never collide.
          tr.to(prevSlide, { autoAlpha: 0, x: -70 * dir, duration: 0.28 * spd, ease: 'power2.in' }, 0);
          tr.fromTo(
            nextSlide,
            { autoAlpha: 0, x: 70 * dir },
            { autoAlpha: 1, x: 0, duration: 0.6 * spd, ease: 'power3.out' },
            0.14 * spd
          );
        }
        percurso = { tr, dir, origem: [prevIdx, prevStep], destino: [nextIdx, nextStep] };
        tr.eventCallback('onReverseComplete', () => {
          done();
          tr.kill();
          go(prevIdx, prevStep, true);
        });
      }
    } else {
      slides.forEach((s, idx) => {
        s.classList.toggle('on', idx === nextIdx);
        gsap.set(s, { autoAlpha: idx === nextIdx ? 1 : 0 });
      });
      tweenSlideStep(nextIdx, nextStep, immediate);
    }

    syncLoop();
    updatePresenterUI();
    scheduleAutoIfNeeded();
  }

  function next() {
    endReplay();
    if (navegarDurantePassagem(1)) return true;
    if (step < maxSteps[cur]) {
      step++;
      audio.playStep(true);
      tweenSlideStep(cur, step, false);
      syncLoop();
      updatePresenterUI();
      scheduleAutoIfNeeded();
      return true;
    }
    if (cur < slides.length - 1) {
      // nos cliques longos (`data-teto`), → no meio conclui o clique: a passagem parte da página assentada
      if (slides[cur].dataset.teto && activeStepTween?.isActive()) activeStepTween.progress(1);
      go(cur + 1, 0, false);
      return true;
    }
    return false;
  }

  function prev() {
    endReplay();
    if (navegarDurantePassagem(-1)) return true;
    if (step > 0) {
      step--;
      stopLoop(); // before the timeline moves, so the loop restores what it found
      syncLoop();
      audio.playStep(false);
      tweenSlideStep(cur, step, false);
      updatePresenterUI();
      scheduleAutoIfNeeded();
      return true;
    }
    if (cur > 0) {
      go(cur - 1, maxSteps[cur - 1], false);
      return true;
    }
    return false;
  }

  // A key press during a replay jumps back to where the presenter was, then acts.
  function endReplay() {
    if (!replayTimer) return;
    clearTimeout(replayTimer);
    replayTimer = null;
    step = replayTarget;
    tweenSlideStep(cur, step, true);
    syncLoop();
  }

  function replaySlide() {
    endReplay();
    const startCur = cur;
    const target = step;
    replayTarget = target;
    stopLoop();
    const tl = timelines.get(cur);
    const ms = (a, b) => (tl ? (tl.labels[b] - tl.labels[a]) * 1000 : 500) * spd + 150;
    tweenSlideStep(cur, 0, true, true);
    if (target === 0) return;
    let i = 0;
    const runNext = () => {
      if (cur !== startCur || i >= target) {
        replayTimer = null;
        return;
      }
      i++;
      step = i;
      tweenSlideStep(cur, step, false);
      syncLoop();
      updatePresenterUI();
      replayTimer = setTimeout(runNext, ms(`step-${i - 1}`, `step-${i}`));
    };
    replayTimer = setTimeout(runNext, ms('intro-start', 'step-0') + 150);
  }

  function scheduleAutoIfNeeded() {
    clearTimeout(autoTimer);
    if (!autoMode) return;
    const sl = slides[cur];
    const m = maxSteps[cur] || 1;
    const words = (sl.dataset.notes || '').split(/\s+/).filter(Boolean).length;
    const totalSec = Math.max(4, Math.min(18, (words / 145) * 60 * 0.25));
    // Never cut an animation short: wait at least as long as the current step takes.
    const tl = timelines.get(cur);
    const playing = tl ? (tl.labels[`step-${step}`] - (tl.labels[`step-${step - 1}`] ?? 0)) * 1000 : 0;
    const perStepMs = Math.max(1200, (totalSec / (m + 1)) * 1000, playing) * spd;
    const avancar = () => {
      if (percurso) {
        autoTimer = setTimeout(avancar, 50);
        return;
      }
      const atEnd = cur === mainCount - 1 && step >= maxSteps[cur];
      const moved = !atEnd && next();
      if (!moved) {
        autoMode = false;
        toast('Modo automático concluído');
      }
    };
    autoTimer = setTimeout(avancar, perStepMs);
  }

  const tog = (id, v = 'block') => {
    const e = $(id);
    if (!e) return;
    e.style.display = e.style.display === v ? 'none' : v;
  };

  let onChange = null;
  /** Current slide from the top: loop stopped, step 0, arrival animation. */
  function restart() {
    concluirPassagem();
    stopLoop();
    step = 0;
    tweenSlideStep(cur, 0, true, true);
    syncLoop();
    updatePresenterUI();
    scheduleAutoIfNeeded();
  }

  function present() {
    endReplay();
    document.body.classList.remove('lobby');
    fit();
    restart();
    // no celular, tenta já virar a tela (Android); onde não der, a dica pede para girar
    document.documentElement.requestFullscreen?.()
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {});
  }
  /** Botão ✕ (aparelhos de toque, que não têm Esc). */
  function sair() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (hasLobby) {
      document.body.classList.add('lobby');
      fit();
    }
  }
  // Esc leaves fullscreen and returns to the lobby.
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && hasLobby) document.body.classList.add('lobby');
    fit();
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if (document.body.classList.contains('lobby') && $('#tech-drawer.is-open')) return;
    if ($('#script')?.style.display === 'block' && k !== 'Escape' && k !== 't' && k !== 'T') {
      return;
    }
    // Leave Space/Enter to a focused lobby or study-drawer control.
    if ((k === ' ' || k === 'Enter') && e.target.closest?.('#lobby button, #lobby a, #study-drawer button, #study-drawer summary')) return;
    if (/^[0-9]$/.test(k)) {
      jb += k;
      const jp = $('#jump');
      if (jp) {
        jp.style.display = 'block';
        jp.textContent = `→ ${jb}`;
      }
      return;
    }
    if (k === 'Enter' && jb) {
      go(+jb - 1, 0);
      jb = '';
      const jp = $('#jump');
      if (jp) jp.style.display = 'none';
      return;
    }
    if (k === 'Escape') {
      jb = '';
      study.close();
      ['#jump', '#help', '#script'].forEach((q) => {
        const el = $(q);
        if (el) el.style.display = 'none';
      });
      sync?.privacyChanged();
      return;
    }
    if ([' ', 'ArrowRight', 'PageDown', 'ArrowDown'].includes(k)) {
      e.preventDefault();
      next();
    } else if (['ArrowLeft', 'PageUp', 'ArrowUp', 'Backspace'].includes(k)) {
      e.preventDefault();
      prev();
    } else if (k === 'f' || k === 'F') {
      document.fullscreenElement ? document.exitFullscreen() : present();
    } else if (k === 'n' || k === 'N') {
      tog('#notes');
    } else if (k === 't' || k === 'T') {
      tog('#script');
      sync?.privacyChanged();
    } else if (k === 'j' || k === 'J') {
      const on = study.toggle();
      toast(on ? 'Guia de estudo aberto (J fecha)' : 'Guia de estudo fechado');
    } else if (k === 's' || k === 'S') {
      sync?.toggle();
    } else if (k === 'p' || k === 'P') {
      try {
        pw = window.open('', 'falas', 'width=820,height=560');
        updatePresenterUI();
      } catch {
        toast('Janela bloqueada pelo navegador');
      }
    } else if (k === 'b' || k === 'B') {
      tog('#black');
    } else if (k === 'r' || k === 'R') {
      replaySlide();
    } else if (k === ']' || k === '[') {
      spd = k === ']' ? Math.max(0.25, spd / 1.5) : Math.min(4, spd * 1.5);
      document.documentElement.style.setProperty('--spd', String(spd));
      toast(`animações ×${(BASE_SPEED / spd).toFixed(2)}`);
    } else if (k === 'm' || k === 'M') {
      const on = audio.toggle();
      if (soundInd) {
        soundInd.textContent = on ? 'SOM' : '';
        soundInd.classList.toggle('on', on);
      }
      toast(on ? 'Som ligado' : 'Som desligado');
    } else if (k === 'e' || k === 'E') {
      if (convencional) return;
      const on = toggleGL();
      toast(on ? 'WebGL ligado' : 'Plano B (sem WebGL)');
    } else if (k === 'h' || k === 'H' || k === '?') {
      tog('#help');
    }
  });

  window.addEventListener('click', (e) => {
    // um controle só retém o clique quando está visível (o controle do slide 22 ocupa a área antes de aparecer)
    const controle = e.target.closest('#script, #notes, #help, #sync-pill, input, button, a, .interactive');
    const retem = controle?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    if (
      e.button === 0 &&
      e.target.closest('#stage') &&
      !retem
    ) {
      next();
    }
  });

  window.addEventListener('contextmenu', (e) => {
    if (e.target.closest('#stage')) {
      e.preventDefault();
      prev();
    }
  });

  let tx = null;
  window.addEventListener(
    'touchstart',
    (e) => {
      tx = e.touches[0].clientX;
    },
    { passive: true }
  );
  window.addEventListener('touchend', (e) => {
    if (tx === null || !e.target.closest('#stage')) return;
    const d = e.changedTouches[0].clientX - tx;
    if (Math.abs(d) > 40) d < 0 ? next() : prev();
    tx = null;
  });

  window.addEventListener('hashchange', () => {
    const h = parseInt(location.hash.slice(1), 10);
    if (!Number.isNaN(h) && h - 1 !== cur) {
      go(h - 1, 0, true);
    }
  });

  const h0 = parseInt(location.hash.slice(1), 10);
  go(Number.isNaN(h0) ? 0 : h0 - 1, 0, true);
  if (!autoMode) {
    if (!hasLobby) toast('H = controles · T = roteiro · M = som');
  } else {
    toast('Modo automático (?auto) ativo');
  }

  const setOnChange = (fn) => {
    onChange = fn;
    fn(cur);
  };

  /** Called once the loading screen is gone: only then may the opening slide animate. */
  function opened() {
    if (!hasLobby && cur === 0 && step === 0) restart();
  }

  function modo(plano) {
    if (plano === convencional) return convencional;
    concluirPassagem();
    stopLoop();
    convencional = plano;
    if (plano === isGLActive()) toggleGL();
    document.body.classList.toggle('modo-2d', plano);
    if (plano) document.body.classList.remove('dark-slide');
    go(cur, step, true);
    syncLoop();
    return convencional;
  }

  // Initialize optional remote presenter sync (zero network calls unless ?sala=... or key S).
  sync = createSyncController({
    getState: () => ({ cur, step }),
    applyRemote: (targetSlide, targetStep) => {
      if (targetSlide >= 0 && targetSlide < slides.length) go(targetSlide, targetStep, false);
    },
    // while T or J is open, this screen browses on its own and neither sends nor follows
    isPrivate: () => study.isOpen() || $('#script')?.style.display === 'block',
    toast,
  });

  window.__deck = {
    modo,
    get transitioning() { return Boolean(percurso); },
    get gl() {
      return isGLActive();
    },
    renderNow,
    toggleGL,
    opened,
    present,
    sair,
    setOnChange,
    go,
    next,
    prev,
    getState: () => ({
      slide: cur,
      step,
      totalSlides: slides.length,
      maxStep: maxSteps[cur],
      notes: slides[cur]?.dataset.notes || '',
      time: slides[cur]?.dataset.t || '',
    }),
    getSlidesMeta: () =>
      slides.map((s, i) => ({
        index: i,
        maxStep: maxSteps[i],
        notes: s.dataset.notes || '',
        time: s.dataset.t || '',
        backup: s.hasAttribute('data-backup'),
      })),
  };

  return window.__deck;
}
