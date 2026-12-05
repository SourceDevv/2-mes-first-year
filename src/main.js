import * as THREE from 'three';

const CAPTION = 'Pocha, Abre la cartita ♥';
const canvas = document.getElementById('scene');
const overlay = document.getElementById('overlay');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffd8e8, 16, 28);
scene.background = (() => {
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#ffc2dc'); grad.addColorStop(1, '#fff3e6');
  g.fillStyle = grad; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();

// Fixed orthographic camera: the scene reads as a flat diorama
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
camera.position.set(0, 5.5, 12);
camera.lookAt(0, 2, 0);

scene.add(new THREE.HemisphereLight(0xfff0f6, 0xd9a8c0, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(4, 8, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 });
scene.add(sun);

const mat = (color, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough, flatShading: true });
const part = (geo, material, pos, scale = [1, 1, 1], parent = scene) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.scale.set(...scale);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};

// Meadow: a wide flat ground that fades into the sky through fog
const ground = new THREE.Mesh(new THREE.CircleGeometry(15, 64), mat(0xbfe3a8));
ground.scale.x = 1.8;
ground.rotation.x = -Math.PI / 2;
ground.position.z = -2;
ground.receiveShadow = true;
scene.add(ground);

// Pink trees scattered around Snoopy (seeded: stable layout), keeping his spot clear
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const trunkMat = mat(0x8a5a44);
const pinks = [0xffb7d1, 0xff9fc2, 0xffc9dd].map((c) => mat(c));
const sphere = new THREE.IcosahedronGeometry(1, 1);
const trunkGeo = new THREE.CylinderGeometry(0.12, 0.2, 1.6, 8);
const spots = [];
for (let tries = 0; spots.length < 36 && tries < 600; tries++) {
  const x = (rand() - 0.5) * 18, z = -15 + rand() * 19;
  if (Math.abs(x) < 2.3 && z > -4) continue;
  if (spots.some(([px, pz]) => Math.hypot(px - x, pz - z) < 1.7)) continue;
  spots.push([x, z]);
}
spots.forEach(([x, z], i) => {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(0.8 + rand() * 0.5);
  part(trunkGeo, trunkMat, [0, 0.8, 0], [1, 1, 1], tree);
  [[0, 2.2, 0, 1.1], [0.6, 1.9, 0.2, 0.8], [-0.55, 1.95, -0.2, 0.85], [0.1, 2.8, 0.1, 0.7]].forEach(([px, py, pz, k], j) =>
    part(sphere, pinks[(i + j) % 3], [px, py, pz], [k, k * 0.85, k], tree));
  scene.add(tree);
});

// Clouds: clustered white blobs drifting sideways behind the island
const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffeef5, emissiveIntensity: 0.6, flatShading: true, fog: false });
const clouds = [];
for (let i = 0; i < 18; i++) {
  const c = new THREE.Group();
  const k = 0.7 + rand() * 0.8;
  [[0, 0, 1], [1, -0.15, 0.8], [-1, -0.1, 0.75], [0.5, 0.4, 0.7], [-0.5, 0.35, 0.6]].forEach(([x, y, r]) =>
    part(sphere, cloudMat, [x, y, 0], [r, r * 0.7, r * 0.8], c));
  c.scale.setScalar(k);
  c.position.set((rand() - 0.5) * 28, i < 11 ? 1 + rand() * 2.4 : 6 + rand() * 5, -10 - rand() * 3);
  c.userData.speed = 0.15 + rand() * 0.25;
  clouds.push(c);
  scene.add(c);
}

