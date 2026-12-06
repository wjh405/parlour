/* 手势控制：MediaPipe Hands（本地 vendor）→ 小屋交互 */
(() => {
  const video = document.getElementById('cam');
  const canvas = document.getElementById('handCanvas');
  const ctx = canvas.getContext('2d');
  const gp = document.getElementById('gesturePanel');
  const gLabel = document.getElementById('gpGesture');
  const gProg = document.getElementById('gpProg');
  const gFps = document.getElementById('gpFps');
  const btnToggle = document.getElementById('btnGesture');

  const HOLD_MS = 550;      // 保持多久触发
  const COOLDOWN_MS = 1800; // 触发后冷却
  const CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [0, 9], [9, 10], [10, 11], [11, 12],
    [0, 13], [13, 14], [14, 15], [15, 16],
    [0, 17], [17, 18], [18, 19], [19, 20],
    [5, 9], [9, 13], [13, 17],
  ];

  let hands = null;
  let stream = null;
  let running = false;
  let lastTrigger = 0;
  let holdStart = 0;
  let holdGesture = null;
  let lastPalmX = null;
  let lastPalmT = 0;
  let fpsT = performance.now();
  let fpsN = 0;

  function d2(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function fingerExtended(lm, mcp, pip, tip) {
    const base = lm[mcp], mid = lm[pip], top = lm[tip];
    const vBase = d2(top, base);
    const vMid = d2(mid, base);
    return vBase > vMid * 1.08 && d2(top, lm[0]) > d2(mid, lm[0]) * 1.02;
  }

  function classify(lm) {
    const idx = fingerExtended(lm, 5, 6, 8);
    const mid = fingerExtended(lm, 9, 10, 12);
    const rng = fingerExtended(lm, 13, 14, 16);
    const pnk = fingerExtended(lm, 17, 18, 20);
    const ext = [idx, mid, rng, pnk].filter(Boolean).length;
    const pinch = d2(lm[4], lm[8]);
    const scale = Math.max(0.06, d2(lm[0], lm[9]));
    const pinchNorm = pinch / scale;
    const palmX = (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) / 5;

    if (pinchNorm < 0.62 && !(ext >= 4)) return { name: 'pinch', palmX };
    if (ext >= 4) return { name: 'open', palmX };
    if (ext <= 1 && pinchNorm > 0.9) return { name: 'fist', palmX };
    return { name: 'none', palmX };
  }

  function fire(name) {
    const P = window.parlour;
    if (!P) return;
    if (!P.isEntered()) { P.enter(); return; }
    if (name === 'open') {
      const ok = P.tap('btn-tree-toggle');
      P.toast(ok ? '灯光听你的' : '小屋还没准备好');
    } else if (name === 'pinch') {
      const ok = P.tap('btn-starburst');
      P.toast(ok ? '星光撒下来了' : '小屋还没准备好');
    } else if (name === 'fist') {
      const ok = P.openKeepsake();
      P.toast(ok ? '爱心盒打开了' : '先点一下茶几上的盒子');
    } else if (name === 'swipe') {
      const ok = P.tap('btn-aurora');
      P.toast(ok ? '窗外的极光' : '小屋还没准备好');
    }
    lastTrigger = performance.now();
    holdStart = 0;
    holdGesture = null;
  }

  function drawHand(lm) {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!lm) return;
    ctx.strokeStyle = 'rgba(255, 214, 150, .85)';
    ctx.lineWidth = 2;
    for (const [a, b] of CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo(lm[a].x * w, lm[a].y * h);
      ctx.lineTo(lm[b].x * w, lm[b].y * h);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 245, 225, .95)';
    for (const p of lm) {
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function onResults(res) {
    const lm = res.multiHandLandmarks && res.multiHandLandmarks[0];
    drawHand(lm || null);

    fpsN++;
    const now = performance.now();
    if (now - fpsT > 700) { gFps.textContent = Math.round((fpsN * 1000) / (now - fpsT)) + ' fps'; fpsN = 0; fpsT = now; }

    if (!lm) {
      holdStart = 0; holdGesture = null; lastPalmX = null;
      gLabel.textContent = '把手放到画面里';
      gProg.style.width = '0%';
      return;
    }

    const { name, palmX } = classify(lm);

    // 挥手判定（张开手横向快速移动）
    if (name === 'open' && lastPalmX !== null && now - lastPalmT < 260) {
      const dx = palmX - lastPalmX;
      if (Math.abs(dx) > 0.075 && now - lastTrigger > COOLDOWN_MS) {
        fire('swipe');
        lastPalmX = palmX; lastPalmT = now;
        return;
      }
    }
    lastPalmX = palmX; lastPalmT = now;

    const map = { open: '张开手 · 灯火', pinch: '捏合 · 星光', fist: '握拳 · 书信' };
    gLabel.textContent = map[name] || '继续…';

    if (name === 'none') { holdStart = 0; holdGesture = null; gProg.style.width = '0%'; return; }
    if (name !== holdGesture) { holdGesture = name; holdStart = now; }

    if (now - lastTrigger < COOLDOWN_MS) {
      gProg.style.width = '0%';
      gLabel.textContent = '冷却中…';
      return;
    }
    const pct = Math.min(1, (now - holdStart) / HOLD_MS);
    gProg.style.width = (pct * 100).toFixed(0) + '%';
    if (pct >= 1) fire(name);
  }

  async function loadHands() {
    if (window.Hands) return true;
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
    gLabel.textContent = '加载手势模型…';
    const ok = await loadHands();
    if (!ok || !window.Hands) { gLabel.textContent = '手势模型没加载上'; return; }

    hands = new window.Hands({ locateFile: (f) => `vendor/hands/package/${f}` });
    hands.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.6, minTrackingConfidence: 0.6 });
    hands.onResults(onResults);

    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
    } catch (e) {
      gLabel.textContent = '摄像头没打开（权限？）';
      return;
    }
    video.srcObject = stream;
    await video.play();
    canvas.width = 246; canvas.height = Math.round(246 * (video.videoHeight / video.videoWidth)) || 184;

    running = true;
    btnToggle.classList.add('on');
    gp.classList.add('show');
    gLabel.textContent = '把手放到画面里';

    const loop = async () => {
      if (!running) return;
      if (video.readyState >= 2) {
        try { await hands.send({ image: video }); } catch (e) { /* 忽略单帧错误 */ }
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
    btnToggle.classList.remove('on');
    gp.classList.remove('show');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    gLabel.textContent = '已关闭';
    gProg.style.width = '0%';
  }

  btnToggle.addEventListener('click', () => (running ? stop() : start()));
  addEventListener('keydown', (e) => {
    if (e.key === 'g' || e.key === 'G') { e.preventDefault(); running ? stop() : start(); }
  });
})();
