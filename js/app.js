/* 松影平安夜 · 外壳逻辑：开场、礼盒照片、书信注入 */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const frame = $('#parlour');
  const body = document.body;

  /* ---------------- 雪 ---------------- */
  const snow = $('#snow');
  const sctx = snow.getContext('2d');
  let flakes = [];
  let snowRaf = 0;

  function resizeSnow() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    snow.width = innerWidth * dpr;
    snow.height = innerHeight * dpr;
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((innerWidth * innerHeight) / 16000);
    flakes = Array.from({ length: n }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      r: Math.random() * 2.1 + 0.5,
      vy: Math.random() * 0.42 + 0.16,
      vx: Math.random() * 0.24 - 0.06,
      a: Math.random() * 0.55 + 0.2,
      p: Math.random() * Math.PI * 2,
    }));
  }

  function tickSnow() {
    sctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const f of flakes) {
      f.p += 0.01;
      f.x += f.vx + Math.sin(f.p) * 0.22;
      f.y += f.vy;
      if (f.y > innerHeight + 4) { f.y = -6; f.x = Math.random() * innerWidth; }
      if (f.x < -6) f.x = innerWidth + 6;
      if (f.x > innerWidth + 6) f.x = -6;
      sctx.beginPath();
      sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      sctx.fillStyle = `rgba(255, 250, 240, ${f.a})`;
      sctx.fill();
    }
    snowRaf = requestAnimationFrame(tickSnow);
  }

  resizeSnow();
  tickSnow();
  addEventListener('resize', () => { resizeSnow(); });

  /* ---------------- 提示条 ---------------- */
  let toastTimer = 0;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  /* ---------------- 推门 ---------------- */
  let entered = false;
  function enter() {
    if (entered) return;
    entered = true;
    body.classList.add('entered');
    cancelAnimationFrame(snowRaf);
    setTimeout(() => { snow.style.display = 'none'; }, 1400);
    // 进屋先点亮圣诞树：交给小屋自己的按钮
    setTimeout(() => {
      const btn = doc() && doc().getElementById('btn-tree-toggle');
      if (btn && !btn.classList.contains('active')) btn.click();
    }, 6200);
  }
  $('#enterBtn').addEventListener('click', enter);
  addEventListener('keydown', (e) => {
    if (!entered && (e.key === 'Enter' || e.key === ' ')) enter();
  });

  function doc() {
    try { return frame.contentDocument; } catch (e) { return null; }
  }
  function tap(id) {
    const d = doc();
    if (!d) return false;
    const el = d.getElementById(id);
    if (!el) return false;
    el.click();
    return true;
  }

  /* ---------------- 礼盒照片 ---------------- */
  const KEY = 'parlour.gift.photos.v1';
  const gifts = Array.from(document.querySelectorAll('.gift'));
  let photos = JSON.parse(localStorage.getItem(KEY) || '[]');

  function renderGifts() {
    gifts.forEach((g, i) => {
      const box = g.querySelector('.gift-box');
      const data = photos[i];
      const old = box.querySelector('img');
      if (old) old.remove();
      const empty = box.querySelector('.gift-empty');
      if (data) {
        const img = document.createElement('img');
        img.src = data;
        img.alt = '礼物照片';
        box.appendChild(img);
        if (empty) empty.style.display = 'none';
      } else if (empty) {
        empty.style.display = '';
      }
    });
  }
  renderGifts();

  gifts.forEach((g) => {
    g.addEventListener('click', () => g.classList.toggle('open'));
    g.addEventListener('dragover', (e) => { e.preventDefault(); g.style.outline = '1px dashed rgba(255,214,150,.7)'; });
    g.addEventListener('dragleave', () => { g.style.outline = ''; });
    g.addEventListener('drop', async (e) => {
      e.preventDefault();
      g.style.outline = '';
      const file = e.dataTransfer.files && e.dataTransfer.files[0];
      if (!file || !file.type.startsWith('image/')) return;
      const data = await shrink(file);
      const i = Number(g.dataset.slot);
      photos[i] = data;
      localStorage.setItem(KEY, JSON.stringify(photos));
      renderGifts();
      g.classList.add('open');
      toast('照片放好了');
    });
  });

  function shrink(file, max = 900, quality = 0.86) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }

  $('#btnGift').addEventListener('click', () => $('#giftLayer').classList.add('show'));
  $('#glClose').addEventListener('click', () => $('#giftLayer').classList.remove('show'));
  $('#giftLayer').addEventListener('click', (e) => {
    if (e.target.id === 'giftLayer') $('#giftLayer').classList.remove('show');
  });

  /* ---------------- 书信 ---------------- */
  let letterPhoto = null;
  const lpFile = $('#lpFile');
  const lpNote = $('#lpNote');

  function openKeepsake() {
    const d = doc();
    if (!d) { toast('小屋还没加载完'); return false; }
    const panel = d.getElementById('heart-keepsake-panel');
    if (panel && !panel.hasAttribute('hidden')) return true;
    const btn = Array.from(d.querySelectorAll('button')).find((b) =>
      /爱心密码盒|纪念盒/.test((b.textContent || '') + (b.getAttribute('aria-label') || '') + (b.title || ''))
    );
    if (btn) { btn.removeAttribute('hidden'); btn.hidden = false; btn.click(); }
    return !!(panel && !panel.hasAttribute('hidden'));
  }

  function fillKeepsake() {
    const d = doc();
    if (!d) { toast('小屋还没加载完'); return; }
    const panel = d.getElementById('heart-keepsake-panel');
    if (!panel) return;
    const ta = panel.querySelector('textarea[name=letter]');
    const txt = $('#letterText').value.trim();
    if (ta && txt) {
      ta.value = txt;
      ta.dispatchEvent(new d.defaultView.Event('input', { bubbles: true }));
      ta.dispatchEvent(new d.defaultView.Event('change', { bubbles: true }));
    }
    const inp = panel.querySelector('input[type=file]');
    if (inp && letterPhoto) {
      const dt = new DataTransfer();
      dt.items.add(letterPhoto);
      inp.files = dt.files;
      inp.dispatchEvent(new d.defaultView.Event('change', { bubbles: true }));
    }
    lpNote.textContent = (txt ? '信写进去了' : '还没写字') + (letterPhoto ? ' · 照片也带过去了' : '') + '，密码你自己设。';
    toast('已填进爱心盒');
  }

  $('#btnLetter').addEventListener('click', () => {
    $('#letterPanel').classList.toggle('show');
  });
  $('#lpPhoto').addEventListener('click', () => lpFile.click());
  lpFile.addEventListener('change', () => {
    const f = lpFile.files && lpFile.files[0];
    if (f) { letterPhoto = f; lpNote.textContent = '照片已选：' + f.name; }
  });
  $('#lpOpen').addEventListener('click', () => {
    const ok = openKeepsake();
    lpNote.textContent = ok ? '密码盒打开了，密码自己设。' : '没有找到密码盒入口，先点一下茶几。';
  });
  $('#lpFill').addEventListener('click', () => { openKeepsake(); setTimeout(fillKeepsake, 450); });

  /* ---------------- 其它 ---------------- */
  $('#btnBack').addEventListener('click', () => {
    tap('btn-exit-table');
    toast('回到全景');
  });

  // 供手势模块调用
  window.parlour = {
    ready: () => !!doc(),
    tap,
    openKeepsake,
    toast,
    enter,
    isEntered: () => entered,
  };
})();
