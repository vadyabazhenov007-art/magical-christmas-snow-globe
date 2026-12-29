import * as THREE from 'three';
import {
  GLOBE_CENTER_Y,
  GLOBE_RADIUS,
  STAGE_BASE_Y,
  STAGE_RADIUS,
  getTerrainHeight,
} from './constants.js';
import { createGlassRimMaterial } from './shaders.js';

export function buildTabletop() {
  const geo = new THREE.CircleGeometry(18, 72);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uColorCenter: { value: new THREE.Color(0x060f24) },
      uColorEdge: { value: new THREE.Color(0x01030b) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vPos;
      void main() {
        vUv = uv;
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vPos;
      uniform vec3 uColorCenter;
      uniform vec3 uColorEdge;
      void main() {
        float r = length(vPos.xy);
        float fade = smoothstep(14.5, 2.2, r);
        vec3 col = mix(uColorEdge, uColorCenter, smoothstep(8.0, 0.0, r));
        // Subtle warm golden light reflection pool hugging the mahogany base
        float glow = exp(-pow((r - 2.65) / 1.9, 2.0)) * 0.048;
        col += vec3(0.45, 0.28, 0.10) * glow;
        // Contact shadow darkening right beneath the felt plinth
        float ao = smoothstep(2.05, 3.55, r);
        col *= mix(0.22, 1.0, ao);
        gl_FragColor = vec4(col, fade * 0.94);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.355;

  // Transparent shadow-catcher overlay right above the custom tabletop gradient
  const shadowGeo = new THREE.CircleGeometry(9, 64);
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.48, color: 0x01040c });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = -0.352;
  shadowMesh.receiveShadow = true;

  const group = new THREE.Group();
  group.add(mesh, shadowMesh);
  return group;
}

export function buildWoodenBase(textures) {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshPhysicalMaterial({
    map: textures.wood.map,
    bumpMap: textures.wood.bumpMap,
    bumpScale: 0.025,
    roughnessMap: textures.wood.roughnessMap,
    roughness: 0.42,
    metalness: 0.05,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.0,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe7bd66,
    metalness: 0.92,
    roughness: 0.22,
    bumpMap: textures.gold.bumpMap,
    bumpScale: 0.008,
    envMapIntensity: 1.35,
  });

  const darkFeltMat = new THREE.MeshStandardMaterial({
    color: 0x160e0d,
    roughness: 0.98,
    metalness: 0.0,
  });

  // Sculpted luxury turned mahogany pedestal profile (LatheGeometry)
  const pts = [
    new THREE.Vector2(0.0, -0.35),
    new THREE.Vector2(2.68, -0.35),
    new THREE.Vector2(2.74, -0.30),
    new THREE.Vector2(2.76, -0.18),
    new THREE.Vector2(2.69, -0.10),
    new THREE.Vector2(2.58, -0.02),
    new THREE.Vector2(2.44, 0.12),
    new THREE.Vector2(2.36, 0.30),
    new THREE.Vector2(2.32, 0.56),
    new THREE.Vector2(2.36, 0.78),
    new THREE.Vector2(2.42, 0.98),
    new THREE.Vector2(2.38, 1.14),
    new THREE.Vector2(2.29, 1.28),
    new THREE.Vector2(2.23, 1.36),
    new THREE.Vector2(2.14, 1.38),
    new THREE.Vector2(2.12, 1.25),
    new THREE.Vector2(0.0, 1.25),
  ];

  const baseGeo = new THREE.LatheGeometry(pts, 72);
  const baseMesh = new THREE.Mesh(baseGeo, woodMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Subtle dark felt bottom ring
  const feltGeo = new THREE.CylinderGeometry(2.69, 2.71, 0.03, 64);
  const felt = new THREE.Mesh(feltGeo, darkFeltMat);
  felt.position.y = -0.34;
  group.add(felt);

  // Gold bezel collar embracing the glass sphere right at the seam
  const topBezel = new THREE.Mesh(new THREE.TorusGeometry(2.21, 0.052, 20, 72), goldMat);
  topBezel.rotation.x = Math.PI / 2;
  topBezel.position.y = 1.345;
  topBezel.castShadow = true;
  topBezel.receiveShadow = true;
  group.add(topBezel);

  // Inner thin gold lip catching interior light
  const innerLip = new THREE.Mesh(new THREE.TorusGeometry(2.165, 0.022, 12, 72), goldMat);
  innerLip.rotation.x = Math.PI / 2;
  innerLip.position.y = 1.395;
  group.add(innerLip);

  // Decorative upper waist gold ring + 36 brass rivet beads
  const upperBand = new THREE.Mesh(new THREE.TorusGeometry(2.39, 0.034, 16, 72), goldMat);
  upperBand.rotation.x = Math.PI / 2;
  upperBand.position.y = 1.07;
  group.add(upperBand);

  const beadCount = 36;
  const beadGeo = new THREE.SphereGeometry(0.042, 12, 10);
  const beadInst = new THREE.InstancedMesh(beadGeo, goldMat, beadCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < beadCount; i++) {
    const a = (i / beadCount) * Math.PI * 2;
    dummy.position.set(Math.sin(a) * 2.405, 0.94, Math.cos(a) * 2.405);
    dummy.updateMatrix();
    beadInst.setMatrixAt(i, dummy.matrix);
  }
  beadInst.instanceMatrix.needsUpdate = true;
  group.add(beadInst);

  // Lower decorative brass collar molding
  const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(2.585, 0.032, 16, 72), goldMat);
  lowerRing.rotation.x = Math.PI / 2;
  lowerRing.position.y = -0.02;
  group.add(lowerRing);

  const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(2.745, 0.026, 14, 72), goldMat);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = -0.22;
  group.add(plinthRing);

  // Curved engraved brass plaque ("2027 • С НОВЫМ ГОДОМ") on front face
  const plaqueRadius = 2.38;
  const plaqueArc = 0.62; // ~35 deg wide
  const plaqueHeight = 0.44;
  const plaqueGeo = new THREE.CylinderGeometry(
    plaqueRadius,
    plaqueRadius + 0.02,
    plaqueHeight,
    32,
    1,
    true,
    -plaqueArc / 2,
    plaqueArc
  );
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: textures.plaque,
    metalness: 0.72,
    roughness: 0.28,
    envMapIntensity: 1.2,
  });
  const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaque.position.y = 0.51;
  group.add(plaque);

  // Subtle brass frame edge around the curved plaque
  const frameBackGeo = new THREE.CylinderGeometry(
    plaqueRadius - 0.015,
    plaqueRadius + 0.005,
    plaqueHeight + 0.055,
    32,
    1,
    true,
    -(plaqueArc + 0.04) / 2,
    plaqueArc + 0.04
  );
  const frameBack = new THREE.Mesh(frameBackGeo, goldMat);
  frameBack.position.y = 0.51;
  group.add(frameBack);

  // 4 tiny brass corner screws on the plaque
  const screwGeo = new THREE.SphereGeometry(0.022, 10, 8);
  for (const ang of [-plaqueArc * 0.44, plaqueArc * 0.44]) {
    for (const sy of [0.51 - 0.16, 0.51 + 0.16]) {
      const r = plaqueRadius + (0.51 - sy) * 0.025 + 0.008;
      const screw = new THREE.Mesh(screwGeo, goldMat);
      screw.position.set(Math.sin(ang) * r, sy, Math.cos(ang) * r);
      group.add(screw);
    }
  }

  return group;
}

