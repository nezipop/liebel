// main.js -- the page: load the disk, run the MZ-2000 at its own speed, draw the screen, keys
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('screen'), ctx = canvas.getContext('2d');
  // the MZ screen is drawn into src (640 x 400), blown up by a whole number into big (sharp dots),
  // then shrunk smoothly onto the page canvas, which has as many pixels as the screen shows (even line widths)
  const src = document.createElement('canvas'); src.width = 640; src.height = 400;
  const sctx = src.getContext('2d'), img = sctx.createImageData(640, 400), out32 = new Uint32Array(img.data.buffer);
  const line32 = new Uint32Array(640 * 200);
  const big = document.createElement('canvas'), bctx = big.getContext('2d');
  const msg = $('msg');
  const params = new URLSearchParams(location.search);
  const LANG = params.get('lang') === 'en' ? 'en' : 'ja';
  const DISK = LANG === 'en' ? 'disk/LIEBEL_EN.d88' : 'disk/LIEBEL.d88';
  const SAVEKEY = 'liebel-web-save-' + LANG;
  // the page in English for ?lang=en (the game itself is the English disk)
  const EN = {
    h1: 'Chronicles of Liebel<small>Web version (preview)</small>',
    sub: 'The MZ-2000 / MZ-2200 disk, running as it is in your browser',
    cancel: 'Cancel', ok: 'OK', reset: 'Reset', vol: 'Volume',
    t_move: 'Move the cursor', tenkey: 'ten-key', t_ok: 'OK (also skips a tune)', t_okbtn: 'the OK button',
    foot: 'Chronicles of Liebel Ver 1.02 &copy; 2026 NEZIPOP (the game and this web version were made with AI, Claude) · ' +
      'the sound starts after a key press or a click · your saves stay in this browser<br>' +
      'No Sharp ROM is used (the start-up is our own). The letters are made from GNU Unifont JP (SIL OFL 1.1; its kana come from the public domain Izumi font). ' +
      'MZ is a trademark of Sharp Corporation.'
  };
  const T = (ja, en) => LANG === 'en' ? en : ja;
  if (LANG === 'en') {
    document.documentElement.lang = 'en';
    document.title = 'Chronicles of Liebel - web version (preview)';
    for (const el of document.querySelectorAll('[data-i18n]')) { const v = EN[el.dataset.i18n]; if (v) el.innerHTML = v; }
  }
  // the language links: the current one is plain; the one-file version has one disk inside, so no links
  for (const a of document.querySelectorAll('#langs a')) a.classList.toggle('cur', a.dataset.lang === LANG);
  if (window.LIEBEL_D88_B64) $('langs').hidden = true;
  const FONT8 = params.get('font') === '8';          // ?font=8: the first 8 x 8 letters
  let mz = null, disk0 = null, speed = 1, last = 0, running = false;

  // ---- sound: starts at the first key press or click (browsers allow sound only after one) ----
  const audio = new SpeakerAudio();
  window.mzaudio = audio;                           // for looking inside from the console
  const LEAD = 0.09;                                 // seconds of sound made ahead (= how late the sound is)
  let soundOn = true, synced = false;
  try { soundOn = localStorage.getItem('liebel-web-sound') !== 'off'; } catch (e) { /* ignore */ }
  try { const v = +localStorage.getItem('liebel-web-vol'); if (v > 0 && v <= 1) audio.setVolume(v); } catch (e) { /* ignore */ }
  function wake() { if (soundOn) audio.start(); }
  window.addEventListener('keydown', wake, true);
  window.addEventListener('pointerdown', wake, true);
  // the machine follows the clock of the sound when the sound plays; the page's clock otherwise
  function audioClock() { return soundOn && speed === 1 && audio.running; }

  // ---- keys: PC key -> (row, bit) of the MZ-2000 key matrix ----
  const T2 = [2, 0x04], T4 = [2, 0x10], T5 = [2, 0x20], T6 = [2, 0x40], T8 = [1, 0x04], SP = [3, 0x02];
  const KEYMAP = {
    ArrowUp: T8, ArrowDown: T2, ArrowLeft: T4, ArrowRight: T6,
    Numpad8: T8, Numpad2: T2, Numpad4: T4, Numpad6: T6, Numpad5: T5,
    // decide: the game takes ten-key 0, SPACE and CR alike, but only SPACE stops a tune,
    // so every decide key (and the decide button) is sent as SPACE
    KeyZ: SP, Numpad0: SP, Space: SP, Enter: SP, NumpadEnter: SP,
    KeyX: T5, Escape: T5, Backspace: T5,
    KeyL: [5, 0x10], KeyT: [6, 0x10],
    Digit0: [8, 0x01], Digit1: [8, 0x02], Digit2: [8, 0x04], Digit3: [8, 0x08], Digit4: [8, 0x10], Digit5: [8, 0x20], Digit6: [8, 0x40], Digit7: [8, 0x80]
  };
  const held = new Set();
  function syncKeys() {
    if (!mz) return;
    mz.keys.fill(0);
    for (const code of held) { const k = KEYMAP[code]; if (k) mz.keys[k[0]] |= k[1]; }
  }
  function press(code, down) {
    if (down) held.add(code); else held.delete(code);
    syncKeys();
  }
  window.addEventListener('keydown', e => {
    if (!KEYMAP[e.code] || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); press(e.code, true);
  });
  window.addEventListener('keyup', e => { if (KEYMAP[e.code]) { e.preventDefault(); press(e.code, false); } });
  window.addEventListener('blur', () => { held.clear(); syncKeys(); });
  // the buttons on the page (touch / mouse)
  for (const b of document.querySelectorAll('[data-key]')) {
    const code = b.dataset.key;
    const dn = e => { e.preventDefault(); b.classList.add('on'); press(code, true); };
    const up = e => { e.preventDefault(); b.classList.remove('on'); press(code, false); };
    b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', e => e.preventDefault());
  }

  // ---- saves: the sectors the game wrote are kept in the browser and put back onto the disk at the next start ----
  function loadSaves(fdc) {
    try {
      const s = JSON.parse(localStorage.getItem(SAVEKEY) || '{}');
      for (const off in s) {
        const bin = atob(s[off]);
        if (bin.length === 256 && +off + 256 <= fdc.d.length) for (let i = 0; i < 256; i++) fdc.d[+off + i] = bin.charCodeAt(i);
      }
    } catch (e) { /* no storage: the saves live until the page is closed */ }
  }
  function keepSaves(fdc) {
    fdc.onwrite = () => {
      try {
        const s = JSON.parse(localStorage.getItem(SAVEKEY) || '{}');
        s[fdc.wsec] = btoa(String.fromCharCode.apply(null, fdc.d.subarray(fdc.wsec, fdc.wsec + 256)));
        localStorage.setItem(SAVEKEY, JSON.stringify(s));
      } catch (e) { /* ignore */ }
    };
  }

  // ---- run ----
  function fit() {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const k = Math.max(1, Math.ceil(w / 640));
    if (big.width !== 640 * k) { big.width = 640 * k; big.height = 400 * k; }
    if (mz) present();
  }
  function present() {
    bctx.imageSmoothingEnabled = false;
    bctx.drawImage(src, 0, 0, big.width, big.height);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(big, 0, 0, canvas.width, canvas.height);
  }
  function draw() {
    if (FONT8) {
      mz.render(line32, MZFONT);
      for (let y = 0; y < 200; y++) {                 // each of the 200 lines twice: 640 x 400
        const row = line32.subarray(y * 640, y * 640 + 640);
        out32.set(row, y * 1280); out32.set(row, y * 1280 + 640);
      }
    } else mz.render400(out32, MZFONT16);
    sctx.putImageData(img, 0, 0);
    present();
    mz.dirty = false;
  }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
  window.addEventListener('resize', fit);
  fit();
  let looping = false;
  function frame(now) {
    if (!running) { looping = false; return; }
    const dt = Math.min(now - last, 50); last = now;
    try {
      if (audioClock()) {
        if (!synced) { audio.resync(mz.cpu.t); synced = true; }
        const need = Math.min(audio.rate * LEAD - audio.queued, audio.rate * 0.1);
        if (need > 0) { mz.run(need * MZ2000.CPU_HZ / audio.rate); audio.flush(mz.cpu.t); }
      } else {
        if (synced) { audio.stop(); synced = false; }
        mz.run(dt * (MZ2000.CPU_HZ / 1000) * speed);
      }
    } catch (e) {
      running = false; looping = false; msg.textContent = T('止まりました: ', 'Stopped: ') + e.message; msg.hidden = false; return;
    }
    if (mz.dirty) draw();
    requestAnimationFrame(frame);
  }
  function start(d88) {
    try {
      mz = new MZ2000(d88, { seed: (Date.now() & 0x7fffffff) | 1 });
    } catch (e) { msg.textContent = e.message; msg.hidden = false; return; }
    loadSaves(mz.fdc); keepSaves(mz.fdc);
    mz.onspeaker = (t, v) => audio.write(t, v);
    audio.stop(); audio.level = 0; synced = false;
    window.mz = mz;                                 // for looking inside from the console
    msg.hidden = true; $('pick').hidden = true;
    held.clear(); syncKeys(); draw();
    running = true; last = performance.now();
    if (!looping) { looping = true; requestAnimationFrame(frame); }
    canvas.focus();
  }
  $('reset').addEventListener('click', () => { if (disk0) start(disk0); });
  $('fast').addEventListener('click', () => {
    speed = speed === 1 ? 4 : 1;
    $('fast').textContent = speed === 1 ? T('早送り ×4', 'Fast ×4') : T('等速に戻す', 'Normal speed'); $('fast').classList.toggle('on', speed !== 1);
    soundLabel();
  $('fast').textContent = T('早送り ×4', 'Fast ×4');
  });
  function soundLabel() {
    const b = $('sound');
    b.textContent = !soundOn ? T('音 なし', 'Sound off') : speed !== 1 ? T('音 あり(早送り中は消音)', 'Sound on (muted while fast)') : T('音 あり', 'Sound on');
    b.classList.toggle('on', soundOn);
  }
  $('sound').addEventListener('click', () => {
    soundOn = !soundOn;
    try { localStorage.setItem('liebel-web-sound', soundOn ? 'on' : 'off'); } catch (e) { /* ignore */ }
    if (soundOn) audio.start();
    soundLabel();
  $('fast').textContent = T('早送り ×4', 'Fast ×4');
  });
  $('vol').value = Math.round(audio.vol * 100);
  $('vol').addEventListener('input', e => {
    const v = e.target.value / 100; audio.setVolume(v);
    try { localStorage.setItem('liebel-web-vol', String(v)); } catch (er) { /* ignore */ }
  });
  soundLabel();
  $('fast').textContent = T('早送り ×4', 'Fast ×4');
  // the machine starts at the first click or key press, so that the sound can play from the very start
  function boot(buf) {
    disk0 = new Uint8Array(buf);
    msg.innerHTML = T('<div class="go"><b>▶ クリックで始める</b><span>(どのキーでも始まります)</span></div>',
      '<div class="go"><b>▶ Click to start</b><span>(or press any key)</span></div>');
    msg.hidden = false;
    const go = e => {
      if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey)) return;
      e.preventDefault(); e.stopPropagation();
      window.removeEventListener('keydown', go, true); window.removeEventListener('pointerdown', go, true);
      if (e.type === 'pointerdown') {                // the click that follows starts nothing else (a button under it)
        const swallow = c => { c.preventDefault(); c.stopPropagation(); };
        window.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', swallow, true), 1000);
      }
      if (soundOn) audio.start();
      start(disk0);
    };
    window.addEventListener('keydown', go, true); window.addEventListener('pointerdown', go, true);
  }
  $('file').addEventListener('change', e => { const f = e.target.files[0]; if (f) f.arrayBuffer().then(boot); });

  // ---- the disk: built into the page (the one-file version), or fetched from disk/ ----
  if (window.LIEBEL_D88_B64) {
    const bin = atob(window.LIEBEL_D88_B64), d = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) d[i] = bin.charCodeAt(i);
    boot(d.buffer);
  } else {
    msg.textContent = T('ディスクを読んでいます…', 'Reading the disk…'); msg.hidden = false;
    fetch(DISK).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(boot).catch(() => {
      msg.textContent = T('ディスク (' + DISK + ') を読めませんでした。手元の LIEBEL.d88 を選んでください。', 'Could not read the disk (' + DISK + '). Please choose your LIEBEL_EN.d88.');
      $('pick').hidden = false;
    });
  }
})();
