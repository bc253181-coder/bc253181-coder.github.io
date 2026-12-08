// ethen的工作台 · 炫技合集宣传站
// 依赖：Three.js 0.169（MIT，importmap）、Lenis 1.x（MIT，全局 window.Lenis）。没有其他库。
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ===== 要填的东西 =====
const WHATSAPP = '60173616481';
const WECHAT = 'Pianzibudehaosi_1A'; // 微信号：网页没法直接加微信好友，所以点按钮=复制微信号 // 你的 WhatsApp 号码，只写数字，带国家码，例如 60123456789。留空时按钮只跳到本节
// =====================
window.__xz = true;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LITE_Q = '(max-width: 640px), (pointer: coarse)'; // 手机/触屏：3D 降级为静帧（index.html 开头同一个判定）
const LITE = matchMedia(LITE_Q).matches;
document.documentElement.classList.toggle('lite', LITE);
{ // 模式只在加载时定一次：窗口拉宽/缩窄跨过界线、或系统"动画效果"开关变了，就自动刷新换模式
  let t = 0; const again = () => { clearTimeout(t); t = setTimeout(() => location.reload(), 600); };
  matchMedia(LITE_Q).addEventListener('change', again);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', again);
}
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const DPR = Math.min(devicePixelRatio || 1, LITE ? 1.5 : 2);

// 进度：sticky 区段滚过了多少（0–1）
const progressOf = (el) => {
  const r = el.getBoundingClientRect();
  return clamp(-r.top / Math.max(1, r.height - innerHeight));
};
const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > -50 && r.top < innerHeight + 50; };

/* ---------------- 平滑滚动 ---------------- */
let lenis = null;
if (!RM && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
  lenis.stop();
}
let scrollVel = 0, lastY = scrollY;

/* ---------------- WebGL 保护（参考 three.js 论坛/issue 的通行做法） ----------------
   1. 建不出 WebGL（关了硬件加速、显卡被浏览器拉黑）→ 显示 CSS 备用画面，不留黑屏
   2. 用着用着 WebGL 丢了（显卡驱动重置、内存紧张、休眠唤醒）→ 先显示备用画面，浏览器恢复后接着跑
   3. 帧率持续偏低 → 自动降分辨率，先保流畅 */
const GLS = [];
function guardGL(renderer, sec, onRestore) {
  const c = renderer.domElement; GLS.push(renderer);
  c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sec.classList.add('no-gl', 'gl-lost'); }, false);
  c.addEventListener('webglcontextrestored', () => { sec.classList.remove('no-gl', 'gl-lost'); onRestore?.(); }, false);
}
let curDpr = DPR, lowN = 0;
function adaptDpr() {
  if (document.hidden || !GLS.length) return;
  lowN = fps < 40 ? lowN + 1 : 0;
  if (lowN >= 4 && curDpr > 1) { curDpr = Math.max(1, curDpr - 0.5); lowN = 0; GLS.forEach((r) => r.setPixelRatio(curDpr)); }
}

/* ---------------- 统一 rAF ---------------- */
const tasks = new Set();
let fps = 60, fpsAcc = 0, fpsN = 0, lastT = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
  lenis?.raf(t);
  const y = scrollY; const raw = lenis ? lenis.velocity : (y - lastY); lastY = y;
  scrollVel = lerp(scrollVel, raw, 0.2);
  for (const f of tasks) f(dt, t);
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 0.5) { fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; adaptDpr(); hudFps.textContent = fps >= 50 ? fps + ' FPS' : 'WEBGL · ON'; }
  requestAnimationFrame(frame);
}
const hudFps = $('.hud-fps'), hudTime = $('.hud-time');
const klTime = () => { hudTime.textContent = 'KL ' + new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit' }).format(new Date()); };
klTime(); setInterval(klTime, 20000);

/* ---------------- 文字乱码解码 ---------------- */
const POOL = 'ethen网页光标滚动穿越#%&*<>/=+01ABXYZ';
function scramble(el, dur = 900) {
  const text = el.dataset.text || el.textContent;
  if (RM) { el.textContent = text; return; }
  const t0 = performance.now();
  const step = (t) => {
    const k = clamp((t - t0) / dur);
    const n = Math.floor(k * text.length);
    let out = text.slice(0, n);
    for (let i = n; i < text.length; i++) out += text[i] === ' ' || text[i] === '，' ? text[i] : POOL[(Math.random() * POOL.length) | 0];
    el.textContent = out;
    if (k < 1) requestAnimationFrame(step); else el.textContent = text;
  };
  requestAnimationFrame(step);
}
const scrambleIO = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { scramble(e.target); scrambleIO.unobserve(e.target); }
}), { threshold: 0.6 });

