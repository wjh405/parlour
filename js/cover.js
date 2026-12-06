/* 松影平安夜 · 开场编排（8s 单镜头） */
(() => {
  const book = document.getElementById('book');
  const dedication = document.getElementById('dedication');
  const scene = document.getElementById('scene');
  const snow = document.getElementById('snowfall');
  const dust = document.getElementById('dust');
  const replay = document.getElementById('replay');
  const doorBtn = document.getElementById('doorBtn');

  /* ---------------- 尘埃（光柱内） ---------------- */
  const dctx = dust.getContext('2d');
  let motes = [];
  let dustRaf = 0;

  function sizeCanvas(c, dpr) {
    c.width = innerWidth * dpr;
    c.height = innerHeight * dpr;
    c.style.width = '100%';
    c.style.height = '100%';
    c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initDust() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    sizeCanvas(dust, dpr);
    const n = Math.round((innerWidth * innerHeight) / 9000);
    motes = Array.from({ length: Math.min(n, 300) }, () => spawnMote(true));
  }

  function spawnMote(anywhere) {
    // 光柱大致沿一条斜带：从右上到左下
    const t = Math.random();
    const bandX = innerWidth * (0.92 - t * 0.9) + (Math.random() - 0.5) * innerWidth * 0.16;
    const bandY = innerHeight * (0.02 + t * 0.72) + (Math.random() - 0.5) * innerHeight * 0.16;
    return {
      x: anywhere ? bandX : bandX,
      y: anywhere ? bandY : innerHeight * (0.9 + Math.random() * 0.1),
      r: 0.5 + Math.random() * 1.5,
      a: 0.10 + Math.random() * 0.5,
      vx: (Math.random() - 0.5) * 0.10,
      vy: -(0.05 + Math.random() * 0.22),
      ph: Math.random() * Math.PI * 2,
      sp: 0.6 + Math.random() * 1.4,
    };
  }

  function tickDust(ts) {
    dctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const m of motes) {
      m.ph += 0.012 * m.sp;
      m.x += m.vx + Math.sin(m.ph) * 0.16;
      m.y += m.vy;
      if (m.y < -10) { Object.assign(m, spawnMote(false)); m.y = innerHeight + 8; }
      const g = dctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 4.5);
      g.addColorStop(0, `rgba(255, 236, 205, ${m.a})`);
      g.addColorStop(1, 'rgba(255, 236, 205, 0)');
      dctx.fillStyle = g;
      dctx.beginPath();
      dctx.arc(m.x, m.y, m.r * 4.5, 0, Math.PI * 2);
      dctx.fill();
    }
    dustRaf = requestAnimationFrame(tickDust);
  }

  /* ---------------- 雪 ---------------- */
  const sctx = snow.getContext('2d');
  let flakes = [];
  let snowRaf = 0;
  let snowOn = false;

  function initSnow() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    sizeCanvas(snow, dpr);
    flakes = Array.from({ length: 40 }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight * 0.7 - 40,
      r: 1.1 + Math.random() * 1.3,
      vy: 0.30 + Math.random() * 0.55,
      vx: (Math.random() - 0.5) * 0.22,
      a: 0.25 + Math.random() * 0.55,
      ph: Math.random() * Math.PI * 2,
    }));
  }

  function tickSnow() {
    sctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const f of flakes) {
      f.ph += 0.02;
      f.x += f.vx + Math.sin(f.ph) * 0.28;
      f.y += f.vy;
      if (f.y > innerHeight * 0.78) { f.y = -12; f.x = Math.random() * innerWidth; }
      sctx.beginPath();
      sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      sctx.fillStyle = `rgba(248, 252, 255, ${f.a})`;
      sctx.fill();
    }
    snowRaf = requestAnimationFrame(tickSnow);
  }

  /* ---------------- 8 秒编排 ---------------- */
  const timers = [];
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }

  function play() {
    timers.forEach(clearTimeout);
    timers.length = 0;

    book.classList.remove('open', 'dolly', 'final', 'lit');
    dedication.classList.remove('on');
    snow.classList.remove('on');
    scene.classList.remove('leaving');
    document.querySelectorAll('.pop-layer').forEach((l) => l.classList.remove('rise'));

    if (!snowOn) { initSnow(); snowOn = true; tickSnow(); }

    at(1200, () => book.classList.add('dolly'));
    at(2600, () => book.classList.add('open'));

    // 五层纸雕依次升起
    document.querySelectorAll('.pop-layer').forEach((layer, i) => {
      at(4400 + i * 110, () => layer.classList.add('rise'));
    });

    at(5600, () => {
      book.classList.add('lit');
      snow.classList.add('on');
    });
    at(6100, () => dedication.classList.add('on'));
    at(8000, () => book.classList.add('final'));
  }

  /* ---------------- 交互 ---------------- */
  doorBtn.addEventListener('click', () => {
    scene.classList.add('leaving');
    at(1200, () => { window.location.href = 'index.html'; });
  });

  // 任意点击 / 空格跳过
  scene.addEventListener('click', (e) => {
    if (e.target.closest('.door-btn') || e.target.closest('#replay')) return;
    if (!dedication.classList.contains('on')) {
      timers.forEach(clearTimeout);
      timers.length = 0;
      book.classList.add('open', 'dolly', 'final', 'lit');
      document.querySelectorAll('.pop-layer').forEach((l) => l.classList.add('rise'));
      snow.classList.add('on');
      dedication.classList.add('on');
    }
  });

  addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (dedication.classList.contains('on')) doorBtn.click();
      else scene.click();
    }
  });

  replay.addEventListener('click', (e) => { e.stopPropagation(); play(); });

  addEventListener('resize', () => { initDust(); if (snowOn) initSnow(); });

  /* ---------------- 启动 ---------------- */
  initDust();
  tickDust();
  play();

  // 供外壳调用
  window.cover = { play, skip: () => scene.click() };
})();
