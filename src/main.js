import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import {
  createWoodTextures,
  createBrushedGoldTextures,
  createPlaqueTexture,
  createSnowTextures,
  createStoneWallTextures,
  createPlasterWallTextures,
  createWindowGlowTexture,
  createGiftWrapTexture,
  createScarfTexture,
  createSmokeTexture,
  createStudioEnvMap,
} from './textures.js';
import {
  createBackgroundDome,
  createAuroraCurtains,
  createSnowSparkles,
  createSnowSystem,
  createSwirlMistSystem,
  createGoldenVortexRibbons,
  createGoldenBokeh,
  createStarFlareTexture,
} from './shaders.js';
import {
  buildTabletop,
  buildWoodenBase,
  buildSnowTerrain,
  buildGlassDome,
} from './buildBaseAndGlobe.js';
import {
  buildCottage,
  buildChristmasTree,
  buildSanta,
  buildSnowman,
  buildGifts,
  buildSmallPinesAndDetails,
} from './buildInterior.js';
import { buildTrain } from './buildTrain.js';
import { buildFlyingSleigh } from './buildSleigh.js';
import { createHolidayAudio } from './audio.js';
import { GLOBE_CENTER_Y } from './constants.js';

const canvas = document.getElementById('scene');
const stormBtn = document.getElementById('storm-btn');
const orbitBtn = document.getElementById('orbit-btn');
const audioBtn = document.getElementById('audio-btn');
const audioLabel = document.getElementById('audio-label');
const hudHint = document.getElementById('hud-hint');
const moodButtons = Array.from(document.querySelectorAll('.mood-btn'));

// Mood Presets (smoothly interpolated in real time!)
const MOODS = {
  fairy: {
    top: new THREE.Color(0.0018, 0.0042, 0.0155),
    mid: new THREE.Color(0.0055, 0.0145, 0.044),
    halo: new THREE.Color(0.014, 0.032, 0.088),
    warmHalo: new THREE.Color(0.022, 0.013, 0.005),
    aurora: 0.24,
    keyColor: new THREE.Color(0xffe9c4),
    keyInt: 1.55,
    rimColor: new THREE.Color(0x80b8ff),
    rimInt: 1.38,
    hemiInt: 0.34,
    backColor: new THREE.Color(0x4b86e8),
    exposure: 0.99,
  },
  aurora: {
    top: new THREE.Color(0.0012, 0.007, 0.018),
    mid: new THREE.Color(0.003, 0.028, 0.048),
    halo: new THREE.Color(0.006, 0.068, 0.075),
    warmHalo: new THREE.Color(0.018, 0.008, 0.036),
    aurora: 0.88,
    keyColor: new THREE.Color(0xd2f5ff),
    keyInt: 1.25,
    rimColor: new THREE.Color(0x52ffca),
    rimInt: 1.85,
    hemiInt: 0.42,
    backColor: new THREE.Color(0x28d6a8),
    exposure: 1.02,
  },
  hearth: {
    top: new THREE.Color(0.008, 0.003, 0.006),
    mid: new THREE.Color(0.026, 0.009, 0.012),
    halo: new THREE.Color(0.058, 0.022, 0.008),
    warmHalo: new THREE.Color(0.052, 0.024, 0.005),
    aurora: 0.0,
    keyColor: new THREE.Color(0xffcd85),
    keyInt: 1.72,
    rimColor: new THREE.Color(0xff9b52),
    rimInt: 1.15,
    hemiInt: 0.28,
    backColor: new THREE.Color(0xd96e2c),
    exposure: 1.01,
  },
};

let activeMood = MOODS.fairy;

// Renderer with ACES Filmic Tone Mapping & soft shadows
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.99;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040916);
const envMap = createStudioEnvMap(renderer);
scene.environment = envMap;

