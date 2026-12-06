/* ============================================================
   松影平安夜 · 开场（Three.js 真 3D / 8s 单镜头）
   单位：1 单位 = 1cm
   ============================================================ */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const app = document.getElementById('app');
const fadeEl = document.getElementById('fade');
const ded = document.getElementById('dedication');
const doorBtn = document.getElementById('doorBtn');
const replayEl = document.getElementById('replay');
const loadingEl = document.getElementById('loading');

/* ---------------- 基础 ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050a08);
scene.fog = new THREE.FogExp2(0x070d0b, 0.0022);

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.5, 600);
const camBase = new THREE.Vector3(2, 15.5, 27);
const camLook = new THREE.Vector3(0, 2.2, 0);
camera.position.copy(camBase);
camera.lookAt(camLook);

/* ---------------- 程序化纹理 ---------------- */
function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  return t;
}

const woodTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#241a15'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    const y = Math.random() * h;
    const l = 20 + Math.random() * 38;
    g.strokeStyle = `rgba(${l + 18},${l + 2},${l - 6},${0.05 + Math.random() * 0.14})`;
    g.lineWidth = 0.6 + Math.random() * 3.4;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= w; x += 24) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 5 + Math.sin(x * 0.021 + i) * 1.6);
    g.stroke();
  }
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(10,6,4,${0.10 + Math.random() * 0.16})`;
    g.lineWidth = 0.8 + Math.random() * 2;
    const y = Math.random() * h;
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (Math.random() - 0.5) * 10); g.stroke();
  }
});

const paperTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#efe4cd'; g.fillRect(0, 0, w, h);
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n * 0.9;
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(150,130,100,${0.02 + Math.random() * 0.05})`;
    g.lineWidth = 0.5;
    const y = Math.random() * h;
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (Math.random() - 0.5) * 4); g.stroke();
  }
});

const clothTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#152119'; g.fillRect(0, 0, w, h);
  const img = g.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const weave = ((x % 3 === 0) ? 5 : 0) + ((y % 3 === 0) ? -5 : 0) + (Math.random() - 0.5) * 9;
    img.data[i] += weave; img.data[i + 1] += weave; img.data[i + 2] += weave;
  }
  g.putImageData(img, 0, 0);
});

const plasterTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#101a16'; g.fillRect(0, 0, w, h);
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 12;
    img.data[i] += n * 0.8; img.data[i + 1] += n; img.data[i + 2] += n * 0.9;
  }
  g.putImageData(img, 0, 0);
});

/* 剪影纹理（松林 / 雪地 / 松枝） */
function silhouetteTex(draw) {
  return canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    draw(g, w, h);
  });
}

const pineTex = silhouetteTex((g, w, h) => {
  g.fillStyle = '#1b2a23';
  for (let i = 0; i < 16; i++) {
    const x = i * 34 + Math.random() * 12;
    const base = h - 12;
    const top = 40 + Math.random() * 46;
    const half = 20 + Math.random() * 12;
    g.beginPath();
    g.moveTo(x, top);
    g.lineTo(x - half, base);
    g.lineTo(x + half, base);
    g.closePath();
    g.fill();
  }
  g.fillRect(0, h - 16, w, 16);
});

const snowTex = silhouetteTex((g, w, h) => {
  g.fillStyle = '#b8b1a0';
  g.beginPath();
  g.moveTo(0, h);
  g.lineTo(0, h - 46);
  for (let x = 0; x <= w; x += 16) {
    g.lineTo(x, h - 46 - Math.sin(x * 0.028) * 16 - Math.sin(x * 0.011) * 10);
  }
  g.lineTo(w, h);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(140,130,110,.55)';
  g.lineWidth = 2;
  g.stroke();
});

const branchTex = silhouetteTex((g, w, h) => {
  g.strokeStyle = '#1d2c1f';
  g.lineCap = 'round';
  g.lineWidth = 7;
  g.beginPath(); g.moveTo(10, h - 8); g.quadraticCurveTo(60, h - 60, 120, 60); g.stroke();
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(w - 10, h - 8); g.quadraticCurveTo(w - 60, h - 60, w - 120, 60); g.stroke();
  g.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const t = i / 16;
    const bx = 10 + (110 * t), by = (h - 8) - (h - 68) * t;
    g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 18, by - 16); g.stroke();
    g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + 16, by - 20); g.stroke();
    const cx = w - 10 - 110 * t;
    g.beginPath(); g.moveTo(cx, by); g.lineTo(cx + 18, by - 16); g.stroke();
    g.beginPath(); g.moveTo(cx, by); g.lineTo(cx - 16, by - 20); g.stroke();
  }
});

