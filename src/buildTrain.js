import * as THREE from 'three';
import { TRAIN_TRACK_RADIUS, TRAIN_RAIL_Y } from './constants.js';

/**
 * Miniature vintage Christmas steam train circling the village on a gleaming
 * brass railway track — complete with glowing headlight cone, puffing steam,
 * warm lit passenger windows, and a ruby-lantern caboose!
 */
export function buildTrain(textures) {
  const root = new THREE.Group();

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf0c766,
    metalness: 0.94,
    roughness: 0.2,
    envMapIntensity: 1.5,
  });
  const woodTieMat = new THREE.MeshStandardMaterial({
    color: 0x3b2316,
    roughness: 0.88,
  });
  const locoRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xa61322,
    roughness: 0.34,
    metalness: 0.28,
    clearcoat: 0.72,
    clearcoatRoughness: 0.22,
  });
  const locoDarkMat = new THREE.MeshStandardMaterial({
    color: 0x181c26,
    metalness: 0.65,
    roughness: 0.36,
  });
  const coachGreenMat = new THREE.MeshPhysicalMaterial({
    color: 0x124732,
    roughness: 0.38,
    metalness: 0.18,
    clearcoat: 0.55,
  });
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c9,
    emissive: new THREE.Color(0xffb84d),
    emissiveIntensity: 2.1,
    toneMapped: false,
  });
  const rubyLightMat = new THREE.MeshStandardMaterial({
    color: 0xff6060,
    emissive: new THREE.Color(0xff2230),
    emissiveIntensity: 2.4,
    toneMapped: false,
  });
  const snowRoofMat = new THREE.MeshStandardMaterial({
    color: 0xf2f7ff,
    roughness: 0.65,
  });

  // Circular gleaming brass rails
  const gauge = 0.088;
  for (const offset of [-gauge * 0.5, gauge * 0.5]) {
    const rail = new THREE.Mesh(
      new THREE.TorusGeometry(TRAIN_TRACK_RADIUS + offset, 0.0085, 8, 128),
      brassMat
    );
    rail.rotation.x = Math.PI / 2;
    rail.position.y = TRAIN_RAIL_Y + 0.018;
    root.add(rail);
  }

  // Dark oak wooden sleepers (ties) evenly spaced around the circle
  const tieCount = 96;
  const tieGeo = new THREE.BoxGeometry(gauge + 0.068, 0.014, 0.022);
  const tieInst = new THREE.InstancedMesh(tieGeo, woodTieMat, tieCount);
  tieInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tieCount; i++) {
    const a = (i / tieCount) * Math.PI * 2;
    dummy.position.set(
      Math.cos(a) * TRAIN_TRACK_RADIUS,
      TRAIN_RAIL_Y + 0.008,
      Math.sin(a) * TRAIN_TRACK_RADIUS
    );
    dummy.rotation.set(0, -a, 0);
    dummy.updateMatrix();
    tieInst.setMatrixAt(i, dummy.matrix);
  }
  tieInst.instanceMatrix.needsUpdate = true;
  root.add(tieInst);

  // Subtle dark gravel bed ribbon under the rails for contrast against white snow
  const bedGeo = new THREE.RingGeometry(
    TRAIN_TRACK_RADIUS - 0.082,
    TRAIN_TRACK_RADIUS + 0.082,
    112
  );
  const bedMat = new THREE.MeshStandardMaterial({
    color: 0x3b3532,
    roughness: 0.96,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const bed = new THREE.Mesh(bedGeo, bedMat);
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = TRAIN_RAIL_Y + 0.004;
  bed.receiveShadow = true;
  root.add(bed);

  // Helper to orient a carriage along tangent of circular track (+Z forward)
  const placeOnTrack = (obj, angle) => {
    obj.position.set(
      Math.cos(angle) * TRAIN_TRACK_RADIUS,
      TRAIN_RAIL_Y + 0.026,
      Math.sin(angle) * TRAIN_TRACK_RADIUS
    );
    // Moving counter-clockwise (angle increasing): tangent is (-sin a, 0, cos a)
    obj.rotation.y = Math.atan2(-Math.sin(angle), Math.cos(angle));
  };

  const addWheels = (parent, zOffsets, radius = 0.028) => {
    const wheels = [];
    const wGeo = new THREE.CylinderGeometry(radius, radius, 0.012, 12);
    wGeo.rotateZ(Math.PI / 2);
    for (const z of zOffsets) {
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(wGeo, brassMat);
        w.position.set(side * (gauge * 0.52), radius, z);
        parent.add(w);
        wheels.push(w);
      }
    }
    return wheels;
  };

  const allWheels = [];

  // ---- 1. STEAM LOCOMOTIVE ----
  const loco = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.032, 0.30), locoDarkMat);
  chassis.position.y = 0.044;
  chassis.castShadow = true;
  loco.add(chassis);

  // Boiler barrel
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.175, 16), locoDarkMat);
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 0.095, 0.042);
  boiler.castShadow = true;
  loco.add(boiler);

  // Gleaming brass boiler bands
  for (const bz of [-0.02, 0.045, 0.105]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.0495, 0.0045, 6, 18), brassMat);
    band.position.set(0, 0.095, bz);
    loco.add(band);
  }

  // Crimson front smokebox nose plate & cowcatcher
  const cowcatcher = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.055, 4), brassMat);
  cowcatcher.rotation.x = Math.PI / 2;
  cowcatcher.rotation.y = Math.PI / 4;
  cowcatcher.scale.set(1.0, 1.0, 0.58);
  cowcatcher.position.set(0, 0.038, 0.168);
  loco.add(cowcatcher);

  // Tall brass-trimmed smokestack
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.015, 0.088, 12), locoDarkMat);
  stack.position.set(0, 0.172, 0.098);
  stack.castShadow = true;
  loco.add(stack);
  const stackRim = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.005, 6, 14), brassMat);
  stackRim.rotation.x = Math.PI / 2;
  stackRim.position.set(0, 0.214, 0.098);
  loco.add(stackRim);

  // Golden steam dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), brassMat);
  dome.position.set(0, 0.145, 0.025);
  loco.add(dome);

  // Crimson engineer cab with glowing side windows + snowy roof
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.132, 0.115), locoRedMat);
  cab.position.set(0, 0.118, -0.092);
  cab.castShadow = true;
  loco.add(cab);

  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(0.134, 0.022, 0.132), locoDarkMat);
  cabRoof.position.set(0, 0.19, -0.092);
  loco.add(cabRoof);

  const cabSnow = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.016, 0.122), snowRoofMat);
  cabSnow.position.set(0, 0.205, -0.092);
  loco.add(cabSnow);

  for (const side of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.046), warmWinMat);
    win.position.set(side * 0.06, 0.135, -0.09);
    win.rotation.y = side * Math.PI / 2;
    loco.add(win);
  }

  // Headlight bulb + soft volumetric cone beam cutting through the snow!
  const headBulb = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), warmWinMat);
  headBulb.position.set(0, 0.115, 0.136);
  loco.add(headBulb);

  const beamGeo = new THREE.ConeGeometry(0.22, 0.68, 18, 1, true);
  beamGeo.translate(0, -0.34, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.ShaderMaterial({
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
        float fade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        gl_FragColor = vec4(1.0, 0.84, 0.48, fade * 0.18);
      }
    `,
  });
  const headBeam = new THREE.Mesh(beamGeo, beamMat);
  headBeam.position.set(0, 0.115, 0.138);
  loco.add(headBeam);

  // Real warm dynamic pool of light skating ahead across the snow!
  const headLight = new THREE.PointLight(0xffcb6e, 1.4, 1.85, 1.8);
  headLight.position.set(0, 0.12, 0.36);
  loco.add(headLight);

  // Steam origin reference on smokestack top
  const steamOrigin = new THREE.Object3D();
  steamOrigin.position.set(0, 0.225, 0.098);
  loco.add(steamOrigin);

  allWheels.push(...addWheels(loco, [-0.10, -0.02, 0.075], 0.03));
  root.add(loco);

  // ---- 2. COAL TENDER ----
  const tender = new THREE.Group();
  const tBody = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.08, 0.16), locoDarkMat);
  tBody.position.y = 0.068;
  tBody.castShadow = true;
  tender.add(tBody);
  const tTrim = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.015, 0.165), brassMat);
  tTrim.position.y = 0.106;
  tender.add(tTrim);
  const coal = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.135), locoDarkMat);
  coal.position.y = 0.118;
  tender.add(coal);
  allWheels.push(...addWheels(tender, [-0.045, 0.045], 0.025));
  root.add(tender);

  // ---- 3. PASSENGER COACH (warm glowing windows!) ----
  const coach = new THREE.Group();
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.118, 0.26), coachGreenMat);
  cBody.position.y = 0.092;
  cBody.castShadow = true;
  coach.add(cBody);

  const cTrim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.264), brassMat);
  cTrim.position.y = 0.046;
  coach.add(cTrim);

  const cRoof = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.024, 0.278), locoDarkMat);
  cRoof.position.y = 0.158;
  coach.add(cRoof);

  const cSnow = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.018, 0.268), snowRoofMat);
  cSnow.position.y = 0.175;
  coach.add(cSnow);

  for (const side of [-1, 1]) {
    for (const wz of [-0.085, -0.028, 0.028, 0.085]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.044), warmWinMat);
      w.position.set(side * 0.059, 0.105, wz);
      w.rotation.y = side * Math.PI / 2;
      coach.add(w);
    }
  }
  allWheels.push(...addWheels(coach, [-0.082, 0.082], 0.025));
  root.add(coach);

  // ---- 4. CRIMSON CABOOSE (with glowing ruby tail lantern!) ----
  const caboose = new THREE.Group();
  const cbBody = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.106, 0.20), locoRedMat);
  cbBody.position.y = 0.088;
  cbBody.castShadow = true;
  caboose.add(cbBody);

  const cbCupola = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.046, 0.072), locoRedMat);
  cbCupola.position.y = 0.165;
  caboose.add(cbCupola);

  const cbRoof = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.02, 0.22), locoDarkMat);
  cbRoof.position.y = 0.146;
  caboose.add(cbRoof);

  const cbSnow = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.015, 0.21), snowRoofMat);
  cbSnow.position.y = 0.161;
  caboose.add(cbSnow);

  for (const side of [-1, 1]) {
    for (const wz of [-0.045, 0.045]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.038), warmWinMat);
      w.position.set(side * 0.057, 0.098, wz);
      w.rotation.y = side * Math.PI / 2;
      caboose.add(w);
    }
  }

  const tailLamp = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), rubyLightMat);
  tailLamp.position.set(0, 0.095, -0.108);
  caboose.add(tailLamp);

  allWheels.push(...addWheels(caboose, [-0.06, 0.06], 0.024));
  root.add(caboose);

  // World-space steam trail puffs ejected from the moving smokestack!
  const steamGroup = new THREE.Group();
  const steamPuffs = [];
  const puffCount = 18;
  for (let i = 0; i < puffCount; i++) {
    const mat = new THREE.SpriteMaterial({
      map: textures.smoke,
      color: 0xf4f8ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    steamGroup.add(sp);
    steamPuffs.push({ sprite: sp, mat, age: 99, maxAge: 1.65, vx: 0, vy: 0, vz: 0 });
  }
  let spawnTimer = 0;
  let nextPuff = 0;
  let trainAngle = Math.PI * 0.42; // starts near front-left sweeping toward front center!

  const update = (dt, elapsed, storm) => {
    const speed = 0.24 + storm * 0.14;
    trainAngle += dt * speed;

    placeOnTrack(loco, trainAngle);
    placeOnTrack(tender, trainAngle - 0.155);
    placeOnTrack(coach, trainAngle - 0.305);
    placeOnTrack(caboose, trainAngle - 0.465);

    // Subtle wheel spin
    for (const w of allWheels) {
      w.rotation.x += dt * (4.8 + storm * 2.5);
    }

    // Spawn delicate trailing steam puffs along locomotive path
    spawnTimer += dt;
    if (spawnTimer > 0.095) {
      spawnTimer = 0;
      const p = steamPuffs[nextPuff];
      nextPuff = (nextPuff + 1) % puffCount;
      const origin = new THREE.Vector3();
      steamOrigin.getWorldPosition(origin);
      p.sprite.position.copy(origin);
      p.age = 0;
      p.vx = (Math.random() - 0.5) * 0.04;
      p.vy = 0.16 + Math.random() * 0.05;
      p.vz = (Math.random() - 0.5) * 0.04;
    }

    for (const p of steamPuffs) {
      if (p.age >= p.maxAge) {
        p.mat.opacity = 0;
        continue;
      }
      p.age += dt;
      const t = p.age / p.maxAge;
      p.sprite.position.x += (p.vx + storm * Math.sin(elapsed * 5 + t * 8) * 0.12) * dt;
      p.sprite.position.y += p.vy * dt * (1.0 - t * 0.35);
      p.sprite.position.z += (p.vz + storm * Math.cos(elapsed * 5 + t * 8) * 0.12) * dt;
      const sc = 0.055 + t * 0.22;
      p.sprite.scale.set(sc, sc * 0.9, 1);
      p.mat.opacity = Math.sin(Math.pow(t, 0.55) * Math.PI) * 0.42;
    }

    headLight.intensity = 1.35 + Math.sin(elapsed * 6.0) * 0.08 + storm * 0.25;
  };

  return { group: root, steamGroup, update };
}