export function buildSnowTerrain(textures) {
  const group = new THREE.Group();

  // Build radial grid disk so triangles stay crisp around the perimeter
  const radialSegs = 68;
  const ringSegs = 28;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Center vertex
  positions.push(0, getTerrainHeight(0, 0), 0);
  uvs.push(0.5, 0.5);

  for (let ri = 1; ri <= ringSegs; ri++) {
    const r = (ri / ringSegs) * STAGE_RADIUS;
    for (let si = 0; si < radialSegs; si++) {
      const ang = (si / radialSegs) * Math.PI * 2;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      const y = getTerrainHeight(x, z);
      positions.push(x, y, z);
      uvs.push(0.5 + x / (STAGE_RADIUS * 2), 0.5 + z / (STAGE_RADIUS * 2));
    }
  }

  // Center fan
  for (let si = 0; si < radialSegs; si++) {
    const next = (si + 1) % radialSegs;
    indices.push(0, 1 + next, 1 + si);
  }

  // Rings
  for (let ri = 1; ri < ringSegs; ri++) {
    const rowA = 1 + (ri - 1) * radialSegs;
    const rowB = 1 + ri * radialSegs;
    for (let si = 0; si < radialSegs; si++) {
      const next = (si + 1) % radialSegs;
      indices.push(rowA + si, rowA + next, rowB + next);
      indices.push(rowA + si, rowB + next, rowB + si);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const snowMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef4ff,
    bumpMap: textures.snow.bumpMap,
    bumpScale: 0.028,
    roughnessMap: textures.snow.roughnessMap,
    roughness: 0.72,
    metalness: 0.02,
    sheen: 0.55,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xcce2ff),
    envMapIntensity: 0.65,
  });

  const terrain = new THREE.Mesh(geo, snowMat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // Subtle dark snow skirt cylinder tucking into the wooden collar
  const skirtGeo = new THREE.CylinderGeometry(STAGE_RADIUS, STAGE_RADIUS * 0.985, 0.22, 64, 1, false);
  const skirt = new THREE.Mesh(skirtGeo, snowMat);
  skirt.position.y = STAGE_BASE_Y - 0.09;
  group.add(skirt);

  return { group, snowMat };
}