/* ---------------- 自定义光标 ---------------- */
function cursor() {
  if (!FINE || RM) return;
  document.documentElement.classList.add('has-cursor');
  const c = $('.cursor'), ring = $('.cursor__ring'), dot = $('.cursor__dot'), label = $('.cursor__label');
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
  addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
  addEventListener('pointerdown', () => c.classList.add('is-down'));
  addEventListener('pointerup', () => c.classList.remove('is-down'));
  document.addEventListener('pointerover', (e) => {
    const h = e.target.closest('[data-hover]');
    c.classList.toggle('is-hover', !!h);
    label.textContent = h?.dataset.cursor || (h ? '→' : '');
  });
  tasks.add(() => {
    rx = lerp(rx, x, 0.18); ry = lerp(ry, y, 0.18);
    dot.style.transform = `translate(${x}px,${y}px)`;
    ring.style.transform = `translate(${rx}px,${ry}px)`;
  });
}

/* ---------------- 转场幕布 ---------------- */
function wipeLinks() {
  const wipe = $('.wipe'); let busy = false;
  $$('[data-wipe]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'); const target = id === '#top' ? document.body : $(id);
    if (!target) return;
    e.preventDefault();
    if (busy) return; busy = true; setTimeout(() => (busy = false), 1400);
    const go = () => { if (lenis) lenis.scrollTo(id === '#top' ? 0 : target, { immediate: true, force: true }); else (id === '#top' ? scrollTo(0, 0) : target.scrollIntoView()); };
    if (RM) { go(); return; }
    const ease = 'cubic-bezier(.7,0,.2,1)';
    wipe.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 520, easing: ease, fill: 'forwards' }).onfinish = () => {
      go();
      wipe.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { duration: 620, delay: 120, easing: ease, fill: 'forwards' });
    };
  }));
}

