// Base compartilhada das cenas 3D em WebGL (Three.js) — híbrido Claro (#f4f1ea) ↔ Escuro (#0b0f14 + Bloom).
import gsap from 'gsap';
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  DoubleSide,
  Fog,
  FogExp2,
  FrontSide,
  HemisphereLight,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  NeutralToneMapping,
  NoToneMapping,
  HalfFloatType,
  WebGLRenderTarget,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const PALETTE = {
  paper: 0xf4f1ea,
  paper2: 0xe6e0d2,
  card: 0xfffdf8,
  ink: 0x110e09,
  mute: 0x564e42,
  teal: 0x0b7667,
  teal2: 0xd6ebe6,
  red: 0xb4432f,
  red2: 0xf6e0da,
  amb: 0xa06d0c,
  amb2: 0xf5ead0,
  blue: 0x2f5d8a,
  rack: 0x2b251e,
  // Paleta escura cinematográfica (cenas 3D com Bloom)
  darkBg: 0x0b0f14,
  neonTeal: 0x2dd4bf,
  neonRed: 0xff5a4e,
  neonAmb: 0xfbbf24,
  neonBlue: 0x38bdf8,
};

import { LEVE } from './leve.js';

const params = new URLSearchParams(location.search);
const forcedNoGL = params.has('nogl');
const isStill = params.has('still');
const preserveBuffer = isStill;

const prefersReducedMotion = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const instances = [];
/** Um só renderizador para todas as cenas: o canvas passa para a cena do slide ativo. */
let shared = null;
const modelCache = new Map();
const pendingLoads = [];
const gltfLoader = new GLTFLoader();

let stageScale = 1;
let userDisabled = false;
let contextLostAny = false;
let tickerBound = false;
let ambientClock = 0;

if (forcedNoGL) {
  document.body.classList.add('no-gl');
}

/** Verdadeiro somente quando há ao menos uma cena WebGL ativa e o plano B não está ligado. */
export function isGLActive() {
  return (
    !forcedNoGL &&
    !userDisabled &&
    !contextLostAny &&
    !document.body.classList.contains('no-gl') &&
    instances.length > 0
  );
}

/** Cai no plano B (CSS/DOM) sem deixar nenhum slide em branco. */
export function fallbackToPlanB(reason) {
  contextLostAny = true;
  document.body.classList.add('no-gl');
  document.dispatchEvent(new Event('deck-plano-b'));
  if (reason) console.warn(`[gl] Alternando para o plano B: ${reason}`);
}

/** Tecla E: alterna entre WebGL e o plano B em CSS/DOM. */
export function toggleGL() {
  if (forcedNoGL || contextLostAny || instances.length === 0) {
    document.body.classList.add('no-gl');
    return false;
  }
  userDisabled = !userDisabled;
  document.body.classList.toggle('no-gl', userDisabled);
  if (userDisabled) document.dispatchEvent(new Event('deck-plano-b'));
  else renderNow();
  return !userDisabled;
}

const pixelRatio = () =>
  Math.max(0.5, Math.min(stageScale * Math.min(window.devicePixelRatio || 1, 2), LEVE ? 0.75 : 2));

/** O brilho (*bloom*) exige vários passes por quadro: no celular a cena é desenhada direto. */
const comBrilho = (inst) => inst.bloom && !LEVE;

/** Renderizador, ambiente de luz e compositor com brilho: um de cada para a apresentação inteira. */
function getShared() {
  if (shared) return shared;
  let renderer;
  try {
    renderer = new WebGLRenderer({
      antialias: !LEVE,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: preserveBuffer,
    });
  } catch (err) {
    console.warn('[gl] WebGL indisponível:', err);
    fallbackToPlanB('WebGL indisponível');
    return null;
  }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setPixelRatio(pixelRatio());
  const canvas = renderer.domElement;
  canvas.className = 'gl-canvas';
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    fallbackToPlanB('webglcontextlost');
  });

  // Reflexos metálicos/vidro realistas nos modelos .glb do Blender
  let environment = null;
  try {
    const pmrem = new PMREMGenerator(renderer);
    environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  } catch {
    // Segue sem environment map se a GPU não suportar
  }
  shared = { renderer, canvas, environment, composer: null, owner: null, width: 0, height: 0 };
  return shared;
}