/* ---------------- 房间 ---------------- */
const room = new THREE.Group();
room.visible = false;
scene.add(room);

const wallMat = new THREE.MeshStandardMaterial({ map: plasterTex, color: 0xb6c6b8, roughness: 0.96, metalness: 0 });
const wall = new THREE.Mesh(new THREE.PlaneGeometry(320, 200), wallMat);
wall.position.set(6, 66, -78);
wall.receiveShadow = true;
room.add(wall);

/* 书架剪影（左侧） */
const shelfMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x6a5442, roughness: 0.9 });
const bcolors = [0x2a1a16, 0x1d2a24, 0x3a2018, 0x2b1c1a, 0x243028, 0x321d18, 0x1f2a2a];
for (let row = 0; row < 2; row++) {
  for (let i = 0; i < 10; i++) {
    const hgt = 16 + Math.random() * 8;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(2 + Math.random() * 1.6, hgt, 9),
      new THREE.MeshStandardMaterial({ color: bcolors[i % bcolors.length], roughness: 0.85 })
    );
    m.position.set(-92 + i * 3.6, 24 + row * 26 + hgt / 2, -66);
    m.castShadow = true;
    room.add(m);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(44, 1.6, 12), shelfMat);
  board.position.set(-74, 22 + row * 26, -66);
  board.castShadow = true; board.receiveShadow = true;
  room.add(board);
}

/* 拱窗 */
const winGroup = new THREE.Group();
winGroup.position.set(56, 54, -77.5);
room.add(winGroup);