/* ---------------- 0 开场：像素拼字标 + 计数 ---------------- */
async function intro() {
  const loader = $('.loader'), cv = $('.loader__px'), num = $('.loader__count span');
  try { await Promise.race([document.fonts.load('900 200px "Noto Sans SC"', 'ethen的工作台'), new Promise((r) => setTimeout(r, 1500))]); } catch {}
  const w = cv.clientWidth, h = cv.clientHeight; cv.width = w * DPR; cv.height = h * DPR;
  const ctx = cv.getContext('2d'); ctx.scale(DPR, DPR);
  // 采样文字成像素点
  const off = document.createElement('canvas'); off.width = w; off.height = h;
  const o = off.getContext('2d'); o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle';
  const fitFont = (txt, fam, maxW, maxH) => { o.font = `900 100px ${fam}`; return Math.min(100 * maxW / o.measureText(txt).width, maxH); };
  const s1 = fitFont('ethen', '"Space Grotesk", sans-serif', w * 0.9, h * 0.62);
  o.font = `900 ${s1}px "Space Grotesk", sans-serif`; o.fillText('ethen', w / 2, h * 0.36);
  const s2 = fitFont('的工作台', '"Noto Sans SC", sans-serif', w * 0.62, h * 0.3);
  o.font = `900 ${s2}px "Noto Sans SC", sans-serif`; o.fillText('的工作台', w / 2, h * 0.8);
  const data = o.getImageData(0, 0, w, h).data; const cell = Math.max(6, Math.round(w / 70));
  const px = [];
  for (let yy = 0; yy < h; yy += cell) for (let xx = 0; xx < w; xx += cell) {
    if (data[((yy + (cell >> 1)) * w + xx + (cell >> 1)) * 4 + 3] > 128) px.push({ tx: xx, ty: yy, sx: Math.random() * w, sy: Math.random() < 0.5 ? -h * Math.random() : h + h * Math.random(), d: Math.random() * 0.45, neon: Math.random() < 0.12 });
  }
  const DUR = RM ? 1 : 1700; const t0 = performance.now();
  await new Promise((done) => {
    const draw = (t) => {
      const k = clamp((t - t0) / DUR);
      ctx.clearRect(0, 0, w, h);
      for (const p of px) {
        const e = clamp((k - p.d) / (1 - p.d)); const q = 1 - Math.pow(1 - e, 4);
        ctx.fillStyle = p.neon ? '#19f0ff' : '#f2f1ec';
        ctx.fillRect(lerp(p.sx, p.tx, q), lerp(p.sy, p.ty, q), cell - 1, cell - 1);
      }
      num.textContent = String(Math.round(k * 100)).padStart(3, '0');
      if (k < 1) requestAnimationFrame(draw); else setTimeout(done, RM ? 0 : 280);
    };
    requestAnimationFrame(draw);
  });
  const out = loader.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: RM ? 1 : 800, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
  document.body.classList.remove('is-loading'); lenis?.start();
  // 首屏入场
  $$('.hero__title .line > *').forEach((el, i) => el.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: RM ? 1 : 1100, delay: 200 + i * 110, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
  $$('.hero__copy .eyebrow, .hero__sub, .hero__cta, .nav').forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 900, delay: 450 + i * 90, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
  setTimeout(() => scramble($('.hero__title .scramble'), 1000), 250);
  out.onfinish = () => loader.remove();
}

/* ---------------- 1 首屏：光标推物理 3D 物体 ---------------- */
function hero() {
  const sec = $('.hero'), canvas = $('.hero__gl');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { sec.classList.add('no-gl'); return; }
  renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#08080a');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  guardGL(renderer, sec, () => { scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; }); // 恢复后重做环境光
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100); camera.position.set(0, 0, 22);
  const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(5, 8, 10); scene.add(key);
  const rim = new THREE.DirectionalLight('#19f0ff', 3.2); rim.position.set(-8, -2, -6); scene.add(rim);
  const rim2 = new THREE.PointLight('#ff2e4d', 40, 30); rim2.position.set(8, -6, 4); scene.add(rim2);

  const geos = [
    [new RoundedBoxGeometry(1.5, 1.5, 1.5, 5, 0.3), 1.05],
    [new THREE.TorusGeometry(0.66, 0.3, 28, 64), 0.98],
    [new THREE.CapsuleGeometry(0.48, 1.0, 10, 24), 1.0],
    [new THREE.SphereGeometry(0.8, 48, 48), 0.8],
  ];
  const mats = [
    [new THREE.MeshPhysicalMaterial({ color: '#0e0e12', roughness: 0.22, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }), 0.42],
    [new THREE.MeshPhysicalMaterial({ color: '#efeee9', roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 }), 0.3],
    [new THREE.MeshPhysicalMaterial({ color: '#19f0ff', emissive: '#0a7f88', emissiveIntensity: 0.55, roughness: 0.25, clearcoat: 1 }), 0.2],
    [new THREE.MeshPhysicalMaterial({ color: '#ff2e4d', roughness: 0.3, clearcoat: 1 }), 0.08],
  ];
  const pickMat = () => { let r = Math.random(); for (const [m, w] of mats) { if ((r -= w) <= 0) return m; } return mats[0][0]; };
  const N = LITE ? 15 : 28;
  const bodies = [];
  for (let i = 0; i < N; i++) {
    const [g, r] = geos[i % geos.length];
    const s = 0.6 + Math.random() * 0.45;
    const mesh = new THREE.Mesh(g, pickMat()); mesh.scale.setScalar(s);
    mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    const a = Math.random() * Math.PI * 2, d = 10 + Math.random() * 10;
    const b = { mesh, r: r * s, p: new THREE.Vector3(Math.cos(a) * d, Math.sin(a) * d, (Math.random() - 0.5) * 6), v: new THREE.Vector3() };
    mesh.position.copy(b.p); scene.add(mesh); bodies.push(b);
  }
  const C = new THREE.Vector3();
  const mouse = new THREE.Vector3(999, 999, 0), mousePrev = new THREE.Vector3(999, 999, 0), mouseVel = new THREE.Vector3();
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), ndc = new THREE.Vector2();
  let mouseActive = false;
  const toWorld = (cx, cy, out) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, out);
  };
  const resize = () => {
    const w = sec.clientWidth, h = sec.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    // 物体堆在右上，给左下的文案留位置
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(16)) * 22, vw = vh * camera.aspect;
    C.set(w > 860 ? vw * 0.27 : 0, w > 860 ? vh * 0.12 : vh * 0.44, 0);
    // 文案区和导航区：物体会被推开，不挡标题和按钮
    const cr = $('.hero__copy').getBoundingClientRect(), sr = sec.getBoundingClientRect(), a = new THREE.Vector3(), b = new THREE.Vector3();
    if (toWorld(sr.left + cr.right - sr.left, cr.top - 10, a)) copyZone = { x: a.x, y: a.y };
    if (toWorld(sr.left, sr.top + 76, b)) navY = b.y;
  };
  let copyZone = null, navY = 99;
  setTimeout(() => resize(), 2600); setTimeout(() => resize(), 4200); // 入场动画结束后重新量文案区
  resize(); addEventListener('resize', () => { resize(); if (LITE || RM) settleAndRender(); });

  const tmp = new THREE.Vector3(), axis = new THREE.Vector3();
  function step(dt) {
    for (const b of bodies) {
      tmp.copy(C).sub(b.p); b.v.addScaledVector(tmp, 1.9 * dt); b.v.z += -b.p.z * 2.2 * dt;
    }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const A = bodies[i], B = bodies[j];
      tmp.copy(B.p).sub(A.p); const d = tmp.length(), m = A.r + B.r;
      if (d < m && d > 1e-4) {
        tmp.divideScalar(d); const o = (m - d) * 0.5;
        A.p.addScaledVector(tmp, -o); B.p.addScaledVector(tmp, o);
        const rel = B.v.dot(tmp) - A.v.dot(tmp);
        if (rel < 0) { const j2 = -rel * 0.6; A.v.addScaledVector(tmp, -j2); B.v.addScaledVector(tmp, j2); }
      }
    }
    for (const b of bodies) {
      if (copyZone && b.p.x - b.r < copyZone.x && b.p.y - b.r < copyZone.y) { const dx = copyZone.x - (b.p.x - b.r), dy = copyZone.y - (b.p.y - b.r); if (dx < dy) b.v.x += dx * 45 * dt; else b.v.y += dy * 45 * dt; }
      if (b.p.y + b.r > navY) b.v.y -= (b.p.y + b.r - navY) * 14 * dt;
    }
    if (mouseActive) for (const b of bodies) {
      tmp.copy(b.p).sub(mouse); tmp.z *= 0.4; const d = tmp.length(), R = 2.3 + b.r;
      if (d < R && d > 1e-4) {
        tmp.divideScalar(d); b.p.addScaledVector(tmp, (R - d) * 0.5);
        b.v.addScaledVector(tmp, (R - d) * 9).addScaledVector(mouseVel, 0.35);
      }
    }
    const damp = Math.exp(-2.4 * dt);
    for (const b of bodies) {
      b.v.multiplyScalar(damp); b.p.addScaledVector(b.v, dt); b.mesh.position.copy(b.p);
      const sp = b.v.length();
      if (sp > 1e-3) { axis.set(b.v.y, -b.v.x, 0.2).normalize(); b.mesh.rotateOnWorldAxis(axis, (sp * dt) / b.r); }
      b.mesh.rotation.y += dt * 0.15;
    }
  }
  function settleAndRender() { for (let i = 0; i < 360; i++) step(1 / 60); renderer.render(scene, camera); }

  if (LITE || RM) { // 降级：静帧
    settleAndRender();
    if (LITE) { $('.hero__sub').innerHTML = '在电脑上打开，能用鼠标推这些方块。<br>你在这页看到的每个效果，都能做进你的站。'; $('.hero__hint').textContent = '电脑版可互动'; }
    return;
  }

  addEventListener('pointermove', (e) => {
    if (!inView(sec)) return;
    if (toWorld(e.clientX, e.clientY, mouse)) mouseActive = true;
  }, { passive: true });
  sec.addEventListener('pointerleave', () => { mouseActive = false; });
  sec.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a,button')) return;
    const hit = toWorld(e.clientX, e.clientY, new THREE.Vector3()); if (!hit) return;
    for (const b of bodies) { tmp.copy(b.p).sub(hit); const d = Math.max(0.6, tmp.length()); b.v.addScaledVector(tmp.normalize(), 60 / (d + 0.6)); b.v.z += (Math.random() - 0.5) * 20; }
  });
  // 光标标签
  const label = $('.cursor__label'), cur = $('.cursor');
  sec.addEventListener('pointerover', (e) => { if (!e.target.closest('a,button')) { cur?.classList.add('is-push'); if (label) label.textContent = '推'; } });
  sec.addEventListener('pointerout', (e) => { if (!sec.contains(e.relatedTarget) || e.relatedTarget?.closest('a,button')) cur?.classList.remove('is-push'); });

  tasks.add((dt) => {
    if (!inView(sec)) return;
    mouseVel.copy(mouse).sub(mousePrev).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 40); mousePrev.copy(mouse);
    step(dt / 2); step(dt / 2);
    // 镜头随滚动轻推，跟随鼠标微转
    const p = clamp(scrollY / innerHeight);
    camera.position.z = 22 + p * 6; camera.position.y = -p * 3;
    renderer.render(scene, camera);
  });
}

