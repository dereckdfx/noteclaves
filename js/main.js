/* NO TE CLAVES — scroll 3D continuo.
   La cámara avanza por un carril de alberca abstracto conforme bajas.
   Modelos de Hunyuan: deja los GLB en assets/models/ y aparecen solos.
   nadador.glb · boya.glb · medalla.glb · goggles.glb */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const canvas = document.getElementById('escena');
const esMovil = matchMedia('(max-width: 760px)').matches || 'ontouchstart' in window;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !esMovil, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, esMovil ? 1.5 : 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04121f);
scene.fog = new THREE.FogExp2(0x04121f, 0.028);

const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 220);

const luzAmbiente = new THREE.AmbientLight(0x9fd8f2, 0.55);
scene.add(luzAmbiente);
const luzSol = new THREE.DirectionalLight(0xffffff, 2.2);
luzSol.position.set(6, 12, 4);
scene.add(luzSol);
const luzOro = new THREE.PointLight(0xf2b63c, 60, 60);
scene.add(luzOro);
const luzAzul = new THREE.PointLight(0x19b8e6, 50, 60);
scene.add(luzAzul);

/* ---------- El carril: dos cuerdas de boyas que se pierden en la niebla ---------- */
const LARGO = 190;
const grupo = new THREE.Group();
scene.add(grupo);

const geoBoya = new THREE.SphereGeometry(0.32, esMovil ? 10 : 20, esMovil ? 8 : 16);
const matOro = new THREE.MeshStandardMaterial({ color: 0xf2b63c, roughness: 0.35, metalness: 0.25 });
const matAzul = new THREE.MeshStandardMaterial({ color: 0x19b8e6, roughness: 0.35, metalness: 0.1 });
const matBlanco = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, roughness: 0.5 });

for (const lado of [-3.4, 3.4]) {
  for (let z = 8; z > -LARGO; z -= 2.1) {
    const i = Math.round((8 - z) / 2.1);
    const boya = new THREE.Mesh(geoBoya, i % 5 === 0 ? matOro : (i % 2 ? matAzul : matBlanco));
    boya.position.set(lado, Math.sin(z * 0.7 + lado) * 0.14, z);
    boya.scale.y = 0.82;
    grupo.add(boya);
  }
  // cuerda
  const cuerda = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, LARGO + 16, 6),
    new THREE.MeshBasicMaterial({ color: 0x0b6fa8 })
  );
  cuerda.rotation.x = Math.PI / 2;
  cuerda.position.set(lado, 0, 8 - (LARGO + 16) / 2);
  grupo.add(cuerda);
}

/* Fondo del carril: línea negra de alberca */
const fondo = new THREE.Mesh(
  new THREE.PlaneGeometry(0.7, LARGO + 30),
  new THREE.MeshBasicMaterial({ color: 0x0a3550 })
);
fondo.rotation.x = -Math.PI / 2;
fondo.position.set(0, -2.6, -LARGO / 2);
grupo.add(fondo);
for (let z = 0; z > -LARGO; z -= 12) {
  const marca = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.35),
    new THREE.MeshBasicMaterial({ color: 0xf2b63c })
  );
  marca.rotation.x = -Math.PI / 2;
  marca.position.set(0, -2.58, z);
  grupo.add(marca);
}

/* ---------- Anillos: puertas doradas y azules que la cámara atraviesa ---------- */
const anillos = [];
const geoAnillo = new THREE.TorusGeometry(4.6, 0.09, esMovil ? 8 : 14, esMovil ? 48 : 90);
for (let i = 0; i < 16; i++) {
  const anillo = new THREE.Mesh(geoAnillo, i % 3 === 0 ? matOro : matAzul);
  anillo.position.set(0, 0.4, -6 - i * 12);
  grupo.add(anillo);
  anillos.push(anillo);
}

/* ---------- Burbujas ---------- */
const N_BURBUJAS = esMovil ? 320 : 900;
const posBurbujas = new Float32Array(N_BURBUJAS * 3);
for (let i = 0; i < N_BURBUJAS; i++) {
  posBurbujas[i * 3] = (Math.random() - 0.5) * 22;
  posBurbujas[i * 3 + 1] = Math.random() * 9 - 2.5;
  posBurbujas[i * 3 + 2] = 10 - Math.random() * (LARGO + 20);
}
const geoBurbujas = new THREE.BufferGeometry();
geoBurbujas.setAttribute('position', new THREE.BufferAttribute(posBurbujas, 3));
const burbujas = new THREE.Points(geoBurbujas, new THREE.PointsMaterial({
  color: 0xbfeaff, size: 0.09, transparent: true, opacity: 0.75, depthWrite: false
}));
grupo.add(burbujas);

