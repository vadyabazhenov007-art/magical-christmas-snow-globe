import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getTerrainHeight } from './constants.js';

function makeSoftSnowMat(textures) {
  return new THREE.MeshPhysicalMaterial({
    color: 0xf4f8ff,
    bumpMap: textures.snow.bumpMap,
    bumpScale: 0.015,
    roughness: 0.68,
    metalness: 0.0,
    sheen: 0.5,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(0xcce4ff),
    envMapIntensity: 0.55,
  });
}

function makeGlowWindowMat(windowTex, strength = 1.45) {
  return new THREE.MeshStandardMaterial({
    map: windowTex,
    emissive: new THREE.Color(0xffb858),
    emissiveMap: windowTex,
    emissiveIntensity: strength,
    roughness: 0.22,
    metalness: 0.05,
    toneMapped: false,
  });
}

/**
 * Helper to create a multi-tiered fluted spruce tree with drooping branches and snow-dusted tips.
 */
function createFlutedPineTier(outerR, innerR, height, lobes, color, mat, snowMat, addSnowCap = true) {
  const tierGroup = new THREE.Group();
  const shape = new THREE.Shape();
  const steps = lobes * 2;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rad = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  // Create cone-like fluted geometry by displacing vertices upward toward center
  const radialPts = lobes * 4;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Apex
  positions.push(0, height * 0.72, 0);
  uvs.push(0.5, 1);

  // Mid ring + bottom fluted rim
  for (const ring of [
    { t: 0.48, yBase: height * 0.36, droop: 0.0 },
    { t: 1.0, yBase: 0.0, droop: -height * 0.14 },
  ]) {
    for (let i = 0; i <= radialPts; i++) {
      const a = (i / radialPts) * Math.PI * 2;
      const flute = Math.pow(Math.cos(a * lobes) * 0.5 + 0.5, 0.7);
      const r = THREE.MathUtils.lerp(innerR, outerR, flute) * ring.t;
      const y = ring.yBase + flute * ring.droop;
      positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
      uvs.push(i / radialPts, 1 - ring.t);
    }
  }

  const rowLen = radialPts + 1;
  // Apex to mid ring
  for (let i = 0; i < radialPts; i++) {
    indices.push(0, 1 + i + 1, 1 + i);
  }
  // Mid to bottom
  for (let i = 0; i < radialPts; i++) {
    const a = 1 + i;
    const b = 1 + i + 1;
    const c = 1 + rowLen + i;
    const d = 1 + rowLen + i + 1;
    indices.push(a, b, d);
    indices.push(a, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const bough = new THREE.Mesh(geo, mat);
  bough.castShadow = true;
  bough.receiveShadow = true;
  tierGroup.add(bough);

  // Soft snow tufts perched neatly on the outer tips of each branch lobe
  if (addSnowCap && snowMat) {
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      const tuftGeo = new THREE.SphereGeometry(outerR * 0.17, 8, 6);
      tuftGeo.scale(1.2, 0.28, 0.78);
      const tuft = new THREE.Mesh(tuftGeo, snowMat);
      tuft.position.set(
        Math.cos(a) * (outerR * 0.78),
        height * 0.025,
        Math.sin(a) * (outerR * 0.78)
      );
      tuft.rotation.y = -a;
      tuft.rotation.z = -0.35;
      tuft.castShadow = true;
      tuft.receiveShadow = true;
      tierGroup.add(tuft);
    }
  }

  return tierGroup;
}

/**
 * Hero Cozy Snowy Cottage with glowing windows, porch lantern, wreath, icicles, and curling smoke.
 */
export function buildCottage(textures) {
  const group = new THREE.Group();
  const cx = -0.78;
  const cz = -0.62;
  const cy = getTerrainHeight(cx, cz) - 0.04;
  group.position.set(cx, cy, cz);
  group.rotation.y = 0.48;

  const snowMat = makeSoftSnowMat(textures);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stone.map,
    bumpMap: textures.stone.bumpMap,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.02,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.plaster.map,
    bumpMap: textures.plaster.bumpMap,
    bumpScale: 0.015,
    roughness: 0.85,
    metalness: 0.0,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x3f2416,
    roughness: 0.78,
    metalness: 0.02,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x2d1810,
    roughness: 0.72,
    metalness: 0.04,
  });
  const winMat = makeGlowWindowMat(textures.windowGlow, 1.38);
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6be68,
    metalness: 0.9,
    roughness: 0.25,
  });

  // Stone foundation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.94), stoneMat);
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Main plaster house body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.62, 0.84), wallMat);
  body.position.y = 0.54;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Half-timber corner posts & cross beams
  for (const sx of [-0.54, 0.54]) {
    for (const sz of [-0.42, 0.42]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.66, 0.065), timberMat);
      post.position.set(sx, 0.55, sz);
      post.castShadow = true;
      group.add(post);
    }
  }
  const beamFront = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.055, 0.055), timberMat);
  beamFront.position.set(0, 0.85, 0.42);
  group.add(beamFront);
  const beamBack = beamFront.clone();
  beamBack.position.z = -0.42;
  group.add(beamBack);

  for (const sx of [-0.54, 0.54]) {
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.88), timberMat);
    sideBeam.position.set(sx, 0.85, 0);
    group.add(sideBeam);
  }

  // Triangular gable walls (along X axis so gable faces +X? Wait: front faces +Z!)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.54, 0);
  gableShape.lineTo(0.54, 0);
  gableShape.lineTo(0, 0.58);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: 0.84,
    bevelEnabled: false,
  });
  gableGeo.translate(0, 0, -0.42);
  const gables = new THREE.Mesh(gableGeo, wallMat);
  gables.position.y = 0.84;
  gables.castShadow = true;
  gables.receiveShadow = true;
  group.add(gables);

  // Dark oak fascia beams framing the front & back gables
  for (const z of [-0.44, 0.44]) {
    for (const side of [-1, 1]) {
      const barge = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.86, 0.055), timberMat);
      barge.position.set(side * 0.295, 1.12, z);
      barge.rotation.z = side * Math.atan2(0.54, 0.58);
      group.add(barge);
    }
  }

  // Pitched timber roof planes
  const slopeLen = Math.hypot(0.58, 0.54) + 0.16;
  const slopeAngle = Math.atan2(0.58, 0.54);
  for (const side of [-1, 1]) {
    const roofPlane = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.06, 1.06), roofMat);
    roofPlane.position.set(side * 0.31, 1.12, 0);
    roofPlane.rotation.z = -side * slopeAngle;
    roofPlane.castShadow = true;
    roofPlane.receiveShadow = true;
    group.add(roofPlane);

    // Thick pillowy snow blanket on top of each roof slope!
    const snowSlab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.06, 0.125, 1.12), snowMat);
    snowSlab.position.set(side * 0.33, 1.185, 0);
    snowSlab.rotation.z = -side * slopeAngle;
    snowSlab.castShadow = true;
    snowSlab.receiveShadow = true;
    group.add(snowSlab);

    // Rounded scalloped snow pillows rolling off the eave overhang
    for (let i = -3; i <= 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), snowMat);
      puff.scale.set(1.05, 0.72, 1.18);
      puff.position.set(side * 0.65, 0.83, i * 0.155);
      puff.castShadow = true;
      group.add(puff);
    }
  }

  // Soft snow ridge cap along the roof crest
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 1.14, 14), snowMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = 1.47;
  ridge.castShadow = true;
  group.add(ridge);

  // Delicate glistening icicles hanging under the eaves
  const icicleMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9f0ff,
    transparent: true,
    opacity: 0.78,
    roughness: 0.08,
    metalness: 0.08,
    envMapIntensity: 1.8,
  });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const len = 0.08 + ((i * 37) % 10) * 0.011;
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.016, len, 6), icicleMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(side * 0.66, 0.78 - len * 0.5, -0.44 + i * 0.175);
      group.add(icicle);
    }
  }

  // Helper to build warm framed glowing window with mullions + snowy sill
  const addWindow = (x, y, z, rotY, w = 0.24, h = 0.26, arched = false) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    // Frame backing
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.055, 0.045), timberMat);
    wg.add(frame);

    // Glowing glass pane
    if (arched) {
      const pane = new THREE.Mesh(new THREE.CircleGeometry(w * 0.5, 18), winMat);
      pane.position.z = 0.025;
      wg.add(pane);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(w * 0.5, 0.024, 8, 22), timberMat);
      ring.position.z = 0.028;
      wg.add(ring);
      // Cross mullions
      const mv = new THREE.Mesh(new THREE.BoxGeometry(0.018, w, 0.015), timberMat);
      mv.position.z = 0.03;
      const mh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.018, 0.015), timberMat);
      mh.position.z = 0.03;
      wg.add(mv, mh);
      // Remove box frame behind round window
      wg.remove(frame);
    } else {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), winMat);
      pane.position.z = 0.025;
      wg.add(pane);
      // Cross mullions
      const mv = new THREE.Mesh(new THREE.BoxGeometry(0.02, h + 0.01, 0.02), timberMat);
      mv.position.z = 0.032;
      const mh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, 0.02, 0.02), timberMat);
      mh.position.z = 0.032;
      wg.add(mv, mh);
      // Snowy sill ledge
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.11, 0.035, 0.085), timberMat);
      sill.position.set(0, -h * 0.5 - 0.02, 0.025);
      wg.add(sill);
      const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(w + 0.10, 0.028, 0.075), snowMat);
      sillSnow.position.set(0, -h * 0.5 + 0.005, 0.03);
      wg.add(sillSnow);
    }
    group.add(wg);
  };

  // Front windows (flanking the door + attic round window!)
  addWindow(-0.31, 0.54, 0.425, 0, 0.21, 0.23);
  addWindow(0.31, 0.54, 0.425, 0, 0.21, 0.23);
  addWindow(0, 1.07, 0.426, 0, 0.22, 0.22, true);
  // Side glowing windows (visible when rotating!)
  addWindow(0.546, 0.54, 0.12, Math.PI / 2, 0.28, 0.24);
  addWindow(-0.546, 0.54, -0.05, -Math.PI / 2, 0.26, 0.23);
  // Back window so 360 orbit looks complete
  addWindow(0.18, 0.54, -0.426, Math.PI, 0.24, 0.22);

  // Cozy front arched wooden door + brass knob + Christmas wreath
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.44, 0.055), timberMat);
  doorFrame.position.set(0, 0.39, 0.42);
  group.add(doorFrame);

  const doorMat = new THREE.MeshStandardMaterial({ color: 0x612819, roughness: 0.62 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.045), doorMat);
  door.position.set(0, 0.37, 0.432);
  group.add(door);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), brassMat);
  knob.position.set(0.072, 0.36, 0.46);
  group.add(knob);

  // Festive mini door wreath
  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.018, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0x1c5933, roughness: 0.78 })
  );
  wreath.position.set(0, 0.44, 0.462);
  group.add(wreath);
  const wreathBow = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xc9202e, roughness: 0.4 })
  );
  wreathBow.scale.set(1.4, 0.85, 0.8);
  wreathBow.position.set(0, 0.495, 0.472);
  group.add(wreathBow);

  // Small snowy porch step & awning overhang
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.24), stoneMat);
  step.position.set(0, 0.12, 0.54);
  step.receiveShadow = true;
  group.add(step);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.24), roofMat);
  awning.position.set(0, 0.64, 0.52);
  awning.rotation.x = 0.26;
  awning.castShadow = true;
  group.add(awning);

  const awningSnow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.26), snowMat);
  awningSnow.position.set(0, 0.675, 0.53);
  awningSnow.rotation.x = 0.26;
  group.add(awningSnow);

  // Hanging warm porch lantern
  const porchGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c2,
    emissive: new THREE.Color(0xffbd59),
    emissiveIntensity: 2.3,
    toneMapped: false,
  });
  const lanternBulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 1), porchGlowMat);
  lanternBulb.position.set(0.18, 0.55, 0.57);
  group.add(lanternBulb);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.03, 6), timberMat);
  lanternCap.position.set(0.18, 0.585, 0.57);
  group.add(lanternCap);

  // Subtle warm window & porch glow pools cast onto the snow outside the cottage!
  const glowPoolMat = new THREE.MeshBasicMaterial({
    color: 0xffb34f,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (const [px, pz, pr] of [[-0.28, 0.62, 0.24], [0.24, 0.62, 0.26], [0.68, 0.14, 0.22]]) {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(pr, 16), glowPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(px, 0.055, pz);
    group.add(pool);
  }

  // Twinkling warm icicle mini-lights tucked under the cottage front eaves!
  const eaveLightMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c0,
    emissive: new THREE.Color(0xffc864),
    emissiveIntensity: 1.9,
    toneMapped: false,
  });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), eaveLightMat);
      bulb.position.set(side * (0.12 + t * 0.44), 1.38 - t * 0.52, 0.475);
      group.add(bulb);
    }
  }

  // Stone chimney on the left-back roof slope
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), stoneMat);
  chimney.position.set(-0.28, 1.48, -0.18);
  chimney.castShadow = true;
  chimney.receiveShadow = true;
  group.add(chimney);

  const chimneyRim = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.075, 0.30), stoneMat);
  chimneyRim.position.set(-0.28, 1.84, -0.18);
  group.add(chimneyRim);

  const chimneySnow = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.055, 0.31), snowMat);
  chimneySnow.position.set(-0.28, 1.895, -0.18);
  group.add(chimneySnow);

  // Chimney smoke emitter world reference point
  const smokeOrigin = new THREE.Object3D();
  smokeOrigin.position.set(-0.28, 1.94, -0.18);
  group.add(smokeOrigin);

  // Soft billowing smoke puffs curling upward inside the dome
  const smokeGroup = new THREE.Group();
  const smokePuffs = [];
  const puffCount = 14;
  for (let i = 0; i < puffCount; i++) {
    const mat = new THREE.SpriteMaterial({
      map: textures.smoke,
      color: 0xeaf0ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    smokeGroup.add(sp);
    smokePuffs.push({
      sprite: sp,
      mat,
      life: i / puffCount,
      seed: Math.random() * 6.28,
    });
  }

  // Cozy warm point light spilling out from cottage windows & porch
  const cottageLight = new THREE.PointLight(0xffad4f, 1.45, 3.2, 1.7);
  cottageLight.position.set(0.08, 0.56, 0.68);
  group.add(cottageLight);

  const update = (dt, elapsed, storm) => {
    // Gentle cozy flickering hearth glow in windows & porch light
    const flicker = 1.0 + Math.sin(elapsed * 4.3) * 0.06 + Math.sin(elapsed * 11.7) * 0.03;
    winMat.emissiveIntensity = 1.38 * flicker + storm * 0.16;
    cottageLight.intensity = 1.45 * flicker;

    // World origin of the chimney top
    const origin = new THREE.Vector3();
    smokeOrigin.getWorldPosition(origin);

    for (let i = 0; i < smokePuffs.length; i++) {
      const p = smokePuffs[i];
      p.life = (p.life + dt * (0.20 + storm * 0.16)) % 1.0;
      const t = p.life;
      // Graceful rising curl curving away from glass ceiling
      const rise = t * 1.45;
      const driftX = Math.sin(t * 5.0 + elapsed * 1.2 + p.seed) * (0.08 + t * 0.16) + t * 0.28 + storm * Math.sin(elapsed * 5 + i) * 0.35 * t;
      const driftZ = Math.cos(t * 3.8 + elapsed * 0.9 + p.seed) * (0.06 + t * 0.14) - t * 0.08;
      p.sprite.position.set(origin.x + driftX, origin.y + rise, origin.z + driftZ);

      const scale = 0.18 + t * 0.52;
      p.sprite.scale.set(scale, scale * 0.88, 1);
      // Fade in quickly, fade out smoothly before hitting top glass
      const alpha = Math.sin(Math.pow(t, 0.7) * Math.PI) * (0.48 - storm * 0.18);
      p.mat.opacity = Math.max(0, alpha);
    }
  };

  return { group, smokeGroup, update };
}

/**
 * Hero Christmas Tree with fluted evergreen boughs, twinkling garlands, metallic baubles & glowing star.
 */
export function buildChristmasTree(textures) {
  const group = new THREE.Group();
  const tx = 0.86;
  const tz = -0.26;
  const ty = getTerrainHeight(tx, tz) - 0.02;
  group.position.set(tx, ty, tz);

  const snowMat = makeSoftSnowMat(textures);
  const pineMat = new THREE.MeshStandardMaterial({
    color: 0x0f3b26,
    roughness: 0.76,
    metalness: 0.04,
    envMapIntensity: 0.52,
  });
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x4b2c1a,
    roughness: 0.92,
  });

  // Trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.125, 0.32, 10), trunkMat);
  trunk.position.y = 0.14;
  trunk.castShadow = true;
  group.add(trunk);

  // 7 lush staggered fluted branch tiers
  const tiers = [
    { y: 0.24, r: 0.68, h: 0.44, lobes: 11 },
    { y: 0.48, r: 0.60, h: 0.42, lobes: 10 },
    { y: 0.71, r: 0.51, h: 0.40, lobes: 9 },
    { y: 0.93, r: 0.42, h: 0.38, lobes: 9 },
    { y: 1.14, r: 0.33, h: 0.36, lobes: 8 },
    { y: 1.33, r: 0.24, h: 0.33, lobes: 7 },
    { y: 1.50, r: 0.15, h: 0.30, lobes: 6 },
  ];

  tiers.forEach((t, idx) => {
    const tier = createFlutedPineTier(
      t.r,
      t.r * 0.62,
      t.h,
      t.lobes,
      0x164c33,
      pineMat,
      snowMat,
      true
    );
    tier.position.y = t.y;
    tier.rotation.y = idx * 0.48;
    group.add(tier);
  });

  // Delicate spiral gold tinsel garland wrapping around the tree
  const garlandPts = [];
  const turns = 4.2;
  const gSteps = 84;
  for (let i = 0; i <= gSteps; i++) {
    const t = i / gSteps;
    const angle = t * turns * Math.PI * 2;
    const y = 0.34 + t * 1.24;
    const baseR = THREE.MathUtils.lerp(0.62, 0.11, t);
    // Subtle scallop sag between branches
    const sag = Math.abs(Math.sin(angle * 4.0)) * 0.035;
    garlandPts.push(new THREE.Vector3(Math.cos(angle) * (baseR + 0.02), y - sag, Math.sin(angle) * (baseR + 0.02)));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(garlandPts);
  const goldGarlandMat = new THREE.MeshStandardMaterial({
    color: 0xf2c96c,
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.3,
  });
  const garlandMesh = new THREE.Mesh(
    new THREE.TubeGeometry(garlandCurve, 96, 0.012, 6, false),
    goldGarlandMat
  );
  group.add(garlandMesh);

  // Twinkling fairy light bulbs along the garland!
  const bulbColors = [0xffe49e, 0xff5a4f, 0x8be2ff, 0xffc65c, 0x9bffb0, 0xfff7dc];
  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.025, 8, 8);
  const bulbCount = 72;
  for (let i = 0; i < bulbCount; i++) {
    const t = i / bulbCount;
    const p = garlandCurve.getPoint(t);
    const colHex = bulbColors[i % bulbColors.length];
    const col = new THREE.Color(colHex);
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.8,
      roughness: 0.15,
      toneMapped: false,
    });
    const bulb = new THREE.Mesh(bulbGeo, mat);
    bulb.position.copy(p).add(p.clone().setY(0).normalize().multiplyScalar(0.022));
    bulb.position.y += 0.015;
    group.add(bulb);
    bulbs.push({ mat, phase: Math.random() * Math.PI * 2, speed: 2.2 + Math.random() * 2.5 });
  }

  // Glossy metallic Christmas baubles (ruby, champagne gold, sapphire, silver)
  const baubleColors = [
    { color: 0xc81e30, metalness: 0.85, roughness: 0.15 },
    { color: 0xf0be54, metalness: 0.94, roughness: 0.16 },
    { color: 0x2068c8, metalness: 0.85, roughness: 0.18 },
    { color: 0xe6edf5, metalness: 0.92, roughness: 0.14 },
  ];
  const baubleMats = baubleColors.map(
    (c) => new THREE.MeshStandardMaterial({ ...c, envMapIntensity: 1.5 })
  );
  const baubleGeo = new THREE.SphereGeometry(0.044, 14, 12);
  const placed = 26;
  for (let i = 0; i < placed; i++) {
    const t = 0.06 + (i / placed) * 0.78;
    const ang = i * 2.39996; // Golden angle distribution
    const r = THREE.MathUtils.lerp(0.60, 0.18, t);
    const y = 0.31 + t * 1.18;
    const b = new THREE.Mesh(baubleGeo, baubleMats[i % baubleMats.length]);
    b.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    const s = 0.8 + (i % 3) * 0.16;
    b.scale.setScalar(s);
    b.castShadow = true;
    group.add(b);
  }

  // Glowing 3D 5-point Bethlehem Star Topper!
  const starShape = new THREE.Shape();
  const outer = 0.14;
  const inner = 0.056;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rad = i % 2 === 0 ? outer : inner;
    const sx = Math.cos(a) * rad;
    const sy = Math.sin(a) * rad;
    if (i === 0) starShape.moveTo(sx, sy);
    else starShape.lineTo(sx, sy);
  }
  starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  starGeo.center();
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffe99d,
    emissive: new THREE.Color(0xffc94c),
    emissiveIntensity: 2.35,
    metalness: 0.8,
    roughness: 0.18,
    toneMapped: false,
  });
  const star = new THREE.Mesh(starGeo, starMat);
  star.position.y = 1.84;
  group.add(star);

  // Delicate optical 4-point golden crossflare halo on the Bethlehem star topper!
  let starFlare = null;
  if (textures.starFlare) {
    starFlare = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.starFlare,
        color: 0xffe49b,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    starFlare.position.y = 1.84;
    starFlare.scale.set(0.72, 0.72, 1);
    group.add(starFlare);
  }

  // Soft volumetric golden light shaft pouring gently downward around the star & tree crown
  const shaftGeo = new THREE.ConeGeometry(0.62, 1.85, 24, 1, true);
  const shaftMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        float fade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        gl_FragColor = vec4(1.0, 0.84, 0.45, fade * 0.055);
      }
    `,
  });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.position.y = 0.96;
  group.add(shaft);

  // Subtle warm point light right inside the tree illuminating branches & gifts
  const treeLight = new THREE.PointLight(0xffcc70, 1.25, 2.8, 1.8);
  treeLight.position.set(0, 1.15, 0.35);
  group.add(treeLight);

  const update = (elapsed, storm) => {
    for (let i = 0; i < bulbs.length; i++) {
      const b = bulbs[i];
      const twinkle = 0.52 + 0.48 * Math.sin(elapsed * b.speed + b.phase);
      b.mat.emissiveIntensity = (0.65 + twinkle * 1.65) * (1.0 + storm * 0.28);
    }
    star.rotation.y = Math.sin(elapsed * 0.65) * 0.22;
    starMat.emissiveIntensity = 1.95 + Math.sin(elapsed * 2.8) * 0.3 + storm * 0.65;
    if (starFlare) {
      const fs = 0.72 + Math.sin(elapsed * 2.4) * 0.1 + storm * 0.28;
      starFlare.scale.set(fs, fs, 1);
      starFlare.material.opacity = 0.72 + Math.sin(elapsed * 2.8) * 0.16 + storm * 0.2;
    }
    treeLight.intensity = 1.2 + Math.sin(elapsed * 3.1) * 0.14 + storm * 0.4;
  };

  return { group, update };
}

/**
 * High-detail collectible Pixar/DreamWorks-style sculpted Santa Claus (CC0 rig, 48k tris,
 * 1536px WebP PBR basecolor/roughness/metallic/normal maps) loaded from ./models/santa.glb,
 * with roll-proof skeletal animation for cheerful waving, breathing, body sway,
 * and a warm swinging brass lantern hanging straight under his gloved left hand!
 */
export function buildSanta(textures) {
  const root = new THREE.Group();
  const sx = -0.14;
  const sz = 0.80;
  const sy = getTerrainHeight(sx, sz) - 0.014;
  root.position.set(sx, sy, sz);
  root.rotation.y = 0.22;

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2c863,
    metalness: 0.92,
    roughness: 0.2,
  });

  // Miniature hanging brass lantern that tracks Santa's gloved left hand & hangs vertically!
  const lanternAnchor = new THREE.Group();
  lanternAnchor.position.set(0.24, 0.56, 0.20);
  root.add(lanternAnchor);

  const lanternPivot = new THREE.Group();
  lanternAnchor.add(lanternPivot);

  const lHandle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0045, 6, 14, Math.PI), goldMat);
  lHandle.position.y = -0.012;
  lanternPivot.add(lHandle);

  const lTop = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.036, 6), goldMat);
  lTop.position.y = -0.042;
  lanternPivot.add(lTop);

  const lGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.03, 0.068, 6),
    new THREE.MeshStandardMaterial({
      color: 0xffeeb5,
      emissive: new THREE.Color(0xffb242),
      emissiveIntensity: 1.85,
      toneMapped: false,
    })
  );
  lGlass.position.y = -0.088;
  lanternPivot.add(lGlass);

  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.02, 6), goldMat);
  lBase.position.y = -0.128;
  lanternPivot.add(lBase);

  const santaLanternLight = new THREE.PointLight(0xffb85e, 0.56, 1.65, 1.75);
  santaLanternLight.position.set(0, -0.088, 0.05);
  lanternPivot.add(santaLanternLight);

  // Softly wrinkled cloth toy sack nestled beside Santa's boot (organic folds, not a plain egg!)
  const sackMat = new THREE.MeshStandardMaterial({ color: 0x6f4a2e, roughness: 0.94, metalness: 0.0 });
  const sackGeo = new THREE.SphereGeometry(0.145, 22, 18);
  const sPos = sackGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const vx = sPos.getX(i);
    const vy = sPos.getY(i);
    const vz = sPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const hNorm = (vy + 0.145) / 0.29;
    // Gather top tightly into realistic cloth pleats + softly flatten bottom onto snow
    const gather = 1.0 - Math.pow(hNorm, 2.6) * 0.55;
    const pleat = 1.0 + Math.sin(ang * 7.0 + vy * 14.0) * 0.065 * (0.4 + hNorm);
    const flatBottom = vy < -0.105 ? -0.105 + (vy + 0.105) * 0.2 : vy;
    sPos.setXYZ(i, vx * gather * pleat, flatBottom * 1.05, vz * gather * pleat * 0.92);
  }
  sackGeo.computeVertexNormals();
  const sack = new THREE.Mesh(sackGeo, sackMat);
  sack.position.set(-0.37, 0.11, -0.14);
  sack.rotation.z = 0.18;
  sack.castShadow = true;
  sack.receiveShadow = true;
  root.add(sack);

  const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 8, 16), goldMat);
  sackTie.rotation.x = Math.PI / 2;
  sackTie.position.set(-0.395, 0.245, -0.14);
  root.add(sackTie);

  // Miniature candy cane peeking out of the toy sack
  const caneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.38, 0.23, -0.13),
    new THREE.Vector3(-0.405, 0.34, -0.12),
    new THREE.Vector3(-0.36, 0.382, -0.105),
    new THREE.Vector3(-0.33, 0.348, -0.095),
  ]);
  const caneMat = new THREE.MeshStandardMaterial({ color: 0xd61f30, roughness: 0.32 });
  const cane = new THREE.Mesh(new THREE.TubeGeometry(caneCurve, 16, 0.013, 8, false), caneMat);
  root.add(cane);

  // Load sculpted CC0 rigged Santa Claus GLB
  const modelPivot = new THREE.Group();
  root.add(modelPivot);

  const bones = {};
  const restWorldInRoot = {};
  let modelReady = false;
  let restHipsY = 0;

  const _qRoot = new THREE.Quaternion();
  const _qRootInv = new THREE.Quaternion();
  const _qParent = new THREE.Quaternion();
  const _qDelta = new THREE.Quaternion();
  const _qTarget = new THREE.Quaternion();
  const _eTmp = new THREE.Euler();
  const _handPosW = new THREE.Vector3();
  const _idQ = new THREE.Quaternion();

  const applyChain = (name, parentAccumQ, rx, ry, rz) => {
    const b = bones[name];
    const rw = restWorldInRoot[name];
    if (!b || !rw) return parentAccumQ;
    _eTmp.set(rx, ry, rz, 'YXZ');
    _qDelta.setFromEuler(_eTmp);
    const myAccum = parentAccumQ.clone().multiply(_qDelta);
    b.parent.getWorldQuaternion(_qParent);
    const qParentInRoot = _qRootInv.clone().multiply(_qParent);
    _qTarget.copy(myAccum).multiply(rw);
    b.quaternion.copy(qParentInRoot.invert().multiply(_qTarget));
    b.updateMatrixWorld(true);
    return myAccum;
  };

  const loader = new GLTFLoader();
  loader.load(
    './models/santa.glb',
    (gltf) => {
      const sceneModel = gltf.scene;

      // Normalize exact height to 1.07 diorama units with boots planted firmly at y = 0
      const box = new THREE.Box3().setFromObject(sceneModel);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const targetH = 1.07;
      const scale = targetH / Math.max(size.y, 0.001);
      sceneModel.scale.setScalar(scale);
      sceneModel.position.set(
        -center.x * scale,
        -box.min.y * scale,
        -center.z * scale
      );

      // Tune PBR shading so velvet folds, fluffy fur, rosy cheeks & gold buckle shine
      sceneModel.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          obj.frustumCulled = false;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m) return;
            // Remove any white sheen washout so rich crimson velvet, cream fur & dark boots pop!
            if ('sheen' in m) m.sheen = 0.0;
            if ('sheenColor' in m && m.sheenColor) m.sheenColor.set(0x000000);
            m.envMapIntensity = 0.36;
            m.roughness = Math.max(m.roughness ?? 0.65, 0.45);
            if (m.map) m.map.anisotropy = 8;
            if (m.normalMap) {
              m.normalMap.anisotropy = 8;
              m.normalScale?.set(1.18, 1.18);
            }
            m.needsUpdate = true;
          });
        }
        if (obj.isBone) {
          bones[obj.name] = obj;
        }
      });

      modelPivot.add(sceneModel);
      root.updateMatrixWorld(true);

      // Capture rest world orientations relative to Santa's root coordinate frame
      root.getWorldQuaternion(_qRoot);
      _qRootInv.copy(_qRoot).invert();
      for (const name of Object.keys(bones)) {
        const wq = new THREE.Quaternion();
        bones[name].getWorldQuaternion(wq);
        restWorldInRoot[name] = _qRootInv.clone().multiply(wq);
      }
      if (bones.Hips) {
        restHipsY = bones.Hips.position.y;
      }

      modelReady = true;
    },
    undefined,
    (err) => {
      console.error('Failed to load Santa GLB:', err);
    }
  );

  const update = (elapsed, storm) => {
    const waveSpeed = 4.2 + storm * 2.8;
    const breath = Math.sin(elapsed * 2.0);
    const sway = Math.sin(elapsed * 1.35);

    if (modelReady) {
      root.updateMatrixWorld(true);
      root.getWorldQuaternion(_qRoot);
      _qRootInv.copy(_qRoot).invert();

      // Subtle cozy breathing lift on Hips
      if (bones.Hips) {
        bones.Hips.position.y = restHipsY + breath * 0.45;
      }

      // Spine & chest gentle sway + breathing expansion
      const qSp2 = applyChain('Spine02', _idQ, breath * 0.016, sway * 0.035, sway * 0.024);
      const qSp1 = applyChain('Spine01', qSp2, breath * 0.018, sway * 0.025, sway * 0.018);
      const qSp = applyChain('Spine', qSp1, -0.02 + breath * 0.015, sway * 0.02, sway * 0.012);

      // Friendly head tilt & slight warm turn toward the camera
      const qNeck = applyChain('neck', qSp, 0.03, Math.sin(elapsed * 0.9) * 0.08, sway * 0.045);
      applyChain('Head', qNeck, 0.04 + Math.sin(elapsed * 1.8) * 0.025, Math.sin(elapsed * 0.75) * 0.09, Math.sin(elapsed * 1.7) * 0.055);

      // RIGHT ARM (viewer's left): joyfully raised Pixar greeting wave with open palm facing camera!
      const qRSh = applyChain('RightShoulder', qSp, 0, 0, -0.16);
      const qRArm = applyChain(
        'RightArm',
        qRSh,
        -0.28 + Math.sin(elapsed * 2.1) * 0.04,
        0.10,
        -1.50 + Math.sin(elapsed * waveSpeed) * 0.08
      );
      const qRFore = applyChain(
        'RightForeArm',
        qRArm,
        -0.12,
        -0.38,
        -0.76 + Math.sin(elapsed * waveSpeed - 0.55) * 0.28
      );
      applyChain(
        'RightHand',
        qRFore,
        0.04,
        -0.55,
        Math.sin(elapsed * waveSpeed - 1.0) * 0.20
      );

      // LEFT ARM (viewer's right): relaxed & bent forward carrying glowing brass lantern!
      const qLSh = applyChain('LeftShoulder', qSp, 0, 0, 0.04);
      const qLArm = applyChain('LeftArm', qLSh, -0.22, 0, -0.20);
      const qLFore = applyChain('LeftForeArm', qLArm, -0.92, -0.12, 0.10);
      applyChain('LeftHand', qLFore, 0.25, 0.1, 0.0);

      // Keep brass lantern hanging vertically straight right beneath Santa's sculpted left hand!
      if (bones.LeftHand) {
        bones.LeftHand.getWorldPosition(_handPosW);
        root.worldToLocal(_handPosW);
        lanternAnchor.position.set(_handPosW.x + 0.012, _handPosW.y - 0.032, _handPosW.z + 0.012);
      }
    }

    // Subtle natural lantern swing & warm candle flicker
    lanternPivot.rotation.z =
      Math.sin(elapsed * 1.9 + 0.6) * 0.075 + storm * Math.sin(elapsed * 8.0) * 0.2;
    santaLanternLight.intensity = 0.56 + Math.sin(elapsed * 5.8) * 0.06;
  };

  return { group: root, update };
}

/**
 * Adorable stylized snowman with knitted scarf, top hat, carrot nose, and stick arms.
 */
export function buildSnowman(textures) {
  const root = new THREE.Group();
  const x = 1.04;
  const z = 0.70;
  const y = getTerrainHeight(x, z) - 0.025;
  root.position.set(x, y, z);
  root.rotation.y = -0.58;

  const sm = new THREE.Group();
  root.add(sm);

  const snowMat = makeSoftSnowMat(textures);
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xe66a1d, roughness: 0.62 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x22252e, roughness: 0.55 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xc41e2e, roughness: 0.42 });
  const scarfMat = new THREE.MeshStandardMaterial({ map: textures.scarf, roughness: 0.88 });
  const twigMat = new THREE.MeshStandardMaterial({ color: 0x4c2d1b, roughness: 0.95 });

  // 3 soft slightly flattened snowballs
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 16), snowMat);
  base.scale.set(1.06, 0.88, 1.06);
  base.position.y = 0.165;
  base.castShadow = true;
  base.receiveShadow = true;
  sm.add(base);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.158, 18, 14), snowMat);
  torso.scale.set(1.04, 0.92, 1.04);
  torso.position.y = 0.405;
  torso.castShadow = true;
  torso.receiveShadow = true;
  sm.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 14), snowMat);
  head.position.y = 0.605;
  head.castShadow = true;
  sm.add(head);

  // Coal buttons
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), coalMat);
    btn.position.set(0, 0.34 + i * 0.068, 0.156 - Math.abs(i - 1) * 0.012);
    sm.add(btn);
  }

  // Eyes & smiling coal arc
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), coalMat);
    eye.position.set(side * 0.042, 0.628, 0.106);
    sm.add(eye);
  }
  for (let i = -2; i <= 2; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 6, 6), coalMat);
    dot.position.set(i * 0.022, 0.562 + i * i * 0.0045, 0.111 - Math.abs(i) * 0.008);
    sm.add(dot);
  }

  // Tapered orange carrot nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.11, 10), carrotMat);
  nose.rotation.x = Math.PI / 2 + 0.08;
  nose.position.set(0, 0.598, 0.155);
  nose.castShadow = true;
  sm.add(nose);

  // Cozy knitted scarf around neck + 2 trailing tails
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.032, 10, 24), scarfMat);
  scarfCollar.rotation.x = Math.PI / 2 + 0.08;
  scarfCollar.position.y = 0.515;
  scarfCollar.castShadow = true;
  sm.add(scarfCollar);

  const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.18, 0.018), scarfMat);
  tail1.position.set(0.07, 0.435, 0.125);
  tail1.rotation.z = 0.25;
  tail1.rotation.x = -0.35;
  sm.add(tail1);

  const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.13, 0.018), scarfMat);
  tail2.position.set(0.105, 0.455, 0.11);
  tail2.rotation.z = 0.48;
  tail2.rotation.x = -0.25;
  sm.add(tail2);

  // Classic charcoal top hat with red ribbon band
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0.01, 0.695, -0.005);
  hatGroup.rotation.z = -0.14;
  sm.add(hatGroup);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.018, 22), hatMat);
  hatBrim.castShadow = true;
  hatGroup.add(hatBrim);

  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.078, 0.155, 20), hatMat);
  hatCrown.position.y = 0.082;
  hatCrown.castShadow = true;
  hatGroup.add(hatCrown);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.081, 0.032, 20), ribbonMat);
  hatBand.position.y = 0.028;
  hatGroup.add(hatBand);

  // Holly berries on hat band
  const hollyBerry = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), ribbonMat);
  hollyBerry.position.set(0.078, 0.035, 0.042);
  hatGroup.add(hollyBerry);

  // Joyful branch stick arms
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.145, 0.43, 0);
    const mainTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.014, 0.24, 6), twigMat);
    mainTwig.position.set(side * 0.095, 0.065, 0);
    mainTwig.rotation.z = -side * 0.96;
    arm.add(mainTwig);

    const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.08, 5), twigMat);
    finger.position.set(side * 0.17, 0.115, 0.01);
    finger.rotation.z = -side * 0.3;
    arm.add(finger);
    sm.add(arm);
  }

  const update = (elapsed, storm) => {
    sm.rotation.z = Math.sin(elapsed * 1.9 + 0.8) * (0.045 + storm * 0.05);
    sm.rotation.x = Math.cos(elapsed * 1.4) * 0.02;
  };

  return { group: root, update };
}

/**
 * Luxury gift boxes with satin ribbons & sculpted multi-loop bows around the Christmas tree.
 */
export function buildGifts(textures) {
  const group = new THREE.Group();

  const ribbonGold = new THREE.MeshStandardMaterial({
    color: 0xf4c864,
    metalness: 0.72,
    roughness: 0.28,
  });
  const ribbonRed = new THREE.MeshStandardMaterial({
    color: 0xd02234,
    metalness: 0.28,
    roughness: 0.35,
  });
  const ribbonCream = new THREE.MeshStandardMaterial({
    color: 0xf7eee0,
    metalness: 0.15,
    roughness: 0.38,
  });

  const addBox = (x, z, w, h, d, rotY, wrapKey, ribbonMat, extraY = 0) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      map: textures.gifts[wrapKey],
      roughness: 0.38,
      metalness: 0.12,
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    box.position.y = h * 0.5;
    box.castShadow = true;
    box.receiveShadow = true;
    g.add(box);

    // Slightly wider lid
    const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.018, h * 0.24, d + 0.018), mat);
    lid.position.y = h * 0.89;
    lid.castShadow = true;
    g.add(lid);

    // Satin cross ribbon straps
    const rW = Math.min(w, d) * 0.18;
    const strapX = new THREE.Mesh(new THREE.BoxGeometry(w + 0.028, h + 0.012, rW), ribbonMat);
    strapX.position.y = h * 0.5 + 0.005;
    const strapZ = new THREE.Mesh(new THREE.BoxGeometry(rW, h + 0.012, d + 0.028), ribbonMat);
    strapZ.position.y = h * 0.5 + 0.005;
    g.add(strapX, strapZ);

    // Multi-loop ribbon bow on top!
    for (let i = 0; i < 4; i++) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(rW * 0.9, rW * 0.26, 8, 16), ribbonMat);
      loop.position.y = h + rW * 0.45;
      loop.rotation.y = (i / 4) * Math.PI * 2 + Math.PI / 4;
      loop.rotation.z = 0.55;
      loop.scale.set(1.25, 0.72, 0.65);
      g.add(loop);
    }

    g.position.set(x, getTerrainHeight(x, z) - 0.01 + extraY, z);
    g.rotation.y = rotY;
    group.add(g);
  };

  // Rich cluster nestled around the base of the tree + one stacked on top
  addBox(0.46, 0.18, 0.28, 0.22, 0.26, 0.35, 'crimson', ribbonGold);
  addBox(0.42, 0.42, 0.19, 0.17, 0.19, -0.45, 'ivory', ribbonRed);
  addBox(0.74, 0.36, 0.25, 0.15, 0.22, 0.15, 'navy', ribbonGold);
  addBox(0.74, 0.36, 0.16, 0.14, 0.15, 0.65, 'emerald', ribbonGold, 0.145);
  addBox(1.06, 0.28, 0.24, 0.27, 0.22, -0.28, 'emerald', ribbonCream);
  addBox(1.28, 0.04, 0.21, 0.18, 0.21, 0.52, 'crimson', ribbonGold);
  addBox(0.55, -0.05, 0.22, 0.19, 0.20, -0.62, 'navy', ribbonCream);

  // Cute round hatbox gift in front of Santa & tree
  const hx = 0.22;
  const hz = 0.92;
  const hb = new THREE.Group();
  hb.position.set(hx, getTerrainHeight(hx, hz) - 0.01, hz);
  const hbMat = new THREE.MeshStandardMaterial({
    map: textures.gifts.ivory,
    roughness: 0.35,
  });
  const hbCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.15, 22), hbMat);
  hbCyl.position.y = 0.075;
  hbCyl.castShadow = true;
  hb.add(hbCyl);
  const hbLid = new THREE.Mesh(new THREE.CylinderGeometry(0.123, 0.123, 0.042, 22), hbMat);
  hbLid.position.y = 0.145;
  hb.add(hbLid);
  const hbBand = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.025, 22), ribbonRed);
  hbBand.position.y = 0.142;
  hb.add(hbBand);
  group.add(hb);

  return group;
}

/**
 * Background & flanking small snow-dusted pine trees, stepping stones, rustic fence,
 * vintage glowing lamppost, and holly mounds to complete the miniature fairytale diorama.
 */
export function buildSmallPinesAndDetails(textures) {
  const group = new THREE.Group();
  const snowMat = makeSoftSnowMat(textures);
  const pineMat = new THREE.MeshStandardMaterial({
    color: 0x13422c,
    roughness: 0.80,
    metalness: 0.02,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.94 });

  // Place small snowy pines artfully inside the circular brass railway track (full clearance r < 1.66!)
  const pines = [
    { x: -1.32, z: -0.02, s: 0.68 },
    { x: -1.24, z: -0.62, s: 0.72 },
    { x: -0.76, z: -1.14, s: 0.78 },
    { x: -0.14, z: -1.20, s: 0.76 },
    { x: 0.36, z: -1.12, s: 0.74 },
    { x: 1.12, z: -0.76, s: 0.74 },
    { x: 1.32, z: -0.10, s: 0.64 },
    { x: -1.24, z: 0.48, s: 0.56 },
  ];

  for (const p of pines) {
    const t = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.068, 0.22, 8), trunkMat);
    tr.position.y = 0.09;
    tr.castShadow = true;
    t.add(tr);

    const tiers = [
      { y: 0.17, r: 0.36, h: 0.32, l: 8 },
      { y: 0.38, r: 0.28, h: 0.28, l: 7 },
      { y: 0.56, r: 0.20, h: 0.26, l: 6 },
      { y: 0.72, r: 0.12, h: 0.22, l: 5 },
    ];
    tiers.forEach((trData, i) => {
      const m = createFlutedPineTier(
        trData.r,
        trData.r * 0.58,
        trData.h,
        trData.l,
        0x1e563e,
        pineMat,
        snowMat,
        true
      );
      m.position.y = trData.y;
      m.rotation.y = i * 0.6 + p.x;
      t.add(m);
    });

    t.scale.setScalar(p.s);
    t.position.set(p.x, getTerrainHeight(p.x, p.z) - 0.02, p.z);
    group.add(t);
  }

  // Curved stepping stones leading from the cottage front porch toward Santa
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x7d7670,
    roughness: 0.85,
  });
  const stoneCoords = [
    [-0.42, 0.04, 0.12, 0.08],
    [-0.36, 0.24, 0.13, 0.09],
    [-0.32, 0.44, 0.12, 0.085],
    [-0.14, 0.96, 0.11, 0.08],
    [-0.08, 1.18, 0.12, 0.085],
    [0.02, 1.40, 0.11, 0.075],
  ];
  for (const [sx, sz, rx, rz] of stoneCoords) {
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(rx, rx * 1.08, 0.04, 9), stoneMat);
    stone.scale.set(1, 1, rz / rx);
    stone.position.set(sx, getTerrainHeight(sx, sz) + 0.008, sz);
    stone.rotation.y = sx * 3.1;
    stone.receiveShadow = true;
    group.add(stone);
  }

  // Charming rustic snow-capped wooden fence curving on the left foreground
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x5c3c27, roughness: 0.88 });
  const fencePosts = [
    [-1.22, 0.26],
    [-1.08, 0.62],
    [-0.86, 0.94],
    [-0.58, 1.18],
  ];
  for (let i = 0; i < fencePosts.length; i++) {
    const [fx, fz] = fencePosts[i];
    const fy = getTerrainHeight(fx, fz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.28, 7), fenceMat);
    post.position.set(fx, fy + 0.12, fz);
    post.castShadow = true;
    group.add(post);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), snowMat);
    cap.scale.set(1, 0.55, 1);
    cap.position.set(fx, fy + 0.265, fz);
    group.add(cap);

    if (i < fencePosts.length - 1) {
      const [nx, nz] = fencePosts[i + 1];
      const ny = getTerrainHeight(nx, nz);
      const midX = (fx + nx) * 0.5;
      const midZ = (fz + nz) * 0.5;
      const midY = (fy + ny) * 0.5;
      const len = Math.hypot(nx - fx, nz - fz);
      const yaw = Math.atan2(nx - fx, nz - fz);
      for (const ry of [0.09, 0.19]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, len), fenceMat);
        rail.position.set(midX, midY + ry, midZ);
        rail.rotation.y = yaw;
        group.add(rail);
      }
    }
  }

  // Vintage wrought-iron street lamppost framing the left side of the cottage path cleanly
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1d222c, metalness: 0.72, roughness: 0.36 });
  const lx = -1.04;
  const lz = 0.34;
  const ly = getTerrainHeight(lx, lz);
  const lampGroup = new THREE.Group();
  lampGroup.position.set(lx, ly, lz);

  const lFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.072, 0.16, 10), ironMat);
  lFoot.position.y = 0.07;
  lFoot.castShadow = true;
  lampGroup.add(lFoot);

  const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.88, 10), ironMat);
  lPole.position.y = 0.54;
  lPole.castShadow = true;
  lampGroup.add(lPole);

  const lampGlass = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.075, 1),
    new THREE.MeshStandardMaterial({
      color: 0xfff0c8,
      emissive: new THREE.Color(0xffb44c),
      emissiveIntensity: 1.9,
      toneMapped: false,
    })
  );
  lampGlass.scale.set(0.88, 1.15, 0.88);
  lampGlass.position.y = 1.04;
  lampGroup.add(lampGlass);

  const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.08, 6), ironMat);
  lampCap.position.y = 1.13;
  lampGroup.add(lampCap);

  const lampSnow = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), snowMat);
  lampSnow.scale.set(1.0, 0.42, 1.0);
  lampSnow.position.y = 1.17;
  lampGroup.add(lampSnow);

  const lampLight = new THREE.PointLight(0xffb857, 1.15, 2.5, 1.8);
  lampLight.position.y = 1.04;
  lampGroup.add(lampLight);
  group.add(lampGroup);

  // Cute festive red berry holly clusters tucked by the cottage and fence
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xc81c2e, roughness: 0.35 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b4f31, roughness: 0.72 });
  const clusters = [
    [-0.18, 0.02],
    [0.12, 0.08],
    [-0.95, 0.82],
    [1.46, 0.56],
  ];
  for (const [bx, bz] of clusters) {
    const cg = new THREE.Group();
    cg.position.set(bx, getTerrainHeight(bx, bz) + 0.03, bz);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), leafMat);
      leaf.scale.set(1.3, 0.45, 0.85);
      leaf.position.set(Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04);
      leaf.rotation.y = -a;
      cg.add(leaf);
    }
    for (let i = 0; i < 3; i++) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.017, 7, 6), berryMat);
      berry.position.set((i - 1) * 0.018, 0.024, (i % 2) * 0.016);
      cg.add(berry);
    }
    group.add(cg);
  }

  return { group, lampLight };
}