/* ---------------- 跑马灯：随滚动速度变快、倾斜 ---------------- */
function marquee() {
  const tr = $('.marquee__track'); let x = 0, skew = 0;
  if (RM) return;
  tasks.add((dt) => {
    const half = tr.scrollWidth / 2;
    x -= (60 + Math.abs(scrollVel) * 40) * dt * (scrollVel < -0.5 ? -1 : 1);
    if (x < -half) x += half; if (x > 0) x -= half;
    skew = lerp(skew, clamp(scrollVel * -0.8, -14, 14), 0.1);
    tr.style.transform = `translate3d(${x}px,0,0) skewX(${skew}deg)`;
  });
}

/* ---------------- 2 主角是你：光标揭示 + 签名 ---------------- */
function you() {
  const sec = $('.you'), cv = $('.you__canvas'), ctx = cv.getContext('2d');
  const base = document.createElement('canvas'), neon = document.createElement('canvas'), mask = document.createElement('canvas'), tmpc = document.createElement('canvas');
  const bx = base.getContext('2d'), nx = neon.getContext('2d'), mx = mask.getContext('2d'), tx = tmpc.getContext('2d');
  let W = 0, H = 0;
  const params = new URLSearchParams(location.search);
  let NAME = (params.get('name') || '').slice(0, 10).trim();
  const label = () => NAME || '你的名字';
  const sig = $('.sig-text');
  const draw = () => {
    W = cv.clientWidth * DPR; H = cv.clientHeight * DPR;
    for (const c of [cv, base, neon, mask, tmpc]) { c.width = W; c.height = H; }
    const serif = (px) => `900 ${px}px "Noto Serif SC", "Instrument Serif", serif`;
    bx.font = serif(100); const tw = bx.measureText(label()).width || 1;
    const size = Math.min((100 * W * 0.84) / tw, H * 0.3), cy = H * 0.47;
    // 底层：干净的名字
    bx.fillStyle = '#08080a'; bx.fillRect(0, 0, W, H);
    bx.textAlign = 'center'; bx.textBaseline = 'middle';
    bx.fillStyle = '#f2f1ec'; bx.font = serif(size); bx.fillText(label(), W / 2, cy);
    // 霓虹层：网格 + 描边 + 色差 + 扫描线
    nx.fillStyle = '#04070a'; nx.fillRect(0, 0, W, H);
    nx.strokeStyle = 'rgba(25,240,255,.14)'; nx.lineWidth = 1;
    const g = 26 * DPR; nx.beginPath();
    for (let x = 0; x < W; x += g) { nx.moveTo(x, 0); nx.lineTo(x, H); }
    for (let y = 0; y < H; y += g) { nx.moveTo(0, y); nx.lineTo(W, y); }
    nx.stroke();
    nx.textAlign = 'center'; nx.textBaseline = 'middle'; nx.font = serif(size);
    nx.lineWidth = 2.2 * DPR; nx.shadowBlur = 24 * DPR;
    nx.shadowColor = '#ff2e4d'; nx.strokeStyle = 'rgba(255,46,77,.85)'; nx.strokeText(label(), W / 2 + 6 * DPR, cy + 2 * DPR);
    nx.shadowColor = '#19f0ff'; nx.strokeStyle = '#19f0ff'; nx.strokeText(label(), W / 2, cy);
    nx.shadowBlur = 0; nx.font = `600 ${Math.max(11 * DPR, size * 0.16)}px "JetBrains Mono", monospace`; nx.fillStyle = '#19f0ff';
    nx.fillText('<NEON LAYER · 你的风格 · YOUR STYLE>', W / 2, cy - size * 0.72);
    nx.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < H; y += 4 * DPR) nx.fillRect(0, y, W, 1.4 * DPR);
    sig.textContent = NAME || 'Your Name';
  };
  const input = $('.you__name input');
  if (NAME) input.value = NAME;
  input.addEventListener('input', () => { NAME = input.value.trim().slice(0, 10); draw(); render(); });
  let ready = false;
  document.fonts.ready.then(() => { draw(); ready = true; render(); });
  addEventListener('resize', () => { draw(); render(); });

  let px = -1, py = -1, lx = -1, ly = -1, lastMove = 0, auto = 0;
  const pointer = (e) => { const r = cv.getBoundingClientRect(); px = (e.clientX - r.left) * DPR; py = (e.clientY - r.top) * DPR; lastMove = performance.now(); };
  sec.addEventListener('pointermove', pointer, { passive: true });
  sec.addEventListener('pointerdown', pointer, { passive: true });

  const stamp = (x, y, rad) => {
    const gr = mx.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    mx.fillStyle = gr; mx.beginPath(); mx.arc(x, y, rad, 0, Math.PI * 2); mx.fill();
  };
  function render() {
    if (!ready) return;
    ctx.drawImage(base, 0, 0);
    tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, W, H); tx.drawImage(neon, 0, 0);
    tx.globalCompositeOperation = 'destination-in'; tx.drawImage(mask, 0, 0);
    ctx.drawImage(tmpc, 0, 0);
  }
  if (RM) { // 静态：中间揭开一块
    document.fonts.ready.then(() => { stamp(W * 0.42, H * 0.47, Math.min(W, H) * 0.28); render(); });
  } else {
    tasks.add((dt, t) => {
      if (!ready || !inView(sec)) return;
      mx.globalCompositeOperation = 'destination-out'; mx.fillStyle = 'rgba(0,0,0,.055)'; mx.fillRect(0, 0, W, H);
      mx.globalCompositeOperation = 'source-over';
      let x = px, y = py;
      if (t - lastMove > 1600 || px < 0) { auto += dt; x = W * (0.5 + 0.3 * Math.sin(auto * 0.9)); y = H * (0.47 + 0.12 * Math.sin(auto * 1.7)); }
      const rad = Math.min(W, H) * 0.13;
      if (lx < 0) { lx = x; ly = y; }
      const d = Math.hypot(x - lx, y - ly), n = Math.max(1, Math.ceil(d / (rad * 0.25)));
      for (let i = 1; i <= n; i++) stamp(lerp(lx, x, i / n), lerp(ly, y, i / n), rad);
      lx = x; ly = y;
      render();
    });
  }
  // 签名：滚动时把名字一笔一笔描出来，最后填满
  const under = $('.sig-path--2'); const UL = under.getTotalLength();
  under.style.strokeDasharray = UL; under.style.strokeDashoffset = RM ? 0 : UL;
  if (!RM) tasks.add(() => {
    if (!inView(sec)) return;
    const p = progressOf(sec), k = clamp((p - 0.05) / 0.6);
    sig.style.strokeDashoffset = 1400 * (1 - k);
    sig.style.fillOpacity = clamp((p - 0.62) / 0.15);
    under.style.strokeDashoffset = UL * (1 - clamp((p - 0.7) / 0.2));
  });
}

