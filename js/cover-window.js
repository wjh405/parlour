/* ============================================================
   松影平安夜 · 窗景开场（Three.js）
   雪夜，窗外 → 推近 → 屋里亮着灯 → 推门进屋
   1 单位 = 1cm
   ============================================================ */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const app = document.getElementById('app');
const ded = document.getElementById('dedication');
const doorBtn = document.getElementById('doorBtn');
const replayEl = document.getElementById('replay');
const loadingEl = document.getElementById('loading');
const flashEl = document.getElementById('flash');

/* ---------------- 渲染器 / 相机 ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060b12);
scene.fog = new THREE.FogExp2(0x08101a, 0.011);

const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 900);
camera.position.set(0, 8.6, 64);
camera.lookAt(0, 6.4, 0);

/* ---------------- 纹理 ---------------- */
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}

/* 木板墙 */
const plankTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#2a1c14'; g.fillRect(0, 0, w, h);
  const n = 10;
  for (let i = 0; i < n; i++) {
    const y = (i * h) / n;
    const tone = 30 + Math.random() * 18;
    g.fillStyle = `rgb(${tone + 22},${tone + 10},${tone + 2})`;
    g.fillRect(0, y + 2, w, h / n - 4);
    for (let k = 0; k < 40; k++) {
      g.strokeStyle = `rgba(${10 + Math.random() * 20},${6 + Math.random() * 14},${2 + Math.random() * 10},${0.10 + Math.random() * 0.2})`;
      g.lineWidth = 1 + Math.random() * 2;
      const yy = y + Math.random() * (h / n);
      g.beginPath(); g.moveTo(0, yy);
      g.bezierCurveTo(w * 0.3, yy + (Math.random() - 0.5) * 6, w * 0.7, yy + (Math.random() - 0.5) * 6, w, yy);
      g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,.6)';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
  }
});

/* 窗内：暖光 + 圣诞树与家具剪影 */
const interiorTex = canvasTex(512, 512, (g, w, h) => {
  const grad = g.createRadialGradient(w * 0.5, h * 0.62, 10, w * 0.5, h * 0.62, w * 0.95);
  grad.addColorStop(0, '#ffd9a2');
  grad.addColorStop(0.35, '#ffb264');
  grad.addColorStop(0.72, '#b9652c');
  grad.addColorStop(1, '#5a2a12');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);

  // 圣诞树
  g.fillStyle = 'rgba(30,18,10,.86)';
  g.beginPath();
  g.moveTo(w * 0.62, h * 0.18);
  g.lineTo(w * 0.47, h * 0.78);
  g.lineTo(w * 0.77, h * 0.78);
  g.closePath(); g.fill();
  g.fillRect(w * 0.60, h * 0.74, w * 0.04, h * 0.14);
  // 树上的灯
  for (let i = 0; i < 22; i++) {
    const t = Math.random();
    const yy = h * (0.24 + t * 0.5);
    const halfW = w * 0.05 + t * w * 0.12;
    const xx = w * 0.62 + (Math.random() - 0.5) * halfW * 2;
    g.fillStyle = `rgba(255,${200 + Math.random() * 55},${140 + Math.random() * 90},${0.6 + Math.random() * 0.4})`;
    g.beginPath(); g.arc(xx, yy, 1.8 + Math.random() * 2.4, 0, Math.PI * 2); g.fill();
  }
  // 桌与椅剪影
  g.fillStyle = 'rgba(34,20,12,.8)';
  g.fillRect(w * 0.05, h * 0.70, w * 0.30, h * 0.05);
  g.fillRect(w * 0.08, h * 0.75, w * 0.02, h * 0.16);
  g.fillRect(w * 0.29, h * 0.75, w * 0.02, h * 0.16);
  // 猫
  g.beginPath(); g.ellipse(w * 0.20, h * 0.685, w * 0.045, w * 0.022, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(w * 0.235, h * 0.665, w * 0.016, 0, Math.PI * 2); g.fill();

  // 窗光晕
  const glow = g.createRadialGradient(w * 0.5, h * 0.8, 10, w * 0.5, h * 0.8, w * 0.8);
  glow.addColorStop(0, 'rgba(255,200,140,.5)');
  glow.addColorStop(1, 'rgba(255,180,110,0)');
  g.fillStyle = glow; g.fillRect(0, 0, w, h);
});

