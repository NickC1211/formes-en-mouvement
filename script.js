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
  roughness: 0.38,
  metalness: 0.12
});
const orange = new THREE.MeshStandardMaterial({
  color: 0xee5b35,
  roughness: 0.34,
  metalness: 0.08
});
const dark = new THREE.MeshStandardMaterial({
  color: 0x292824,
  roughness: 0.48,
  metalness: 0.08
});

// Sphères de tailles et de tons variés, réparties en une constellation compacte.
const sphereGeometry = new THREE.SphereGeometry(1, 24, 18);
const spheres = [];
const sphereCount = 56;

for (let index = 0; index < sphereCount; index += 1) {
  const fraction = (index + 0.5) / sphereCount;
  const y = 1 - 2 * fraction;
  const ringRadius = Math.sqrt(1 - y * y);
  const angle = index * Math.PI * (3 - Math.sqrt(5));
  const variation = 0.88 + 0.12 * Math.sin(index * 1.71);
  const home = new THREE.Vector3(
    Math.cos(angle) * ringRadius * 1.45 * variation,
    y * 1.72 * variation,
    Math.sin(angle) * ringRadius * 0.9 * variation
  );
  const size = 0.15 + (0.5 + 0.5 * Math.sin(index * 2.37)) * 0.14;
  const material = index % 9 === 3 ? orange : index % 4 === 0 ? dark : graphite;
  const sphere = new THREE.Mesh(sphereGeometry, material);

  sphere.position.copy(home);
  sphere.scale.setScalar(size);
  sculpture.add(sphere);
  spheres.push({ sphere, home, scatter: home.clone() });
}

// Le pointeur pilote une inclinaison subtile, l'animation reste lente au repos.
const pointer = new THREE.Vector2(0, 0);
const target = new THREE.Vector2(0, 0);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let width = 0;
let height = 0;
let baseY = 0;
let dispersed = false;
let returnAt = 0;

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

// Chaque clic lance un éclatement, suivi automatiquement d'un retour à la forme initiale.
function disperseSpheres() {
  dispersed = true;
  returnAt = performance.now() + 1600;

  for (const item of spheres) {
    const direction = new THREE.Vector3(
      item.home.x,
      item.home.y,
      item.home.z
    ).normalize().add(new THREE.Vector3(
      (Math.random() * 2 - 1) * 0.45,
      (Math.random() * 2 - 1) * 0.45,
      (Math.random() * 2 - 1) * 0.45
    )).normalize();
    item.scatter.copy(item.home).addScaledVector(direction, 2.4 + Math.random() * 2);
  }
}

window.addEventListener("resize", resize, { passive: true });
window.addEventListener("pointermove", movePointer, { passive: true });
window.addEventListener("pointerleave", resetPointer);
document.querySelector(".experience").addEventListener("click", (event) => {
  if (!event.target.closest("a")) disperseSpheres();
});
resize();
status.hidden = true;

const clock = new THREE.Clock();
function animate() {
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  const motion = reducedMotion.matches ? 0 : 1;

  pointer.lerp(target, 0.035);
  sculpture.rotation.y = elapsed * 0.12 * motion + pointer.x * 0.2;
  sculpture.rotation.x = Math.sin(elapsed * 0.22) * 0.045 * motion - pointer.y * 0.12;
  sculpture.position.y = baseY + Math.sin(elapsed * 0.5) * 0.08 * motion;

  if (dispersed && performance.now() >= returnAt) dispersed = false;
  const easing = 1 - Math.exp(-(dispersed ? 4.5 : 2.5) * delta);
  for (const item of spheres) {
    item.sphere.position.lerp(dispersed ? item.scatter : item.home, easing);
  }

  renderer.render(scene, camera);
  window.requestAnimationFrame(animate);
}
animate();
