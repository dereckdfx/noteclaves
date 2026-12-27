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
scene.background = new THREE.Color(0x3a2140);
scene.fog = new THREE.FogExp2(0x3a2140, 0.012);
const COLOR_CIELO = new THREE.Color(0x3a2140), COLOR_MAR = new THREE.Color(0x04121f);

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


/* ---------- Fuera del mar: cielo de atardecer, sol y superficie ---------- */
const cielo = new THREE.Mesh(
  new THREE.SphereGeometry(180, esMovil ? 16 : 32, esMovil ? 12 : 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, transparent: true,
    uniforms: { uSumergido: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uSumergido;
      void main(){
        float h = clamp(normalize(vP).y * 1.6 + 0.25, 0.0, 1.0);
        vec3 horizonte = vec3(1.0, 0.55, 0.25);
        vec3 medio = vec3(0.85, 0.35, 0.45);
        vec3 alto = vec3(0.16, 0.13, 0.38);
        vec3 col = mix(horizonte, medio, smoothstep(0.0, 0.45, h));
        col = mix(col, alto, smoothstep(0.4, 1.0, h));
        gl_FragColor = vec4(col, 1.0 - uSumergido);
      }`
  })
);
scene.add(cielo);

const sol = new THREE.Mesh(
  new THREE.CircleGeometry(7, esMovil ? 24 : 48),
  new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, fog: false })
);
sol.position.set(-14, 7, -120);
scene.add(sol);
const haloSol = new THREE.Mesh(
  new THREE.CircleGeometry(15, esMovil ? 24 : 48),
  new THREE.MeshBasicMaterial({ color: 0xff8c42, transparent: true, opacity: 0.28, fog: false, depthWrite: false })
);
haloSol.position.copy(sol.position); haloSol.position.z -= 1;
scene.add(haloSol);

/* Superficie del mar: plano con olas, se desvanece al sumergirse */
const SEG_MAR = esMovil ? 36 : 72;
const geoMar = new THREE.PlaneGeometry(160, 190, SEG_MAR, SEG_MAR);
const matMar = new THREE.MeshStandardMaterial({
  color: 0x0e6ea8, roughness: 0.25, metalness: 0.1,
  transparent: true, opacity: 0.88, side: THREE.DoubleSide
});
const mar = new THREE.Mesh(geoMar, matMar);
mar.rotation.x = -Math.PI / 2;
mar.position.set(0, 0, -55);
scene.add(mar);
const posMar = geoMar.attributes.position;

/* Banco de salida donde espera el nadador, fuera del agua */
const banco = new THREE.Mesh(
  new THREE.BoxGeometry(1.6, 1.5, 1.6),
  new THREE.MeshStandardMaterial({ color: 0x123a55, roughness: 0.6 })
);
banco.position.set(4.9, 0.55, 3);
scene.add(banco);
const bancoTop = new THREE.Mesh(
  new THREE.BoxGeometry(1.8, 0.16, 1.8),
  new THREE.MeshStandardMaterial({ color: 0xf2b63c, roughness: 0.4 })
);
bancoTop.position.set(4.9, 1.36, 3);
scene.add(bancoTop);

/* ---------- El carril: dos cuerdas de boyas que se pierden en la niebla ---------- */
const LARGO = 190;
const grupo = new THREE.Group();
scene.add(grupo);

const geoBoya = new THREE.SphereGeometry(0.21, esMovil ? 10 : 20, esMovil ? 8 : 16);
const matOro = new THREE.MeshStandardMaterial({ color: 0xf2b63c, roughness: 0.35, metalness: 0.25 });
const matAzul = new THREE.MeshStandardMaterial({ color: 0x19b8e6, roughness: 0.35, metalness: 0.1 });
const matBlanco = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, roughness: 0.5 });
/* Versiones suaves para el carril: se ven dentro del mar sin tapar texto ni nadador */
const matOroSuave = new THREE.MeshStandardMaterial({ color: 0xf2b63c, roughness: 0.4, transparent: true, opacity: 0.5 });
const matAzulSuave = new THREE.MeshStandardMaterial({ color: 0x19b8e6, roughness: 0.4, transparent: true, opacity: 0.45 });
const matBlancoSuave = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, roughness: 0.5, transparent: true, opacity: 0.4 });

for (const lado of [-5.6, 5.6]) {
  for (let z = 8; z > -LARGO; z -= 2.1) {
    const i = Math.round((8 - z) / 2.1);
    const boya = new THREE.Mesh(geoBoya, i % 5 === 0 ? matOroSuave : (i % 2 ? matAzulSuave : matBlancoSuave));
    boya.position.set(lado, Math.sin(z * 0.7 + lado) * 0.14, z);
    boya.scale.y = 0.82;
    grupo.add(boya);
  }
  // cuerda
  const cuerda = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, LARGO + 16, 6),
    new THREE.MeshBasicMaterial({ color: 0x0b6fa8, transparent: true, opacity: 0.35 })
  );
  cuerda.rotation.x = Math.PI / 2;
  cuerda.position.set(lado, 0, 8 - (LARGO + 16) / 2);
  grupo.add(cuerda);
}

/* Fondo del carril: línea negra de alberca */
const fondo = new THREE.Mesh(
  new THREE.PlaneGeometry(0.7, LARGO + 30),
  new THREE.MeshBasicMaterial({ color: 0x0a3550, transparent: true, opacity: 0.55 })
);
fondo.rotation.x = -Math.PI / 2;
fondo.position.set(0, -2.6, -LARGO / 2);
grupo.add(fondo);
for (let z = 0; z > -LARGO; z -= 12) {
  const marca = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.35),
    new THREE.MeshBasicMaterial({ color: 0xf2b63c, transparent: true, opacity: 0.4 })
  );
  marca.rotation.x = -Math.PI / 2;
  marca.position.set(0, -2.58, z);
  grupo.add(marca);
}

/* ---------- Anillos: puertas doradas y azules que la cámara atraviesa ---------- */
const anillos = [];
const geoAnillo = new THREE.TorusGeometry(4.6, 0.09, esMovil ? 8 : 14, esMovil ? 48 : 90);
for (let i = 0; i < 16; i++) {
  const anillo = new THREE.Mesh(geoAnillo, i % 3 === 0 ? matOroSuave : matAzulSuave);
  anillo.position.set(i % 2 ? -7.2 : 7.2, -1.1, -10 - i * 12);
  anillo.scale.setScalar(0.55);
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


/* ---------- EL NADADOR: espera fuera, se clava y nada con el scroll ---------- */
const nadador = new THREE.Group();      // posición en el mundo
const nadadorCuerpo = new THREE.Group(); // rotación del cuerpo (clavado / nado)
nadador.add(nadadorCuerpo);
nadador.position.set(4.9, 2.42, 3); nadadorCuerpo.rotation.y = Math.PI; // mira hacia -Z, dirección del carril
scene.add(nadador);
let nadadorListo = false;
loader.load('assets/models/nadador.glb', (gltf) => {
  const obj = gltf.scene;
  const caja = new THREE.Box3().setFromObject(obj);
  const tam = caja.getSize(new THREE.Vector3());
  const centro = caja.getCenter(new THREE.Vector3());
  const esc = 1.95 / tam.y; // GLB: alto en Y (1.09), ancho .52, fondo .21
  obj.scale.setScalar(esc);
  obj.position.set(-centro.x * esc, -centro.y * esc, -centro.z * esc);
  nadadorCuerpo.add(obj);
  nadadorListo = true;
  console.info('[NTC] Nadador cargado');
}, undefined, () => console.info('[NTC] Sin nadador.glb (ok)'));

/* Splash: partículas deterministas atadas al scroll + anillos en la superficie */
const ENTRADA = new THREE.Vector3(0.9, 0, -7); // punto donde entra al agua
const N_SPLASH = esMovil ? 130 : 260;
const velSplash = new Float32Array(N_SPLASH * 3);
const posSplash = new Float32Array(N_SPLASH * 3);
for (let i = 0; i < N_SPLASH; i++) {
  const ang = Math.random() * Math.PI * 2, r = Math.random() * 1.5;
  velSplash[i * 3] = Math.cos(ang) * r;
  velSplash[i * 3 + 1] = 2.2 + Math.random() * 3.4;
  velSplash[i * 3 + 2] = Math.sin(ang) * r - 0.8;
}
const geoSplash = new THREE.BufferGeometry();
geoSplash.setAttribute('position', new THREE.BufferAttribute(posSplash, 3));
const matSplash = new THREE.PointsMaterial({
  color: 0xeaf6ff, size: 0.16, transparent: true, opacity: 0, depthWrite: false
});
const splash = new THREE.Points(geoSplash, matSplash);
splash.frustumCulled = false;
scene.add(splash);

const anillosSplash = [];
for (let i = 0; i < 3; i++) {
  const a = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1, esMovil ? 32 : 56),
    new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  a.rotation.x = -Math.PI / 2;
  a.position.set(ENTRADA.x, 0.06 + i * 0.02, ENTRADA.z);
  scene.add(a);
  anillosSplash.push(a);
}

/* Estela de burbujas que sigue al nadador bajo el agua */
const N_ESTELA = esMovil ? 90 : 180;
const posEstela = new Float32Array(N_ESTELA * 3);
const semillaEstela = new Float32Array(N_ESTELA);
for (let i = 0; i < N_ESTELA; i++) semillaEstela[i] = Math.random();
const geoEstela = new THREE.BufferGeometry();
geoEstela.setAttribute('position', new THREE.BufferAttribute(posEstela, 3));
const matEstela = new THREE.PointsMaterial({
  color: 0xbfeaff, size: 0.11, transparent: true, opacity: 0, depthWrite: false
});
const estela = new THREE.Points(geoEstela, matEstela);
estela.frustumCulled = false;
scene.add(estela);


/* ---------- Monstruo marino simpático del final ---------- */
const monstruo = new THREE.Group();
const matMon = new THREE.MeshStandardMaterial({ color: 0x2ec4a6, roughness: 0.55 });
const matPanza = new THREE.MeshStandardMaterial({ color: 0xd8f7e8, roughness: 0.7 });
const cuerpoMon = new THREE.Mesh(new THREE.SphereGeometry(2.4, 28, 22), matMon);
cuerpoMon.scale.set(1.15, 0.95, 1.35); monstruo.add(cuerpoMon);
const panza = new THREE.Mesh(new THREE.SphereGeometry(1.85, 24, 18), matPanza);
panza.position.set(0, -0.75, 0.75); panza.scale.set(0.9, 0.75, 1); monstruo.add(panza);
for (const lado of [-1, 1]) {
  const ojoB = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 16), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  ojoB.position.set(lado * 1.05, 1.25, 2.35); monstruo.add(ojoB);
  const pupila = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), new THREE.MeshBasicMaterial({ color: 0x10222e }));
  pupila.position.set(lado * 1.05, 1.3, 2.82); monstruo.add(pupila);
  const aleta = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.9, 12), matMon);
  aleta.position.set(lado * 2.75, -0.5, 0.2); aleta.rotation.z = lado * 1.25; monstruo.add(aleta);
  const cuerno = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 10), matOro);
  cuerno.position.set(lado * 0.85, 2.35, 0.4); cuerno.rotation.z = -lado * 0.35; monstruo.add(cuerno);
}
const mandibula = new THREE.Group(); mandibula.position.set(0, -0.55, 1.35); monstruo.add(mandibula);
const boca = new THREE.Mesh(new THREE.SphereGeometry(1.35, 24, 16), new THREE.MeshStandardMaterial({ color: 0x7a2440, roughness: 0.8 }));
boca.scale.set(1.15, 0.55, 0.9); boca.position.set(0, 0.25, 1.15); mandibula.add(boca);
for (let i = -3; i <= 3; i++) {
  const diente = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  diente.position.set(i * 0.38, 0.75, 2.15); diente.rotation.x = Math.PI; mandibula.add(diente);
}
monstruo.visible = false;
scene.add(monstruo);

/* ---------- Sonidos WebAudio, sin archivos ---------- */
let audioCtx = null, silenciado = false, ultimoSonido = {};
const btnSonido = document.createElement('button');
btnSonido.textContent = '🔊 Sonido';
btnSonido.setAttribute('aria-label', 'Activar o silenciar sonido');
btnSonido.style.cssText = 'position:fixed;right:1rem;bottom:1rem;z-index:50;background:#04121f;color:#f2b63c;border:1px solid #f2b63c;padding:.55rem .9rem;border-radius:999px;font:600 .85rem system-ui;cursor:pointer';
document.body.appendChild(btnSonido);
function iniciarAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
btnSonido.addEventListener('click', () => { iniciarAudio(); silenciado = !silenciado; btnSonido.textContent = silenciado ? '🔇 Silencio' : '🔊 Sonido'; });
addEventListener('pointerdown', iniciarAudio, { once: true });
function tono(f0, f1, dur, tipo, vol) {
  if (!audioCtx || silenciado) return;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain(), ahora = audioCtx.currentTime;
  o.type = tipo; o.frequency.setValueAtTime(f0, ahora);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), ahora + dur);
  g.gain.setValueAtTime(vol, ahora); g.gain.exponentialRampToValueAtTime(0.001, ahora + dur);
  o.connect(g).connect(audioCtx.destination); o.start(); o.stop(ahora + dur);
}
function ruido(dur, vol, filtro) {
  if (!audioCtx || silenciado) return;
  const n = audioCtx.sampleRate * dur, buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = audioCtx.createBufferSource(); src.buffer = buf;
  const f = audioCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro;
  const g = audioCtx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(audioCtx.destination); src.start();
}
function sonar(nombre, fn) {
  const ahora = performance.now();
  if (ultimoSonido[nombre] && ahora - ultimoSonido[nombre] < 2500) return;
  ultimoSonido[nombre] = ahora; fn();
}
let faseAnterior = 0;

const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mezcla = (a, b, t) => a + (b - a) * t;

/* ---------- Scroll → cámara ---------- */
let progreso = 0, progresoSuave = 0;
function medirScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  progreso = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
}
addEventListener('scroll', medirScroll, { passive: true });
medirScroll();

const barra = document.getElementById('progresoBarra');
const grito = document.getElementById('grito');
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
  const p = progresoSuave;
  const z = 12 - p * (LARGO - 24);

  /* Fases atadas al scroll:
     0.00–0.03 fuera del mar · 0.03–0.13 clavado · 0.13 splash · 0.16+ nadando */
  const clavado = suave(0.03, 0.13, p);
  const sumergido = suave(0.11, 0.19, p);

  // Ambiente: atardecer arriba, azul profundo abajo
  scene.background.copy(COLOR_CIELO).lerp(COLOR_MAR, sumergido);
  scene.fog.color.copy(scene.background);
  scene.fog.density = mezcla(0.012, 0.028, sumergido);
  cielo.material.uniforms.uSumergido.value = sumergido;
  cielo.position.z = z - 40;
  sol.material.opacity = 1 - sumergido;
  haloSol.material.opacity = 0.28 * (1 - sumergido);
  matMar.opacity = mezcla(0.88, 0.14, sumergido);
  banco.visible = bancoTop.visible = p < 0.25;

  // Olas de la superficie
  for (let i = 0; i < posMar.count; i++) {
    const x = posMar.getX(i), y = posMar.getY(i);
    posMar.setZ(i, Math.sin(x * 0.35 + t * 1.3) * 0.14 + Math.cos(y * 0.3 + t * 0.9) * 0.14);
  }
  posMar.needsUpdate = true;

  // Cámara: arranca arriba mirando el mar y el banco, desciende siguiendo
  // al nadador en el clavado y queda a su nivel ya nadando
  const descenso = suave(0.02, 0.18, p);
  const sigue = suave(0.02, 0.07, p) * (1 - suave(0.16, 0.26, p));
  const camY = mezcla(13.5, 1.15, descenso) + Math.sin(t * 0.8) * mezcla(0.05, 0.22, sumergido);
  camera.position.set(
    mezcla(-2.4, Math.sin(p * Math.PI * 6) * 1.7, descenso),
    camY,
    z + mezcla(8, 0, descenso)
  );
  camera.lookAt(
    mezcla(mezcla(1.6, Math.sin(p * Math.PI * 6 + 0.6) * 1.7, sumergido), nadador.position.x, sigue),
    mezcla(mezcla(-0.6, 0.55, sumergido), nadador.position.y, sigue),
    mezcla(z - 16, nadador.position.z, sigue)
  );
  camera.rotation.z += Math.sin(t * 0.5) * 0.012 * sumergido;

  /* Nadador */
  if (nadadorListo) {
    if (p < 0.16) {
      // Arco del clavado: del banco (2.7, 2.9, 3) a la entrada al agua
      const a = clavado;
      nadador.position.set(
        mezcla(4.9, ENTRADA.x, a),
        mezcla(2.42, -0.35, a) + Math.sin(a * Math.PI) * 1.15,
        mezcla(3, ENTRADA.z, a)
      );
      // De pie → cabeza al frente y hacia abajo al entrar
      nadadorCuerpo.rotation.set(Math.sin(a*Math.PI*0.5) * Math.PI * 0.58, Math.PI, 0);
    } else {
      // Nadando junto a la cámara, avanzando por el carril
      const brazada = t * 2.6;
      nadador.position.set(
        2.0 + Math.sin(brazada * 0.5) * 0.25,
        -0.55 + Math.sin(brazada) * 0.16,
        z - 9.5
      );
      nadadorCuerpo.rotation.set(
        Math.PI / 2 + Math.sin(brazada) * 0.07,
        Math.PI,
        Math.sin(brazada) * 0.3 // balanceo de crol
      );
    }
  }


  /* Final: el monstruo se lo come de un bocado caricaturesco */
  const final = suave(0.90, 1.0, p);
  monstruo.visible = p > 0.86;
  if (monstruo.visible) {
    const zFinal = 12 - 0.985 * (LARGO - 24);
    monstruo.position.set(2.0, -0.4 + Math.sin(t * 1.6) * 0.18, zFinal - 13);
    monstruo.rotation.y = Math.sin(t * 0.8) * 0.08;
    mandibula.rotation.x = Math.sin(final * Math.PI) * 0.85; // abre y cierra
    if (final > 0.55 && nadadorListo) {
      const come = suave(0.55, 0.92, final);
      nadador.position.lerp(new THREE.Vector3(2.0, -0.35, zFinal - 10.2), come);
      nadador.scale.setScalar(Math.max(0.001, 1 - come));
      nadadorCuerpo.rotation.z += come * 2.5;
    } else nadador.scale.setScalar(1);
  } else nadador.scale.setScalar(1);

  /* Sonidos por fase, solo si ya hubo toque/click */
  if (audioCtx && !silenciado) {
    if (faseAnterior < 0.05 && p >= 0.05) sonar('grito', () => tono(900, 350, 0.9, 'sawtooth', 0.06));
    if (faseAnterior < 0.125 && p >= 0.125) sonar('splash', () => ruido(0.7, 0.25, 900));
    if (p > 0.2 && p < 0.88 && Math.random() < 0.012) sonar('burbuja', () => tono(500 + Math.random() * 500, 900, 0.18, 'sine', 0.035));
    if (faseAnterior < 0.965 && p >= 0.965) sonar('bocado', () => { ruido(0.25, 0.3, 500); tono(180, 60, 0.35, 'square', 0.08); });
  }
  faseAnterior = p;

  /* Splash al entrar: edad atada al scroll */
  const edadSplash = (p - 0.125) / 0.085;
  if (edadSplash > 0 && edadSplash < 1.6) {
    const e = Math.min(edadSplash, 1);
    for (let i = 0; i < N_SPLASH; i++) {
      posSplash[i * 3] = ENTRADA.x + velSplash[i * 3] * e * 1.6;
      posSplash[i * 3 + 1] = Math.max(0, velSplash[i * 3 + 1] * e * 1.5 - 4.4 * e * e);
      posSplash[i * 3 + 2] = ENTRADA.z + velSplash[i * 3 + 2] * e * 1.6;
    }
    geoSplash.attributes.position.needsUpdate = true;
    matSplash.opacity = 0.95 * (1 - suave(0.55, 1.4, edadSplash));
  } else {
    matSplash.opacity = 0;
  }
  anillosSplash.forEach((a, i) => {
    const e = (p - 0.125 - i * 0.018) / 0.11;
    if (e > 0 && e < 1) {
      const esc = 0.6 + e * 4.2;
      a.scale.set(esc, esc, 1);
      a.material.opacity = 0.75 * (1 - e);
    } else a.material.opacity = 0;
  });

  /* Estela de burbujas tras el nadador */
  matEstela.opacity = 0.8 * suave(0.16, 0.22, p);
  if (matEstela.opacity > 0.01 && nadadorListo) {
    for (let i = 0; i < N_ESTELA; i++) {
      const ciclo = (t * 0.55 + semillaEstela[i]) % 1;
      posEstela[i * 3] = nadador.position.x + Math.sin(semillaEstela[i] * 40 + t * 3) * 0.45;
      posEstela[i * 3 + 1] = nadador.position.y + ciclo * 1.7;
      posEstela[i * 3 + 2] = nadador.position.z + 1.4 + ciclo * 5;
    }
    geoEstela.attributes.position.needsUpdate = true;
  }

  luzOro.position.set(5, 3, z - 16);
  luzAzul.position.set(-5, 2, z - 26);

  for (const a of anillos) a.rotation.z = t * 0.12;
  burbujas.position.y = (t * 0.35) % 3;
  for (const f of flotantes) {
    f.position.y = f.userData.baseY + Math.sin(t * 0.9 + f.userData.fase) * 0.28;
    f.rotation.y += 0.0025;
  }

  if (grito) {
    const g = suave(0.045, 0.09, p) * (1 - suave(0.145, 0.2, p));
    grito.style.opacity = g.toFixed(3);
    grito.style.transform = `rotate(-7deg) translateY(${(0.2 - g * 0.35).toFixed(3)}em) scale(${(0.7 + g * 0.45).toFixed(3)})`;
  }
  if (barra) barra.style.height = (progresoSuave * 100).toFixed(1) + '%';
  if (metros) metros.textContent = Math.round(progresoSuave * 400);

  renderer.render(scene, camera);
}
animar();