// Camera — starts slightly elevated & pulled back for a silky cinematic intro glide!
const camera = new THREE.PerspectiveCamera(
  34,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
const heroCamPos = new THREE.Vector3(0.35, 3.9, 14.5);
camera.position.set(-2.4, 5.2, 16.8);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 2.38, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.85;
controls.minDistance = 4.6;
controls.maxDistance = 18.8;
controls.minPolarAngle = 0.22;
controls.maxPolarAngle = Math.PI * 0.505;
controls.update();

let introProgress = 0;
let introActive = true;
const introStartPos = camera.position.clone();

controls.addEventListener('start', () => {
  introActive = false;
  if (controls.autoRotate) {
    controls.autoRotate = false;
    orbitBtn.classList.remove('active');
  }
});

// Post-processing: selective silky Bloom + OutputPass
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34,
  0.50,
  1.04
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

// Procedural PBR Textures
const textures = {
  wood: createWoodTextures(),
  gold: createBrushedGoldTextures(),
  plaque: createPlaqueTexture(),
  snow: createSnowTextures(),
  stone: createStoneWallTextures(),
  plaster: createPlasterWallTextures(),
  windowGlow: createWindowGlowTexture(),
  scarf: createScarfTexture(),
  smoke: createSmokeTexture(),
  starFlare: createStarFlareTexture(),
  gifts: {
    crimson: createGiftWrapTexture('crimson-stripes'),
    navy: createGiftWrapTexture('navy-dots'),
    emerald: createGiftWrapTexture('emerald-plaid'),
    ivory: createGiftWrapTexture('ivory-stars'),
  },
};

// Backdrop sky dome, Northern Lights Aurora curtains & golden ambient bokeh
const bgDome = createBackgroundDome();
scene.add(bgDome);

const aurora = createAuroraCurtains();
scene.add(aurora.group);

const bokeh = createGoldenBokeh(235);
scene.add(bokeh.points);

// Studio tabletop with animated caustic glass shimmer
const tabletop = buildTabletop();
scene.add(tabletop.group);

// Globe Root Assembly (supports gentle tactile wobble on click!)
const globeRoot = new THREE.Group();
scene.add(globeRoot);

const woodenBase = buildWoodenBase(textures);
globeRoot.add(woodenBase);

const { group: snowTerrain } = buildSnowTerrain(textures);
globeRoot.add(snowTerrain);

const sparkles = createSnowSparkles();
globeRoot.add(sparkles.mesh);

// Interior Fairy-Tale World
const cottage = buildCottage(textures);
globeRoot.add(cottage.group);
globeRoot.add(cottage.smokeGroup);

const christmasTree = buildChristmasTree(textures);
globeRoot.add(christmasTree.group);

const santa = buildSanta(textures);
globeRoot.add(santa.group);

const snowman = buildSnowman(textures);
globeRoot.add(snowman.group);

const gifts = buildGifts(textures);
globeRoot.add(gifts);

const details = buildSmallPinesAndDetails(textures);
globeRoot.add(details.group);

// Miniature Vintage Christmas Steam Train circling the village on gleaming brass rails!
const train = buildTrain(textures);
globeRoot.add(train.group);
globeRoot.add(train.steamGroup);

// Flying Santa Sleigh & Galloping Reindeer (with Rudolph!) orbiting overhead with stardust trail!
const sleigh = buildFlyingSleigh();
globeRoot.add(sleigh.group);
sleigh.trailPoints.renderOrder = 7;
globeRoot.add(sleigh.trailPoints);

// Swirling magic vortex ribbons (visible during snowstorm!)
const vortexRibbons = createGoldenVortexRibbons();
vortexRibbons.group.renderOrder = 5;
globeRoot.add(vortexRibbons.group);

// Volumetric falling snow & blizzard mist clouds inside the glass sphere
const snowSystem = createSnowSystem(2600);
snowSystem.points.renderOrder = 6;
globeRoot.add(snowSystem.points);

const swirlMist = createSwirlMistSystem(textures.smoke);
swirlMist.group.renderOrder = 5;
globeRoot.add(swirlMist.group);

// Multi-layered crystal glass dome with click shockwave ripple & bottom frost rim
const glassDome = buildGlassDome();
globeRoot.add(glassDome.group);

// Cinematic Lighting Rig
const hemiLight = new THREE.HemisphereLight(0x7ca8f5, 0x3b2416, 0.34);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffe9c4, 1.55);
keyLight.position.set(-5.2, 8.2, 6.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1.5;
keyLight.shadow.camera.far = 22;
const sc = 4.2;
keyLight.shadow.camera.left = -sc;
keyLight.shadow.camera.right = sc;
keyLight.shadow.camera.top = sc;
keyLight.shadow.camera.bottom = -sc;
keyLight.shadow.bias = -0.0004;
keyLight.shadow.normalBias = 0.025;
keyLight.shadow.radius = 3.2;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x80b8ff, 1.38);
rimLight.position.set(6.5, 5.2, -5.6);
scene.add(rimLight);

