import * as THREE from 'three';
import { getRibbonMeta } from '../data/gifts.js';
import { getGiftPatternTexture } from './textures.js';

function createBow(ribbonMat, scale = 1) {
  const bow = new THREE.Group();

  // Knot center
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 12, 10), ribbonMat);
  knot.scale.set(1.15, 0.85, 1.0);
  knot.castShadow = true;
  bow.add(knot);

  // 4 sculpted ribbon loops
  const loopGeo = new THREE.TorusGeometry(0.18 * scale, 0.042 * scale, 10, 22, Math.PI * 1.45);
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    loop.rotation.y = angle;
    loop.rotation.z = 0.55;
    loop.scale.set(1.15, 0.68, 0.55);
    loop.position.set(Math.cos(angle) * 0.14 * scale, 0.09 * scale, -Math.sin(angle) * 0.14 * scale);
    loop.castShadow = true;
    bow.add(loop);
  }

  // 2 trailing ribbon tails
  const tailGeo = new THREE.BoxGeometry(0.08 * scale, 0.015 * scale, 0.34 * scale);
  for (const side of [-1, 1]) {
    const tail = new THREE.Mesh(tailGeo, ribbonMat);
    tail.position.set(side * 0.14 * scale, -0.02 * scale, 0.16 * scale);
    tail.rotation.y = side * 0.42;
    tail.rotation.x = 0.45;
    tail.castShadow = true;
    bow.add(tail);
  }

  return bow;
}

/**
 * Builds a complete 3D wrapped Ethiopian gift box / mesob / chest / star
 */