/* ---------------- 3 样站转盘 ---------------- */
function works() {
  const sec = $('.works'), ring = $('.ring'), cards = $$('.card'), idx = $('.works__idx'), name = $('.works__name');
  const names = cards.map((c) => c.dataset.name);
  // 迷你首页按 600×800 设计，整体缩放进卡片
  const fit = () => ring.style.setProperty('--s', (cards[0].clientWidth / 600).toFixed(4));
  fit(); new ResizeObserver(fit).observe(cards[0]);
  // 程序员样站的提交格子
  const g = $('.m7-graph');
  for (let k = 0; k < 26 * 7; k++) { const i = document.createElement('i'); const r = Math.random(); i.style.setProperty('--a', r > .85 ? .7 : r > .6 ? .35 : r > .35 ? .16 : .06); if (Math.random() < .12) i.style.setProperty('--d', (-Math.random() * 3.2).toFixed(2) + 's'); else i.style.animation = 'none'; g.append(i); }
  // 不在屏幕里就暂停迷你页动画
  new IntersectionObserver(([e]) => sec.classList.toggle('is-live', e.isIntersecting), { rootMargin: '100px' }).observe(sec);
  peek(cards);
  if (LITE || RM) { ring.scrollLeft = 0; return; } // 手机：CSS 改成横向滑动
  let R = 560, mx = 0, my = 0, rot = 0, front = -1;
  const size = () => { R = Math.round(ring.clientWidth * 1.55); ring.style.setProperty('--R', R + 'px'); };
  size(); addEventListener('resize', size);
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  let tx = 0, ty = 0;
  tasks.add(() => {
    if (!inView(sec)) return;
    const target = -progressOf(sec) * 315;
    rot = lerp(rot, target, 0.12); tx = lerp(tx, my * -8, 0.08); ty = lerp(ty, mx * 10, 0.08);
    ring.style.transform = `translateZ(${-R}px) rotateX(${-6 + tx}deg) rotateY(${rot + ty}deg)`;
    const f = ((Math.round(-rot / 45) % 8) + 8) % 8;
    if (f !== front) {
      front = f; cards.forEach((c, i) => { const d = Math.min((i - f + 8) % 8, (f - i + 8) % 8); c.classList.toggle('is-front', i === f); c.classList.toggle('is-idle', d > 2); });
      idx.textContent = String(f + 1).padStart(2, '0') + ' / 08'; name.textContent = names[f];
    }
  });
}