const baseFill = new THREE.PointLight(0xffcb7f, 1.9, 10.5, 1.45);
baseFill.position.set(0.6, 0.55, 5.2);
scene.add(baseFill);

const backAccent = new THREE.PointLight(0x4b86e8, 2.3, 12, 1.4);
backAccent.position.set(-1.5, 4.2, -5.5);
scene.add(backAccent);

// Procedural Web Audio Holiday Music Box
const audio = createHolidayAudio();

// Interactive Snowstorm, Glass Click Ripple & Tactile Spring Wobble
let storm = 0;
let stormHoldTimer = 0;
let rippleAge = 99;
let wobbleAngle = 0;
let wobbleVel = 0;
const wobbleAxis = new THREE.Vector3(0.18, 0, 1).normalize();
let interacted = false;

function triggerSnowstorm(worldHitPoint = null) {
  stormHoldTimer = 2.8;
  storm = Math.max(storm, 0.76);
  const dirX = worldHitPoint ? worldHitPoint.x : Math.random() > 0.5 ? 1 : -1;
  wobbleVel = (dirX >= 0 ? 1 : -1) * 0.62;

  // Trigger refractive glowing shockwave ripple across the glass right where clicked!
  if (worldHitPoint) {
    const dir = new THREE.Vector3(
      worldHitPoint.x,
      worldHitPoint.y - GLOBE_CENTER_Y,
      worldHitPoint.z
    ).normalize();
    glassDome.rimMat.uniforms.uRippleDir.value.copy(dir);
  } else {
    glassDome.rimMat.uniforms.uRippleDir.value.set(0.15, 0.12, 1).normalize();
  }
  rippleAge = 0;

  audio.playStormChime();
  stormBtn.classList.add('active');
  if (!interacted) {
    interacted = true;
    hudHint.classList.add('dim');
  }
}

stormBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  triggerSnowstorm(null);
});

orbitBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  introActive = false;
  controls.autoRotate = !controls.autoRotate;
  orbitBtn.classList.toggle('active', controls.autoRotate);
});

audioBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const on = audio.toggle();
  audioBtn.classList.toggle('active', on);
  audioLabel.textContent = on ? 'Звук вкл' : 'Музыка';
});

moodButtons.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const key = btn.dataset.mood;
    if (!MOODS[key]) return;
    activeMood = MOODS[key];
    moodButtons.forEach((b) => b.classList.toggle('active', b === btn));
  });
});

// Raycasting: click globe vs drag orbit
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };
let pointerMoved = false;

function updatePointer(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
  pointerMoved = false;
});

renderer.domElement.addEventListener('pointermove', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) {
    pointerMoved = true;
  }
  updatePointer(e);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObject(glassDome.hitSphere, false);
  renderer.domElement.classList.toggle('hover-globe', hit.length > 0);
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (pointerMoved || e.button !== 0) return;
  updatePointer(e);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObject(glassDome.hitSphere, false);
  if (hit.length > 0) {
    triggerSnowstorm(hit[0].point);
  }
});

