// Custom 3D WebGL scenes for the IHC presentation:
// 1. cover         — Light studio PBR centerpiece (universal-access figure in 4 POUR rings)
// 2. contexto      — X-ray: four chat windows under audit, scanner beam reveals barriers
// 3. recomendacoes — one Blender prop per fix, turned from barrier to fixed by the beam
import gsap from 'gsap';
import * as THREE from 'three';
import { createGLStage, loadModel, PALETTE } from './core.js';
import { tintModel } from './cine.js';
import figureUrl from '../assets/models/access-figure.glb?url';
import chatUrl from '../assets/models/chat-window.glb?url';
import contrastUrl from '../assets/models/fix-contrast.glb?url';
import labelUrl from '../assets/models/fix-label.glb?url';
import tabUrl from '../assets/models/fix-tab.glb?url';

/** Blender prop whose `Accent*` materials blend from one color to another: `mix(k)`, k in 0..1. */
function heroProp(parent, url, from, to = from, boost = 1) {
  const group = new THREE.Group();
  parent.add(group);
  const a = new THREE.Color(from);
  const b = new THREE.Color(to);
  let accents = [];
  loadModel(url, (model) => {
    accents = tintModel(model, from, { boost });
    group.add(model);
  });
  const mix = (k) => {
    for (const m of accents) {
      m.color.copy(a).lerp(b, k);
      if (m.emissive.r + m.emissive.g + m.emissive.b > 0) m.emissive.copy(m.color);
    }
  };
  return { group, mix };
}

/** Slide 1 (cover): universal-access figure (Blender) inside 4 POUR orbital rings. */
export function buildCoverGL(slide) {
  const tl = gsap.timeline({ paused: true });
  const gl = createGLStage(slide, {
    cls: 'cover-gl',
    width: 380,
    height: 340,
    fov: 32,
    alpha: true,
    theme: 'dark',
  });

  const state = { spin: 0 };
  tl.addLabel('step-0', 0);

  if (gl) {
    gl.camera.position.set(0, 0.25, 8.35);
    gl.camera.lookAt(0, 0, 0);
    gsap.set(gl.root, { autoAlpha: 1 });
    tl.set(gl.root, { autoAlpha: 1 }, 0);

    const root = new THREE.Group();
    gl.scene.add(root);

    const core = heroProp(root, figureUrl, 0xb9a2ff).group;
    core.scale.setScalar(1.12);

    const ringSpecs = [
      { r: 1.44, tube: 0.036, color: 0xc6f24e, rx: 0.95, ry: 0.15, rz: 0.0, speed: 0.36 },
      { r: 1.72, tube: 0.032, color: 0x8e72f0, rx: 1.38, ry: -0.45, rz: 0.25, speed: -0.28 },
      { r: 1.98, tube: 0.028, color: 0xffd600, rx: 0.62, ry: 0.72, rz: -0.35, speed: 0.22 },
      { r: 2.22, tube: 0.024, color: 0xff8a7e, rx: 1.15, ry: -0.82, rz: 0.52, speed: -0.18 },
    ];

    const rings = ringSpecs.map((spec) => {
      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.28,
        metalness: 0.75,
      });
      const grp = new THREE.Group();
      grp.rotation.set(spec.rx, spec.ry, spec.rz);
      const torus = new THREE.Mesh(new THREE.TorusGeometry(spec.r, spec.tube, 18, 96), mat);
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 20), mat);
      node.position.set(spec.r, 0, 0);
      grp.add(torus, node);
      root.add(grp);
      return { grp, speed: spec.speed };
    });

    gl.setUpdate((elapsed) => {
      const t = elapsed * 0.65;
      // one full turn on entry, then a sway: the figure is flat and must stay readable
      core.rotation.y = state.spin * Math.PI * 2 + Math.sin(t * 0.7) * 0.4;
      core.position.y = Math.sin(t) * 0.08;
      rings.forEach(({ grp, speed }, idx) => {
        grp.rotation.z = t * speed + state.spin * (idx % 2 === 0 ? 0.55 : -0.55);
      });
    });
  }

  tl.fromTo(state, { spin: 0 }, { spin: 1, duration: 1.3, ease: 'power2.out' }, 0.05);
  tl.fromTo(slide.querySelectorAll('.xr-team span'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.12 }, 0.05);
  tl.addLabel('step-1', 1.35);
  return tl;
}