/* ---------------- 样站点开放大预览 ---------------- */
function peek(cards) {
  const box = $('.peek'), frame = $('.peek__frame'), page = $('.peek__page'), shade = $('.peek__shade'), bar = $('.peek__bar');
  const nameEl = $('.peek__name'), wa = $('.peek__wa'), x = $('.peek__x');
  let src = null, busy = false;
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  const fit = () => {
    const S = Math.min((innerHeight - 34 - (innerWidth < 860 ? 110 : 140)) / 800, (innerWidth - 28) / 600, 1.05);
    frame.style.width = 600 * S + 'px'; frame.style.height = 800 * S + 34 + 'px'; page.style.setProperty('--s', S.toFixed(4));
  };
  const from = (r) => { const f = frame.getBoundingClientRect(); return `translate(${r.left - f.left}px,${r.top - f.top}px) scale(${r.width / f.width},${r.height / f.height})`; };
  const stopAll = () => [frame, shade, bar].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  const open = (card) => {
    if (busy || !box.hidden) return;
    src = card;
    const clone = card.cloneNode(true);
    ['role', 'tabindex', 'data-hover', 'data-cursor', 'aria-label', 'style'].forEach((k) => clone.removeAttribute(k));
    clone.classList.remove('is-front', 'is-idle');
    page.replaceChildren(clone);
    const n = card.dataset.name;
    nameEl.textContent = '样站 · ' + n;
    wa.href = WHATSAPP ? 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(`你好 ethen，我想做一个类似「${n}」这种的个人网站，想聊聊需求和价格。`) : '#contact';
    box.hidden = false; document.body.classList.add('is-peek'); lenis?.stop(); fit();
    if (!RM) {
      frame.animate([{ transform: from(card.getBoundingClientRect()) }, { transform: 'none' }], { duration: 700, easing: EASE });
      shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
      bar.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 300, easing: EASE, fill: 'backwards' });
    }
    x.focus({ preventScroll: true });
  };
  const close = () => {
    if (box.hidden || busy) return;
    busy = true;
    const done = () => { stopAll(); box.hidden = true; page.replaceChildren(); document.body.classList.remove('is-peek'); lenis?.start(); busy = false; src?.focus({ preventScroll: true }); };
    if (RM) return done();
    stopAll();
    const a = frame.animate([{ transform: 'none', opacity: 1 }, { transform: from(src.getBoundingClientRect()), opacity: 0.4 }], { duration: 480, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' });
    shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, fill: 'forwards' });
    bar.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    // 不能只等动画的 finish：页面卡顿或切到别的标签页时它可能迟到或不来，弹窗会卡住关不掉
    let fin = false; const end = () => { if (fin) return; fin = true; done(); };
    a.onfinish = end; a.oncancel = end; setTimeout(end, 650);
  };
  cards.forEach((c) => {
    c.addEventListener('click', () => open(c));
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(c); } });
  });
  x.addEventListener('click', close);
  shade.addEventListener('click', close);
  addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === x ? wa : x).focus(); } // 焦点留在弹窗里
  });
  addEventListener('resize', () => { if (!box.hidden) fit(); });
}

