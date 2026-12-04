// Custom 3D WebGL scenes for the IHC presentation:
// 1. cover         — Light studio PBR centerpiece (universal-access figure in 4 POUR rings)
// 2. contexto      — Dark cinematic portal: Generative AI UI -> Real Accessibility Barriers
// 3. metodo        — Dark cinematic audit pipeline: 4 Platforms -> axe-core 4.10 -> 4 Metrics
// 4. recomendacoes — Dark cinematic portal: Front-end Violations -> WCAG AA Compliant
import gsap from 'gsap';
import * as THREE from 'three';
import { createGLStage, createContactShadow, loadModel, PALETTE } from './core.js';
import { applyCamera, CINE_STAGE, createCineSet, createFlow, createGlassCard, moveCamera, tintModel } from './cine.js';
import figureUrl from '../assets/models/access-figure.glb?url';
import chatUrl from '../assets/models/chat-window.glb?url';
import contrastUrl from '../assets/models/fix-contrast.glb?url';
import labelUrl from '../assets/models/fix-label.glb?url';
import tabUrl from '../assets/models/fix-tab.glb?url';

/** Blender prop whose `Accent*` materials blend from one color to another: `mix(k)`, k in 0..1. */
function heroProp(parent, url, from, to = from) {
  const group = new THREE.Group();
  parent.add(group);
  const a = new THREE.Color(from);
  const b = new THREE.Color(to);
  let accents = [];
  loadModel(url, (model) => {
    accents = tintModel(model, from);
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
    width: 620,
    height: 620,
    fov: 32,
    alpha: true,
    theme: 'light',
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

    const core = heroProp(root, figureUrl, PALETTE.teal).group;
    core.scale.setScalar(1.12);

    const ringSpecs = [
      { r: 1.44, tube: 0.036, color: PALETTE.teal, rx: 0.95, ry: 0.15, rz: 0.0, speed: 0.36 },
      { r: 1.72, tube: 0.032, color: PALETTE.blue, rx: 1.38, ry: -0.45, rz: 0.25, speed: -0.28 },
      { r: 1.98, tube: 0.028, color: PALETTE.amb, rx: 0.62, ry: 0.72, rz: -0.35, speed: 0.22 },
      { r: 2.22, tube: 0.024, color: PALETTE.ink, rx: 1.15, ry: -0.82, rz: 0.52, speed: -0.18 },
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

    const shadow = createContactShadow(1.75);
    shadow.position.y = -2.1;
    gl.scene.add(shadow);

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
  tl.addLabel('step-1', 1.35);
  return tl;
}

/** Slide 3 (contexto): dark fullscreen portal revealing real accessibility barriers in GenAI. */
export function buildContextoGL(slide) {
  const tl = gsap.timeline({ paused: true });
  const gl = createGLStage(slide, {
    ...CINE_STAGE,
    cls: 'is-fullscreen',
    width: 1600,
    height: 900,
  });

  const WIDE = { px: 0, py: 3.4, pz: 13.0, tx: 0, ty: 2.35, tz: 0, roll: 0 };
  const MID = { px: -0.9, py: 3.15, pz: 11.4, tx: -0.4, ty: 2.35, tz: 0, roll: 0 };
  const CLOSE = { px: 2.2, py: 2.95, pz: 9.8, tx: 1.5, ty: 2.35, tz: 0, roll: 0 };
  const cam = { ...WIDE };
  const anim = { x: -4.2, pulse: 0 };

  tl.addLabel('step-0', 0);
  tl.set(anim, { x: -4.2, pulse: 0 }, 0);
  moveCamera(tl, cam, WIDE, MID, 0.05, 0.9, { lift: 0.15 });
  tl.addLabel('step-1', 1.0);
  tl.to(anim, { x: 4.15, pulse: 1, duration: 1.9, ease: 'power2.inOut' }, 'step-1');
  moveCamera(tl, cam, MID, CLOSE, tl.labels['step-1'], 1.9, { lift: 0.32, pull: 0.75 });
  tl.addLabel('step-2', 3.0);

  if (gl) {
    gsap.set(gl.root, { autoAlpha: 1 });
    tl.set(gl.root, { autoAlpha: 1 }, 0);

    const set = createCineSet(gl, {
      fade: 22,
      beams: [
        { x: -4.2, z: -2.4, color: 0x38bdf8, strength: 0.16 },
        { x: 0, z: -2.2, color: 0x2dd4bf, strength: 0.22 },
        { x: 4.2, z: -2.4, color: 0xff5a4e, strength: 0.18 },
      ],
    });

    const portalMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.65,
    });
    const portal = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.07, 24, 96), portalMat);
    portal.position.set(0, 2.2, 0);
    gl.scene.add(portal);

    const card = createGlassCard({
      width: 4.1,
      height: 2.15,
      portalX: 0,
      before: {
        title: 'INTERFACES DE IA GENERATIVA',
        tone: 'blue',
        rows: [
          { key: 'ADOÇÃO', value: 'uso global massivo', tone: 'blue' },
          { key: 'ALVOS', value: 'ChatGPT · Copilot · Gemini · Claude', tone: 'muted' },
          { key: 'MITO', value: 'alta tecnologia = inclusiva?', tone: 'amb' },
        ],
      },
      after: {
        title: 'BARREIRAS ENCONTRADAS (WCAG)',
        tone: 'red',
        rows: [
          { key: '50 APPS', value: 'falhas críticas (Acosta-Vargas, 24)', tone: 'red' },
          { key: 'LEITOR', value: 'sem suporte nativo (Sarangam, 24)', tone: 'red' },
          { key: 'LIMITES', value: 'cautela na automação (Vigo, 13)', tone: 'amb' },
        ],
      },
    });
    card.group.position.set(-4.2, 2.2, 0.25);
    gl.scene.add(card.group);

    const flow = createFlow(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-6.2, 2.2, -0.45),
        new THREE.Vector3(0, 2.2, -0.2),
        new THREE.Vector3(6.2, 2.2, -0.45),
      ]),
      0x2dd4bf,
      { count: 84, size: 0.13, speed: 0.1 }
    );
    gl.scene.add(flow.points);

    // behind the card path, so the card sweeps in front of it
    const chat = heroProp(gl.scene, chatUrl, 0x2dd4bf, 0xff5a4e);
    chat.group.scale.setScalar(1.08);

    gl.setUpdate((elapsed) => {
      chat.mix(anim.pulse);
      chat.group.position.set(0, 2.2 + Math.sin(elapsed * 1.1 + 1) * 0.05, -0.55);
      chat.group.rotation.y = Math.sin(elapsed * 0.6) * 0.22;
      set.update(elapsed);
      flow.update(elapsed);
      card.group.position.x = anim.x;
      card.group.position.y = 2.2 + Math.sin(elapsed * 1.3) * 0.06;
      portal.rotation.z = elapsed * 0.32;
      portalMat.emissiveIntensity = 1.3 + 0.5 * anim.pulse;
      applyCamera(gl.camera, cam, elapsed);
    });
  }

  return tl;
}

