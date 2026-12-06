/* 松影平安夜 · 背景音乐（八音盒音色，纯合成，无需音频文件） */
(() => {
  const KEY = 'parlour.bgm.on';
  let ac = null;
  let master = null;
  let timer = null;
  let nextTime = 0;
  let step = 0;
  let on = false;

  /* 旋律：A 小调五声，四小节循环，每小节 4 拍，54 BPM */
  const BEAT = 60 / 54;
  const MELODY = [
    // [拍, 半音相对 A4 的偏移]
    [0, 12], [1, 15], [2, 19], [3, 17],
    [4, 15], [5, 12], [6, 10], [7, 12],
    [8, 8], [9, 12], [10, 15], [11, 12],
    [12, 10], [13, 14], [14, 17], [15, 10],
  ];
  const BASS = [[0, -12], [4, -16], [8, -5], [12, -2]];
  const BASE = 440;

  const hz = (semi) => BASE * Math.pow(2, semi / 12);

  function makeCtx() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.gain.value = 0;
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -22;
      comp.ratio.value = 3;
      master.connect(comp).connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  /* 八音盒单音 */
  function pluck(freq, when, dur, gain = 0.5) {
    const t = when;
    const partials = [
      [1, 1.0], [2, 0.35], [3, 0.14], [4.2, 0.06],
    ];
    for (const [mul, amp] of partials) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * mul;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain * amp * 0.5, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }
  }

  function bell(freq, when, dur) {
    pluck(freq, when, dur, 0.55);
  }

  function bassNote(freq, when, dur) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.16, when + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(g).connect(master);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  function scheduler() {
    if (!on) return;
    const lookahead = 0.6;
    while (nextTime < ac.currentTime + lookahead) {
      const bar = Math.floor(step / 16) % 4;
      const i = step % 16;
      const m = MELODY[i];
      if (m) bell(hz(m[1]), nextTime, 2.2);

      // 每小节第一拍轻扫一个高八度
      if (i === 0) {
        const b = BASS[bar];
        if (b) bassNote(hz(b[1]), nextTime, BEAT * 3.6);
        bell(hz(MELODY[(i + 2) % 16][1] + 12), nextTime + 0.02, 1.4);
      }
      nextTime += BEAT / 4;
      step++;
    }
    timer = setTimeout(scheduler, 120);
  }

  function start() {
    if (on) return;
    if (!makeCtx()) return;
    on = true;
    nextTime = ac.currentTime + 0.15;
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setValueAtTime(0.0001, ac.currentTime);
    master.gain.exponentialRampToValueAtTime(0.5, ac.currentTime + 2.4);
    step = 0;
    scheduler();
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    document.documentElement.classList.add('bgm-on');
  }

  function stop() {
    if (!on) return;
    on = false;
    clearTimeout(timer);
    if (ac && master) {
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.setValueAtTime(master.gain.value, ac.currentTime);
      master.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.8);
    }
    try { sessionStorage.setItem(KEY, '0'); } catch (e) {}
    document.documentElement.classList.remove('bgm-on');
  }

  function toggle() { on ? stop() : start(); }

  /* 页面加载后：先试自动播（同源已交互过时浏览器可能放行），不行就等第一次交互 */
  function boot() {
    const want = (() => { try { return sessionStorage.getItem(KEY) !== '0'; } catch (e) { return true; } })();
    if (!want) return;
    const tryStart = () => {
      start();
      if (ac && ac.state === 'running' && on) {
        removeEventListener('pointerdown', tryStart);
        removeEventListener('keydown', tryStart);
      }
    };
    start();
    if (!(ac && ac.state === 'running')) {
      // 被浏览器拦了，等用户第一次操作
      addEventListener('pointerdown', tryStart, { once: false });
      addEventListener('keydown', tryStart, { once: false });
    }
  }

  window.bgm = { start, stop, toggle, isOn: () => on, boot };

  /* 右下角音符开关 */
  function injectButton() {
    if (document.getElementById('bgmBtn')) return;
    const b = document.createElement('div');
    b.id = 'bgmBtn';
    b.textContent = '♪ 音乐';
    b.style.cssText = [
      'position:fixed', 'right:24px', 'bottom:20px', 'z-index:95',
      'cursor:pointer', 'user-select:none', 'font-size:11px',
      'letter-spacing:.24em', 'transition:color .3s',
      'font-family:"Songti SC","STSong","SimSun",serif',
    ].join(';');
    const paint = () => {
      b.style.color = on ? 'rgba(255,215,154,.8)' : 'rgba(246,236,221,.28)';
    };
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      toggle();
      paint();
    });
    document.body.appendChild(b);
    paint();
    setInterval(paint, 900);
  }

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', injectButton);
  else injectButton();

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
  else boot();
})();