/* ---------------- 4 穿越：粒子隧道 ---------------- */
function warp() {
  const sec = $('.warp'), canvas = $('.warp__gl'), words = $$('.warp__w'), vEl = $('.warp__v');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch { sec.classList.add('no-gl'); $('.warp__words').classList.add('is-static'); words.forEach((w) => (w.style.opacity = 1)); return; }
  renderer.setPixelRatio(DPR); guardGL(renderer, sec);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#050507'); scene.fog = new THREE.FogExp2('#050507', 0.028);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 120);
  const COUNT = LITE ? 2500 : 7000, LEN = 240;
  const pos = new Float32Array(COUNT * 3), col = new Float32Array(COUNT * 3);
  const cN = new THREE.Color('#19f0ff'), cW = new THREE.Color('#f2f1ec'), cH = new THREE.Color('#ff2e4d');
  for (let i = 0; i < COUNT; i++) {
    const a = Math.random() * Math.PI * 2, r = 2.4 + Math.pow(Math.random(), 0.6) * 6;
    pos.set([Math.cos(a) * r, Math.sin(a) * r, 6 - Math.random() * LEN], i * 3);
    const c = Math.random() < 0.55 ? cW : Math.random() < 0.85 ? cN : cH; col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(pts);
  const ringGeo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0); }));
  const rings = [];
  for (let i = 0; i < 14; i++) {
    const l = new THREE.Line(ringGeo, new THREE.LineBasicMaterial({ color: i % 4 === 3 ? '#ff2e4d' : '#19f0ff', transparent: true, opacity: 0.7 }));
    l.position.z = -10 - i * 16; l.rotation.z = i * 0.3; scene.add(l); rings.push(l);
  }
  const resize = () => { const w = sec.querySelector('.warp__stick').clientWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize(); addEventListener('resize', () => { resize(); if (LITE || RM) paint(0.35); });
  const band = (p, a, b) => { const k = clamp((p - a) / (b - a)); return Math.sin(k * Math.PI); };
  function paint(p, vel = 0) {
    camera.position.set(Math.sin(p * 6) * 0.4, Math.cos(p * 5) * 0.3, 5 - p * (LEN - 30));
    camera.rotation.z = p * 2.2;
    camera.fov = 70 + clamp(Math.abs(vel) * 1.6, 0, 40); camera.updateProjectionMatrix();
    rings.forEach((r, i) => { r.rotation.z += 0.002 * (i % 2 ? 1 : -1); });
    renderer.render(scene, camera);
  }
  if (LITE || RM) { paint(0.35); $('.warp__words').classList.add('is-static'); words.forEach((w) => (w.style.opacity = 1)); return; }
  let p = 0;
  tasks.add(() => {
    if (!inView(sec)) return;
    p = lerp(p, progressOf(sec), 0.15);
    paint(p, scrollVel);
    const s = [band(p, 0.02, 0.32), band(p, 0.3, 0.58), clamp((p - 0.58) / 0.2)];
    words.forEach((w, i) => { w.style.opacity = s[i]; w.style.transform = `scale(${i === 2 ? 0.7 + s[i] * 0.3 : 0.6 + s[i] * 0.5})`; w.style.filter = `blur(${(1 - s[i]) * 12}px)`; });
    vEl.textContent = Math.round(Math.abs(scrollVel) * 297).toLocaleString();
  });
}