// Responsive Resize
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const pr = Math.min(window.devicePixelRatio, 2);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.resolution.set(w, h);
  sparkles.material.uniforms.uPixelRatio.value = pr;
  snowSystem.points.material.uniforms.uPixelRatio.value = pr;
  bokeh.points.material.uniforms.uPixelRatio.value = pr;
  sleigh.trailMat.uniforms.uPixelRatio.value = pr;
});

// Main Animation Loop
const clock = new THREE.Clock();
let elapsed = 0;
let curAurora = activeMood.aurora;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  // Smooth cinematic intro camera glide (cancels instantaneously on user drag)
  if (introActive) {
    introProgress = Math.min(1, introProgress + dt * 0.48);
    const ease = 1 - Math.pow(1 - introProgress, 3);
    camera.position.lerpVectors(introStartPos, heroCamPos, ease);
    if (introProgress >= 1) introActive = false;
  }

  // Smooth real-time mood blending
  const lerpK = Math.min(1, dt * 2.8);
  bgDome.material.uniforms.uTime.value = elapsed;
  bgDome.material.uniforms.uTopColor.value.lerp(activeMood.top, lerpK);
  bgDome.material.uniforms.uMidColor.value.lerp(activeMood.mid, lerpK);
  bgDome.material.uniforms.uHaloColor.value.lerp(activeMood.halo, lerpK);
  bgDome.material.uniforms.uWarmHalo.value.lerp(activeMood.warmHalo, lerpK);

  curAurora += (activeMood.aurora - curAurora) * lerpK;
  aurora.update(elapsed, curAurora + storm * 0.22);

  keyLight.color.lerp(activeMood.keyColor, lerpK);
  keyLight.intensity += (activeMood.keyInt - keyLight.intensity) * lerpK;
  rimLight.color.lerp(activeMood.rimColor, lerpK);
  rimLight.intensity += (activeMood.rimInt - rimLight.intensity) * lerpK;
  hemiLight.intensity += (activeMood.hemiInt - hemiLight.intensity) * lerpK;
  backAccent.color.lerp(activeMood.backColor, lerpK);
  renderer.toneMappingExposure += (activeMood.exposure - renderer.toneMappingExposure) * lerpK;

  // Snowstorm envelope
  if (stormHoldTimer > 0) {
    stormHoldTimer -= dt;
    storm += (1.0 - storm) * Math.min(1, dt * 4.5);
  } else {
    storm *= Math.exp(-dt * 0.40);
    if (storm < 0.003) storm = 0;
  }
  if (storm < 0.08 && stormBtn.classList.contains('active')) {
    stormBtn.classList.remove('active');
  }

  // Tactile spring wobble on globe click
  const k = 42.0;
  const damping = 5.2;
  wobbleVel += (-k * wobbleAngle - damping * wobbleVel) * dt;
  wobbleAngle += wobbleVel * dt;
  globeRoot.setRotationFromAxisAngle(wobbleAxis, wobbleAngle);

  // Glass click ripple timer
  if (rippleAge < 2.2) rippleAge += dt;
  glassDome.rimMat.uniforms.uTime.value = elapsed;
  glassDome.rimMat.uniforms.uStorm.value = storm;
  glassDome.rimMat.uniforms.uRippleTime.value = rippleAge;

  // Ambient & hero continuous animations
  tabletop.update(elapsed, storm);
  bokeh.update(elapsed);
  sparkles.material.uniforms.uTime.value = elapsed;

  cottage.update(dt, elapsed, storm);
  christmasTree.update(elapsed, storm);
  santa.update(elapsed, storm);
  snowman.update(elapsed, storm);
  details.lampLight.intensity = 1.15 + Math.sin(elapsed * 4.7) * 0.08 + storm * 0.25;

  train.update(dt, elapsed, storm);
  sleigh.update(dt, elapsed, storm);
  vortexRibbons.update(dt, elapsed, storm);
  snowSystem.update(dt, elapsed, storm);
  swirlMist.update(dt, elapsed, storm);

  controls.update();
  composer.render();
}

animate();