/** Slide 5 (metodo): dark fullscreen audit pipeline (4 platforms -> axe-core -> 4 metrics). */
export function buildMetodoGL(slide) {
  const tl = gsap.timeline({ paused: true });
  const gl = createGLStage(slide, {
    ...CINE_STAGE,
    cls: 'is-fullscreen',
    width: 1600,
    height: 900,
  });

  const LEFT = { px: -2.4, py: 3.1, pz: 11.4, tx: -1.8, ty: 2.25, tz: 0, roll: 0 };
  const CENTER = { px: 0.0, py: 3.25, pz: 12.2, tx: 0.0, ty: 2.25, tz: 0, roll: 0 };
  const FULL = { px: 0.6, py: 3.3, pz: 12.5, tx: 0.15, ty: 2.25, tz: 0, roll: 0 };
  const cam = { ...LEFT };
  const anim = { midOp: 0, rightOp: 0, flow2: 0, scanSpin: 0 };

  tl.addLabel('step-0', 0);
  tl.set(anim, { midOp: 0, rightOp: 0, flow2: 0, scanSpin: 0 }, 0);

  // Step 1: Reveal central audit engine (Accessibility Insights + axe-core 4.10)
  tl.to(anim, { midOp: 1, scanSpin: 1, duration: 1.1, ease: 'power2.out' }, 0.05);
  moveCamera(tl, cam, LEFT, CENTER, 0.05, 1.1, { lift: 0.22 });
  tl.addLabel('step-1', 1.25);

  // Step 2: Reveal 4 metrics output card + full pipeline view
  tl.to(anim, { rightOp: 1, flow2: 1, duration: 1.2, ease: 'power2.out' }, 'step-1');
  moveCamera(tl, cam, CENTER, FULL, tl.labels['step-1'], 1.2, { lift: 0.25, pull: 0.4 });
  tl.addLabel('step-2', 2.55);

  if (gl) {
    gsap.set(gl.root, { autoAlpha: 1 });
    tl.set(gl.root, { autoAlpha: 1 }, 0);

    const set = createCineSet(gl, {
      fade: 24,
      beams: [
        { x: -4.8, z: -2.4, color: 0x38bdf8, strength: 0.16 },
        { x: 0, z: -2.2, color: 0x2dd4bf, strength: 0.22 },
        { x: 4.8, z: -2.4, color: 0xfbbf24, strength: 0.16 },
      ],
    });

    const leftCard = createGlassCard({
      width: 3.55,
      height: 2.25,
      swap: false,
      before: {
        title: '1. ALVOS (08/06/2025)',
        tone: 'blue',
        rows: [
          { key: 'PÁGINAS', value: 'ChatGPT · Copilot', tone: 'blue' },
          { key: 'INICIAIS', value: 'Gemini · Claude', tone: 'blue' },
          { key: 'AMBIENTE', value: 'Chrome 125 · 100%', tone: 'muted' },
        ],
      },
    });
    leftCard.group.position.set(-4.55, 2.15, 0.1);
    gl.scene.add(leftCard.group);

    const centerCard = createGlassCard({
      width: 3.45,
      height: 2.25,
      swap: false,
      before: {
        title: '2. MOTOR AUTOMÁTICO',
        tone: 'teal',
        rows: [
          { key: 'PLUGIN', value: 'Accessibility Insights 2.46', tone: 'teal' },
          { key: 'ENGINE', value: 'axe-core 4.10', tone: 'teal' },
          { key: 'REGRAS', value: '35 testes WCAG 2.2', tone: 'amb' },
        ],
      },
    });
    centerCard.group.position.set(0, 2.15, 0.15);
    gl.scene.add(centerCard.group);

    const rightCard = createGlassCard({
      width: 3.65,
      height: 2.25,
      swap: false,
      before: {
        title: '3. QUATRO MÉTRICAS',
        tone: 'amb',
        rows: [
          { key: 'QUANT.', value: 'Nº falhas + Conformidade %', tone: 'amb' },
          { key: 'WCAG', value: 'Distribuição POUR', tone: 'teal' },
          { key: 'IMPACTO', value: 'Crítica · Grave · Moderada', tone: 'red' },
        ],
      },
    });
    rightCard.group.position.set(4.6, 2.15, 0.1);
    gl.scene.add(rightCard.group);

    const haloMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.6,
      transparent: true,
      opacity: 0.85,
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.045, 18, 96), haloMat);
    halo.position.set(0, 2.15, -0.35);
    gl.scene.add(halo);

    const flowA = createFlow(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.75, 2.15, -0.15),
        new THREE.Vector3(-1.72, 2.15, -0.15),
      ]),
      0x38bdf8,
      { count: 48, size: 0.13, speed: 0.24 }
    );
    const flowB = createFlow(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.72, 2.15, -0.15),
        new THREE.Vector3(2.75, 2.15, -0.15),
      ]),
      0xfbbf24,
      { count: 48, size: 0.13, speed: 0.24 }
    );
    gl.scene.add(flowA.points, flowB.points);

    gl.setUpdate((elapsed) => {
      set.update(elapsed);
      centerCard.setOpacity(anim.midOp);
      rightCard.setOpacity(anim.rightOp);
      halo.visible = anim.midOp > 0.02;
      haloMat.opacity = anim.midOp * 0.85;
      halo.rotation.z = elapsed * 0.35 + anim.scanSpin * 1.2;
      flowA.update(elapsed, anim.midOp);
      flowB.update(elapsed, anim.flow2);
      leftCard.group.position.y = 2.15 + Math.sin(elapsed * 1.1) * 0.045;
      centerCard.group.position.y = 2.15 + Math.sin(elapsed * 1.1 + 1.2) * 0.045;
      rightCard.group.position.y = 2.15 + Math.sin(elapsed * 1.1 + 2.4) * 0.045;
      applyCamera(gl.camera, cam, elapsed);
    });
  }

  return tl;
}