const nightTex = canvasTex(256, 384, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#08131c');
  grad.addColorStop(0.55, '#0d2230');
  grad.addColorStop(1, '#14323a');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  const glow = g.createRadialGradient(w * 0.5, h * 0.86, 4, w * 0.5, h * 0.86, w * 0.7);
  glow.addColorStop(0, 'rgba(150,220,215,.35)');
  glow.addColorStop(1, 'rgba(150,220,215,0)');
  g.fillStyle = glow; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(230,246,250,${0.25 + Math.random() * 0.5})`;
    const r = 0.6 + Math.random() * 1.5;
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, Math.PI * 2); g.fill();
  }
});

const winMat = new THREE.MeshBasicMaterial({ map: nightTex });
const winPlane = new THREE.Mesh(new THREE.PlaneGeometry(30, 44), winMat);
winGroup.add(winPlane);

const frameMat = new THREE.MeshStandardMaterial({ color: 0x0b1210, roughness: 0.8 });
const archTop = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 1.6, 24, 1, false, 0, Math.PI), frameMat);
archTop.rotation.z = Math.PI / 2; archTop.rotation.y = Math.PI / 2;
archTop.position.set(0, 22, 0.6);
winGroup.add(archTop);

for (const [x, y, w2, h2] of [[0, 0, 1.6, 44], [-7.5, 0, 1.2, 44], [7.5, 0, 1.2, 44], [0, -8, 30, 1.2], [0, 8, 30, 1.2]]) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, 1.6), frameMat);
  bar.position.set(x, y, 0.7);
  winGroup.add(bar);
}
const glassGlow = new THREE.PointLight(0x8fd0d8, 80, 150, 1.6);
glassGlow.position.set(56, 46, -68);
scene.add(glassGlow);

/* 壁炉余烬 */
const emberLight = new THREE.PointLight(0xff7420, 110, 95, 1.8);
emberLight.position.set(-46, 14, -52);
scene.add(emberLight);

const emberMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 12),
  new THREE.MeshBasicMaterial({
    color: 0xff8a3a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false,
    map: canvasTex(128, 96, (g, w, h) => {
      const grad = g.createRadialGradient(w / 2, h * 0.8, 2, w / 2, h * 0.8, w * 0.6);
      grad.addColorStop(0, 'rgba(255,170,80,.95)');
      grad.addColorStop(0.5, 'rgba(255,110,40,.35)');
      grad.addColorStop(1, 'rgba(255,90,20,0)');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
    }),
  })
);
emberMesh.position.set(-46, 12, -60);
room.add(emberMesh);

/* ---------------- 桌面 ---------------- */
const tableMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x1a120d, roughness: 0.95, metalness: 0 });
const table = new THREE.Mesh(new THREE.BoxGeometry(180, 6, 100), tableMat);
table.position.set(0, -3, 6);
table.receiveShadow = true;
scene.add(table);

/* ---------------- 书 ---------------- */
const bookRoot = new THREE.Group();
bookRoot.position.set(0, 0, 0);
scene.add(bookRoot);

const paperMat = new THREE.MeshStandardMaterial({ map: paperTex, color: 0xcfc6b0, roughness: 0.97, metalness: 0 });
const paperSideMat = new THREE.MeshStandardMaterial({ color: 0xbfb296, roughness: 0.95 });

function makePageBlock(sign) {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(20.6, 1.5, 17.6);
  const mesh = new THREE.Mesh(geo, [paperSideMat, paperSideMat, paperMat, paperSideMat, paperSideMat, paperSideMat]);
  mesh.position.set(sign * 10.5, -0.75, 0);
  mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}
const pageL = makePageBlock(-1);
const pageR = makePageBlock(1);
bookRoot.add(pageL, pageR);

/* 书脊 */
const spineMat = new THREE.MeshStandardMaterial({ map: clothTex, color: 0x94a89a, roughness: 0.86 });
const spine = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.1, 17.8), spineMat);
spine.position.set(0, -0.8, 0);
spine.castShadow = true;
bookRoot.add(spine);

/* 页面靠书脊的暗部 */
const pageShadeTex = canvasTex(256, 256, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, 'rgba(30,20,10,.92)');
  grad.addColorStop(0.35, 'rgba(30,20,10,.35)');
  grad.addColorStop(1, 'rgba(30,20,10,0)');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
});
const pageShadeMat = new THREE.MeshBasicMaterial({ map: pageShadeTex, transparent: true, depthWrite: false, opacity: 0.9 });
const shadeR = new THREE.Mesh(new THREE.PlaneGeometry(8, 17.6), pageShadeMat);
shadeR.rotation.x = -Math.PI / 2;
shadeR.position.set(4.2, 0.03, 0);
bookRoot.add(shadeR);
const shadeL = new THREE.Mesh(new THREE.PlaneGeometry(8, 17.6), pageShadeMat);
shadeL.rotation.x = -Math.PI / 2;
shadeL.rotation.z = Math.PI;
shadeL.position.set(-4.2, 0.03, 0);
bookRoot.add(shadeL);
/* 书脊弧面 */
const spineRound = new THREE.Mesh(
  new THREE.CylinderGeometry(0.95, 0.95, 17.8, 20, 1, false),
  new THREE.MeshStandardMaterial({ map: clothTex, color: 0x82968a , roughness: 0.84 })
);
spineRound.rotation.x = Math.PI / 2;
spineRound.position.set(0, -0.9, 0);
bookRoot.add(spineRound);

/* 封面（枢轴在书脊） */
const coverGeo = new THREE.BoxGeometry(21.6, 0.55, 18.2);
coverGeo.translate(10.8, 0, 0);
const coverMat = new THREE.MeshStandardMaterial({ map: clothTex, color: 0x93a89a, roughness: 0.82, metalness: 0.02 });
const cover = new THREE.Mesh(coverGeo, coverMat);
cover.position.set(0, 0.35, 0);
cover.castShadow = true; cover.receiveShadow = true;
bookRoot.add(cover);

/* 封面烫金标题（贴图） */
const titleTex = canvasTex(1024, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const grad = g.createLinearGradient(0, h * 0.3, 0, h * 0.62);
  grad.addColorStop(0, '#f4dfae');
  grad.addColorStop(0.45, '#c8a15c');
  grad.addColorStop(0.7, '#9a7231');
  grad.addColorStop(1, '#e6cb90');
  g.fillStyle = grad;
  g.font = '600 108px "Songti SC", "SimSun", serif';
  const text = '松影平安夜';
  const spacing = 34;
  const widths = [...text].map((ch) => g.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (text.length - 1);
  let x = (w - total) / 2;
  for (let i = 0; i < text.length; i++) {
    g.fillText(text[i], x + widths[i] / 2, h * 0.44);
    x += widths[i] + spacing;
  }
  g.strokeStyle = 'rgba(200,161,92,.6)';
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(w * 0.3, h * 0.62); g.lineTo(w * 0.7, h * 0.62); g.stroke();
  g.font = '24px "Songti SC", serif';
  g.fillStyle = 'rgba(200,161,92,.62)';
  g.fillText('C H R I S T M A S   P A R L O U R', w / 2, h * 0.72);
});
const titleMat = new THREE.MeshStandardMaterial({ map: titleTex, transparent: true, roughness: 0.32, metalness: 0.85, emissive: 0x6b4f22, emissiveIntensity: 0.15 });
const titleMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), titleMat);
titleMesh.position.set(10.8, 0.65, 0);
titleMesh.rotation.x = -Math.PI / 2;
cover.add(titleMesh);

/* 蜡封 */
const waxMat = new THREE.MeshStandardMaterial({ color: 0x7d2230, roughness: 0.42, metalness: 0.05 });
const wax = new THREE.Mesh(new THREE.SphereGeometry(1.05, 20, 14), waxMat);
wax.scale.set(1, 0.42, 1);
wax.position.set(10.8, 0.7, 3.2);
wax.castShadow = true;
cover.add(wax);

/* ---------------- 纸雕 ---------------- */
const popup = new THREE.Group();
popup.position.set(0, 0.01, 0);
bookRoot.add(popup);

function makeSilhouette(tex, w2, h2, zPos, xPos = 0) {
  const geo = new THREE.PlaneGeometry(w2, h2);
  geo.translate(0, h2 / 2, 0);
  const mat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide,
    roughness: 0.94, metalness: 0, color: 0xffffff,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(xPos, 0, zPos);
  mesh.scale.y = 0.001;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  popup.add(mesh);
  return mesh;
}

const layerPine = makeSilhouette(pineTex, 17, 8.5, -6.6, -1.2);
const layerSnow = makeSilhouette(snowTex, 19, 4.4, 5.2, 0);
const layerBranch = makeSilhouette(branchTex, 20, 9.5, 7.6, 0);
layerBranch.visible = false;

/* 小屋（真几何体） */
const house = new THREE.Group();
house.position.set(2.6, 0, -0.6);
house.scale.setScalar(0.86);
house.scale.y = 0.001;
popup.add(house);

const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3c4636, roughness: 0.9 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0x363f2f, roughness: 0.98 });
const snowMat = new THREE.MeshStandardMaterial({ color: 0xcdcec2, roughness: 0.9 });

const hb = new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.2, 5.2), bodyMat);
hb.position.y = 2.6; hb.castShadow = true; hb.receiveShadow = true;
house.add(hb);

const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.6, 4), roofMat);
roof.position.y = 6.5; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
house.add(roof);

const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(5.25, 0.7, 4), new THREE.MeshStandardMaterial({ color: 0x6f7168, roughness: 0.99 }));
roofSnow.position.y = 7.35; roofSnow.rotation.y = Math.PI / 4;
house.add(roofSnow);

const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.9), bodyMat);
chimney.position.set(1.6, 6.4, 1.2); chimney.castShadow = true;
house.add(chimney);

const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.2), new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.8 }));
door.position.set(0, 1.1, 2.62);
house.add(door);

const winMatWarm = new THREE.MeshStandardMaterial({ color: 0xffc07a, emissive: 0xffb469, emissiveIntensity: 0.05, roughness: 0.5 });
const win1 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.35), winMatWarm);
win1.position.set(-1.7, 3.1, 2.62);
const win2 = win1.clone();
win2.position.set(1.7, 3.1, 2.62);
house.add(win1, win2);

const houseLight = new THREE.PointLight(0xffb469, 0, 34, 2);
houseLight.position.set(0, 3.2, 4.2);
house.add(houseLight);

/* 纸雕投影用的地面阴影 */
const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(26, 16),
  new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false,
    map: canvasTex(128, 128, (g, w, h) => {
      const grad = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(0,0,0,.9)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
    }),
  })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.set(0, 0.02, 0);
popup.add(contactShadow);

/* 书与桌的接触阴影 */
const bookShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 40),
  new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false,
    map: canvasTex(128, 128, (g, w, h) => {
      const grad = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(0,0,0,.95)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
    }),
  })
);
bookShadow.rotation.x = -Math.PI / 2;
bookShadow.position.set(2, -5.9, 2);
scene.add(bookShadow);

/* ---------------- 光 ---------------- */
const ambient = new THREE.AmbientLight(0x2a3a32, 0.22);
scene.add(ambient);

const hemi = new THREE.HemisphereLight(0x33544a, 0x120c06, 0.5);
scene.add(hemi);

const keyLight = new THREE.SpotLight(0xffd9a8, 0, 300, 0.26, 0.9, 1.0);
keyLight.position.set(10, 48, 24);
keyLight.target.position.set(0, 0, 0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.bias = -0.0006;
keyLight.shadow.radius = 4;
scene.add(keyLight, keyLight.target);

const roomFill = new THREE.PointLight(0xffd2a0, 0, 380, 1.05);
roomFill.position.set(6, 62, -30);
scene.add(roomFill);

const bookFill = new THREE.PointLight(0xffe2b8, 0, 160, 1.3);
bookFill.position.set(0, 26, 16);
scene.add(bookFill);

const rimLight = new THREE.SpotLight(0x9fe0d4, 0, 160, 0.7, 1, 1.6);
rimLight.position.set(-34, 20, -22);
rimLight.target.position.set(-2, 0, 0);
scene.add(rimLight, rimLight.target);

/* 体积光柱（additive 圆锥） */
const shaftMat = new THREE.MeshBasicMaterial({
  color: 0xffcf9a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
  depthWrite: false, side: THREE.DoubleSide,
});
const shaft = new THREE.Mesh(new THREE.ConeGeometry(26, 62, 32, 1, true), shaftMat);
shaft.position.set(14, 34, 12);
shaft.rotation.z = 0.42;
shaft.rotation.x = -0.28;
scene.add(shaft);

/* ---------------- 尘埃 / 雪 ---------------- */
function dotTex() {
  return canvasTex(64, 64, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(255,244,225,1)');
    grad.addColorStop(0.4, 'rgba(255,238,210,.55)');
    grad.addColorStop(1, 'rgba(255,235,200,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  });
}
const dot = dotTex();

const DUST_N = 320;
const dustPos = new Float32Array(DUST_N * 3);
const dustSeed = new Float32Array(DUST_N);
for (let i = 0; i < DUST_N; i++) {
  dustPos[i * 3] = (Math.random() - 0.5) * 70;
  dustPos[i * 3 + 1] = Math.random() * 52 + 2;
  dustPos[i * 3 + 2] = (Math.random() - 0.5) * 60;
  dustSeed[i] = Math.random() * Math.PI * 2;
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dustMat = new THREE.PointsMaterial({
  size: 0.26, map: dot, transparent: true, opacity: 0, depthWrite: false,
  blending: THREE.AdditiveBlending, sizeAttenuation: true, color: 0xffe9c8,
});
const dustPoints = new THREE.Points(dustGeo, dustMat);
scene.add(dustPoints);

const SNOW_N = 420;
const snowPos = new Float32Array(SNOW_N * 3);
const snowVel = new Float32Array(SNOW_N);
for (let i = 0; i < SNOW_N; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 46;
  snowPos[i * 3 + 1] = Math.random() * 46 + 4;
  snowPos[i * 3 + 2] = (Math.random() - 0.5) * 30;
  snowVel[i] = 1.2 + Math.random() * 2.4;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snowMatP = new THREE.PointsMaterial({
  size: 0.3, map: dot, transparent: true, opacity: 0,
  depthWrite: false, sizeAttenuation: true, color: 0xf4fbff,
});
const snowPoints = new THREE.Points(snowGeo, snowMatP);
scene.add(snowPoints);

/* ---------------- 后期 ---------------- */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.22, 0.5, 1.15);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------------- 时间轴 ---------------- */
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

let startTime = 0;
let running = false;

const T = {
  lightIn: [0.0, 1.3],
  dolly: [1.2, 2.6],
  open: [2.6, 4.7],
  pop: [4.4, 6.0],
  lit: [5.6, 6.6],
  ded: [6.1, 6.6],
  final: [7.2, 8.6],
};

function phase(t, [a, b]) { return easeInOut(clamp01((t - a) / (b - a))); }

function tick(now) {
  if (!running) return;
  const t = (now - startTime) / 1000;

  // 光
  const l = phase(t, T.lightIn);
  keyLight.intensity = 520 * l;
  rimLight.intensity = 62 * phase(t, [0.6, 2.0]);
  shaftMat.opacity = 0.0 * l;
  dustMat.opacity = 0.55 * l;

  // 相机
  const d = phase(t, T.dolly);
  const f = phase(t, T.final);
  camera.position.set(
    0 + 1.2 * f,
    15.5 - 1.6 * d - 0.9 * f,
    27 - 4.3 * d - 1.8 * f
  );
  camera.lookAt(2, 1.8 + 0.8 * f, 0);

  // 封面翻开
  const o = phase(t, T.open);
  cover.rotation.y = -Math.PI * 0.89 * o;
  titleMesh.visible = o < 0.25;
  wax.visible = o < 0.25;

  // 纸雕升起
  const popT = (i) => clamp01((t - T.pop[0] - i * 0.16) / 0.95);
  layerPine.scale.y = Math.max(0.001, easeInOut(popT(0)));
  house.scale.y = Math.max(0.001, easeInOut(popT(1)));
  layerSnow.scale.y = Math.max(0.001, easeInOut(popT(2)));
  layerBranch.scale.y = Math.max(0.001, easeInOut(popT(3)));

  // 窗光亮起
  const litT = phase(t, T.lit);
  houseLight.intensity = 34 * litT;
  winMatWarm.emissiveIntensity = 0.04 + 3.2 * litT;
  contactShadow.material.opacity = 0.34 * clamp01(popT(1));

  // 雪
  snowMatP.opacity = 0.55 * phase(t, [5.6, 7.0]);
  if (snowMatP.opacity > 0.01) {
    const arr = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW_N; i++) {
      arr[i * 3 + 1] -= snowVel[i] * 0.016;
      arr[i * 3] += Math.sin(now * 0.0004 + i) * 0.012;
      if (arr[i * 3 + 1] < 0.4) { arr[i * 3 + 1] = 46 + Math.random() * 8; arr[i * 3] = (Math.random() - 0.5) * 46; }
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  // 尘埃
  {
    const arr = dustGeo.attributes.position.array;
    for (let i = 0; i < DUST_N; i++) {
      arr[i * 3 + 1] += 0.018 + Math.sin(now * 0.0003 + dustSeed[i]) * 0.006;
      arr[i * 3] += Math.cos(now * 0.00025 + dustSeed[i]) * 0.008;
      if (arr[i * 3 + 1] > 56) arr[i * 3 + 1] = 2;
    }
    dustGeo.attributes.position.needsUpdate = true;
  }

  // 壁炉呼吸
  emberLight.intensity = 100 + Math.sin(now * 0.0018) * 24 + Math.sin(now * 0.0047) * 11;
  emberMesh.material.opacity = 0.48 + Math.sin(now * 0.0021) * 0.12;

  // 题词
  if (t > T.ded[0] && !ded.classList.contains('on')) ded.classList.add('on');

  composer.render();
  requestAnimationFrame(tick);
}

function play() {
  startTime = performance.now();
  running = true;
  ded.classList.remove('on');
  fadeEl.classList.remove('on');
  cover.rotation.y = 0;
  titleMesh.visible = true;
  layerPine.scale.y = 0.001;
  layerSnow.scale.y = 0.001;
  layerBranch.scale.y = 0.001;
  house.scale.y = 0.001;
  houseLight.intensity = 0;
  snowMatP.opacity = 0;
  requestAnimationFrame(tick);
}

/* ---------------- 交互 ---------------- */
let entered = false;
function enterHouse() {
  if (entered) return;
  entered = true;
  fadeEl.classList.add('on');
  setTimeout(() => { window.location.href = 'index.html'; }, 1150);
}
doorBtn.addEventListener('click', enterHouse);

addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); enterHouse(); }
});

replayEl.addEventListener('click', (e) => { e.stopPropagation(); play(); });

/* 跳过开场：点画面任意处，直接到题词状态 */
renderer.domElement.addEventListener('click', () => {
  if (!running) return;
  startTime = performance.now() - 9000;
});

/* ---------------- 自适应 ---------------- */
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

/* ---------------- 启动 ---------------- */
requestAnimationFrame(() => {
  loadingEl.classList.add('off');
  play();
});

window.cover3d = { play, enter: enterHouse };