/* ---------------- 5 挂绳名片：Verlet 绳子 ---------------- */
function lanyard() {
  const box = $('.lanyard'), cv = $('.lanyard__rope'), ctx = cv.getContext('2d'), pass = $('.pass');
  const N = 14; let W = 0, H = 0, seg = 20, pts = [];
  const init = () => {
    W = box.clientWidth; H = box.clientHeight; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    seg = (H * 0.42) / N;
    pts = Array.from({ length: N + 1 }, (_, i) => ({ x: W / 2 + i * 6, y: i * seg, ox: W / 2 + i * 6 - (i ? 14 : 0), oy: i * seg }));
  };
  init(); addEventListener('resize', init);
  let drag = false, dx = 0, dy = 0, grab = { x: 0, y: 0 };
  pass.addEventListener('pointerdown', (e) => {
    drag = true; pass.classList.add('is-drag'); pass.setPointerCapture(e.pointerId);
    const r = box.getBoundingClientRect(); const end = pts[N]; dx = e.clientX - r.left - end.x; dy = e.clientY - r.top - end.y;
    grab = { x: end.x, y: end.y };
  });
  pass.addEventListener('pointermove', (e) => { if (!drag) return; const r = box.getBoundingClientRect(); grab = { x: e.clientX - r.left - dx, y: e.clientY - r.top - dy }; });
  const up = () => { drag = false; pass.classList.remove('is-drag'); };
  pass.addEventListener('pointerup', up); pass.addEventListener('pointercancel', up);
  // 第一次进入视野时甩一下
  let kicked = false;
  function sim(dt) {
    const G = 1400 * dt * dt;
    for (let i = 1; i <= N; i++) {
      const p = pts[i]; const vx = (p.x - p.ox) * 0.985, vy = (p.y - p.oy) * 0.985;
      p.ox = p.x; p.oy = p.y; p.x += vx; p.y += vy + G * (i === N ? 2.2 : 1);
    }
    if (drag) { pts[N].x = grab.x; pts[N].y = grab.y; }
    for (let k = 0; k < 14; k++) {
      pts[0].x = W / 2; pts[0].y = 0;
      for (let i = 0; i < N; i++) {
        const a = pts[i], b = pts[i + 1]; const ddx = b.x - a.x, ddy = b.y - a.y; const d = Math.hypot(ddx, ddy) || 1; const diff = (d - seg) / d;
        const wa = i === 0 ? 0 : 0.5, wb = drag && i + 1 === N ? 0 : (i === 0 ? 1 : 0.5);
        a.x += ddx * diff * wa; a.y += ddy * diff * wa; b.x -= ddx * diff * wb; b.y -= ddy * diff * wb;
      }
      for (const p of pts) { p.x = clamp(p.x, 130, W - 130); p.y = clamp(p.y, 0, H - 60); }
    }
  }
  function drawRope() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < N; i++) { const m = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 }; ctx.quadraticCurveTo(pts[i].x, pts[i].y, m.x, m.y); }
    ctx.lineTo(pts[N].x, pts[N].y);
    ctx.strokeStyle = '#1a1a22'; ctx.lineWidth = 14; ctx.stroke();
    ctx.setLineDash([6, 8]); ctx.strokeStyle = '#19f0ff'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
    const a = pts[N - 1], b = pts[N]; const ang = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
    pass.style.transform = `translate(${b.x}px,${b.y}px) rotate(${ang}rad)`;
  }
  if (RM) { for (let i = 0; i < 400; i++) sim(1 / 60); drawRope(); return; }
  tasks.add((dt) => {
    if (!inView(box)) return;
    if (!kicked) { kicked = true; pts[N].ox -= 26; }
    sim(Math.min(dt, 1 / 30)); drawRope();
  });
}

/* ---------------- 价目：点选方案，按钮跟着变 ---------------- */
function setWa(plan) {
  if (!WHATSAPP) return;
  const msg = '你好 ethen，我想做一个个人网站' + (plan ? '（' + plan + '）' : '') + '，想聊聊需求和价格。';
  const url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg);
  for (const a of $$('.wa-cta, .hero__cta .btn:first-child')) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; delete a.dataset.wipe; }
}
function plans() {
  setWa('');
  const cta = $('.btn--big'), base = cta.textContent;
  const pick = (li) => {
    $$('.plan').forEach((x) => x.setAttribute('aria-pressed', x === li));
    cta.textContent = base + ' · ' + li.querySelector('h3').textContent;
    setWa(li.querySelector('h3').textContent);
    cta.animate([{ transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  $$('.plan').forEach((li) => {
    li.addEventListener('click', () => pick(li));
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(li); } });
  });
}

/* ---------------- 微信：复制微信号 + 提示 ---------------- */
function wechat() {
  const toast = $('.toast'); let timer = 0;
  const show = (msg) => { toast.textContent = msg; toast.classList.add('is-on'); clearTimeout(timer); timer = setTimeout(() => toast.classList.remove('is-on'), 3600); };
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
  };
  $$('.wx-copy').forEach((btn) => btn.addEventListener('click', async () => {
    const ok = await copy(WECHAT);
    show(ok ? `已复制微信号 ${WECHAT}，打开微信 → 添加朋友 → 粘贴` : `微信号：${WECHAT}（请手动添加）`);
    btn.animate([{ transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (ok && LITE) setTimeout(() => { location.href = 'weixin://'; }, 900); // 手机上顺手打开微信
  }));
}

/* ---------------- 启动 ---------------- */
cursor(); wipeLinks(); marquee();
try { hero(); } catch (e) { console.warn('hero', e); }
you(); works();
try { warp(); } catch (e) { console.warn('warp', e); }
lanyard(); plans(); wechat();
$$('h2.scramble').forEach((el) => scrambleIO.observe(el));
requestAnimationFrame(frame);
intro();
