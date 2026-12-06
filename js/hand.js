/* 松影平安夜 · 手势控制（MediaPipe Hands，本地 vendor） */
(() => {
  const video = document.getElementById('cam');
  const canvas = document.getElementById('handCanvas');
  const ctx = canvas.getContext('2d');
  const panel = document.getElementById('handPanel');
  const label = document.getElementById('hpLabel');
  const prog = document.getElementById('hpProg');
  const progBar = prog.querySelector('i');
  const toggle = document.getElementById('handToggle');

  const HOLD_MS = 560;
  const COOLDOWN_MS = 1700;
  const CONNECTIONS = [
    [0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[0,9],[9,10],[10,11],[11,12],
    [0,13],[13,14],[14,15],[15,16],[0,17],[17,18],[18,19],[19,20],[5,9],[9,13],[13,17],
  ];

  let hands = null, stream = null, running = false;
  let lastFire = 0, holdStart = 0, holdName = null;
  let palmX = null, palmT = 0, lastX = null, lastXT = 0;

  const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function extended(lm, mcp, pip, tip) {
    const base = lm[mcp], mid = lm[pip], top = lm[tip];
    return d2(top, base) > d2(mid, base) * 1.08 && d2(top, lm[0]) > d2(mid, lm[0]) * 1.02;
  }

  function classify(lm) {
    const ext = [
      extended(lm, 5, 6, 8), extended(lm, 9, 10, 12),
      extended(lm, 13, 14, 16), extended(lm, 17, 18, 20),
    ].filter(Boolean).length;
    const scale = Math.max(0.06, d2(lm[0], lm[9]));
    const pinch = d2(lm[4], lm[8]) / scale;
    const cx = (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) / 5;
    if (pinch < 0.62 && ext < 4) return { name: 'pinch', cx };
    if (ext >= 4) return { name: 'open', cx };
    if (ext <= 1 && pinch > 0.9) return { name: 'fist', cx };
    return { name: 'none', cx };
  }

  function draw(lm) {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!lm) return;
    ctx.strokeStyle = 'rgba(255,214,150,.8)';
    ctx.lineWidth = 2;
    for (const [a, b] of CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo(lm[a].x * w, lm[a].y * h);
      ctx.lineTo(lm[b].x * w, lm[b].y * h);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,246,228,.95)';
    for (const p of lm) {
      ctx.beginPath(); ctx.arc(p.x * w, p.y * h, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  function fire(name) {
    const A = window.album;
    if (!A) return;
    lastFire = performance.now();
    holdStart = 0; holdName = null;

    if (name === 'open') {
      if (!A.isOpen()) { A.open(); label.textContent = '展开礼盒'; }
      else { A.close(); label.textContent = '收起礼盒'; }
    } else if (name === 'fist') {
      if (!A.isOpen()) { A.open(); label.textContent = '展开礼盒'; }
      else {
        const g = document.getElementById('gift');
        if (g.classList.contains('open')) { g.classList.remove('open'); label.textContent = '合上盒子'; }
        else { g.classList.add('open'); label.textContent = '打开盒子'; }
      }
    } else if (name === 'swipeL') {
      A.prev(); label.textContent = '上一个';
    } else if (name === 'swipeR') {
      A.next(); label.textContent = '下一个';
    }
  }

  function onResults(res) {
    const lm = res.multiHandLandmarks && res.multiHandLandmarks[0];
    draw(lm || null);
    const now = performance.now();
    if (!lm) {
      holdStart = 0; holdName = null; palmX = null;
      if (label.textContent !== '手势待机') label.textContent = '把手放进画面';
      progBar.style.width = '0%';
      return;
    }
    const { name, cx } = classify(lm);

    // 捏合横移 = 切换
    if (name === 'pinch') {
      if (lastX !== null && now - lastXT < 320) {
        const dx = cx - lastX;
        if (Math.abs(dx) > 0.055 && now - lastFire > COOLDOWN_MS) {
          fire(dx > 0 ? 'swipeR' : 'swipeL');
          lastX = cx; lastXT = now;
          return;
        }
      }
      lastX = cx; lastXT = now;
    } else {
      lastX = null;
    }

    const map = { open: '张开手掌', pinch: '捏合左右切换', fist: '握拳开合' };
    label.textContent = map[name] || '再试一次';

    if (name === 'none') { holdStart = 0; holdName = null; progBar.style.width = '0%'; return; }
    if (name !== holdName) { holdName = name; holdStart = now; }

    if (now - lastFire < COOLDOWN_MS) { progBar.style.width = '0%'; return; }
    const pct = Math.min(1, (now - holdStart) / HOLD_MS);
    progBar.style.width = (pct * 100).toFixed(0) + '%';
    if (pct >= 1 && name !== 'pinch') fire(name);
  }

  function loadHands() {
    if (window.Hands) return Promise.resolve(true);
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'vendor/hands/package/hands.js';
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  async function start() {
    if (running) return;
    label.textContent = '加载手势模型…';
    const ok = await loadHands();
    if (!ok || !window.Hands) { label.textContent = '模型没加载上'; return; }

    hands = new window.Hands({ locateFile: (f) => `vendor/hands/package/${f}` });
    hands.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.6, minTrackingConfidence: 0.6 });
    hands.onResults(onResults);

    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
    } catch (e) {
      label.textContent = '摄像头没打开（' + (e.name || '错误') + '）';
      return;
    }
    video.srcObject = stream;
    await video.play();
    canvas.width = 240;
    canvas.height = Math.round(240 * (video.videoHeight / video.videoWidth)) || 180;

    running = true;
    toggle.classList.add('on');
    panel.classList.add('show');
    label.textContent = '把手放进画面';

    const loop = async () => {
      if (!running) return;
      if (video.readyState >= 2) {
        try { await hands.send({ image: video }); } catch (e) { /* 忽略单帧 */ }
      }
      requestAnimationFrame(loop);
    };
    loop();
  }

  function stop() {
    running = false;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
    toggle.classList.remove('on');
    panel.classList.remove('show');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    label.textContent = '已关闭';
    progBar.style.width = '0%';
  }

  toggle.addEventListener('click', () => (running ? stop() : start()));
  addEventListener('keydown', (e) => {
    if (e.key === 'g' || e.key === 'G') { e.preventDefault(); running ? stop() : start(); }
  });
})();
