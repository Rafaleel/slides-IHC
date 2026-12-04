import katex from 'katex';

export function renderAllKatex() {
  document.querySelectorAll('[data-katex]').forEach((el) => {
    const tex = el.dataset.katex;
    if (!tex) return;
    try {
      katex.render(tex, el, {
        displayMode: el.dataset.display === 'true',
        throwOnError: false,
        strict: false,
      });
    } catch {
      // Keep fallback HTML intact if KaTeX fails
    }
  });
}