/** Slide 8 (recomendacoes): dark fullscreen portal transforming front-end violations into WCAG AA fixes. */
export function buildRecomendacoesGL(slide) {
  const tl = gsap.timeline({ paused: true });
  const gl = createGLStage(slide, {
    ...CINE_STAGE,
    cls: 'is-fullscreen',
    width: 1600,
    height: 900,
  });

  const WIDE = { px: 0, py: 3.4, pz: 13.0, tx: 0, ty: 2.35, tz: 0, roll: 0 };
  const MID = { px: -0.8, py: 3.1, pz: 11.3, tx: -0.35, ty: 2.35, tz: 0, roll: 0 };
  const CLOSE = { px: 2.1, py: 2.95, pz: 9.7, tx: 1.45, ty: 2.35, tz: 0, roll: 0 };
  const cam = { ...WIDE };
  const anim = { x: -4.2, pulse: 0 };

  tl.addLabel('step-0', 0);
  tl.set(anim, { x: -4.2, pulse: 0 }, 0);
  moveCamera(tl, cam, WIDE, MID, 0.05, 0.9, { lift: 0.15 });
  tl.addLabel('step-1', 1.0);
  tl.to(anim, { x: 4.15, pulse: 1, duration: 1.9, ease: 'power2.inOut' }, 'step-1');
  moveCamera(tl, cam, MID, CLOSE, tl.labels['step-1'], 1.9, { lift: 0.32, pull: 0.75 });
  tl.addLabel('step-2', 3.0);

  if (gl) {
    gsap.set(gl.root, { autoAlpha: 1 });
    tl.set(gl.root, { autoAlpha: 1 }, 0);

    const set = createCineSet(gl, {
      fade: 22,
      beams: [
        { x: -4.2, z: -2.4, color: 0xff5a4e, strength: 0.16 },
        { x: 0, z: -2.2, color: 0xfbbf24, strength: 0.22 },
        { x: 4.2, z: -2.4, color: 0x2dd4bf, strength: 0.2 },
      ],
    });

    const portalMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.65,
    });
    const portal = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.07, 24, 96), portalMat);
    portal.position.set(0, 2.2, 0);
    gl.scene.add(portal);

    const card = createGlassCard({
      width: 4.2,
      height: 2.15,
      portalX: 0,
      before: {
        title: 'ANTES · FALHAS DE FRONT-END',
        tone: 'red',
        rows: [
          { key: 'COR', value: '#8F8F8F (3,07:1 < 4,5:1)', tone: 'red' },
          { key: 'RÓTULO', value: 'ícone sem aria-label', tone: 'red' },
          { key: 'TECLADO', value: '<div> sem Tab nem foco', tone: 'red' },
        ],
      },
      after: {
        title: 'DEPOIS · 3 AJUSTES WCAG AA',
        tone: 'teal',
        rows: [
          { key: 'COR', value: 'token ajustado >= 4,5:1', tone: 'teal' },
          { key: 'RÓTULO', value: 'aria-label ou texto visível', tone: 'teal' },
          { key: 'TECLADO', value: 'tabindex="0" + foco visível', tone: 'teal' },
        ],
      },
    });
    card.group.position.set(-4.2, 2.2, 0.25);
    gl.scene.add(card.group);

    const flow = createFlow(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-6.2, 2.2, -0.45),
        new THREE.Vector3(0, 2.2, -0.2),
        new THREE.Vector3(6.2, 2.2, -0.45),
      ]),
      0x2dd4bf,
      { count: 84, size: 0.13, speed: 0.1 }
    );
    gl.scene.add(flow.points);

    // one prop per fix, in the card's row order: COR, RÓTULO, TECLADO
    const fixes = [
      { url: contrastUrl, x: 0, y: 2.92 },
      { url: labelUrl, x: -0.7, y: 1.74 },
      { url: tabUrl, x: 0.72, y: 1.74 },
    ].map((f) => ({ ...f, prop: heroProp(gl.scene, f.url, 0xff5a4e, 0x2dd4bf) }));

    gl.setUpdate((elapsed) => {
      fixes.forEach(({ prop, x, y }, i) => {
        prop.mix(THREE.MathUtils.clamp(anim.pulse * 1.8 - i * 0.4, 0, 1));
        prop.group.position.set(x, y + Math.sin(elapsed * 1.2 + i * 2) * 0.05, -0.45);
        prop.group.rotation.y = Math.sin(elapsed * 0.7 + i) * 0.28;
      });
      set.update(elapsed);
      flow.update(elapsed);
      card.group.position.x = anim.x;
      card.group.position.y = 2.2 + Math.sin(elapsed * 1.3) * 0.06;
      portal.rotation.z = -elapsed * 0.35;
      portalMat.emissiveIntensity = 1.3 + 0.5 * anim.pulse;
      applyCamera(gl.camera, cam, elapsed);
    });
  }

  return tl;
}