function getComposer(width, height) {
  if (shared.composer) return shared.composer;
  // MSAA no alvo do compositor; em tela de alta densidade 2 amostras bastam.
  const samples = (window.devicePixelRatio || 1) > 1.25 ? 2 : 4;
  const composer = new EffectComposer(shared.renderer, new WebGLRenderTarget(width, height, { type: HalfFloatType, samples }));
  composer.setPixelRatio(pixelRatio());
  composer.setSize(width, height);
  const renderPass = new RenderPass(null, null);
  const bloomPass = new UnrealBloomPass(new Vector2(width, height), 0.4, 0.4, 1);
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  shared.composer = Object.assign(composer, { renderPass, bloomPass });
  return composer;
}

/** Ajusta o renderizador compartilhado para a cena que vai ser desenhada. */
function prepare(inst) {
  const { renderer } = shared;
  renderer.toneMapping = inst.toneMapping;
  renderer.toneMappingExposure = inst.exposure;
  renderer.setClearColor(inst.clear, inst.alpha ? 0 : 1);
  if (shared.width !== inst.width || shared.height !== inst.height) {
    shared.width = inst.width;
    shared.height = inst.height;
    renderer.setSize(inst.width, inst.height, false);
    shared.composer?.setSize(inst.width, inst.height);
  }
}

function draw(inst, ambient) {
  prepare(inst);
  inst.update(ambient);
  if (!comBrilho(inst)) {
    shared.renderer.render(inst.scene, inst.camera);
    return;
  }
  const composer = getComposer(inst.width, inst.height);
  composer.renderPass.scene = inst.scene;
  composer.renderPass.camera = inst.camera;
  Object.assign(composer.bloomPass, inst.bloom);
  composer.render();
}

/** Numa passagem, a cena que não está ativa fica como uma foto 2D do último quadro. */
function snapshot(inst, ambient) {
  if (inst.snapped) return;
  draw(inst, ambient);
  const snap = (inst.snap ||= document.createElement('canvas'));
  snap.className = 'gl-canvas gl-snap';
  snap.width = shared.canvas.width;
  snap.height = shared.canvas.height;
  snap.getContext('2d').drawImage(shared.canvas, 0, 0);
  if (shared.owner === inst) shared.owner = null;
  shared.canvas.parentElement === inst.root && shared.canvas.remove();
  inst.root.prepend(snap);
  inst.snapped = true;
}

function release(inst) {
  if (!inst.snapped) return;
  inst.snapped = false;
  inst.snap.remove();
  inst.snap.width = inst.snap.height = 0;
}

const shown = (inst) => inst.root.style.visibility !== 'hidden' && inst.root.style.opacity !== '0';

/** Desenha um quadro: uma cena ao vivo (a do slide atual) e, nas passagens, fotos das demais. */
function frame(ambient) {
  const visible = instances.filter((inst) => isSlideVisible(inst.slide));
  instances.forEach((inst) => visible.includes(inst) || release(inst));
  if (!visible.length) return;
  const state = window.__deck?.getState();
  const current = state && visible.find((inst) => inst.slide === document.querySelectorAll('#stage > .slide')[state.slide]);
  const open = visible.filter(shown);
  // a cena do slide atual, se já aparece; senão a que ainda está na tela (o mergulho da capa)
  const live = current && shown(current) ? current : open[0] || current || visible[0];
  open.forEach((inst) => inst !== live && snapshot(inst, ambient));
  release(live);
  if (shared.owner !== live) {
    live.root.prepend(shared.canvas);
    shared.owner = live;
  }
  draw(live, ambient);
}

/** Atualiza a resolução interna: W×H × escala × dpr (máx 2). */
export function resizeAllGL(scale = stageScale) {
  stageScale = scale;
  if (!shared) return;
  const ratio = pixelRatio();
  shared.renderer.setPixelRatio(ratio);
  shared.composer?.setPixelRatio(ratio);
  shared.width = shared.height = 0; // força o novo tamanho no próximo quadro
  instances.forEach(release);
  if (isGLActive()) renderNow();
}

/** Carrega um modelo `.glb` offline (embutido pelo Vite) com cache e devolve um clone limpo. */
export function loadModel(url, onReady) {
  let promise = modelCache.get(url);
  if (!promise) {
    promise = new Promise((resolve, reject) => {
      if (typeof url === 'string' && url.startsWith('data:')) {
        const b64 = url.slice(url.indexOf(',') + 1);
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        gltfLoader.parse(bytes.buffer, '', (gltf) => resolve(gltf.scene), reject);
      } else {
        gltfLoader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
      }
    });
    modelCache.set(url, promise);
  }
  const job = promise
    .then((scene) => {
      const clone = scene.clone(true);
      onReady?.(clone);
      return clone;
    })
    .catch((err) => {
      console.warn('[gl] Falha ao carregar modelo GLB:', err);
      return null;
    });
  pendingLoads.push(job);
  return job;
}