// Snoopy: a flat 2D sprite drawn with the canvas API
const makeSnoopy = (letterPose) => {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 640;
  const g = c.getContext('2d');
  const hx = letterPose ? [100, 412] : [215, 297];
  g.lineWidth = 7; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#1a1a1a';
  const ell = (x, y, rx, ry, fill, rot = 0) => {
    g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    g.fillStyle = fill; g.fill(); g.stroke();
  };
  ell(150, 585, 62, 28, '#fff'); ell(362, 585, 62, 28, '#fff');           // feet
  ell(256, 420, 125, 165, '#fff');                                         // body
  for (const [x1, x2] of [[150, hx[0]], [362, hx[1]]]) {                       // arms
    g.lineWidth = 46; g.strokeStyle = '#1a1a1a'; g.beginPath(); g.moveTo(x1, 335); g.lineTo(x2, 470); g.stroke();
    g.lineWidth = 34; g.strokeStyle = '#fff'; g.stroke();
  }
  g.lineWidth = 7; g.strokeStyle = '#1a1a1a';
  ell(118, 190, 40, 95, '#1a1a1a', 0.18); ell(394, 190, 40, 95, '#1a1a1a', -0.18); // ears
  ell(256, 160, 135, 115, '#fff');                                         // head
  if (letterPose) { ell(205, 135, 9, 14, '#1a1a1a'); ell(307, 135, 9, 14, '#1a1a1a'); } // eyes
  else for (const x of [205, 307]) { g.beginPath(); g.arc(x, 148, 16, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); } // happy ^^ eyes
  ell(256, 205, 70, 45, '#fff'); ell(256, 185, 28, 20, '#1a1a1a');         // snout + nose
  g.beginPath(); g.arc(256, 215, 30, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); // smile
  ell(256, 290, 85, 16, '#e8456b');                                        // collar
  if (letterPose) {
  g.save(); g.translate(256, 460); g.rotate(-0.05);
  g.fillStyle = '#fff6e8'; g.strokeStyle = '#e8a6bf'; g.lineWidth = 5;
  g.fillRect(-170, -100, 340, 200); g.strokeRect(-170, -100, 340, 200);
  g.beginPath(); g.moveTo(-170, -100); g.lineTo(0, 10); g.lineTo(170, -100); g.stroke();
  g.fillStyle = '#ff6f9f'; g.beginPath(); g.arc(0, 10, 20, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.font = '24px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♥', 0, 12);
  g.fillStyle = '#7a3556'; g.font = 'bold 25px "Segoe Print", "Comic Sans MS", cursive';
  g.fillText(CAPTION, 0, 68, 320);
  g.restore();
  }
  g.strokeStyle = '#1a1a1a'; g.lineWidth = 7;
  ell(hx[0], 470, 24, 24, '#fff'); ell(hx[1], 470, 24, 24, '#fff');             // hands
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const snoopyTex = makeSnoopy(true), offerTex = makeSnoopy(false);
const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const bouquetTex = canvasTex(256, 320, (g) => {
  g.lineCap = g.lineJoin = 'round';
  const heads = [[70, 85, '#ff4f7b'], [186, 85, '#ffd34f'], [128, 60, '#ff8fb8']];
  g.strokeStyle = '#5aa05a'; g.lineWidth = 8;
  for (const [x, y] of heads) { g.beginPath(); g.moveTo(x, y + 30); g.lineTo(128, 250); g.stroke(); }
  g.fillStyle = '#6fbf6f';
  for (const [x, r] of [[88, -0.6], [168, 0.6]]) { g.beginPath(); g.ellipse(x, 190, 14, 50, r, 0, Math.PI * 2); g.fill(); }
  for (const [x, y, c] of heads) {
    g.beginPath(); g.moveTo(x - 30, y - 36); g.lineTo(x - 15, y - 18); g.lineTo(x, y - 40); g.lineTo(x + 15, y - 18); g.lineTo(x + 30, y - 36);
    g.bezierCurveTo(x + 38, y + 10, x + 14, y + 34, x, y + 34); g.bezierCurveTo(x - 14, y + 34, x - 38, y + 10, x - 30, y - 36);
    g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(90,20,50,.45)'; g.lineWidth = 4; g.stroke();
  }
  g.beginPath(); g.moveTo(58, 205); g.lineTo(198, 205); g.lineTo(150, 318); g.lineTo(106, 318); g.closePath();
  g.fillStyle = '#ffb7d1'; g.fill(); g.strokeStyle = '#d9628f'; g.lineWidth = 5; g.stroke();
  g.strokeStyle = '#1a1a1a'; g.lineWidth = 6;
  for (const x of [76, 180]) { g.beginPath(); g.arc(x, 290, 22, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.stroke(); }
});
const heartTex = canvasTex(64, 64, (g) => {
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 56);
  g.bezierCurveTo(-8, 28, 12, 0, 32, 18); g.bezierCurveTo(52, 0, 72, 28, 32, 56); g.fill();
});
const snoopy = new THREE.Sprite(new THREE.SpriteMaterial({ map: snoopyTex, fog: false }));
snoopy.center.set(0.5, 0);
snoopy.scale.set(2.56, 3.2, 1);
snoopy.position.set(0, 0, 0.5);
scene.add(snoopy);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x7a5a6a, transparent: true, opacity: 0.25 }));
shadow.rotation.x = -Math.PI / 2;
shadow.scale.set(1.2, 0.5, 1);
shadow.position.set(0, 0.02, 0.5);
scene.add(shadow);
const bouquet = new THREE.Sprite(new THREE.SpriteMaterial({ map: bouquetTex, fog: false }));
bouquet.center.set(0.5, 0);
bouquet.visible = false;
scene.add(bouquet);

