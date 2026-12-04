// Cartão que existe dentro da cena: texto desenhado em canvas sobre um plano, com luz, fundo e oclusão.
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { LEVE } from './leve.js';

export const COR = { teal: '#2dd4bf', amb: '#fbbf24', red: '#ff6b5e', blue: '#5ab0ff', grey: '#94a3b8', white: '#f1f5f9', text: '#dbe5f0' };
const PPU = 150; // pixels de canvas por unidade da cena
const FONTE = { H: '"Atkinson Hyperlegible Next", sans-serif', B: '"Atkinson Hyperlegible Next", sans-serif', M: '"JetBrains Mono", monospace' };

/** Quebra `texto` em linhas que cabem em `max` px. */
function quebrar(ctx, texto, max) {
  const linhas = [''];
  for (const palavra of texto.split(' ')) {
    const junto = linhas.at(-1) ? `${linhas.at(-1)} ${palavra}` : palavra;
    if (ctx.measureText(junto).width <= max || !linhas.at(-1)) linhas[linhas.length - 1] = junto;
    else linhas.push(palavra);
  }
  return linhas;
}

/**
 * `linhas` = `[texto, { tom, px, f: 'H'|'B'|'M', peso }]`; o bloco fica centrado na placa.
 * Devolve a malha com `op(o)` para a opacidade.
 */
export function placa(w, h, linhas, { tom = 'teal', alinhar = 'center', cheia = false, ppu = PPU, borda = 4 } = {}) {
  const c = document.createElement('canvas');
  // no celular a textura tem metade dos pixels (menos memória); o desenho continua nas mesmas medidas
  const k = LEVE ? 0.7 : 1;
  const largura = Math.round(w * ppu);
  const alto = Math.round(h * ppu);
  c.width = Math.round(largura * k);
  c.height = Math.round(alto * k);
  const x = c.getContext('2d');
  x.scale(k, k);
  x.fillStyle = 'rgba(8, 15, 23, 0.97)';
  x.beginPath();
  x.roundRect(3, 3, largura - 6, alto - 6, 20);
  x.fill();
  if (cheia) {
    x.globalAlpha = 0.2;
    x.fillStyle = COR[tom];
    x.fill();
    x.globalAlpha = 1;
  }
  if (borda) {
    x.lineWidth = borda;
    x.strokeStyle = COR[tom];
    x.stroke();
  }
  const margem = Math.min(24, largura * 0.06);
  const prontas = linhas.flatMap(([texto, o = {}]) => {
    const px = o.px || 30;
    const font = `${o.peso || (o.f === 'H' ? 700 : 500)} ${px}px ${FONTE[o.f || 'B']}`;
    x.font = font;
    return quebrar(x, texto, largura - 2 * margem).map((t) => ({ t, px, font, cor: COR[o.tom || 'text'] }));
  });
  const altura = prontas.reduce((a, l) => a + l.px * 1.32, 0);
  let y = (alto - altura) / 2;
  x.textBaseline = 'middle';
  x.textAlign = alinhar;
  for (const l of prontas) {
    x.font = l.font;
    x.fillStyle = l.cor;
    x.fillText(l.t, alinhar === 'center' ? largura / 2 : margem, y + l.px * 0.66, largura - 2 * margem);
    y += l.px * 1.32;
  }
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const material = new MeshBasicMaterial({ map, transparent: true, toneMapped: false, alphaTest: 0.02 });
  const mesh = new Mesh(new PlaneGeometry(w, h), material);
  mesh.op = (o) => {
    material.opacity = o;
    mesh.visible = o > 0.01;
  };
  return mesh;
}