const idle = () =>
  new Promise((done) => (window.requestIdleCallback ? requestIdleCallback(done, { timeout: 600 }) : setTimeout(done, 60)));

/** Compila os programas de uma cena e envia geometrias e texturas à placa, sem desenhar na tela. */
async function warm(inst, scratch) {
  const { renderer } = shared;
  prepare(inst);
  // cenas com brilho desenham num alvo intermediário: o programa compilado é outro
  renderer.setRenderTarget(comBrilho(inst) ? getComposer(inst.width, inst.height).readBuffer : null);
  const job = renderer.extensions.has('KHR_parallel_shader_compile')
    ? renderer.compileAsync(inst.scene, inst.camera)
    : Promise.resolve(renderer.compile(inst.scene, inst.camera));
  renderer.setRenderTarget(null);
  await job;
  inst.update(0);
  renderer.setRenderTarget(scratch);
  renderer.render(inst.scene, inst.camera);
  renderer.setRenderTarget(null);
}

/**
 * Antes de abrir, prepara só a capa e o slide seguinte; as outras cenas são preparadas no tempo ocioso.
 * Com `?still` (PDF e testes) prepara tudo de uma vez, para as capturas serem comparáveis.
 */
export async function compileAllGL() {
  if (!isGLActive()) return;
  if (pendingLoads.length) {
    await Promise.all(pendingLoads.splice(0));
  }
  const slides = [...document.querySelectorAll('#stage > .slide')];
  const order = [...instances].sort((a, b) => slides.indexOf(a.slide) - slides.indexOf(b.slide));
  const scratch = new WebGLRenderTarget(4, 4);
  const guard = async (inst) => {
    if (!isGLActive()) return;
    try {
      await warm(inst, scratch);
    } catch (err) {
      console.warn('[gl] Falha ao compilar shaders:', err);
      fallbackToPlanB('erro na compilação de shaders');
    }
  };
  const first = isStill ? order.length : order.filter((inst) => slides.indexOf(inst.slide) < 2).length;
  for (const inst of order.slice(0, first)) await guard(inst);
  renderNow();
  (async () => {
    for (const inst of order.slice(first)) {
      await idle();
      await guard(inst);
    }
    scratch.dispose();
  })();
}

function isSlideVisible(slide) {
  if (slide.classList.contains('on')) return true;
  const style = getComputedStyle(slide);
  return style.visibility !== 'hidden' && parseFloat(style.opacity) > 0.01;
}

/** Desenha um quadro de forma síncrona para a cena visível (usado no PDF e nos testes). */
export function renderNow() {
  if (!isGLActive()) return;
  frame(isStill || prefersReducedMotion() ? 0 : ambientClock);
}

function bindTicker() {
  if (tickerBound) return;
  tickerBound = true;
  let acumulado = 0;
  gsap.ticker.add((_time, delta) => {
    if (!isGLActive()) return;
    // no celular, até 30 quadros por segundo: metade do trabalho da placa e menos aquecimento
    if (LEVE) {
      acumulado += delta;
      if (acumulado < 31) return;
      delta = acumulado;
      acumulado = 0;
    }
    const allowAmbient = !isStill && !prefersReducedMotion();
    if (allowAmbient) ambientClock += Math.min(delta, 50) / 1000;
    frame(allowAmbient ? ambientClock : 0);
  });
}

/**
 * Cria o contêiner `.gl-stage` e a cena (com brilho opcional para cenas escuras) que o renderizador
 * compartilhado desenha quando o slide está na tela.
 */