/* 玻璃霜花 */
const frostTex = canvasTex(512, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * w, y = Math.random() * h;
    const r = 2 + Math.random() * 26;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(230,245,255,${0.03 + Math.random() * 0.07})`);
    grad.addColorStop(1, 'rgba(230,245,255,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = 'rgba(235,248,255,.12)';
  g.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * w, y = Math.random() * h;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 20 + Math.random() * 40, y + (Math.random() - 0.5) * 30);
    g.stroke();
  }
});

/* 雪地 */
const snowGroundTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#dfe9f0'; g.fillRect(0, 0, w, h);
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 16;
    img.data[i] += n * 0.7; img.data[i + 1] += n * 0.8; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
});

/* 光斑 sprite */
const glowTex = canvasTex(128, 128, (g, w, h) => {
  const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  grad.addColorStop(0, 'rgba(255,246,230,1)');
  grad.addColorStop(0.35, 'rgba(255,235,205,.55)');
  grad.addColorStop(1, 'rgba(255,225,190,0)');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
});

/* ---------------- 雪地 ---------------- */
const groundGeo = new THREE.PlaneGeometry(600, 600, 96, 96);
{
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const d = Math.sqrt(x * x + (y - 40) * (y - 40));
    const bump = Math.sin(x * 0.06) * Math.cos(y * 0.05) * 1.6 + Math.sin(x * 0.017 + y * 0.013) * 2.6;
    pos.setZ(i, bump * Math.min(1, d / 60) + (Math.random() - 0.5) * 0.3);
  }
  groundGeo.computeVertexNormals();
}
const ground = new THREE.Mesh(
  groundGeo,
  new THREE.MeshStandardMaterial({ map: snowGroundTex, color: 0xc9d8e4, roughness: 0.92, metalness: 0 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.2;
ground.receiveShadow = true;
scene.add(ground);

/* ---------------- 松树 ---------------- */
function makeTree(x, z, s) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * s, 0.3 * s, 2.2 * s, 6),
    new THREE.MeshStandardMaterial({ color: 0x1a140e, roughness: 0.95 })
  );
  trunk.position.y = 1.1 * s;
  g.add(trunk);

  const darkGreen = new THREE.MeshStandardMaterial({ color: 0x16261c, roughness: 0.95 });
  for (let i = 0; i < 3; i++) {
    const r = (3.2 - i * 0.75) * s;
    const hh = 3.4 * s;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, hh, 8), darkGreen);
    cone.position.y = (2.0 + i * 1.9) * s;
    cone.castShadow = true;
    g.add(cone);
    const snowCap = new THREE.Mesh(
      new THREE.ConeGeometry(r * 0.62, hh * 0.26, 8),
      new THREE.MeshStandardMaterial({ color: 0xd7e3ec, roughness: 0.95 })
    );
    snowCap.position.y = (2.0 + i * 1.9) * s + hh * 0.34;
    g.add(snowCap);
  }
  g.position.set(x, 0, z);
  g.rotation.y = Math.random() * Math.PI;
  scene.add(g);
}
const treeSpots = [
  [-19, 6, 1.15], [-26, -3, 1.5], [-13, -7, 1.0], [17, 4, 1.05],
  [25, -5, 1.4], [12, -10, 0.9], [-33, 10, 1.2], [31, 6, 1.1],
  [-8, -14, 0.85], [9, -16, 0.95],
];
treeSpots.forEach(([x, z, s]) => makeTree(x, z, s * 1.3));

/* ---------------- 小屋外墙（留窗洞） ---------------- */
const wallMat = new THREE.MeshStandardMaterial({ map: plankTex, color: 0xdcc4a8, roughness: 0.94, metalness: 0 });
const wallGroup = new THREE.Group();
scene.add(wallGroup);

const WIN = { cx: 0, cy: 6.6, w: 7.0, h: 7.6 };

function slab(x, y, w, h) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.2), wallMat);
  m.position.set(x, y, 0);
  m.castShadow = true; m.receiveShadow = true;
  wallGroup.add(m);
}
const W = 62, H = 24;
slab(-(W / 2 + WIN.w / 2), H / 2, W - WIN.w, H);            // 左
slab((W / 2 + WIN.w / 2), H / 2, W - WIN.w, H);             // 右
slab(0, (H + WIN.h + WIN.cy - WIN.h / 2) / 2 + 0.0, WIN.w, 1); // 占位（下面重算）
wallGroup.children.pop();                                    // 去掉占位

// 上、下过梁
slab(0, WIN.cy + WIN.h / 2 + (H - WIN.cy - WIN.h / 2) / 2, WIN.w, H - WIN.cy - WIN.h / 2);
slab(0, (WIN.cy - WIN.h / 2) / 2, WIN.w, WIN.cy - WIN.h / 2);

/* 窗框 */
const frameMat = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.8, metalness: 0.05 });
const frameW = 0.55;
const fTop = new THREE.Mesh(new THREE.BoxGeometry(WIN.w + frameW * 2, frameW, 1.9), frameMat);
fTop.position.set(0, WIN.cy + WIN.h / 2, 0.2);
const fBot = fTop.clone(); fBot.position.y = WIN.cy - WIN.h / 2;
const fL = new THREE.Mesh(new THREE.BoxGeometry(frameW, WIN.h, 1.9), frameMat);
fL.position.set(-WIN.w / 2, WIN.cy, 0.2);
const fR = fL.clone(); fR.position.x = WIN.w / 2;
const mull = new THREE.Mesh(new THREE.BoxGeometry(0.34, WIN.h, 1.8), frameMat);
mull.position.set(0, WIN.cy, 0.2);
const mullH = new THREE.Mesh(new THREE.BoxGeometry(WIN.w, 0.34, 1.8), frameMat);
mullH.position.set(0, WIN.cy + 1.4, 0.2);
wallGroup.add(fTop, fBot, fL, fR, mull, mullH);

/* 窗内剪影（暖光） */
const interiorMat = new THREE.MeshBasicMaterial({ map: interiorTex });
const interior = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w, WIN.h), interiorMat);
interior.position.set(0, WIN.cy, -3.4);
interior.scale.setScalar(1.02);
scene.add(interior);

/* 玻璃 */
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xbcd6e6, metalness: 0, roughness: 0.12, transparent: true, opacity: 0.16,
  transmission: 0, side: THREE.DoubleSide,
});
const glass = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w, WIN.h), glassMat);
glass.position.set(0, WIN.cy, 0.85);
scene.add(glass);

const frost = new THREE.Mesh(
  new THREE.PlaneGeometry(WIN.w, WIN.h),
  new THREE.MeshBasicMaterial({ map: frostTex, transparent: true, opacity: 0.85, depthWrite: false })
);
frost.position.set(0, WIN.cy, 0.9);
scene.add(frost);

/* 窗光（点光 + 溢出到雪地） */
const winLight = new THREE.PointLight(0xffb264, 120, 70, 1.8);
winLight.position.set(0, WIN.cy, 2.4);
scene.add(winLight);

const spill = new THREE.SpotLight(0xffb264, 120, 55, 0.8, 0.85, 1.6);
spill.position.set(0, WIN.cy, 1.2);
spill.target.position.set(0, 0, 22);
scene.add(spill, spill.target);

/* 门廊补光：让墙面木纹可见 */
const porchLight = new THREE.PointLight(0xffb060, 90, 34, 1.7);
porchLight.position.set(0, 2.6, 10);
scene.add(porchLight);

const wallWash = new THREE.SpotLight(0xffc48a, 180, 60, 1.45, 1, 1.1);
wallWash.position.set(0, 20, 20);
wallWash.target.position.set(0, 12, 0);
scene.add(wallWash, wallWash.target);

/* 屋顶 */
const roofMatW = new THREE.MeshStandardMaterial({ map: plankTex, color: 0x8a7563, roughness: 0.95 });
const roofL = new THREE.Mesh(new THREE.BoxGeometry(40, 0.9, 26), roofMatW);
roofL.position.set(-18.5, 26.2, 0);
roofL.rotation.z = 0.36;
roofL.castShadow = true;
const roofR = roofL.clone();
roofR.position.x = 18.5;
roofR.rotation.z = -0.36;
scene.add(roofL, roofR);

/* 窗台 */
const sill = new THREE.Mesh(new THREE.BoxGeometry(WIN.w + 2.4, 0.6, 2.4), new THREE.MeshStandardMaterial({ color: 0x6d5842, roughness: 0.9 }));
sill.position.set(0, WIN.cy - WIN.h / 2 - 0.3, 1.1);
sill.castShadow = true;
wallGroup.add(sill);

/* ---------------- 月光 / 天空 ---------------- */
const moonLight = new THREE.DirectionalLight(0x9fc4e8, 1.5);
moonLight.position.set(-40, 46, 30);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.left = -70;
moonLight.shadow.camera.right = 70;
moonLight.shadow.camera.top = 70;
moonLight.shadow.camera.bottom = -70;
scene.add(moonLight);

const ambient = new THREE.AmbientLight(0x2c4258, 0.72);
scene.add(ambient);

const hemi = new THREE.HemisphereLight(0x2e4a66, 0x8899a8, 0.55);
scene.add(hemi);

/* 星空 */
{
  const N = 700;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 320 + Math.random() * 120;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.random() * Math.PI * 0.42;
    pos[i * 3] = Math.cos(th) * Math.sin(ph) * r * 1.6;
    pos[i * 3 + 1] = Math.cos(ph) * r * 0.72 + 30;
    pos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({
    size: 1.8, map: glowTex, transparent: true, opacity: 0.75, depthWrite: false,
    blending: THREE.AdditiveBlending, color: 0xdfeaff, sizeAttenuation: true,
  }));
  scene.add(stars);
}

/* ---------------- 雪 ---------------- */
const SNOW_N = 2600;
const snowPos = new Float32Array(SNOW_N * 3);
const snowSpd = new Float32Array(SNOW_N);
const snowPh = new Float32Array(SNOW_N);
for (let i = 0; i < SNOW_N; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 140;
  snowPos[i * 3 + 1] = Math.random() * 54;
  snowPos[i * 3 + 2] = Math.random() * 120 - 20;
  snowSpd[i] = 2.4 + Math.random() * 4.2;
  snowPh[i] = Math.random() * Math.PI * 2;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snowMat = new THREE.PointsMaterial({
  size: 0.55, map: glowTex, transparent: true, opacity: 0.9, depthWrite: false,
  color: 0xeaf4ff, sizeAttenuation: true,
});
const snowPts = new THREE.Points(snowGeo, snowMat);
scene.add(snowPts);

/* ---------------- 后期 ---------------- */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.26, 0.6, 0.86);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------------- 时间轴 ---------------- */
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

let startTime = 0;
let running = false;
let entering = false;

function tick(now) {
  if (!running) return;
  const t = (now - startTime) / 1000;

  // 推近
  const p = ease(clamp01((t - 0.8) / 5.0));
  const z = 64 - 42 * p;
  const y = 8.6 - 1.1 * p;
  if (!entering) {
    camera.position.set(0, y, z);
    camera.lookAt(0, 5.6 - 0.1 * p, 0);
  }

  // 窗光呼吸
  const breath = 1 + Math.sin(now * 0.0016) * 0.06;
  winLight.intensity = (85 + 55 * p) * breath;
  spill.intensity = (70 + 80 * p) * breath;
  interiorMat.color.setScalar(0.72 + 0.18 * p);

  // 霜花随接近而变淡
  frost.material.opacity = 0.85 - 0.55 * p;
  glassMat.opacity = 0.16 - 0.1 * p;

  // 雪
  {
    const arr = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW_N; i++) {
      arr[i * 3 + 1] -= snowSpd[i] * 0.016;
      arr[i * 3] += Math.sin(now * 0.0006 + snowPh[i]) * 0.05;
      if (arr[i * 3 + 1] < -1) {
        arr[i * 3 + 1] = 52 + Math.random() * 6;
        arr[i * 3] = (Math.random() - 0.5) * 140;
        arr[i * 3 + 2] = Math.random() * 120 - 20;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  if (t > 6.2 && !ded.classList.contains('on')) ded.classList.add('on');

  composer.render();
  requestAnimationFrame(tick);
}

function play() {
  entering = false;
  startTime = performance.now();
  running = true;
  ded.classList.remove('on');
  flashEl.classList.remove('on');
  camera.position.set(0, 8.6, 64);
  camera.lookAt(0, 5.6, 0);
  requestAnimationFrame(tick);
}

/* ---------------- 进门 ---------------- */
function enterHouse() {
  if (entering) return;
  entering = true;
  const t0 = performance.now();
  const z0 = camera.position.z;
  const zoomIn = (now) => {
    const k = Math.min(1, (now - t0) / 900);
    const e = easeOut(k);
    camera.position.z = z0 - (z0 + 6) * e;
    camera.position.y = camera.position.y + (6.6 - camera.position.y) * 0.08;
    camera.lookAt(0, 6.5, -8);
    flashEl.style.opacity = (e * 1.0).toFixed(3);
    composer.render();
    if (k < 1) requestAnimationFrame(zoomIn);
    else setTimeout(() => { window.location.href = 'parlour-entry.html'; }, 320);
  };
  requestAnimationFrame(zoomIn);
}

doorBtn.addEventListener('click', enterHouse);
addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); enterHouse(); }
});
replayEl.addEventListener('click', (e) => { e.stopPropagation(); play(); });
renderer.domElement.addEventListener('click', () => {
  if (!running || entering) return;
  startTime = performance.now() - 9000;
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

requestAnimationFrame(() => {
  loadingEl.classList.add('off');
  play();
});

window.coverWindow = { play, enter: enterHouse };





