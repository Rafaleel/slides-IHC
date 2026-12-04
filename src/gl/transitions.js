// Overlay WebGL de transições entre slides: varredura por ruído, lâminas diagonais e mosaico hexagonal.
import {
  Color,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { isGLActive, fallbackToPlanB } from './core.js';

let overlay = null;

const MODES = { wipe: 0, shutter: 2, hex: 3, shatter: 4 };
/** Optional custom 3D transition scenes keyed by mode name. */
const SCENES = {};
const scene3d = (ov, mode) => (ov.scenes[mode] ||= SCENES[mode](ov.renderer));
const HEX_CENTRE = [0.888, 0.5]; // meio da tela, nas coordenadas do mosaico (x × 1.777)

function ensureOverlay() {
  if (overlay) return overlay;
  const stage = document.querySelector('#stage');
  if (!stage || !isGLActive()) return null;

  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(1600, 900, false);

  const canvas = renderer.domElement;
  canvas.id = 'gl-transition';
  canvas.className = 'gl-transition';
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    fallbackToPlanB('perda do contexto da passagem');
  });
  stage.appendChild(canvas);

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const mat = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uProgress: { value: 0 },
      uDir: { value: 1 },
      uMode: { value: 0 }, // ver MODES
      uColorA: { value: new Color(0x2dd4bf) },
      uColorB: { value: new Color(0xfbbf24) },
      uCenter: { value: [...HEX_CENTRE] },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform float uDir;
      uniform float uMode;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec2 uCenter;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      // Lâminas e hexágonos cobrem a tela inteira em p = 0,5 (onde o motor troca o slide) e reabrem.
      vec4 shutter(float p) {
        vec2 px = vec2(uDir > 0.0 ? vUv.x : 1.0 - vUv.x, vUv.y);
        float s = (px.x * 1.777 + px.y * 0.55) / (1.777 + 0.55) * 9.0;
        float id = floor(s);
        float f = fract(s);
        float k = p < 0.5 ? p * 2.0 : (p - 0.5) * 2.0;
        float local = clamp((k - id * 0.045) / 0.6, 0.0, 1.0);
        local = local * local * (3.0 - 2.0 * local);
        float inside = p < 0.5 ? 1.0 - step(local, f) : step(local, f);
        float edge = exp(-abs(f - local) * 38.0) * step(0.001, local) * step(local, 0.999);
        vec3 base = mix(vec3(0.012, 0.022, 0.032), vec3(0.02, 0.055, 0.065), f * 0.8 + 0.1 * fract(id * 0.5) * 2.0);
        vec3 glow = mix(uColorA, uColorB, id / 9.0);
        return vec4(base * inside + glow * edge, max(inside, edge));
      }

      vec4 hexes(float p) {
        vec2 q = vec2(vUv.x * 1.777, vUv.y) * 11.0;
        vec2 r = vec2(1.0, 1.7320508);
        vec2 a = mod(q, r) - r * 0.5;
        vec2 b = mod(q - r * 0.5, r) - r * 0.5;
        vec2 g = dot(a, a) < dot(b, b) ? a : b;
        vec2 centre = (q - g) / 11.0;
        float h = max(abs(g.x), dot(abs(g), vec2(0.5, 0.8660254))) * 2.0;
        float delay = distance(centre, uCenter) * 0.42 + hash(centre * 17.0) * 0.12;
        float k = p < 0.5 ? p * 2.0 : (p - 0.5) * 2.0;
        float local = clamp((k * 1.0 - delay * 0.75) / 0.34, 0.0, 1.0);
        float size = (p < 0.5 ? local : 1.0 - local) * 1.04;
        float inside = size >= 1.03 ? 1.0 : 1.0 - smoothstep(size - 0.015, size, h);
        float edge = exp(-abs(h - size) * 16.0) * step(0.02, size) * step(size, 1.0);
        vec3 base = mix(vec3(0.010, 0.020, 0.030), vec3(0.018, 0.050, 0.060), hash(centre * 31.0));
        vec3 glow = mix(uColorA, uColorB, hash(centre * 5.0) * 0.6);
        return vec4(base * inside + glow * edge, max(inside, edge));
      }

      // Gelo: cacos (Voronoi) fecham a tela a partir de um canto e, em p = 0,5, se desprendem.
      vec4 shatter(float p) {
        vec2 q = vec2(vUv.x * 1.777, vUv.y) * 5.5;
        vec2 i = floor(q);
        vec2 f = fract(q);
        float d1 = 8.0;
        float d2 = 8.0;
        vec2 id = i;
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 o = vec2(hash(i + g), hash(i + g + 17.3));
            float d = length(g + o - f);
            if (d < d1) { d2 = d1; d1 = d; id = i + g; } else if (d < d2) { d2 = d; }
          }
        }
        float crack = 1.0 - smoothstep(0.0, 0.06, d2 - d1);
        float delay = distance((id + 0.5) / 5.5, vec2(1.45, 0.12)) * 0.42 + hash(id * 3.1) * 0.12;
        float k = p < 0.5 ? p * 2.0 : (p - 0.5) * 2.0;
        float local = clamp((k - delay * 0.7) / 0.35, 0.0, 1.0);
        float cover = p < 0.5 ? local : 1.0 - local;
        float solid = smoothstep(0.0, 1.0, cover);
        float shade = hash(id * 7.7);
        vec3 ice = mix(vec3(0.62, 0.78, 0.86), vec3(0.90, 0.96, 0.98), shade);
        vec3 col = mix(ice, vec3(1.0), crack * 0.9);
        // ao se soltar, cada caco encolhe em direção ao próprio centro
        float inside = p < 0.5 ? 1.0 : step(d1, 0.2 + solid * 1.2);
        return vec4(col, solid * inside);
      }

      void main() {
        float p = clamp(uProgress, 0.0, 1.0);
        if (uMode > 1.5) {
          gl_FragColor = uMode < 2.5 ? shutter(p) : (uMode < 3.5 ? hexes(p) : shatter(p));
          return;
        }
        float env = sin(p * 3.14159265);
        if (env <= 0.002) discard;

        // Varredura orgânica com borda incandescente teal/âmbar
        float x = uDir > 0.0 ? vUv.x : (1.0 - vUv.x);
        float n = fbm(vec2(vUv.y * 6.5, p * 2.4 + vUv.x * 3.0)) * 0.16;
        float front = p * 1.24 - 0.12;
        float dist = abs((x + n) - front);
        float core = exp(-dist * 34.0);
        float glow = exp(-dist * 10.0) * 0.55;
        vec3 col = mix(uColorA, uColorB, clamp(core * 1.15, 0.0, 1.0));
        float alpha = clamp((core + glow) * env * 1.15, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);

      }
    `,
  });

  const quad = new Mesh(new PlaneGeometry(2, 2), mat);
  scene.add(quad);

  overlay = { canvas, renderer, scene, camera, mat, scenes: {} };
  return overlay;
}

/**
 * Acopla o efeito WebGL de transição à timeline `tr` do motor (`src/engine.js`).
 */
export function attachTransitionGL(tr, { mode = 'wipe', dir = 1, duration = 0.85, colorA = 0x2dd4bf, colorB = 0xfbbf24, origem } = {}) {
  if (!isGLActive()) return;
  const ov = ensureOverlay();
  if (!ov) return;

  ov.mat.uniforms.uMode.value = MODES[mode] ?? 0;
  ov.mat.uniforms.uDir.value = dir > 0 ? 1 : -1;
  ov.mat.uniforms.uColorA.value.setHex(colorA);
  ov.mat.uniforms.uColorB.value.setHex(colorB);
  ov.mat.uniforms.uCenter.value = [...HEX_CENTRE];

  const special = SCENES[mode] && scene3d(ov, mode);
  if (origem) special.start(...origem);
  const state = { p: 0 };
  const draw = () => {
    const visivel = state.p > 0 && state.p < 1 && isGLActive();
    ov.canvas.style.opacity = visivel ? '1' : '0';
    ov.canvas.style.visibility = visivel ? 'visible' : 'hidden';
    if (!visivel) return;
    // as passagens com objetos voltam pelo mesmo caminho no ←
    if (special) return special.render(dir > 0 ? state.p : 1 - state.p);
    ov.mat.uniforms.uProgress.value = state.p;
    ov.renderer.render(ov.scene, ov.camera);
  };

  const ease = MODES[mode] > 1 ? 'none' : 'power2.inOut';
  tr.fromTo(state, { p: 0 }, { p: 1, duration, ease, onUpdate: draw }, 0);

  return true;
}

let ownedByScene = false;

/**
 * Passagem coberta dentro de um slide, desenhada a partir do estado da cena (nada de `tl.call`):
 * visível só com 0 < p < 1. `center` é o ponto, em px do palco, de onde o mosaico se abre.
 */
export function drawTransitionGL(mode, p, { center } = {}) {
  const active = p > 0.001 && p < 0.999;
  if (!active) {
    if (ownedByScene) clearTransitionGL();
    return;
  }
  const ov = ensureOverlay();
  if (!ov) return;
  const u = ov.mat.uniforms;
  u.uMode.value = MODES[mode] ?? 0;
  u.uDir.value = 1;
  u.uColorA.value.setHex(0x2dd4bf);
  u.uColorB.value.setHex(0xfbbf24);
  u.uCenter.value = center ? [(center[0] / 1600) * 1.777, 1 - center[1] / 900] : [...HEX_CENTRE];
  u.uProgress.value = p;
  ov.renderer.render(ov.scene, ov.camera);
  ov.canvas.style.opacity = '1';
  ov.canvas.style.visibility = 'visible';
  ownedByScene = true;
}

/** Cria o renderizador e carrega os modelos das transições atrás da tela de carregamento. */
export async function prepareTransitionGL() {
  const ov = ensureOverlay();
  if (!ov) return;
  await Promise.all(Object.keys(SCENES).map((mode) => scene3d(ov, mode).ready));
}

export function clearTransitionGL() {
  ownedByScene = false;
  if (!overlay) return;
  overlay.canvas.style.opacity = '0';
  overlay.canvas.style.visibility = 'hidden';
}
