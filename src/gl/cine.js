// Kit cinematográfico das cenas escuras: cenário com piso refletivo, cartões de vidro,
// fluxo de partículas e câmera. Tudo é função do estado da timeline (+ `ambient`, zero com ?still).
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  FrontSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createPortalSwapMaterial } from './core.js';
import { LEVE } from './leve.js';

/** Opções de palco comuns: brilho só no que passa de 1.0 (anéis, feixes, LEDs), nunca nos cartões. */
export const CINE_STAGE = {
  theme: 'dark',
  bloom: true,
  bloomStrength: 0.34,
  bloomRadius: 0.38,
  bloomThreshold: 1.05,
  neutral: true,
  envIntensity: 0.42,
  dim: 0.62,
};

/** Garante que o passo 0 só termine depois da abertura de câmera (empurra o resto da timeline). */
export function holdIntro(tl, seconds) {
  const t0 = tl.labels['step-0'];
  if (t0 < seconds) tl.shiftChildren(seconds - t0, true, t0);
}

/** Pseudoaleatório determinístico (capturas repetidas precisam ser iguais). */
const rand = (n) => {
  const x = Math.sin(n * 91.345 + 12.7) * 47453.5453;
  return x - Math.floor(x);
};

const FLOOR_SHADER = {
  name: 'PisoCine',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uFade: { value: 20 },
    uAccent: { value: new Color(0x2dd4bf) },
    uBase: { value: new Color(0x05080c) },
    uHorizon: { value: [0.003, 0.0155, 0.018] },
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorld;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorld = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uFade;
    uniform vec3 uAccent;
    uniform vec3 uBase;
    uniform vec3 uHorizon;
    varying vec4 vUv;
    varying vec3 vWorld;

    float line(vec2 c, float s) {
      vec2 p = c / s;
      vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
      return 1.0 - min(min(g.x, g.y), 1.0);
    }

    void main() {
      vec2 uv = vUv.xy / vUv.w;
      // reflexo borrado: disco de amostras, mais aberto longe da câmera
      float spread = 0.0035 + clamp(distance(vWorld, cameraPosition) * 0.00032, 0.0, 0.012);
      vec3 refl = vec3(0.0);
      for (int i = 0; i < 16; i++) {
        float a = float(i) * 2.39996;
        float r = sqrt((float(i) + 0.5) / 16.0) * spread;
        refl += texture2D(tDiffuse, uv + vec2(cos(a), sin(a) * 1.9) * r).rgb;
      }
      refl = min(refl / 16.0, vec3(1.6));

      float dist = length(vWorld.xz * vec2(0.62, 1.0));
      float near = 1.0 - smoothstep(uFade * 0.25, uFade, dist);
      float minor = line(vWorld.xz, 1.0) * 0.016;
      float major = line(vWorld.xz, 5.0) * 0.07;
      vec3 col = uBase + refl * 0.26 * (0.35 + 0.65 * near) + uAccent * (minor + major) * near;
      col += uAccent * 0.012 * near * near;
      float horizon = smoothstep(uFade * 0.7, uFade * 2.2, distance(vWorld, cameraPosition));
      gl_FragColor = vec4(mix(col, uHorizon, horizon), 1.0);
    }
  `,
};

/** Cúpula com horizonte aceso, piso refletivo, feixes de luz e poeira em suspensão. */
export function createCineSet(gl, { fade = 20, dustSpan = [26, 9, 14], beams = [], floorY = 0, floorSize = [160, 90], horizon } = {}) {
  const { scene } = gl;
  scene.background = new Color(0x03060a);
  scene.fog.color.setRGB(0.0030, 0.0150, 0.0175);
  scene.fog.density = 0.017;

  const sky = new Mesh(
    new SphereGeometry(80, 32, 16),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 col = mix(vec3(0.0016, 0.0030, 0.0055), vec3(0.0006, 0.0010, 0.0022), smoothstep(0.0, 0.5, h));
          col += vec3(0.002, 0.016, 0.017) * exp(-abs(h) * 9.0) * (0.55 + 0.45 * smoothstep(0.2, -0.9, vDir.z));
          col += vec3(0.010, 0.006, 0.022) * exp(-abs(h - 0.16) * 6.0) * smoothstep(-0.2, 0.9, vDir.x);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  sky.renderOrder = -2;
  scene.add(sky);

  const floor = new Reflector(new PlaneGeometry(...floorSize), {
    textureWidth: LEVE ? 4 : 960,
    textureHeight: LEVE ? 4 : 540,
    multisample: 0,
    shader: FLOOR_SHADER,
  });
  // o reflexo desenha a cena inteira outra vez: no celular o piso fica só com a grade
  if (LEVE) floor.onBeforeRender = () => {};
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = floorY;
  if (horizon) floor.material.uniforms.uHorizon.value = horizon;
  floor.material.uniforms.uFade.value = fade;
  scene.add(floor);

  const beamGeo = new CylinderGeometry(0.18, 1.5, 7.5, 32, 1, true);
  for (const { x, z, color, strength = 0.05 } of beams) {
    const beam = new Mesh(
      beamGeo,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        uniforms: { uColor: { value: new Color(color) }, uStrength: { value: strength } },
        vertexShader: `
          varying float vH;
          varying vec3 vN;
          varying vec3 vView;
          void main() {
            vH = uv.y;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vN = normalize(normalMatrix * normal);
            vView = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uStrength;
          varying float vH;
          varying vec3 vN;
          varying vec3 vView;
          void main() {
            float soft = pow(abs(dot(normalize(vN), normalize(vView))), 2.4);
            float fall = smoothstep(0.0, 0.18, vH) * (1.0 - smoothstep(0.35, 1.0, vH));
            gl_FragColor = vec4(uColor, soft * fall * uStrength);
          }
        `,
      })
    );
    beam.position.set(x, 3.75, z);
    scene.add(beam);
  }

  const count = 520;
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rand(i) - 0.5) * dustSpan[0];
    pos[i * 3 + 1] = rand(i + 500) * dustSpan[1];
    pos[i * 3 + 2] = (rand(i + 1000) - 0.5) * dustSpan[2];
    seed[i] = rand(i + 1500);
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new BufferAttribute(pos, 3));
  dustGeo.setAttribute('seed', new BufferAttribute(seed, 1));
  const dustMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uH: { value: dustSpan[1] } },
    vertexShader: `
      attribute float seed;
      uniform float uTime;
      uniform float uH;
      varying float vA;
      void main() {
        vec3 p = position;
        p.y = mod(p.y + uTime * (0.05 + seed * 0.12), uH);
        p.x += sin(uTime * 0.25 + seed * 40.0) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((14.0 + seed * 40.0) / -mv.z, 1.0, 9.0);
        vA = (0.10 + 0.28 * seed) * smoothstep(1.5, 5.0, -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(0.35, 0.75, 0.72, smoothstep(0.5, 0.1, d) * vA);
      }
    `,
  });
  const dust = new Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  return {
    update(ambient) {
      dustMat.uniforms.uTime.value = ambient;
    },
  };
}

/** Tinge os materiais `Accent*` de um modelo do Blender (clones: o cache de modelos não muda). */
export function tintModel(root, hex, { boost = 1 } = {}) {
  const done = new Map();
  root.traverse((o) => {
    if (!o.isMesh || !o.material.name.startsWith('Accent')) return;
    let m = done.get(o.material);
    if (!m) {
      m = o.material.clone();
      m.color.set(hex);
      if (m.emissive.getHex() !== 0) m.emissive.set(hex);
      m.emissiveIntensity *= boost;
      done.set(o.material, m);
    }
    o.material = m;
  });
  return [...done.values()];
}

const TONES = {
  red: ['#ff7a70', 'rgba(255, 90, 78, 0.17)', 'rgba(255, 120, 108, 0.75)'],
  teal: ['#6ff0dc', 'rgba(45, 212, 191, 0.15)', 'rgba(94, 234, 212, 0.7)'],
  amb: ['#ffd566', 'rgba(251, 191, 36, 0.15)', 'rgba(251, 200, 70, 0.72)'],
  blue: ['#7fd4ff', 'rgba(56, 189, 248, 0.15)', 'rgba(110, 200, 255, 0.7)'],
  muted: ['#d5dde8', 'rgba(148, 163, 184, 0.12)', 'rgba(148, 163, 184, 0.4)'],
};

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const PX = 330; // pixels de textura por unidade de mundo

/** Face de um cartão: cabeçalho + linhas `{ key, value, tone }`. */
export function drawCardFace(w, h, { title, tone = 'red', rows }) {
  const [fg, , line] = TONES[tone];
  const W = Math.round(w * PX);
  const H = Math.round(h * PX);
  return canvasTexture(W, H, (ctx) => {
    const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, 'rgba(22, 32, 45, 0.97)');
    bg.addColorStop(1, 'rgba(7, 12, 19, 0.97)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 46);
    ctx.fill();
    ctx.save();
    ctx.clip();
    const sheen = ctx.createLinearGradient(0, 0, W, H);
    sheen.addColorStop(0.1, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.3, 'rgba(255,255,255,0.055)');
    sheen.addColorStop(0.46, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);
    const wash = ctx.createLinearGradient(0, 0, 0, 170);
    wash.addColorStop(0, TONES[tone][1]);
    wash.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, W, 170);
    ctx.restore();

    const pad = 58;
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(pad + 11, 66, 11, 0, Math.PI * 2);
    ctx.fill();
    let size = 40;
    const head = title.toUpperCase();
    do ctx.font = `600 ${size--}px "JetBrains Mono", monospace`;
    while (ctx.measureText(head).width > W - pad * 2 - 44);
    ctx.fillText(head, pad + 44, 80);
    ctx.fillStyle = line;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(pad, 116, W - pad * 2, 3);
    ctx.globalAlpha = 1;

    const rowH = (H - 150 - 26) / rows.length;
    const keyW = rows.some((r) => r.key) ? 230 : 0;
    rows.forEach((row, i) => {
      const y = 150 + rowH * (i + 0.5);
      const [vfg, vbg, vbd] = TONES[row.tone || 'muted'];
      ctx.textBaseline = 'middle';
      ctx.font = '400 42px "JetBrains Mono", monospace';
      ctx.fillStyle = '#8fa1b8';
      if (row.key) ctx.fillText(row.key, pad, y);
      let fs = Math.min(56, rowH * 0.6);
      do ctx.font = `600 ${fs--}px "JetBrains Mono", monospace`;
      while (ctx.measureText(row.value).width > W - pad * 2 - keyW - 52);
      const vw = ctx.measureText(row.value).width;
      const bh = Math.min(rowH * 0.84, fs + 36);
      ctx.fillStyle = vbg;
      ctx.beginPath();
      ctx.roundRect(pad + keyW, y - bh / 2, vw + 52, bh, 18);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = vbd;
      ctx.stroke();
      ctx.fillStyle = vfg;
      ctx.fillText(row.value, pad + keyW + 26, y + 2);
    });
  });
}

function roundedShape(w, h, r) {
  const s = new Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

/** Contorno aceso do cartão; muda de cor no mesmo plano `portalX` em que a face troca. */
function rimMaterial(before, after, portalX) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: FrontSide,
    uniforms: {
      uA: { value: new Color(before) },
      uB: { value: new Color(after) },
      uPortalX: { value: portalX },
      uSwap: { value: 1 },
      uOpacity: { value: 1 },
      uSize: { value: [1, 1] },
    },
    vertexShader: `
      varying vec2 vP;
      varying float vX;
      void main() {
        vP = position.xy;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vX = wp.x;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uA;
      uniform vec3 uB;
      uniform float uPortalX;
      uniform float uSwap;
      uniform float uOpacity;
      uniform vec2 uSize;
      varying vec2 vP;
      varying float vX;
      void main() {
        float r = 0.14;
        vec2 q = abs(vP) - uSize * 0.5 + r;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
        float edge = 1.0 - smoothstep(0.006, 0.016, abs(d + 0.01));
        float halo = exp(-abs(d) * 22.0) * 0.22;
        float m = uSwap > 1.5 ? 1.0 : (uSwap > 0.5 ? smoothstep(-0.08, 0.08, vX - uPortalX) : 0.0);
        vec3 col = mix(uA, uB, m);
        float corner = 0.55 + 0.45 * smoothstep(-0.2, 1.0, (vP.x / uSize.x - vP.y / uSize.y));
        gl_FragColor = vec4(col * (1.0 + edge * 0.9 * corner), (edge * corner + halo) * uOpacity);
      }
    `,
  });
}

/**
 * Cartão de vidro com face nítida e contorno aceso. `after` + `portalX` fazem a troca
 * de conteúdo no ponto exato em que o cartão atravessa o plano x = portalX.
 */
export function createGlassCard({ width, height, before, after = before, portalX = 0, swap = after !== before }) {
  const hex = { red: 0xff5a4e, teal: 0x2dd4bf, amb: 0xfbbf24, blue: 0x38bdf8, muted: 0x94a3b8 };
  const group = new Group();
  const faceMat = createPortalSwapMaterial(
    drawCardFace(width, height, before),
    drawCardFace(width, height, after),
    { portalX, glowColor: 0xfbbf24 }
  );
  faceMat.side = FrontSide;
  faceMat.depthWrite = false;
  faceMat.uniforms.uActive.value = swap ? 1 : 0;
  const face = new Mesh(new PlaneGeometry(width, height), faceMat);

  const backMat = new MeshStandardMaterial({ color: 0x0c141e, metalness: 0.8, roughness: 0.25, transparent: true });
  const back = new Mesh(new ShapeGeometry(roundedShape(width, height, 0.14), 8), backMat);
  back.position.z = -0.07;

  const rimMat = rimMaterial(hex[before.tone || 'red'], hex[after.tone || 'red'], portalX);
  rimMat.uniforms.uSize.value = [width, height];
  rimMat.uniforms.uSwap.value = swap ? 1 : 0;
  const rim = new Mesh(new PlaneGeometry(width + 0.5, height + 0.5), rimMat);
  rim.position.z = 0.006;

  face.renderOrder = 11;
  rim.renderOrder = 12;
  back.renderOrder = 10;
  group.add(back, face, rim);

  return {
    group,
    /** 0 = conteúdo original · 1 = troca no plano `portalX` · 2 = conteúdo transformado. */
    setSwap(mode) {
      faceMat.uniforms.uActive.value = mode;
      rimMat.uniforms.uSwap.value = mode;
    },
    setOpacity(a) {
      group.visible = a > 0.01;
      faceMat.uniforms.uOpacity.value = a;
      rimMat.uniforms.uOpacity.value = a;
      backMat.opacity = a * 0.9;
    },
  };
}

/** Pulsos de luz correndo ao longo de uma curva (direção = ordem dos pontos). */
export function createFlow(curve, color, { count = 90, size = 0.13, speed = 0.09 } = {}) {
  const geo = new BufferGeometry();
  const pos = new Float32Array(count * 3);
  const alpha = new Float32Array(count);
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('alpha', new BufferAttribute(alpha, 1));
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uColor: { value: new Color(color) }, uOpacity: { value: 1 }, uSize: { value: size } },
    vertexShader: `
      attribute float alpha;
      uniform float uSize;
      varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(uSize * 900.0 / -mv.z, 1.0, 40.0);
        vA = alpha;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = smoothstep(1.0, 0.0, d);
        gl_FragColor = vec4(uColor * (1.0 + 2.2 * core * core), core * core * vA * uOpacity);
      }
    `,
  });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  const p = new Vector3();
  const trains = 5;

  return {
    points,
    /** `t` desloca os pulsos; `opacity` acende o trecho. */
    update(t, opacity = 1) {
      mat.uniforms.uOpacity.value = opacity;
      points.visible = opacity > 0.01;
      if (!points.visible) return;
      const per = Math.floor(count / trains);
      for (let i = 0; i < count; i++) {
        const tail = (i % per) / per;
        const u = (((Math.floor(i / per) / trains + t * speed - tail * 0.07) % 1) + 1) % 1;
        curve.getPointAt(u, p);
        pos[i * 3] = p.x;
        pos[i * 3 + 1] = p.y;
        pos[i * 3 + 2] = p.z;
        alpha[i] = (1 - tail) * Math.min(1, Math.min(u, 1 - u) * 14);
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.alpha.needsUpdate = true;
    },
  };
}

/** Posiciona a câmera a partir do estado da timeline, com leve respiração de câmera na mão. */
export function applyCamera(camera, s, ambient) {
  const dx = Math.sin(ambient * 0.37) * 0.14 + Math.sin(ambient * 0.91) * 0.035;
  const dy = Math.sin(ambient * 0.29 + 1.3) * 0.07;
  camera.position.set(s.px + dx, s.py + dy, s.pz);
  camera.lookAt(s.tx, s.ty, s.tz);
  if (s.roll) camera.rotateZ(s.roll);
  const fov = s.fov || camera.fov;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
}

/**
 * Movimento de câmera em arco: o olhar chega antes do corpo e a câmera recua no meio do
 * caminho. `from` explícito mantém o ← e o salto direto para um passo idênticos.
 */
export function moveCamera(tl, state, from, to, at, duration, { lift = 0, pull = 0, roll = 0 } = {}) {
  const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));
  const lazy = { immediateRender: false };
  const add = (keys, d, ease) =>
    tl.fromTo(state, pick(from, keys), { ...pick(to, keys), duration: d, ease, ...lazy }, at);
  add(['tx', 'ty', 'tz'], duration * 0.78, 'power2.inOut');
  add(['px'], duration, 'power3.inOut');
  const half = duration / 2;
  for (const [key, bulge] of [['py', lift], ['pz', pull]]) {
    const mid = (from[key] + to[key]) / 2 + bulge;
    tl.fromTo(state, { [key]: from[key] }, { [key]: mid, duration: half, ease: 'power2.in', ...lazy }, at);
    tl.fromTo(state, { [key]: mid }, { [key]: to[key], duration: half, ease: 'power2.out', ...lazy }, at + half);
  }
  if (roll) {
    tl.fromTo(state, { roll: 0 }, { roll, duration: half, ease: 'sine.inOut', ...lazy }, at);
    tl.fromTo(state, { roll }, { roll: 0, duration: half, ease: 'sine.inOut', ...lazy }, at + half);
  }
}
