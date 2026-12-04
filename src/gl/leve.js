// Perfil leve: só em aparelho de toque com tela pequena. O computador continua com a qualidade completa.
// `?leve` força o perfil e `?completo` o desliga (para comparar).
const params = new URLSearchParams(location.search);

export const LEVE =
  params.has('leve') ||
  (!params.has('completo') && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 820);

if (LEVE) document.documentElement.classList.add('leve');