export function buildGiftMesh(config) {
  const { shape = 'mesob', pattern = 'tibeb', color = 'ivory', ribbon = 'red' } = config;
  const group = new THREE.Group();

  const wrapTex = getGiftPatternTexture(pattern, color);
  const ribbonMeta = getRibbonMeta(ribbon);

  const wrapMat = new THREE.MeshStandardMaterial({
    map: wrapTex,
    roughness: pattern === 'gilded' ? 0.32 : 0.62,
    metalness: pattern === 'gilded' ? 0.45 : 0.06,
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(ribbonMeta.hex),
    emissive: new THREE.Color(ribbonMeta.hex),
    emissiveIntensity: 0.16,
    roughness: 0.3,
    metalness: ribbon === 'gold' || ribbon === 'silver' ? 0.58 : 0.1,
  });

  let topY = 0.8;
  let bowScale = 0.95;

  if (shape === 'mesob') {
    // Iconic Ethiopian woven mesob basket with flared foot, bulbous belly, seam lip & conical lid
    const profile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.36, 0.0),
      new THREE.Vector2(0.31, 0.16),
      new THREE.Vector2(0.24, 0.3),
      new THREE.Vector2(0.46, 0.56),
      new THREE.Vector2(0.56, 0.72),
      new THREE.Vector2(0.53, 0.84),
      new THREE.Vector2(0.38, 1.06),
      new THREE.Vector2(0.18, 1.24),
      new THREE.Vector2(0.04, 1.32),
      new THREE.Vector2(0.0, 1.34),
    ];
    const basket = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), wrapMat);
    basket.castShadow = true;
    basket.receiveShadow = true;
    group.add(basket);

    // Decorative ribbon bands around seam & base foot
    const seamBand = new THREE.Mesh(new THREE.TorusGeometry(0.555, 0.028, 10, 36), ribbonMat);
    seamBand.rotation.x = Math.PI / 2;
    seamBand.position.y = 0.73;
    group.add(seamBand);

    const upperBand = new THREE.Mesh(new THREE.TorusGeometry(0.532, 0.018, 8, 36), ribbonMat);
    upperBand.rotation.x = Math.PI / 2;
    upperBand.position.y = 0.79;
    group.add(upperBand);

    const footBand = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.02, 8, 32), ribbonMat);
    footBand.rotation.x = Math.PI / 2;
    footBand.position.y = 0.03;
    group.add(footBand);

    topY = 1.34;
    bowScale = 1.15;
  } else if (shape === 'cube' || shape === 'tall' || shape === 'flat') {
    const dims =
      shape === 'tall'
        ? { w: 0.68, h: 1.05, d: 0.68 }
        : shape === 'flat'
          ? { w: 1.05, h: 0.42, d: 0.78 }
          : { w: 0.78, h: 0.74, d: 0.78 };

    const body = new THREE.Mesh(new THREE.BoxGeometry(dims.w, dims.h * 0.84, dims.d), wrapMat);
    body.position.y = dims.h * 0.42;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Slightly wider lid
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(dims.w + 0.06, dims.h * 0.22, dims.d + 0.06),
      wrapMat
    );
    lid.position.y = dims.h * 0.91;
    lid.castShadow = true;
    lid.receiveShadow = true;
    group.add(lid);

    // Cross ribbons
    const ribW = 0.095;
    const rX = new THREE.Mesh(new THREE.BoxGeometry(dims.w + 0.085, dims.h + 0.04, ribW), ribbonMat);
    rX.position.y = dims.h * 0.51;
    group.add(rX);

    const rZ = new THREE.Mesh(new THREE.BoxGeometry(ribW, dims.h + 0.04, dims.d + 0.085), ribbonMat);
    rZ.position.y = dims.h * 0.51;
    group.add(rZ);

    topY = dims.h * 1.03;
    bowScale = shape === 'flat' ? 1.05 : 0.95;
  } else if (shape === 'round') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.68, 32), wrapMat);
    body.position.y = 0.34;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 32), wrapMat);
    lid.position.y = 0.72;
    lid.castShadow = true;
    group.add(lid);

    const rA = new THREE.Mesh(new THREE.BoxGeometry(1.03, 0.82, 0.09), ribbonMat);
    rA.position.y = 0.41;
    group.add(rA);
    const rB = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.82, 1.03), ribbonMat);
    rB.position.y = 0.41;
    group.add(rB);

    topY = 0.81;
    bowScale = 0.95;
  } else if (shape === 'chest') {
    // Royal curved Ethiopian treasure chest
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.48, 0.62), wrapMat);
    base.position.y = 0.24;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.31, 0.98, 20, 1, false, 0, Math.PI),
      wrapMat
    );
    dome.rotation.z = Math.PI / 2;
    dome.rotation.x = -Math.PI / 2;
    dome.position.y = 0.48;
    dome.castShadow = true;
    group.add(dome);

    // Side straps
    for (const sx of [-0.28, 0.28]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.51, 0.65), ribbonMat);
      strap.position.set(sx, 0.25, 0);
      group.add(strap);

      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.032, 8, 20, Math.PI),
        ribbonMat
      );
      arch.position.set(sx, 0.48, 0);
      arch.rotation.y = Math.PI / 2;
      group.add(arch);
    }

    // Center clasp
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.06), ribbonMat);
    clasp.position.set(0, 0.42, 0.325);
    group.add(clasp);

    topY = 0.8;
    bowScale = 0.85;
  } else if (shape === 'hexagon') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.68, 6), wrapMat);
    body.position.y = 0.34;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.16, 6), wrapMat);
    lid.position.y = 0.72;
    lid.castShadow = true;
    group.add(lid);

    for (let i = 0; i < 3; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.82, 0.96), ribbonMat);
      rib.position.y = 0.41;
      rib.rotation.y = (i * Math.PI) / 3;
      group.add(rib);
    }

    topY = 0.81;
    bowScale = 0.9;
  } else if (shape === 'star') {
    // Sculpted extruded star gift box
    const starShape = new THREE.Shape();
    const pts = 5;
    const outer = 0.58;
    const inner = 0.27;
    for (let i = 0; i < pts * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / pts - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const geo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);
    const starMesh = new THREE.Mesh(geo, wrapMat);
    starMesh.position.y = 0.04;
    starMesh.castShadow = true;
    starMesh.receiveShadow = true;
    group.add(starMesh);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.58, 16), ribbonMat);
    ring.position.y = 0.29;
    ring.scale.set(0.28, 1, 1.05);
    group.add(ring);

    topY = 0.58;
    bowScale = 0.88;
  }

  const bow = createBow(ribbonMat, bowScale);
  bow.position.y = topY;
  group.add(bow);

  return group;
}
