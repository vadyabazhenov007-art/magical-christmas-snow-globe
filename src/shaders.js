import * as THREE from 'three';
import { GLOBE_CENTER_Y, GLOBE_RADIUS, getTerrainHeight } from './constants.js';

/**
 * Deep atmospheric backdrop dome supporting live mood color blending.
 */
export function createBackgroundDome() {
  const geo = new THREE.SphereGeometry(48, 36, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(0.0018, 0.0042, 0.0155) },
      uMidColor: { value: new THREE.Color(0.0055, 0.0145, 0.044) },
      uHaloColor: { value: new THREE.Color(0.014, 0.032, 0.088) },
      uWarmHalo: { value: new THREE.Color(0.022, 0.013, 0.005) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldDir;
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHaloColor;
      uniform vec3 uWarmHalo;

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 lowDark = uTopColor * 0.65;

        vec3 col = mix(lowDark, uMidColor, smoothstep(0.26, 0.54, h));
        col = mix(col, uTopColor, smoothstep(0.54, 0.90, h));

        vec3 centerDir = normalize(vec3(0.0, 0.06, -1.0));
        float halo = max(dot(d, centerDir), 0.0);
        col += uHaloColor * pow(halo, 4.8);
        float pulse = 0.94 + 0.06 * sin(uTime * 0.55);
        col += uWarmHalo * pow(halo, 13.0) * pulse;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Animated 3D Northern Lights (Aurora Borealis) curtains sweeping across the sky dome behind the globe.
 */
export function createAuroraCurtains() {
  const group = new THREE.Group();
  const mats = [];

  const configs = [
    { z: -16.5, y: 5.8, w: 34, h: 9.5, curve: 0.032, phase: 0.0, tint: new THREE.Vector3(0.08, 0.85, 0.62) },
    { z: -19.5, y: 7.4, w: 38, h: 11.0, curve: -0.025, phase: 2.1, tint: new THREE.Vector3(0.22, 0.55, 1.0) },
  ];

  for (const cfg of configs) {
    const geo = new THREE.PlaneGeometry(cfg.w, cfg.h, 72, 18);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const zCurve = -x * x * cfg.curve * 0.45 + Math.sin(x * 0.22 + cfg.phase) * 2.2;
      pos.setZ(i, zCurve);
    }
    geo.computeVertexNormals();

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.34 },
        uPhase: { value: cfg.phase },
        uColorA: { value: new THREE.Color(cfg.tint.x, cfg.tint.y, cfg.tint.z) },
        uColorB: { value: new THREE.Color(0.55, 0.18, 0.92) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uPhase;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(p.x * 0.28 + uTime * 0.35 + uPhase) * 1.15;
          p.y += cos(p.x * 0.18 - uTime * 0.22 + uPhase) * 0.42;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uIntensity;
        uniform float uPhase;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        void main() {
          float rays = 0.5 + 0.5 * sin(vUv.x * 38.0 + sin(uTime * 0.4 + vUv.x * 6.0 + uPhase) * 2.6);
          float shimmer = 0.55 + 0.45 * sin(vUv.x * 13.0 - uTime * 0.55 + uPhase);
          float vert = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
          float horiz = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
          float alpha = vert * horiz * (0.28 + 0.72 * pow(rays, 1.7)) * shimmer * uIntensity;
          vec3 col = mix(uColorA, uColorB, smoothstep(0.32, 0.92, vUv.y));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, cfg.y, cfg.z);
    group.add(mesh);
    mats.push(mat);
  }

  return {
    group,
    update: (elapsed, strength) => {
      for (const m of mats) {
        m.uniforms.uTime.value = elapsed;
        m.uniforms.uIntensity.value = strength;
      }
      group.visible = strength > 0.01;
    },
  };
}

/**
 * Optical Fresnel + thick-glass-wall edge refraction rim shader for the globe.
 * Pairs with MeshPhysicalMaterial reflection shell so snow & smoke inside stay crystal clear.
 */
export function createGlassRimMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uStorm: { value: 0 },
      uRippleTime: { value: 99.0 },
      uRippleDir: { value: new THREE.Vector3(0, 0, 1) },
      uLightKey: { value: new THREE.Vector3(-0.55, 0.65, 0.52).normalize() },
      uLightRim: { value: new THREE.Vector3(0.75, 0.45, -0.45).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vPosW;
      varying vec3 vLocalDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPosW = wp.xyz;
        vLocalDir = normalize(position);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vPosW;
      varying vec3 vLocalDir;
      uniform float uTime;
      uniform float uStorm;
      uniform float uRippleTime;
      uniform vec3 uRippleDir;
      uniform vec3 uLightKey;
      uniform vec3 uLightRim;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vPosW);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        // Crisp Schlick Fresnel glass edge brilliance (clear crystal center!)
        float fresnel = pow(1.0 - ndotv, 4.2);
        float sharpRim = pow(1.0 - ndotv, 11.0);

        // Liquid-filled thick glass wall refraction band hugging the silhouette
        float glassBand = exp(-pow((ndotv - 0.22) / 0.065, 2.0)) * 0.16;

        // Cool icy crystal outer rim with subtle warm brass bounce underneath
        vec3 rimCool = vec3(0.45, 0.72, 1.0);
        vec3 rimWarm = vec3(0.95, 0.72, 0.42);
        float warmFactor = smoothstep(-0.35, -0.88, N.y) * 0.85 +
                           clamp(dot(N, vec3(0.5, -0.4, 0.3)), 0.0, 1.0) * 0.22;
        vec3 col = mix(rimCool, rimWarm, warmFactor) * (fresnel * 0.42 + sharpRim * 0.62);

        // Prismatic optical dispersion whisper right along the grazing edge
        float dispBand = smoothstep(0.04, 0.16, ndotv) * (1.0 - smoothstep(0.16, 0.30, ndotv));
        col += vec3(0.05, 0.11, 0.20) * glassBand;
        col += vec3(0.12, 0.06, 0.015) * dispBand * 0.22 * (0.5 + 0.5 * N.x);

        // Delicate crystalline frost condensation right where glass meets the cold snow bezel
        float bottomAngle = smoothstep(-0.32, -0.58, vLocalDir.y);
        float frostNoise = sin(vLocalDir.x * 28.0 + vLocalDir.z * 22.0) * sin(vLocalDir.x * 47.0 - vLocalDir.z * 39.0);
        float frost = bottomAngle * smoothstep(0.15, 0.75, frostNoise) * 0.18;
        col += vec3(0.75, 0.90, 1.0) * frost;

        // Sleek sculpted curved window reflections kept on outer dome curve
        vec3 R = reflect(-V, N);
        vec3 arcDir1 = normalize(vec3(-0.76, 0.58, 0.30));
        float b1 = max(dot(R, arcDir1), 0.0);
        float softArc1 = pow(b1, 24.0) * 0.42 + pow(b1, 110.0) * 0.58;
        float glint1 = pow(max(dot(R, normalize(vec3(-0.84, 0.32, 0.44))), 0.0), 140.0) * 0.72;
        vec3 arcDir2 = normalize(vec3(0.78, 0.52, 0.34));
        float softArc2 = pow(max(dot(R, arcDir2), 0.0), 32.0) * 0.34;
        float botGlow = pow(max(dot(R, normalize(vec3(0.25, -0.78, 0.57))), 0.0), 18.0) * 0.18;

        col += vec3(1.0, 0.94, 0.84) * (softArc1 + glint1);
        col += vec3(0.62, 0.84, 1.0) * softArc2;
        col += vec3(0.95, 0.70, 0.35) * botGlow;

        // Interactive click shockwave ripple gliding across the curved glass surface!
        float rt = uRippleTime;
        float rippleAlpha = 0.0;
        if (rt >= 0.0 && rt < 2.1) {
          float ang = acos(clamp(dot(vLocalDir, normalize(uRippleDir)), -1.0, 1.0));
          float ring1 = exp(-pow((ang - rt * 1.45) / 0.072, 2.0));
          float ring2 = exp(-pow((ang - (rt - 0.18) * 1.45) / 0.052, 2.0)) * 0.65;
          float fade = pow(1.0 - rt / 2.1, 1.45);
          rippleAlpha = (ring1 + ring2) * fade * 1.0;
          col += mix(vec3(0.55, 0.92, 1.0), vec3(1.0, 0.85, 0.48), ring2) * rippleAlpha * 1.3;
        }

        // Subtle icy magic shimmer during snowstorm click
        float shimmer = 0.08 * sin(N.x * 12.0 + N.y * 8.0 + uTime * 3.5) * uStorm;
        col += vec3(0.42, 0.72, 1.0) * max(0.0, shimmer) * (fresnel + 0.15);

        float alpha = clamp(fresnel * 0.46 + sharpRim * 0.58 + softArc1 * 0.65 + glint1 + softArc2 * 0.5 + botGlow + frost + rippleAlpha, 0.0, 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Swirling golden magic stardust ribbons spiraling inside the dome during a snowstorm!
 */
export function createGoldenVortexRibbons() {
  const group = new THREE.Group();
  const mats = [];

  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const pts = [];
    const steps = 64;
    const baseAngle = (rIdx / 3) * Math.PI * 2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = baseAngle + t * Math.PI * 3.2;
      const y = 1.65 + t * 3.15;
      const dy = y - GLOBE_CENTER_Y;
      const maxH = Math.sqrt(Math.max(0.2, (GLOBE_RADIUS - 0.34) ** 2 - dy * dy));
      const rad = Math.min(maxH, 0.65 + Math.sin(t * Math.PI) * 1.35);
      pts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.014, 6, false);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uStorm: { value: 0 },
        uOffset: { value: rIdx * 0.33 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uStorm;
        uniform float uOffset;
        void main() {
          float dash = sin((vUv.x - uTime * 0.65 + uOffset) * 18.0) * 0.5 + 0.5;
          float env = sin(vUv.x * 3.14159);
          float alpha = pow(dash, 2.2) * env * uStorm * 0.55;
          vec3 col = mix(vec3(0.45, 0.85, 1.0), vec3(1.0, 0.82, 0.42), vUv.x);
          gl_FragColor = vec4(col * 1.5, alpha);
        }
      `,
    });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    mats.push(mat);
  }

  return {
    group,
    update: (dt, elapsed, storm) => {
      group.visible = storm > 0.02;
      if (!group.visible) return;
      group.rotation.y += dt * (1.2 + storm * 2.2);
      for (const m of mats) {
        m.uniforms.uTime.value = elapsed;
        m.uniforms.uStorm.value = storm;
      }
    },
  };
}

/**
 * Generates a delicate 4-point optical golden star flare sprite texture.
 */
export function createStarFlareTexture() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const cx = s / 2;

  const g = ctx.createRadialGradient(cx, cx, 2, cx, cx, cx);
  g.addColorStop(0, 'rgba(255, 248, 210, 1)');
  g.addColorStop(0.18, 'rgba(255, 212, 118, 0.58)');
  g.addColorStop(0.55, 'rgba(255, 180, 68, 0.12)');
  g.addColorStop(1, 'rgba(255, 180, 68, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  // Subtle horizontal & vertical optical cross spikes
  const drawRay = (rot) => {
    ctx.save();
    ctx.translate(cx, cx);
    ctx.rotate(rot);
    const rg = ctx.createLinearGradient(-cx, 0, cx, 0);
    rg.addColorStop(0, 'rgba(255,230,150,0)');
    rg.addColorStop(0.45, 'rgba(255,236,170,0.45)');
    rg.addColorStop(0.5, 'rgba(255,252,225,0.92)');
    rg.addColorStop(0.55, 'rgba(255,236,170,0.45)');
    rg.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(-cx, -2.5, s, 5);
    ctx.restore();
  };
  drawRay(0);
  drawRay(Math.PI / 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Tiny glittering crystal sparkles scattered directly across the snow surface.
 */
export function createSnowSparkles() {
  const count = 420;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  let placed = 0;
  let guard = 0;
  while (placed < count && guard < 4000) {
    guard++;
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * 2.02;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    // Skip right underneath the cottage footprint
    if (Math.hypot(x + 0.62, z + 0.58) < 0.58) continue;

    positions[placed * 3] = x;
    positions[placed * 3 + 1] = getTerrainHeight(x, z) + 0.018;
    positions[placed * 3 + 2] = z;
    phases[placed] = Math.random() * Math.PI * 2;
    sizes[placed] = 0.6 + Math.random() * 1.1;
    placed++;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vTwinkle;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float t = sin(uTime * (2.2 + fract(aPhase) * 2.0) + aPhase * 6.28);
        vTwinkle = pow(max(t, 0.0), 6.0);
        gl_PointSize = aSize * (18.0 * uPixelRatio / max(-mv.z, 1.0)) * (0.4 + 0.85 * vTwinkle);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vTwinkle;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p);
        float star = max(exp(-abs(p.x) * 16.0) * exp(-abs(p.y) * 5.0),
                         exp(-abs(p.y) * 16.0) * exp(-abs(p.x) * 5.0));
        float core = exp(-d * d * 28.0);
        float a = clamp(core + star * 0.85, 0.0, 1.0) * vTwinkle * 0.9;
        if (a < 0.02) discard;
        vec3 col = mix(vec3(0.82, 0.93, 1.0), vec3(1.0, 0.93, 0.72), vTwinkle);
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  return { mesh: new THREE.Points(geo, mat), material: mat };
}

/**
 * Volumetric falling snow system strictly constrained within the glass sphere,
 * featuring an interactive vortex snowstorm triggered by clicking the globe.
 */
export function createSnowSystem(count = 2300) {
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const alphaAttr = new Float32Array(count);

  const maxR = GLOBE_RADIUS - 0.14;

  const respawn = (i, randomHeight = true) => {
    // Pick uniformly inside sphere (slightly biased upward when respawning calmly)
    let x, y, z, dist;
    do {
      const ang = Math.random() * Math.PI * 2;
      const rr = Math.pow(Math.random(), 0.62) * (maxR - 0.06);
      x = Math.cos(ang) * rr;
      z = Math.sin(ang) * rr;
      const maxH = Math.sqrt(Math.max(0.05, maxR * maxR - x * x - z * z));
      const floorY = getTerrainHeight(x, z) + 0.06;
      const ceilY = GLOBE_CENTER_Y + maxH - 0.06;
      if (ceilY <= floorY + 0.1) {
        y = floorY + 0.1;
        dist = maxR + 1;
      } else {
        y = randomHeight
          ? floorY + Math.random() * (ceilY - floorY)
          : ceilY - Math.random() * 0.25;
        dist = Math.hypot(x, y - GLOBE_CENTER_Y, z);
      }
    } while (dist > maxR);

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    velocities[i * 3] = (Math.random() - 0.5) * 0.06;
    velocities[i * 3 + 1] = -(0.22 + Math.random() * 0.34);
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.06;
  };

  for (let i = 0; i < count; i++) {
    respawn(i, true);
    seeds[i] = Math.random() * 100.0;
    // Mix of tiny dust flakes, classic crisp flakes, and a few soft larger bokeh flakes
    const roll = Math.random();
    if (roll > 0.92) sizes[i] = 1.9 + Math.random() * 1.1;
    else if (roll > 0.55) sizes[i] = 0.95 + Math.random() * 0.65;
    else sizes[i] = 0.45 + Math.random() * 0.45;
    alphaAttr[i] = 0.55 + Math.random() * 0.45;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphaAttr, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uStorm: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aSize;
      attribute float aAlpha;
      uniform float uTime;
      uniform float uStorm;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vWarm;
      varying float vSparkle;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(-mv.z, 1.5);
        float stormBoost = 1.0 + uStorm * 0.25;
        gl_PointSize = clamp(aSize * stormBoost * (54.0 * uPixelRatio / dist), 1.5, 22.0);
        vAlpha = aAlpha * (0.78 + uStorm * 0.22);
        // Subtle warm golden tint when near the cottage/tree light zone
        float warmZone = exp(-dot(position.xz - vec2(0.15, -0.35), position.xz - vec2(0.15, -0.35)) * 0.45)
                       * smoothstep(3.6, 1.8, position.y);
        vWarm = clamp(warmZone, 0.0, 1.0);
        vSparkle = 0.5 + 0.5 * sin(uTime * 3.5 + aSeed * 1.7);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying float vWarm;
      varying float vSparkle;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p) * 2.0;
        if (d > 1.0) discard;
        // Soft fluffy volumetric disc with crisp brighter core
        float soft = pow(1.0 - d, 1.85);
        float core = exp(-d * d * 7.5);
        float alpha = (soft * 0.72 + core * 0.42) * vAlpha;
        vec3 coolSnow = vec3(0.92, 0.96, 1.0);
        vec3 warmSnow = vec3(1.0, 0.93, 0.78);
        vec3 col = mix(coolSnow, warmSnow, vWarm * 0.58) * (0.94 + vSparkle * 0.14);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  const update = (dt, elapsed, storm) => {
    mat.uniforms.uTime.value = elapsed;
    mat.uniforms.uStorm.value = storm;

    const pos = geo.attributes.position.array;
    const swirlStrength = storm * storm * 4.4 + storm * 2.2;
    const gravityScale = 1.0 - storm * 0.45;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const seed = seeds[i];
      let x = pos[i3];
      let y = pos[i3 + 1];
      let z = pos[i3 + 2];

      // Ambient serene meandering
      const driftX = Math.sin(elapsed * 0.72 + seed + y * 1.3) * 0.22;
      const driftZ = Math.cos(elapsed * 0.64 + seed * 1.3 + y * 1.1) * 0.22;

      let vx = velocities[i3] + driftX;
      let vy = velocities[i3 + 1] * gravityScale;
      let vz = velocities[i3 + 2] + driftZ;

      if (storm > 0.004) {
        const horizR = Math.max(0.12, Math.hypot(x, z));
        const normR = horizR / maxR;
        const dy = y - GLOBE_CENTER_Y;
        const normY = dy / maxR; // -1 bottom .. +1 top

        // Swirling tangential vortex around Y axis (varies smoothly per particle so no flat shell!)
        const heightBand = 0.7 + 0.55 * Math.sin(seed * 1.3 + normY * 2.4);
        const tangSpeed = swirlStrength * (0.45 + normR * 0.85) * heightBand;
        vx += (-z / horizR) * tangSpeed;
        vz += (x / horizR) * tangSpeed;

        // True 3D toroidal convection cell:
        // Outer particles rise smoothly; upper particles fold inward and cascade down through the center!
        const desiredY = Math.sin(elapsed * (0.85 + (seed % 1.0) * 0.8) + seed * 2.1) * (maxR * 0.72);
        const targetLift = (desiredY - dy) * 0.95;
        const convectionY = (normR - 0.52) * 1.45 - Math.max(0, normY - 0.35) * 3.8;
        const gustY = Math.sin(elapsed * 3.6 + seed * 1.7 + x * 1.8) * 1.25;
        vy += (targetLift + convectionY + gustY) * storm * 1.15;

        // Keep flakes distributed throughout the full 3D sphere (not pinned to glass wall!)
        const desiredR = (0.18 + (Math.sin(seed * 3.7 + elapsed * 0.9) * 0.5 + 0.5) * 0.72) * maxR;
        const radialForce = (desiredR - horizR) * 2.2 * storm;
        vx += (x / horizR) * radialForce;
        vz += (z / horizR) * radialForce;

        // Cross-gust turbulence for natural fluttering snowflakes
        vx += Math.cos(elapsed * 2.9 + seed * 2.3 + y * 1.4) * storm * 0.95;
        vz += Math.sin(elapsed * 2.7 + seed * 1.9 + y * 1.2) * storm * 0.95;
      }

      // Smooth damped velocity integration
      const drag = Math.exp(-dt * (2.6 - storm * 0.8));
      x += vx * dt;
      y += vy * dt;
      z += vz * dt;

      // Subtle lingering turbulence in stored base velocity
      velocities[i3] = velocities[i3] * drag + Math.sin(seed + elapsed * 2.1) * 0.08 * (1 - drag);
      velocities[i3 + 2] = velocities[i3 + 2] * drag + Math.cos(seed + elapsed * 1.9) * 0.08 * (1 - drag);

      // Keep strictly inside the sphere volume without ceiling clumping!
      const dy = y - GLOBE_CENTER_Y;
      const d = Math.hypot(x, dy, z);
      if (d > maxR) {
        if (storm > 0.08) {
          // Gently deflect back inward along a random interior depth instead of sticking to ceiling
          const inv = (maxR * (0.78 + (seed % 0.18))) / d;
          x *= inv;
          y = GLOBE_CENTER_Y + dy * inv;
          z *= inv;
        } else if (dy < -0.5) {
          respawn(i, false);
          continue;
        } else {
          const inv = (maxR - 0.03) / d;
          x *= inv;
          y = GLOBE_CENTER_Y + dy * inv;
          z *= inv;
        }
      }

      // Keep above snow terrain
      const floorY = getTerrainHeight(x, z) + 0.035;
      if (y < floorY) {
        if (storm > 0.08) {
          y = floorY + 0.06 + (seed % 0.35);
          const outAng = Math.atan2(z, x) + 0.8;
          x += Math.cos(outAng) * 0.05;
          z += Math.sin(outAng) * 0.05;
        } else {
          respawn(i, false);
          continue;
        }
      }

      pos[i3] = x;
      pos[i3 + 1] = y;
      pos[i3 + 2] = z;
    }

    geo.attributes.position.needsUpdate = true;
  };

  return { points, update };
}

/**
 * Swirling translucent snow-gust mist clouds visible during the snowstorm.
 */
export function createSwirlMistSystem(smokeTexture) {
  const group = new THREE.Group();
  const puffs = [];
  const count = 26;

  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: smokeTexture,
      color: i % 3 === 0 ? 0xd8ebff : 0xf4f8ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    const angle = (i / count) * Math.PI * 2 * 2;
    const radius = 1.0 + Math.random() * 1.1;
    const height = 1.65 + Math.random() * 2.55;
    const scale = 1.1 + Math.random() * 0.9;
    sprite.scale.set(scale * 1.4, scale * 0.72, 1);
    group.add(sprite);
    puffs.push({ sprite, mat, angle, radius, height, speed: 1.4 + Math.random() * 1.5, scale });
  }

  const update = (dt, elapsed, storm) => {
    group.visible = storm > 0.02;
    if (!group.visible) return;
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      p.angle += dt * p.speed * (0.4 + storm * 1.8);
      const r = p.radius * (0.85 + 0.15 * Math.sin(elapsed * 2 + i));
      const y = p.height + Math.sin(elapsed * 1.8 + i * 0.7) * 0.25;
      // Clamp inside globe sphere
      const dy = y - GLOBE_CENTER_Y;
      const maxH = Math.sqrt(Math.max(0.2, (GLOBE_RADIUS - 0.35) ** 2 - dy * dy));
      const rr = Math.min(r, maxH);
      p.sprite.position.set(Math.cos(p.angle) * rr, y, Math.sin(p.angle) * rr);
      p.mat.opacity = Math.min(0.28, storm * storm * 0.26);
    }
  };

  return { group, update };
}

/**
 * Atmospheric golden bokeh light particles floating outside the snow globe.
 */
export function createGoldenBokeh(count = 160) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const colors = new Float32Array(count * 3);

  const palette = [
    new THREE.Color(0xffdfa0),
    new THREE.Color(0xf6c56a),
    new THREE.Color(0xfff1cf),
    new THREE.Color(0xdba24c),
  ];

  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const radius = 3.8 + Math.random() * 11.5;
    const y = -0.8 + Math.random() * 9.5;
    positions[i * 3] = Math.cos(theta) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(theta) * radius - 2.0;

    // Farther soft bokeh orbs are larger
    sizes[i] = 0.6 + Math.pow(Math.random(), 2.2) * 3.4;
    phases[i] = Math.random() * Math.PI * 2;

    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vBlur;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * 0.25 + aPhase) * 0.35 + mod(uTime * 0.08 + aPhase * 0.6, 1.0) * 0.6;
        p.x += cos(uTime * 0.18 + aPhase * 1.4) * 0.28;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(-mv.z, 2.0);
        gl_PointSize = clamp(aSize * (120.0 * uPixelRatio / dist), 3.0, 58.0);
        vColor = color;
        vTwinkle = 0.55 + 0.45 * sin(uTime * (0.9 + fract(aPhase) * 1.4) + aPhase * 4.0);
        vBlur = clamp((aSize - 0.8) / 2.6, 0.0, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vBlur;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        // Smooth luminous golden bokeh discs + twinkling golden star dust
        float dust = exp(-d * d * 4.5);
        float bokehDisc = smoothstep(1.0, 0.55, d) * (0.48 + 0.52 * exp(-pow((d - 0.66) / 0.24, 2.0)));
        float shape = mix(dust, bokehDisc * 0.36, vBlur);
        float alpha = shape * vTwinkle * mix(0.95, 0.52, vBlur);
        vec3 goldBoost = mix(vec3(1.25, 1.02, 0.62), vec3(1.0, 0.76, 0.35), vBlur);
        gl_FragColor = vec4(vColor * goldBoost, alpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  return { points, update: (elapsed) => { mat.uniforms.uTime.value = elapsed; } };
}
