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
  createSnowSparkles,
  createSnowSystem,
  createSwirlMistSystem,
  createGoldenBokeh,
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

const canvas = document.getElementById('scene');
const stormBtn = document.getElementById('storm-btn');
const hudHint = document.getElementById('hud-hint');

// Renderer setup with ACES Filmic Tone Mapping & soft shadows
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Scene & procedural HDR-like studio environment
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040916);
const envMap = createStudioEnvMap(renderer);
scene.environment = envMap;

// Camera — majestic full-globe commercial 3/4 framing with generous breathing room above hint pill
const camera = new THREE.PerspectiveCamera(
  34,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
camera.position.set(0.35, 3.85, 13.8);

// Smooth OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 2.38, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 5.4;
controls.maxDistance = 18.5;
controls.minPolarAngle = 0.24;
controls.maxPolarAngle = Math.PI * 0.505;
controls.update();

// Post-processing: RenderPass -> selective UnrealBloomPass -> OutputPass
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.32, // delicate silky commercial glow
  0.48, // smooth radius
  1.06  // threshold so only bright fairy lights, star, lanterns, windows & sparkles bloom
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

// Build procedural PBR textures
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
  gifts: {
    crimson: createGiftWrapTexture('crimson-stripes'),
    navy: createGiftWrapTexture('navy-dots'),
    emerald: createGiftWrapTexture('emerald-plaid'),
    ivory: createGiftWrapTexture('ivory-stars'),
  },
};

// Background sky dome & floating golden bokeh particles
const bgDome = createBackgroundDome();
scene.add(bgDome);

const bokeh = createGoldenBokeh(215);
scene.add(bokeh.points);

// Studio tabletop surface with subtle shadow catcher
const tabletop = buildTabletop();
scene.add(tabletop);

// Root pivot for the snow globe assembly (allows gentle tactile wobble on click!)
const globeRoot = new THREE.Group();
scene.add(globeRoot);

// Wooden base with inlaid brass trim & 2027 plaque
const woodenBase = buildWoodenBase(textures);
globeRoot.add(woodenBase);

// Snow terrain inside the globe + sparkling crystal glints
const { group: snowTerrain } = buildSnowTerrain(textures);
globeRoot.add(snowTerrain);

const sparkles = createSnowSparkles();
globeRoot.add(sparkles.mesh);

// Interior fairy-tale diorama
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

// Volumetric falling snow & swirling storm mist inside the glass sphere
const snowSystem = createSnowSystem(2400);
snowSystem.points.renderOrder = 6;
globeRoot.add(snowSystem.points);

const swirlMist = createSwirlMistSystem(textures.smoke);
swirlMist.group.renderOrder = 5;
globeRoot.add(swirlMist.group);

// Multi-layered glass dome shell (always rendered cleanly over interior particles!)
const glassDome = buildGlassDome();
globeRoot.add(glassDome.group);

// Cinematic Lighting Rig (rich night-time cozy contrast!)
const hemiLight = new THREE.HemisphereLight(0x7ca8f5, 0x3b2416, 0.34);
scene.add(hemiLight);

// Warm champagne key light (casting crisp soft shadows inside and beneath the globe)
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

// Cool moonlight rim light sculpting silhouette & snow contours
const rimLight = new THREE.DirectionalLight(0x80b8ff, 1.35);
rimLight.position.set(6.5, 5.2, -5.6);
scene.add(rimLight);

// Gentle warm front-low accent illuminating mahogany wood grain & brass "2027" plaque
const baseFill = new THREE.PointLight(0xffcb7f, 1.85, 10.5, 1.45);
baseFill.position.set(0.6, 0.55, 5.2);
scene.add(baseFill);

// Cool subtle backlight accent behind the dome for airy glass separation
const backAccent = new THREE.PointLight(0x4b86e8, 2.2, 12, 1.4);
backAccent.position.set(-1.5, 4.2, -5.5);
scene.add(backAccent);

// Interactive Snowstorm State & Tactile Spring Wobble
let storm = 0;          // smoothed intensity [0..1]
let stormHoldTimer = 0; // peak wind hold seconds
let wobbleAngle = 0;
let wobbleVel = 0;
let wobbleAxis = new THREE.Vector3(0, 0, 1);
let interacted = false;

function triggerSnowstorm(clickDirX = 1) {
  stormHoldTimer = 2.6;
  storm = Math.max(storm, 0.72);
  // Tactile subtle shake impulse like gently swirling a real snow globe
  wobbleVel = (clickDirX >= 0 ? 1 : -1) * 0.58;
  wobbleAxis.set(0.18, 0, 1).normalize();
  stormBtn.classList.add('active');
  if (!interacted) {
    interacted = true;
    hudHint.classList.add('dim');
  }
}

stormBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  triggerSnowstorm(Math.random() > 0.5 ? 1 : -1);
});

// Raycasting: distinguish click on globe from orbit drag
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
    triggerSnowstorm(hit[0].point.x);
  }
});

// Responsive Resize Handling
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
});

// Main Animation Loop
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  elapsed += dt;

  // Snowstorm envelope: brisk ramp up, brief blizzard peak, smooth long calm-down
  if (stormHoldTimer > 0) {
    stormHoldTimer -= dt;
    storm += (1.0 - storm) * Math.min(1, dt * 4.5);
  } else {
    storm *= Math.exp(-dt * 0.42);
    if (storm < 0.003) storm = 0;
  }
  if (storm < 0.08 && stormBtn.classList.contains('active')) {
    stormBtn.classList.remove('active');
  }

  // Tactile globe spring wobble around base center
  const k = 42.0;
  const damping = 5.2;
  const acc = -k * wobbleAngle - damping * wobbleVel;
  wobbleVel += acc * dt;
  wobbleAngle += wobbleVel * dt;
  globeRoot.setRotationFromAxisAngle(wobbleAxis, wobbleAngle);

  // Subtle ambient camera-independent animations
  bgDome.material.uniforms.uTime.value = elapsed;
  bokeh.update(elapsed);
  sparkles.material.uniforms.uTime.value = elapsed;
  glassDome.rimMat.uniforms.uTime.value = elapsed;
  glassDome.rimMat.uniforms.uStorm.value = storm;

  cottage.update(dt, elapsed, storm);
  christmasTree.update(elapsed, storm);
  santa.update(elapsed, storm);
  snowman.update(elapsed, storm);
  details.lampLight.intensity = 1.15 + Math.sin(elapsed * 4.7) * 0.08 + storm * 0.25;

  snowSystem.update(dt, elapsed, storm);
  swirlMist.update(dt, elapsed, storm);

  controls.update();
  composer.render();
}

animate();