/* ---------- Rayos de luz desde la superficie ---------- */
const matRayo = new THREE.MeshBasicMaterial({
  color: 0x19b8e6, transparent: true, opacity: 0.05,
  blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
});
for (let i = 0; i < (esMovil ? 8 : 22); i++) {
  const rayo = new THREE.Mesh(new THREE.PlaneGeometry(1.4 + Math.random() * 2.4, 16), matRayo);
  rayo.position.set((Math.random() - 0.5) * 16, 4, -Math.random() * LARGO);
  rayo.rotation.z = 0.32;
  grupo.add(rayo);
}

/* ---------- Modelos GLB de Hunyuan (si existen) ----------
   Cada uno flota junto al carril en su capítulo. Si el archivo no
   está todavía, el sitio funciona igual con la escena abstracta. */
const loader = new GLTFLoader();
const flotantes = [];
const MODELOS = [
  { archivo: 'assets/models/nadador.glb', pos: [5.6, 0.6, -14], escala: 1, giro: -0.5 },
  { archivo: 'assets/models/goggles.glb', pos: [-5.8, 1.2, -52], escala: 1, giro: 0.6 },
  { archivo: 'assets/models/boya.glb', pos: [5.8, 0.2, -92], escala: 1, giro: 0.3 },
  { archivo: 'assets/models/medalla.glb', pos: [-5.6, 1.4, -138], escala: 1, giro: -0.4 }
];
for (const m of MODELOS) {
  loader.load(m.archivo, (gltf) => {
    const obj = gltf.scene;
    // Normaliza: centra y escala a ~4 unidades de alto, sea cual sea el GLB
    const caja = new THREE.Box3().setFromObject(obj);
    const tam = caja.getSize(new THREE.Vector3());
    const centro = caja.getCenter(new THREE.Vector3());
    const s = 4 / Math.max(tam.x, tam.y, tam.z);
    obj.scale.setScalar(s * m.escala);
    obj.position.set(
      m.pos[0] - centro.x * s,
      m.pos[1] - centro.y * s,
      m.pos[2] - centro.z * s
    );
    obj.rotation.y = m.giro;
    obj.userData.baseY = obj.position.y;
    obj.userData.fase = Math.random() * Math.PI * 2;
    grupo.add(obj);
    flotantes.push(obj);
    console.info('[NTC] Modelo cargado:', m.archivo);
  }, undefined, () => {
    console.info('[NTC] Aún sin modelo (ok):', m.archivo);
  });
}

/* ---------- Scroll → cámara ---------- */
let progreso = 0, progresoSuave = 0;
function medirScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  progreso = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
}
addEventListener('scroll', medirScroll, { passive: true });
medirScroll();

const barra = document.getElementById('progresoBarra');
const metros = document.getElementById('metros');
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;

function redimensionar() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', redimensionar);
redimensionar();

const reloj = new THREE.Clock();
function animar() {
  requestAnimationFrame(animar);
  if (document.hidden) return;
  const t = reloj.getElapsedTime();

  progresoSuave += (progreso - progresoSuave) * (reducido ? 1 : 0.055);
  const z = 10 - progresoSuave * (LARGO - 26);

  // Cámara nadando: avanza, se balancea lado a lado y respira
  camera.position.set(
    Math.sin(progresoSuave * Math.PI * 6) * 1.7,
    1.15 + Math.sin(t * 0.8) * 0.22,
    z
  );
  camera.lookAt(
    Math.sin(progresoSuave * Math.PI * 6 + 0.6) * 1.7,
    0.55,
    z - 14
  );
  camera.rotation.z += Math.sin(t * 0.5) * 0.012;

  luzOro.position.set(5, 3, z - 16);
  luzAzul.position.set(-5, 2, z - 26);

  for (const a of anillos) a.rotation.z = t * 0.12;
  burbujas.position.y = (t * 0.35) % 3;
  for (const f of flotantes) {
    f.position.y = f.userData.baseY + Math.sin(t * 0.9 + f.userData.fase) * 0.28;
    f.rotation.y += 0.0025;
  }

  if (barra) barra.style.height = (progresoSuave * 100).toFixed(1) + '%';
  if (metros) metros.textContent = Math.round(progresoSuave * 400);

  renderer.render(scene, camera);
}
animar();
