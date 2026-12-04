// Demo 3D scenes: a bright editorial PBR cover and a dark bloom-lit cinematic scene.
import gsap from 'gsap';
import * as THREE from 'three';
import { createGLStage, createContactShadow, PALETTE } from './core.js';
import { applyCamera, CINE_STAGE, createCineSet, createFlow, createGlassCard, moveCamera } from './cine.js';

/** Slide 1 (cover): bright studio PBR centerpiece with orbiting rings. */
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
    gl.camera.position.set(0, 0.35, 6.8);
    gl.camera.lookAt(0, 0, 0);
    gsap.set(gl.root, { autoAlpha: 1 });
    tl.set(gl.root, { autoAlpha: 1 }, 0);

    const root = new THREE.Group();
    gl.scene.add(root);

    const coreMat = new THREE.MeshPhysicalMaterial({
      color: PALETTE.teal,
      roughness: 0.18,
      metalness: 0.25,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), coreMat);
    root.add(core);

    const ringMat = new THREE.MeshStandardMaterial({
      color: PALETTE.ink,
      roughness: 0.3,
      metalness: 0.8,
    });
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.035, 16, 80), ringMat);
    ringA.rotation.x = Math.PI * 0.38;
    root.add(ringA);

    const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.02, 12, 80), coreMat);
    ringB.rotation.set(Math.PI * 0.56, 0.4, 0.3);
    root.add(ringB);

    const shadow = createContactShadow(1.6);
    shadow.position.y = -1.95;
    gl.scene.add(shadow);

    gl.setUpdate((elapsed) => {
      const t = elapsed * 0.65;
      core.rotation.y = state.spin * 0.8 + t * 0.45;
      core.rotation.x = Math.sin(t * 0.7) * 0.16;
      core.position.y = Math.sin(t) * 0.09;
      ringA.rotation.z = t * 0.4;
      ringB.rotation.z = -t * 0.3;
    });
  }

  tl.fromTo(state, { spin: 0 }, { spin: 1, duration: 1.4, ease: 'power2.out' }, 0.05);
  tl.addLabel('step-1', 1.45);
  return tl;
}

/** Slide 2 (scene): dark fullscreen WebGL set with UnrealBloomPass, glass card, and particle flow. */
export function buildDarkSceneGL(slide) {
  const tl = gsap.timeline({ paused: true });
  const gl = createGLStage(slide, {
    ...CINE_STAGE,
    cls: 'is-fullscreen',
    width: 1600,
    height: 900,
  });

  const WIDE = { px: 0, py: 3.6, pz: 12.8, tx: 0, ty: 2.5, tz: 0, roll: 0 };
  const CLOSE = { px: 2.4, py: 3.1, pz: 9.4, tx: 1.4, ty: 2.5, tz: 0, roll: 0 };
  const cam = { ...WIDE };
  const anim = { x: -4.3, pulse: 0 };

  tl.addLabel('step-0', 0);
  tl.set(anim, { x: -4.3, pulse: 0 }, 0);
  tl.addLabel('step-1', 0.2);
  tl.to(anim, { x: 4.3, pulse: 1, duration: 2.0, ease: 'power2.inOut' }, 'step-1');
  moveCamera(tl, cam, WIDE, CLOSE, tl.labels['step-1'], 2.0, { lift: 0.35, pull: 0.8 });
  tl.addLabel('step-2', 2.4);

  if (gl) {
    gsap.set(gl.root, { autoAlpha: 1 });
    tl.set(gl.root, { autoAlpha: 1 }, 0);

    const set = createCineSet(gl, {
      fade: 22,
      beams: [
        { x: -4.2, z: -2.2, color: 0x38bdf8, strength: 0.18 },
        { x: 0, z: -2.2, color: 0x2dd4bf, strength: 0.24 },
        { x: 4.2, z: -2.2, color: 0xfbbf24, strength: 0.16 },
      ],
    });

    const portal = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.075, 24, 96),
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x2dd4bf,
        emissiveIntensity: 1.55,
        roughness: 0.2,
        metalness: 0.6,
      })
    );
    portal.position.set(0, 2.55, 0);
    gl.scene.add(portal);

    const card = createGlassCard({
      width: 3.5,
      height: 1.75,
      portalX: 0,
      before: {
        title: 'RAW INPUT',
        tone: 'red',
        rows: [
          { key: 'CONTEXT', value: 'sensitive payload', tone: 'muted' },
          { key: 'STATUS', value: 'unprotected', tone: 'red' },
        ],
      },
      after: {
        title: 'PROCESSED OUTPUT',
        tone: 'teal',
        rows: [
          { key: 'CONTEXT', value: 'preserved structure', tone: 'muted' },
          { key: 'STATUS', value: 'verified & safe', tone: 'teal' },
        ],
      },
    });
    card.group.position.set(-4.3, 2.55, 0.25);
    gl.scene.add(card.group);

    const flow = createFlow(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-6, 2.55, -0.4),
        new THREE.Vector3(0, 2.55, -0.2),
        new THREE.Vector3(6, 2.55, -0.4),
      ]),
      0x2dd4bf,
      { count: 80, size: 0.14, speed: 0.11 }
    );
    gl.scene.add(flow.points);

    gl.setUpdate((elapsed) => {
      set.update(elapsed);
      flow.update(elapsed);
      card.group.position.x = anim.x;
      card.group.position.y = 2.55 + Math.sin(elapsed * 1.4) * 0.08;
      portal.rotation.z = elapsed * 0.35;
      portal.material.emissiveIntensity = 1.35 + 0.45 * anim.pulse;
      applyCamera(gl.camera, cam, elapsed);
    });
  }

  return tl;
}