export function createGLStage(
  slide,
  {
    cls = '',
    width = 1600,
    height = 705,
    fov = 38,
    alpha = false,
    theme = 'light',
    bloom = false,
    bloomStrength = 0.48,
    bloomRadius = 0.42,
    bloomThreshold = 0.72,
    envIntensity = 0.65,
    neutral = false,
    dim = 1,
  } = {}
) {
  if (forcedNoGL || contextLostAny) return null;
  const isDark = theme === 'dark';

  const root = document.createElement('div');
  root.className = `gl-stage ${isDark ? 'is-dark' : ''} ${cls}`.trim();
  root.dataset.intro = 'off';

  if (!getShared()) return null;
  const bgHex = isDark ? PALETTE.darkBg : PALETTE.paper;

  const labels = document.createElement('div');
  labels.className = 'gl-labels';
  root.appendChild(labels);

  slide.appendChild(root);

  const scene = new Scene();
  if (!alpha) {
    scene.background = new Color(bgHex);
    scene.fog = isDark ? new FogExp2(bgHex, 0.036) : new Fog(bgHex, 15, 34);
  }

  if (shared.environment) {
    scene.environment = shared.environment;
    scene.environmentIntensity = isDark ? envIntensity : envIntensity * 0.85;
  }

  const camera = new PerspectiveCamera(fov, width / height, 0.1, 100);

  if (isDark) {
    scene.add(new HemisphereLight(0x88d8d0, 0x101822, 0.75 * dim));
    const key = new DirectionalLight(0xeef6ff, 1.35 * dim);
    key.position.set(6, 11, 9);
    scene.add(key);
    const rimTeal = new PointLight(PALETTE.neonTeal, 18 * dim, 28, 1.5);
    rimTeal.position.set(-7, 5, -5);
    scene.add(rimTeal);
    const rimCoral = new PointLight(PALETTE.neonRed, 14 * dim, 26, 1.5);
    rimCoral.position.set(8, 4, -6);
    scene.add(rimCoral);
  } else {
    scene.add(new HemisphereLight(0xfffdf8, 0xd8cfc0, 1.45));
    const key = new DirectionalLight(0xfffaf0, 1.2);
    key.position.set(6, 12, 8);
    scene.add(key);
    const rim = new DirectionalLight(0xd6ebe6, 0.55);
    rim.position.set(-8, 6, -9);
    scene.add(rim);
  }

  // `neutral` preserva o matiz dos neons; o ACES os puxa para o branco.
  const toneMapping = neutral ? NeutralToneMapping : isDark ? ACESFilmicToneMapping : NoToneMapping;
  const inst = {
    slide,
    root,
    scene,
    camera,
    width,
    height,
    alpha,
    clear: bgHex,
    toneMapping,
    exposure: toneMapping === ACESFilmicToneMapping ? 1.08 : 1,
    bloom: bloom && !alpha ? { strength: bloomStrength, radius: bloomRadius, threshold: bloomThreshold } : null,
    update: () => {},
  };

  instances.push(inst);
  bindTicker();

  gsap.set(root, { autoAlpha: 0 });

  return {
    root,
    get canvas() {
      return shared.canvas;
    },
    labels,
    scene,
    camera,
    width,
    height,
    isDark,
    atualizarPose() {
      inst.update(isStill || prefersReducedMotion() ? 0 : ambientClock);
    },
    setUpdate(fn) {
      inst.update = fn;
    },
    render() {
      renderNow();
    },
    addEl(className, html = '') {
      const node = document.createElement('div');
      node.className = className;
      node.innerHTML = html;
      return root.appendChild(node);
    },
    addLabel(className, html = '') {
      const node = document.createElement('div');
      node.className = className;
      node.innerHTML = html;
      return labels.appendChild(node);
    },
  };
}

