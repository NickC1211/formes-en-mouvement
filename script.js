import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";

// Mise en place de la scène et du rendu haute densité, limité pour rester léger.
const canvas = document.querySelector(".scene");
const status = document.querySelector(".scene-status");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#f4f2ec");

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 0, 9.2);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: "low-power"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

// Éclairage doux pour révéler les volumes sans textures ni images.
scene.add(new THREE.HemisphereLight(0xffffff, 0xaaa69a, 2.15));
const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
keyLight.position.set(-3.5, 5, 7);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xffffff, 1.2);
rimLight.position.set(4, -2, 4);
scene.add(rimLight);

const sculpture = new THREE.Group();
scene.add(sculpture);

const graphite = new THREE.MeshStandardMaterial({
  color: 0x171715,
  roughness: 0.32,
  metalness: 0.12
});
const orange = new THREE.MeshStandardMaterial({
  color: 0xee5b35,
  roughness: 0.27,
  metalness: 0.08
});
const dark = new THREE.MeshStandardMaterial({
  color: 0x292824,
  roughness: 0.48,
  metalness: 0.08
});

// Assemblage de primitives géométriques en orbite autour du volume central.
const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.12, 1), graphite);
core.position.set(0.25, 0.05, 0);
sculpture.add(core);

const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.075, 14, 96), orange);
ring.position.set(0.25, 0.05, 0.1);
ring.rotation.set(1.04, 0.18, -0.34);
sculpture.add(ring);

const satellite = new THREE.Mesh(new THREE.SphereGeometry(0.48, 32, 24), dark);
satellite.position.set(-1.35, 1.08, 0.5);
sculpture.add(satellite);

const cube = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), graphite);
cube.position.set(1.32, -0.98, 0.12);
cube.rotation.set(0.22, 0.38, 0.28);
sculpture.add(cube);

const accent = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), orange);
accent.position.set(1.82, 0.83, -0.35);
sculpture.add(accent);

// Le pointeur pilote une inclinaison subtile, l'animation reste lente au repos.
const pointer = new THREE.Vector2(0, 0);
const target = new THREE.Vector2(0, 0);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let width = 0;
let height = 0;
let baseY = 0;

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.position.z = width <= 700 ? 10.4 : 9.2;
  camera.updateProjectionMatrix();

  const narrow = width <= 700;
  baseY = narrow ? 1.3 : 0.05;
  sculpture.position.set(narrow ? 0.2 : 1.35, baseY, 0);
  sculpture.scale.setScalar(narrow ? 0.82 : 1);
}

function movePointer(event) {
  target.x = (event.clientX / width) * 2 - 1;
  target.y = -((event.clientY / height) * 2 - 1);
}

function resetPointer() {
  target.set(0, 0);
}

window.addEventListener("resize", resize, { passive: true });
window.addEventListener("pointermove", movePointer, { passive: true });
window.addEventListener("pointerleave", resetPointer);
resize();
status.hidden = true;

const clock = new THREE.Clock();
function animate() {
  const elapsed = clock.getElapsedTime();
  const motion = reducedMotion.matches ? 0 : 1;

  pointer.lerp(target, 0.035);
  sculpture.rotation.y = elapsed * 0.12 * motion + pointer.x * 0.2;
  sculpture.rotation.x = Math.sin(elapsed * 0.22) * 0.045 * motion - pointer.y * 0.12;
  sculpture.position.y = baseY + Math.sin(elapsed * 0.5) * 0.08 * motion;
  ring.rotation.z = -0.34 + elapsed * 0.08 * motion + pointer.x * 0.08;
  core.rotation.y = elapsed * 0.09 * motion;
  cube.rotation.x = 0.22 + elapsed * 0.1 * motion;

  renderer.render(scene, camera);
  window.requestAnimationFrame(animate);
}
animate();