/** Slide 3 (contexto): four chat windows under audit; a scanner beam turns them into barriers. */
export function buildContextoGL(slide) {
  const tl = gsap.timeline({ paused: true });
  // 1 world unit = 100 stage px, so the windows line up with the HTML labels
  const gl = createGLStage(slide, { cls: 'is-fullscreen', width: 1600, height: 900, fov: 30, alpha: true, theme: 'dark' });
  const anim = { beam: 0 };
  const q = (sel) => slide.querySelectorAll(sel);

  tl.addLabel('step-0', 0);
  tl.fromTo(q('.xr-q, .cine-caption'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.07 }, 0.05);
  tl.addLabel('step-1', 0.9);
  tl.fromTo(q('.xr-scan'), { autoAlpha: 0, x: 0 }, { autoAlpha: 1, duration: 0.15 }, 'step-1');
  tl.to(q('.xr-scan'), { x: 1420, duration: 1.4, ease: 'power1.inOut' }, 'step-1');
  tl.to(anim, { beam: 1, duration: 1.4, ease: 'power1.inOut' }, 'step-1');
  tl.to(q('.xr-scan'), { autoAlpha: 0, duration: 0.2 }, 'step-1+=1.4');
  tl.fromTo(q('.xr-finds li'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.2 }, 'step-1+=0.5');
  tl.addLabel('step-2', 2.65);

  if (gl) {
    gl.camera.position.set(0, 0, 4.5 / Math.tan((15 * Math.PI) / 180));
    gl.camera.lookAt(0, 0, 0);
    gsap.set(gl.root, { autoAlpha: 1 });
    tl.set(gl.root, { autoAlpha: 1 }, 0);

    const windows = [267.5, 622.5, 977.5, 1332.5].map((px) => {
      const prop = heroProp(gl.scene, chatUrl, 0x6d4fe0, 0xe8402a, 0.3);
      prop.group.scale.setScalar(1.04);
      return { prop, x: (px - 800) / 100 };
    });

    gl.setUpdate((elapsed) => {
      windows.forEach(({ prop, x }, i) => {
        prop.mix(THREE.MathUtils.clamp(anim.beam * 4 - i, 0, 1));
        prop.group.position.set(x - 0.06, 0.31 + Math.sin(elapsed * 1.1 + i * 1.6) * 0.04, 0);
        prop.group.rotation.y = Math.sin(elapsed * 0.6 + i) * 0.2;
      });
    });
  }

  return tl;
}

/** Slide 8 (recomendacoes): one prop per fix; the scanner beam turns each from barrier to fixed. */
export function buildRecomendacoesGL(slide) {
  const tl = gsap.timeline({ paused: true });
  const gl = createGLStage(slide, { cls: 'is-fullscreen', width: 1600, height: 900, fov: 30, alpha: true, theme: 'dark' });
  const anim = { beam: 0 };
  const q = (sel) => slide.querySelectorAll(sel);

  tl.addLabel('step-0', 0);
  tl.fromTo(q('.xr-before'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.12 }, 0.05);
  tl.addLabel('step-1', 0.9);
  tl.fromTo(q('.xr-scan'), { autoAlpha: 0, x: 0 }, { autoAlpha: 1, duration: 0.15 }, 'step-1');
  tl.to(q('.xr-scan'), { x: 1420, duration: 1.4, ease: 'power1.inOut' }, 'step-1');
  tl.to(anim, { beam: 1, duration: 1.4, ease: 'power1.inOut' }, 'step-1');
  tl.to(q('.xr-scan'), { autoAlpha: 0, duration: 0.2 }, 'step-1+=1.4');
  tl.fromTo(q('.xr-after'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.4 }, 'step-1+=0.4');
  tl.addLabel('step-2', 2.65);

  if (gl) {
    gl.camera.position.set(0, 0, 4.5 / Math.tan((15 * Math.PI) / 180));
    gl.camera.lookAt(0, 0, 0);
    gsap.set(gl.root, { autoAlpha: 1 });
    tl.set(gl.root, { autoAlpha: 1 }, 0);

    // card order: COR, RÓTULO, TECLADO (1 world unit = 100 stage px)
    const fixes = [
      { url: contrastUrl, px: 326.7, scale: 1.55 },
      { url: labelUrl, px: 800, scale: 1.35 },
      { url: tabUrl, px: 1273.3, scale: 1.35 },
    ].map((f) => {
      const prop = heroProp(gl.scene, f.url, 0xe8402a, 0x7fb51c, 0.3);
      prop.group.scale.setScalar(f.scale);
      return { prop, x: (f.px - 800) / 100 };
    });

    gl.setUpdate((elapsed) => {
      fixes.forEach(({ prop, x }, i) => {
        prop.mix(THREE.MathUtils.clamp(anim.beam * 3 - i, 0, 1));
        prop.group.position.set(x, 1.45 + Math.sin(elapsed * 1.2 + i * 2) * 0.05, 0);
        prop.group.rotation.y = Math.sin(elapsed * 0.7 + i) * 0.3;
      });
    });
  }

  return tl;
}