/** Textura radial suave em canvas 2D. */
export function makeRadialTexture(stops, size = 128) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** Piso em grade com perspectiva (suporta modo claro creme ou escuro cinematográfico). */
export function createGridFloor({ size = 36, fadeRadius = 15, dark = false } = {}) {
  const geo = new PlaneGeometry(size, size, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uGrid: { value: new Color(dark ? 0x18343a : 0xc7bda9) },
      uAccent: { value: new Color(dark ? PALETTE.neonTeal : PALETTE.teal) },
      uFade: { value: fadeRadius },
      uMaxAlpha: { value: dark ? 0.72 : 0.62 },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uGrid;
      uniform vec3 uAccent;
      uniform float uFade;
      uniform float uMaxAlpha;
      varying vec3 vWorld;

      float gridLine(vec2 coord, float scale, float width) {
        vec2 p = coord / scale;
        vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
        float d = min(g.x, g.y);
        return 1.0 - min(d / width, 1.0);
      }

      void main() {
        float dist = length(vWorld.xz);
        float mask = 1.0 - smoothstep(uFade * 0.35, uFade, dist);
        if (mask <= 0.001) discard;

        float minor = gridLine(vWorld.xz, 1.0, 1.15) * 0.36;
        float major = gridLine(vWorld.xz, 4.0, 1.4) * 0.62;
        vec3 col = mix(uGrid, uAccent, major * 0.45);
        float alpha = clamp((minor + major) * mask, 0.0, uMaxAlpha);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const mesh = new Mesh(geo, mat);
  mesh.position.y = 0;
  mesh.renderOrder = 0;
  return mesh;
}

/** Sombra de contato suave no piso. */
export function createContactShadow(radius = 0.85, color = 'rgba(42, 34, 24, 0.24)') {
  const tex = makeRadialTexture([
    [0, color],
    [0.55, 'rgba(0, 0, 0, 0.12)'],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  const geo = new PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
  });
  const mesh = new Mesh(geo, mat);
  mesh.position.y = 0.008;
  mesh.renderOrder = 1;
  return mesh;
}

/** Anel de base no piso. */
export function createFloorRing(innerR, outerR, color) {
  const geo = new RingGeometry(innerR, outerR, 48);
  geo.rotateX(-Math.PI / 2);
  const mat = new MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.85,
    side: DoubleSide,
    depthWrite: false,
  });
  const mesh = new Mesh(geo, mat);
  mesh.position.y = 0.015;
  mesh.renderOrder = 2;
  return mesh;
}

/** Halo colorido (NormalBlending no tema claro; AdditiveBlending opcional no tema escuro). */
export function createHaloSprite(rgbaCore, rgbaMid, scale = 1.6, { additive = false } = {}) {
  const tex = makeRadialTexture([
    [0, rgbaCore],
    [0.42, rgbaMid],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  const mat = new SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    blending: additive ? AdditiveBlending : NormalBlending,
  });
  const sprite = new Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

/**
 * Gera uma `CanvasTexture` 2× de alta nitidez para cartões de prompt/dados dentro do 3D.
 * Cada item em `rows` é `{ key, value, tone }` ou string simples.
 */
export function createPromptCardTexture({
  title = 'PROMPT',
  border = '#ff5a4e',
  bg = '#121923',
  rows = [],
  width = 1024,
  height = 460,
} = {}) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');

  // Fundo com borda arredondada
  const r = 34;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(10, 10, width - 20, height - 20, r);
  ctx.fill();

  ctx.lineWidth = 7;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Cabeçalho do cartão
  ctx.fillStyle = border;
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(title.toUpperCase(), 48, 66);

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(44, 88);
  ctx.lineTo(width - 44, 88);
  ctx.stroke();

  const chipStyles = {
    red: { bg: 'rgba(255, 90, 78, 0.24)', fg: '#ff8a80', bd: '#ff5a4e' },
    teal: { bg: 'rgba(45, 212, 191, 0.22)', fg: '#5eead4', bd: '#2dd4bf' },
    amb: { bg: 'rgba(251, 191, 36, 0.22)', fg: '#fcd34d', bd: '#fbbf24' },
    muted: { bg: 'rgba(148, 163, 184, 0.16)', fg: '#cbd5e1', bd: '#64748b' },
  };

  let y = 152;
  for (const row of rows) {
    ctx.font = '500 32px "JetBrains Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    const keyText = row.key ? `${row.key} ` : '';
    ctx.fillText(keyText, 48, y);
    const keyW = ctx.measureText(keyText).width;

    const st = chipStyles[row.tone || 'muted'] || chipStyles.muted;
    ctx.font = '700 34px "JetBrains Mono", monospace';
    const valW = ctx.measureText(row.value).width;
    const padX = 20;
    const boxX = 48 + keyW;
    const boxY = y - 36;
    const boxH = 50;

    ctx.fillStyle = st.bg;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, valW + padX * 2, boxH, 12);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = st.bd;
    ctx.stroke();

    ctx.fillStyle = st.fg;
    ctx.fillText(row.value, boxX + padX, y);
    y += 74;
  }

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Shader de recorte em espaço de mundo: transforma a textura do cartão no milímetro exato
 * em que ele atravessa `uPortalX`, com brilho incandescente na linha de corte!
 */
