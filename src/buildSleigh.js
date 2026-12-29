import * as THREE from 'three';
import { GLOBE_CENTER_Y } from './constants.js';

/**
 * Miniature flying Santa's sleigh pulled by two galloping reindeer (with Rudolph's
 * glowing ruby nose!) orbiting gracefully inside the upper glass dome and leaving
 * a sparkling golden fairy-dust trail!
 */
export function buildFlyingSleigh() {
  const root = new THREE.Group();

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c864,
    metalness: 0.94,
    roughness: 0.18,
    envMapIntensity: 1.6,
  });
  const crimsonMat = new THREE.MeshPhysicalMaterial({
    color: 0xb61224,
    roughness: 0.32,
    metalness: 0.2,
    clearcoat: 0.8,
  });
  const deerMat = new THREE.MeshStandardMaterial({
    color: 0x7c4c2c,
    roughness: 0.72,
  });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0xd9c2a2,
    roughness: 0.65,
  });
  const furMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2e8,
    roughness: 0.9,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6c4a4, roughness: 0.55 });
  const rudolphMat = new THREE.MeshStandardMaterial({
    color: 0xff3b3b,
    emissive: new THREE.Color(0xff2a2a),
    emissiveIntensity: 3.4,
    toneMapped: false,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c0,
    emissive: new THREE.Color(0xffbe4a),
    emissiveIntensity: 2.8,
    toneMapped: false,
  });

  // Flying convoy oriented with +Z forward
  const convoy = new THREE.Group();
  root.add(convoy);

  // ---- SLEIGH ----
  const sleigh = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.26), crimsonMat);
  body.position.y = 0.065;
  sleigh.add(body);

  // Curved sleigh high backrest
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12, 1, false, 0, Math.PI), crimsonMat);
  back.rotation.z = Math.PI / 2;
  back.position.set(0, 0.11, -0.11);
  sleigh.add(back);

  // Gold side trim rails
  for (const side of [-1, 1]) {
    const runnerPts = [
      new THREE.Vector3(side * 0.082, 0.0, -0.16),
      new THREE.Vector3(side * 0.082, 0.0, 0.14),
      new THREE.Vector3(side * 0.082, 0.04, 0.20),
      new THREE.Vector3(side * 0.082, 0.09, 0.175),
    ];
    const runner = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(runnerPts), 16, 0.008, 6, false),
      goldMat
    );
    sleigh.add(runner);
  }

  // Mini glowing lantern perched on front prow of sleigh
  const prowLamp = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), lanternMat);
  prowLamp.position.set(0, 0.125, 0.135);
  sleigh.add(prowLamp);

  // Miniature driver silhouette (tiny Santa with red hat + fur!)
  const miniCoat = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 10), crimsonMat);
  miniCoat.position.set(0, 0.14, -0.02);
  sleigh.add(miniCoat);
  const miniHead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
  miniHead.position.set(0, 0.215, -0.02);
  sleigh.add(miniHead);
  const miniBeard = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), furMat);
  miniBeard.position.set(0, 0.195, 0.008);
  sleigh.add(miniBeard);
  const miniHat = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.075, 8), crimsonMat);
  miniHat.position.set(0, 0.265, -0.028);
  miniHat.rotation.x = -0.3;
  sleigh.add(miniHat);

  // Mini gift sack behind driver
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8b5d3b, roughness: 0.9 }));
  sack.scale.set(1.1, 1.0, 0.85);
  sack.position.set(0, 0.135, -0.095);
  sleigh.add(sack);

  convoy.add(sleigh);

  // ---- TWO GALLOPING REINDEER ----
  const createReindeer = (isRudolph = false) => {
    const d = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.10, 6, 10), deerMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.y = 0.085;
    d.add(torso);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.075, 8), deerMat);
    neck.position.set(0, 0.128, 0.058);
    neck.rotation.x = 0.55;
    d.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), deerMat);
    head.scale.set(0.85, 0.88, 1.32);
    head.position.set(0, 0.158, 0.086);
    d.add(head);

    if (isRudolph) {
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), rudolphMat);
      nose.position.set(0, 0.158, 0.124);
      d.add(nose);
    }

    // Antlers
    for (const side of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.068, 5), antlerMat);
      ant.position.set(side * 0.022, 0.198, 0.072);
      ant.rotation.z = -side * 0.42;
      ant.rotation.x = -0.35;
      d.add(ant);
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.036, 5), antlerMat);
      fork.position.set(side * 0.036, 0.214, 0.082);
      fork.rotation.z = -side * 0.9;
      d.add(fork);
    }

    // Articulated front & rear legs for lively galloping animation!
    const frontLegs = new THREE.Group();
    frontLegs.position.set(0, 0.072, 0.048);
    const backLegs = new THREE.Group();
    backLegs.position.set(0, 0.072, -0.048);
    for (const side of [-1, 1]) {
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.006, 0.078, 6), deerMat);
      fl.position.set(side * 0.02, -0.035, 0);
      frontLegs.add(fl);
      const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.006, 0.078, 6), deerMat);
      bl.position.set(side * 0.02, -0.035, 0);
      backLegs.add(bl);
    }
    d.add(frontLegs, backLegs);

    return { group: d, frontLegs, backLegs };
  };

  const deerRear = createReindeer(false);
  deerRear.group.position.set(0, 0.02, 0.36);
  convoy.add(deerRear.group);

  const deerLead = createReindeer(true);
  deerLead.group.position.set(0, 0.05, 0.62);
  convoy.add(deerLead.group);

  // Shimmering golden harness reins linking sleigh to reindeer
  for (const side of [-1, 1]) {
    const reinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.055, 0.125, 0.12),
      new THREE.Vector3(side * 0.032, 0.105, 0.36),
      new THREE.Vector3(side * 0.022, 0.165, 0.69),
    ]);
    const rein = new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 20, 0.0038, 5, false), goldMat);
    convoy.add(rein);
  }

  // Sparkling golden magic stardust ribbon trail behind sleigh!
  const trailCount = 190;
  const trailPos = new Float32Array(trailCount * 3);
  const trailAge = new Float32Array(trailCount);
  const trailSize = new Float32Array(trailCount);
  const trailSeed = new Float32Array(trailCount);
  for (let i = 0; i < trailCount; i++) {
    trailAge[i] = 1.0 + Math.random();
    trailSize[i] = 0.6 + Math.random() * 1.4;
    trailSeed[i] = Math.random() * Math.PI * 2;
  }

  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute('aAge', new THREE.BufferAttribute(trailAge, 1));
  trailGeo.setAttribute('aSize', new THREE.BufferAttribute(trailSize, 1));
  const trailMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aAge;
      attribute float aSize;
      uniform float uPixelRatio;
      varying float vLife;
      void main() {
        vLife = clamp(1.0 - aAge, 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * vLife * (38.0 * uPixelRatio / max(-mv.z, 1.5)), 0.0, 16.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vLife;
      void main() {
        if (vLife <= 0.01) discard;
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p) * 2.0;
        if (d > 1.0) discard;
        float spark = exp(-d * d * 5.0);
        vec3 col = mix(vec3(1.0, 0.68, 0.25), vec3(1.0, 0.96, 0.78), vLife);
        gl_FragColor = vec4(col * 1.35, spark * vLife * 0.92);
      }
    `,
  });
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.frustumCulled = false;

  const emitterRef = new THREE.Object3D();
  emitterRef.position.set(0, 0.04, -0.15);
  sleigh.add(emitterRef);

  // Subtle warm flying point light tinting the snowflakes as sleigh glides past
  const sleighGlow = new THREE.PointLight(0xffcf70, 0.95, 2.2, 1.8);
  sleighGlow.position.set(0, 0.08, 0.22);
  convoy.add(sleighGlow);

  let orbitAngle = -0.8;
  let nextIdx = 0;
  let spawnAccum = 0;

  const update = (dt, elapsed, storm) => {
    orbitAngle += dt * (0.42 + storm * 0.28);
    const orbitR = 1.48 - storm * 0.14;
    const y = GLOBE_CENTER_Y + 1.18 + Math.sin(orbitAngle * 2.0) * 0.16;

    const x = Math.cos(orbitAngle) * orbitR;
    const z = Math.sin(orbitAngle) * orbitR;
    convoy.position.set(x, y, z);

    // Orient convoy forward along tangent + graceful banking roll!
    convoy.rotation.y = Math.atan2(-Math.sin(orbitAngle), Math.cos(orbitAngle));
    convoy.rotation.x = -Math.cos(orbitAngle * 2.0) * 0.12;
    convoy.rotation.z = 0.14;

    // Animated galloping stride on both reindeer
    const g = elapsed * (7.5 + storm * 3.0);
    deerRear.frontLegs.rotation.x = Math.sin(g) * 0.72;
    deerRear.backLegs.rotation.x = -Math.sin(g - 0.5) * 0.72;
    deerRear.group.position.y = 0.02 + Math.abs(Math.sin(g)) * 0.022;

    deerLead.frontLegs.rotation.x = Math.sin(g + 0.9) * 0.78;
    deerLead.backLegs.rotation.x = -Math.sin(g + 0.4) * 0.78;
    deerLead.group.position.y = 0.05 + Math.abs(Math.sin(g + 0.9)) * 0.024;

    // Emit golden stardust trail particles behind the sleigh runners
    spawnAccum += dt * (58 + storm * 40);
    const origin = new THREE.Vector3();
    emitterRef.getWorldPosition(origin);

    const posArr = trailGeo.attributes.position.array;
    const ageArr = trailGeo.attributes.aAge.array;

    while (spawnAccum >= 1) {
      spawnAccum -= 1;
      const i = nextIdx;
      nextIdx = (nextIdx + 1) % trailCount;
      posArr[i * 3] = origin.x + (Math.random() - 0.5) * 0.14;
      posArr[i * 3 + 1] = origin.y + (Math.random() - 0.5) * 0.09;
      posArr[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.14;
      ageArr[i] = 0.0;
    }

    for (let i = 0; i < trailCount; i++) {
      if (ageArr[i] < 1.0) {
        ageArr[i] += dt * 0.58;
        posArr[i * 3 + 1] += Math.sin(elapsed * 2.5 + trailSeed[i]) * 0.04 * dt - 0.04 * dt;
      }
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.aAge.needsUpdate = true;

    sleighGlow.intensity = 0.9 + Math.sin(elapsed * 4.5) * 0.12 + storm * 0.35;
  };

  return { group: root, trailPoints, trailMat, update };
}