// Falling petals
const N = 160;
const pos = new Float32Array(N * 3);
for (let i = 0; i < N; i++) pos.set([(rand() - 0.5) * 12, rand() * 6, (rand() - 0.5) * 8], i * 3);
const petals = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)),
  new THREE.PointsMaterial({ color: 0xff8fb8, size: 0.09, transparent: true, opacity: 0.85 }));
scene.add(petals);

// Resize: portrait phones show a narrower slice of the island so Snoopy stays big
const resize = () => {
  const w = innerWidth, h = innerHeight, aspect = w / h;
  renderer.setSize(w, h, false);
  const halfH = Math.max(4.2, 5.5 / aspect), halfW = halfH * aspect;
  Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
  camera.updateProjectionMatrix();
};
addEventListener('resize', resize);
resize();

// Click / tap on Snoopy or the letter opens the letter; drags (orbit) are ignored
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const hit = (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObject(snoopy).length > 0;
};
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6 && hit(e)) open();
  down = null;
});
canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') canvas.style.cursor = hit(e) ? 'pointer' : 'default'; });

// Offer animation: Snoopy leans, pulls tulips from behind, hands them over; hearts float up
const ease = (x) => 1 - (1 - x) ** 3;
const back = (x) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2;
const hearts = [];
let anim = null;
const clearHearts = () => hearts.splice(0).forEach((h) => { scene.remove(h); h.material.dispose(); });
const resetSnoopy = () => {
  anim = null;
  clearHearts();
  snoopy.material.map = snoopyTex;
  snoopy.material.rotation = 0;
  snoopy.position.x = 0;
  bouquet.visible = false;
};
const open = () => { resetSnoopy(); overlay.classList.add('open'); };
const close = () => {
  if (!overlay.classList.contains('open')) return;
  overlay.classList.remove('open');
  snoopy.material.map = offerTex;
  bouquet.visible = true;
  anim = { t0: clock.getElapsedTime(), nextHeart: 0 };
};
const spawnHeart = (t) => {
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, fog: false, transparent: true,
    color: new THREE.Color().setHSL(0.93 + rand() * 0.05, 0.9, 0.65) }));
  const k = 0.25 + rand() * 0.2;
  h.scale.set(k, k, 1);
  h.position.set((rand() - 0.5) * 2.8, 0.8 + rand() * 1.8, 1);
  Object.assign(h.userData, { x0: h.position.x, born: t, speed: 0.5 + rand() * 0.5, phase: rand() * 6 });
  hearts.push(h);
  scene.add(h);
};
document.getElementById('close').onclick = close;
overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  let hop = Math.abs(Math.sin(t * 2)) * 0.05;   // gentle hop hints it's clickable
  if (anim) {
    const e = t - anim.t0;
    const lean = e < 0.6 ? ease(e / 0.6) : e < 1.3 ? 1 - ease((e - 0.6) / 0.7) : 0;
    snoopy.material.rotation = -0.25 * lean;
    snoopy.position.x = 0.15 * lean;
    const p = Math.min(Math.max((e - 0.3) / 1.1, 0), 1), q = ease(p), s = 0.2 + 0.8 * back(p);
    if (e > 1.4) hop = Math.abs(Math.sin((e - 1.4) * 6)) * 0.12 * Math.max(0, 1 - (e - 1.4) / 1.2) + hop;
    bouquet.visible = e > 0.3;
    bouquet.position.set(1 * (1 - q), 0.2 + 0.52 * q + hop, p > 0.45 ? 0.7 : 0.3);
    bouquet.scale.set(0.9 * s, 1.125 * s, 1);
    bouquet.material.rotation = -0.5 * (1 - p) + Math.sin(t * 3) * 0.03 * p;
    if (e > 1.3 && e < 6 && t > anim.nextHeart) { spawnHeart(t); anim.nextHeart = t + 0.22; }
  }
  snoopy.position.y = hop;
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i], age = t - h.userData.born;
    if (age > 3.5) { scene.remove(h); h.material.dispose(); hearts.splice(i, 1); continue; }
    h.position.y += h.userData.speed * 0.016;
    h.position.x = h.userData.x0 + Math.sin(age * 2 + h.userData.phase) * 0.2;
    h.material.opacity = Math.min(1, age * 3) * (1 - age / 3.5);
  }
  for (const c of clouds) {
    c.position.x += c.userData.speed * 0.016;
    if (c.position.x > 15) c.position.x = -15;
  }
  const p = petals.geometry.attributes.position;
  for (let i = 0; i < N; i++) {
    let y = p.getY(i) - 0.006;
    if (y < 0) y = 6;
    p.setXYZ(i, p.getX(i) + Math.sin(t + i) * 0.002, y, p.getZ(i));
  }
  p.needsUpdate = true;
  renderer.render(scene, camera);
});