export function createPortalSwapMaterial(texBefore, texAfter, { portalX = 0, glowColor = 0xfbbf24 } = {}) {
  return new ShaderMaterial({
    transparent: true,
    side: DoubleSide,
    uniforms: {
      uBefore: { value: texBefore },
      uAfter: { value: texAfter },
      uPortalX: { value: portalX },
      uGlow: { value: new Color(glowColor) },
      uOpacity: { value: 1.0 },
      uActive: { value: 1.0 }, // 0 = sempre uBefore, 1 = troca em uPortalX, 2 = sempre uAfter
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uBefore;
      uniform sampler2D uAfter;
      uniform float uPortalX;
      uniform vec3 uGlow;
      uniform float uOpacity;
      uniform float uActive;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec4 cA = texture2D(uBefore, vUv);
        vec4 cB = texture2D(uAfter, vUv);
        float d = vWorldPos.x - uPortalX;
        float swapMask = uActive < 0.5 ? 0.0 : (uActive > 1.5 ? 1.0 : smoothstep(-0.08, 0.08, d));
        vec4 base = mix(cA, cB, swapMask);

        // Faixa incandescente exatamente onde o cartão cruza o anel do portal
        float band = uActive > 0.5 && uActive < 1.5 ? exp(-abs(d) * 14.0) : 0.0;
        vec3 col = base.rgb + uGlow * band * 1.45;
        gl_FragColor = vec4(col, base.a * uOpacity);
      }
    `,
  });
}

/**
 * Ligação curva em 3D com progresso animável (0..1) e pacote de luz opcional.
 */
export function createCurvedLink(
  from,
  to,
  {
    color = PALETTE.red,
    arcHeight = 0.9,
    radius = 0.032,
    tubularSegments = 48,
    radialSegments = 8,
    packet = false,
    dark = false,
  } = {}
) {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const mid = a.clone().lerp(b, 0.5);
  mid.y += arcHeight;

  const curve = new CatmullRomCurve3([a, mid, b]);
  const geo = new TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  const totalIndices = geo.index ? geo.index.count : geo.attributes.position.count;
  geo.setDrawRange(0, 0);

  const mat = new MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: dark ? 1.35 : 0.28,
    roughness: 0.35,
    metalness: 0.1,
    transparent: true,
    opacity: dark ? 0.92 : 0.88,
    side: FrontSide,
  });
  const tube = new Mesh(geo, mat);

  let packetMesh = null;
  let packetHalo = null;
  if (packet) {
    packetMesh = new Mesh(
      new SphereGeometry(0.11, 16, 16),
      new MeshBasicMaterial({ color: 0xffffff })
    );
    packetHalo = createHaloSprite(
      dark ? 'rgba(255, 110, 96, 0.95)' : 'rgba(180, 67, 47, 0.72)',
      dark ? 'rgba(255, 90, 78, 0.35)' : 'rgba(180, 67, 47, 0.25)',
      dark ? 1.05 : 0.72,
      { additive: dark }
    );
    packetMesh.add(packetHalo);
    packetMesh.visible = false;
  }

  const tmp = new Vector3();
  return {
    tube,
    packetMesh,
    curve,
    setDrawProgress(p) {
      const clamped = Math.max(0, Math.min(1, p));
      const count = Math.floor((totalIndices * clamped) / 3) * 3;
      geo.setDrawRange(0, count);
      tube.visible = count > 0;
    },
    setPacketProgress(t, opacity = 1) {
      if (!packetMesh) return;
      if (opacity <= 0.01) {
        packetMesh.visible = false;
        return;
      }
      packetMesh.visible = true;
      curve.getPointAt(Math.max(0, Math.min(1, t)), tmp);
      packetMesh.position.copy(tmp);
      packetMesh.scale.setScalar(0.6 + 0.55 * opacity);
      packetHalo.material.opacity = opacity;
    },
  };
}

const _proj = new Vector3();

/** Projeta um ponto 3D para coordenadas DOM dentro de `.gl-stage` (width × height). */
export function projectToDOM(el, worldPos, camera, width, height, { offsetY = -12, opacity = 1, scale = 1, maxY = Infinity } = {}) {
  if (opacity <= 0.01) {
    el.style.opacity = '0';
    el.style.visibility = 'hidden';
    return;
  }
  _proj.copy(worldPos).project(camera);
  if (_proj.z > 1 || (-_proj.y * 0.5 + 0.5) * height + offsetY > maxY) {
    el.style.opacity = '0';
    el.style.visibility = 'hidden';
    return;
  }
  const x = (_proj.x * 0.5 + 0.5) * width;
  const y = (-_proj.y * 0.5 + 0.5) * height + offsetY;
  el.style.visibility = 'visible';
  el.style.opacity = String(opacity);
  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${scale.toFixed(3)})`;
}