export function buildGlassDome() {
  const group = new THREE.Group();
  group.position.y = GLOBE_CENTER_Y;

  // Inner back-wall subtle reflection shell (gives depth of real glass curvature)
  const innerGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 0.992, 64, 48);
  const innerMat = new THREE.MeshPhysicalMaterial({
    color: 0xb8d8ff,
    transparent: true,
    opacity: 0.022,
    roughness: 0.04,
    metalness: 0.06,
    envMapIntensity: 0.95,
    depthWrite: false,
    side: THREE.BackSide,
  });
  const innerShell = new THREE.Mesh(innerGeo, innerMat);
  innerShell.renderOrder = 2;
  group.add(innerShell);

  // Primary outer physical glass reflection shell — silky smooth curved reflections, zero square aliasing!
  const glassGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 72, 54);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff0ff,
    transparent: true,
    opacity: 0.045,
    roughness: 0.085,
    metalness: 0.08,
    ior: 1.52,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.095,
    envMapIntensity: 1.35,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const glassShell = new THREE.Mesh(glassGeo, glassMat);
  glassShell.renderOrder = 10;
  group.add(glassShell);

  // Custom optical Fresnel + thick liquid-glass rim + curved softbox highlights
  const rimGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.003, 72, 54);
  const rimMat = createGlassRimMaterial();
  const rimShell = new THREE.Mesh(rimGeo, rimMat);
  rimShell.renderOrder = 11;
  group.add(rimShell);

  // Subtle curved bottom glass thickness refraction ring hugging the brass collar
  const bottomMeniscus = new THREE.Mesh(
    new THREE.TorusGeometry(2.19, 0.048, 16, 72),
    new THREE.MeshBasicMaterial({
      color: 0xaad8ff,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  bottomMeniscus.rotation.x = Math.PI / 2;
  bottomMeniscus.position.y = 1.41 - GLOBE_CENTER_Y;
  bottomMeniscus.renderOrder = 12;
  group.add(bottomMeniscus);

  // Invisible hit sphere for clean raycast click detection
  const hitGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.02, 24, 18);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitSphere = new THREE.Mesh(hitGeo, hitMat);
  group.add(hitSphere);

  return { group, rimMat, hitSphere };
}
