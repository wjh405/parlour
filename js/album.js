/* 松影平安夜 · 十五个礼盒相册 */
(() => {
  const PHOTOS = [
    { src: 'assets/photos/p-5dc4b9a6d6.jpg', text: '每年伊始都是我的生日；今年的蜡烛，是你陪着吹的。' },
    { src: 'assets/photos/p-c0476f66a7.jpg', text: '冬天很冷，木栈道很长，你在我旁边，就都还好。' },
    { src: 'assets/photos/p-58e06c8a10.jpg', text: '念叨了很久的海边，终于从「以后」变成了「那天」。' },
    { src: 'assets/photos/p-502adfb37e.jpg', text: '别的不敢说，站在你旁边这件事，我越做越熟练。' },
    { src: 'assets/photos/p-bd13360839.jpg', text: '秋天把整条路都镀成金色，我刚好站在你身边。' },
    { src: 'assets/photos/p-47c70a4f08.jpg', text: '花开得最好的那天，我们也都刚好在最好的年纪。' },
    { src: 'assets/photos/p-a0d53c7afb.jpg', text: '表哥的婚礼上你抢到了捧花，我看见了，也记住了。' },
    { src: 'assets/photos/p-bb00a89fe8.jpg', text: '满屋子的颜色都在抢镜，我的镜头只找得到你。' },
    { src: 'assets/photos/p-c64913beec.jpg', text: '从这天起家里多了一只猫，我的相册少了一半江山。' },
    { src: 'assets/photos/p-f68687d729.jpg', text: '北海的风把你的裙角吹起来，也把这个下午吹进了我的收藏。' },
    { src: 'assets/photos/p-045037c00a.jpg', text: '换上赛车服才明白，最想赢的那一场，是载着你绕一圈。' },
    { src: 'assets/photos/p-7c266352fb.jpg', text: '过年给你买的那束花比你人还大，你说抱不动，还是抱回了家。' },
    { src: 'assets/photos/p-350b3c5aec.jpg', text: '我的两个宝贝，一个在怀里，一个在镜头后面。' },
    { src: 'assets/photos/p-979906a718.jpg', text: '生日那天我们在立交桥下走了很久，灯很亮，话不多，刚刚好。' },
    { src: 'assets/photos/p-f4e60a6af3.jpg', text: '第 1000 天。人生能有几个一千天，好在第一个是和你过的。' },
  ];

  const album = document.getElementById('album');
  const gift = document.getElementById('gift');
  const img = document.getElementById('photoImg');
  const capText = document.getElementById('capText');
  const capIndex = document.getElementById('capIndex');
  const progBar = document.getElementById('progBar');
  const btnPrev = document.getElementById('albPrev');
  const btnNext = document.getElementById('albNext');
  const btnOpen = document.getElementById('openAlbum');
  const btnClose = document.getElementById('albClose');

  let index = 0;
  let opened = false;
  let busy = false;

  /* ---------------- 音效（WebAudio 合成，不依赖文件） ---------------- */
  let ctx = null;
  function audio() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, gain, type = 'sine', delay = 0) {
    const ac = audio();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  const sfxOpen = () => { tone(320, 0.28, 0.09, 'triangle'); tone(1180, 0.34, 0.05, 'sine', 0.05); };
  const sfxClose = () => { tone(240, 0.22, 0.07, 'triangle'); };
  const sfxFlip = () => { tone(760, 0.10, 0.045, 'sine'); };

  /* ---------------- 渲染 ---------------- */
  function render(fade) {
    const item = PHOTOS[index];
    if (fade) {
      gift.classList.remove('open');
      setTimeout(() => {
        img.src = item.src;
        capText.textContent = item.text;
        capIndex.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(PHOTOS.length).padStart(2, '0');
        progBar.style.width = ((index + 1) / PHOTOS.length) * 100 + '%';
        setTimeout(() => { gift.classList.add('open'); sfxFlip(); }, 260);
      }, 340);
    } else {
      img.src = item.src;
      capText.textContent = item.text;
      capIndex.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(PHOTOS.length).padStart(2, '0');
      progBar.style.width = ((index + 1) / PHOTOS.length) * 100 + '%';
    }
  }

  /* ---------------- 开合 ---------------- */
  function open() {
    if (opened) return;
    opened = true;
    audio();
    album.classList.add('show');
    const first = !img.src;
    render(false);
    setTimeout(() => { gift.classList.add('open'); sfxOpen(); }, first ? 420 : 120);
  }
  function close() {
    if (!opened) return;
    opened = false;
    sfxClose();
    gift.classList.remove('open');
    setTimeout(() => album.classList.remove('show'), 260);
  }
  function toggle() { opened ? close() : open(); }

  /* ---------------- 切换 ---------------- */
  function go(delta, silent) {
    if (busy) return;
    busy = true;
    const n = (index + delta + PHOTOS.length) % PHOTOS.length;
    if (!silent) sfxFlip();
    gift.classList.remove('open');
    setTimeout(() => {
      index = n;
      const item = PHOTOS[index];
      img.src = item.src;
      capText.textContent = item.text;
      capIndex.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(PHOTOS.length).padStart(2, '0');
      progBar.style.width = ((index + 1) / PHOTOS.length) * 100 + '%';
      setTimeout(() => { gift.classList.add('open'); busy = false; }, 300);
    }, 300);
  }
  function next() { go(1); }
  function prev() { go(-1); }

  /* ---------------- 事件 ---------------- */
  btnOpen.addEventListener('click', open);
  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click', (e) => { e.stopPropagation(); prev(); });
  btnNext.addEventListener('click', (e) => { e.stopPropagation(); next(); });
  gift.addEventListener('click', () => {
    if (gift.classList.contains('open')) { gift.classList.remove('open'); sfxClose(); }
    else { gift.classList.add('open'); sfxOpen(); }
  });

  addEventListener('keydown', (e) => {
    if (!opened) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });

  /* ---------------- 对外接口（供手势层调用） ---------------- */
  window.album = {
    isOpen: () => opened,
    open,
    close,
    toggle,
    next,
    prev,
    index: () => index + 1,
    total: PHOTOS.length,
  };

  /* ---------------- 进屋淡入 ---------------- */
  const frame = document.getElementById('parlour');
  function reveal() { setTimeout(() => document.body.classList.add('in'), 260); }
  frame.addEventListener('load', reveal);
  setTimeout(reveal, 4200);

  document.getElementById('back').addEventListener('click', () => {
    document.body.classList.remove('in');
    setTimeout(() => { location.href = 'cover-window.html'; }, 900);
  });
})();

