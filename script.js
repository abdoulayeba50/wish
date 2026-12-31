/**
 * MINUIT 2027 — script.js
 * Expérience simple en 3 fichiers : scènes, personnalisation, partage, son, particules.
 */
(() => {
  'use strict';

  // ---------- State ----------
  const state = {
    name: '',
    current: 0,
    scenes: [],
    revealDone: false,
    toastTimer: null,
    audio: { ctx: null, master: null, on: false }
  };

  const STORAGE_KEY = 'minuit2027_name';
  const $ = (id) => document.getElementById(id);

  // ---------- Elements ----------
  const scenes = Array.from(document.querySelectorAll('.scene'));
  const progressFill = $('progress-fill');
  const progressText = $('progress-text');
  const nameForm = $('name-form');
  const nameInput = $('name-input');
  const nameError = $('name-error');
  const soundBtn = $('sound-btn');
  const toastEl = $('toast');

  const nameTargets = {
    immersion: $('name-immersion'),
    message: $('name-message'),
    letter: $('name-letter'),
    reveal: $('name-reveal'),
    final: $('name-final'),
    finalWrap: $('name-final-wrap')
  };

  // ---------- Utils ----------
  const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function sanitizeName(v) {
    return String(v || '')
      .replace(/[\u0000-\u001F\u007F<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 24);
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  // ---------- Name ----------
  function loadName() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) state.name = sanitizeName(saved);
    } catch (_) { /* ignore */ }
  }

  function saveName(name) {
    state.name = sanitizeName(name);
    try { localStorage.setItem(STORAGE_KEY, state.name); } catch (_) { /* ignore */ }
  }

  function applyName() {
    const n = state.name || 'toi';
    if (nameTargets.immersion) nameTargets.immersion.textContent = n;
    if (nameTargets.message) nameTargets.message.textContent = n;
    if (nameTargets.letter) nameTargets.letter.textContent = n;
    if (nameTargets.reveal) nameTargets.reveal.textContent = n;
    if (nameTargets.final) nameTargets.final.textContent = n;
    if (nameTargets.finalWrap) nameTargets.finalWrap.style.display = state.name ? 'inline' : 'none';
  }

  // ---------- Scenes ----------
  function sceneIndex(id) {
    return scenes.findIndex(s => s.id === id);
  }

  function updateProgress() {
    const total = scenes.length;
    const current = state.current + 1;
    const pct = (current / total) * 100;
    progressFill.style.width = pct + '%';
    progressText.textContent = String(current).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
  }

  function revealIn(scene) {
    const items = Array.from(scene.querySelectorAll('.reveal'));
    items.forEach(el => el.classList.remove('show'));
    const base = reduceMotion() ? 0 : 120;
    items.forEach((el, i) => {
      setTimeout(() => el.classList.add('show'), base + i * 130);
    });
  }

  function resetReveal(scene) {
    scene.querySelectorAll('.reveal').forEach(el => el.classList.remove('show'));
  }

  function goTo(index, opts = {}) {
    const next = Math.max(0, Math.min(index, scenes.length - 1));
    const currentScene = scenes[state.current];
    const nextScene = scenes[next];
    if (!nextScene) return;
    if (next === state.current && !opts.force) {
      revealIn(nextScene);
      return;
    }

    if (currentScene && currentScene !== nextScene) {
      currentScene.classList.remove('is-active');
      resetReveal(currentScene);
    }

    nextScene.classList.add('is-active');
    state.current = next;
    updateProgress();
    window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });

    const sceneName = nextScene.dataset.scene;
    if (sceneName !== 'intro') {
      setTimeout(() => revealIn(nextScene), reduceMotion() ? 0 : 120);
    } else {
      runIntro();
    }

    if (sceneName === 'name') {
      setTimeout(() => {
        if (nameInput && window.innerWidth > 700) nameInput.focus({ preventScroll: true });
      }, 500);
    }

    if (sceneName === 'reveal') triggerCelebration();
  }

  // ---------- Intro ----------
  function runIntro() {
    const intro = $('scene-intro');
    if (!intro) return;
    const items = Array.from(intro.querySelectorAll('.reveal'));
    items.forEach(el => el.classList.remove('show'));
    const delays = [400, 1200, 2600];
    items.forEach((el, i) => {
      const d = reduceMotion() ? 0 : (delays[i] || (400 + i * 600));
      setTimeout(() => el.classList.add('show'), d);
    });
  }

  // ---------- Form ----------
  function clearError() {
    nameError.textContent = '';
    nameError.classList.remove('is-visible');
  }
  function showError(msg) {
    nameError.textContent = msg;
    nameError.classList.add('is-visible');
  }

  function handleNameSubmit(e) {
    e.preventDefault();
    clearError();
    const name = sanitizeName(nameInput.value);
    if (!name) {
      showError('Dis-moi juste ton prénom, même un surnom.');
      nameInput.focus();
      return;
    }
    if (name.length < 2) {
      showError('Ajoute au moins 2 lettres.');
      nameInput.focus();
      return;
    }
    saveName(name);
    applyName();
    goTo(sceneIndex('scene-immersion'));
  }

  // ---------- Share ----------
  function getShareUrl() {
    return window.location.href.split('#')[0];
  }

  async function shareExperience() {
    const url = getShareUrl();
    const title = 'Minuit 2027 — Un message pour toi';
    const text = state.name
      ? `Un message pour accueillir 2027, avec une pensée pour ${state.name}.`
      : 'Un message pour accueillir 2027 avec douceur.';

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        showToast('Merci de partager ce moment.');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    copyLink(url);
  }

  function copyLink(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast('Lien copié. Tu peux le partager.'))
        .catch(() => fallbackCopy(text));
      return;
    }
    fallbackCopy(text);
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'absolute';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    document.body.removeChild(ta);
    showToast(ok ? 'Lien copié. Tu peux le partager.' : 'Impossible de copier le lien automatiquement.');
  }

  // ---------- Restart ----------
  function restart() {
    state.revealDone = false;
    clearError();
    goTo(sceneIndex('scene-intro'), { force: true });
    showToast('On reprend depuis le début.');
  }
  // ---------- Audio (simple ambient, no external file) ----------
  function ensureAudio() {
    if (state.audio.ctx) return true;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    try {
      const ctx = new Ctx();
      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);

      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const gainA = ctx.createGain();
      const gainB = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      oscA.type = 'sine';
      oscB.type = 'triangle';
      oscA.frequency.value = 130.81; // C3
      oscB.frequency.value = 196.00; // G3
      gainA.gain.value = 0.6;
      gainB.gain.value = 0.18;
      filter.type = 'lowpass';
      filter.frequency.value = 900;

      oscA.connect(gainA); gainA.connect(filter);
      oscB.connect(gainB); gainB.connect(filter);
      filter.connect(master);

      oscA.start();
      oscB.start();

      state.audio.ctx = ctx;
      state.audio.master = master;
      return true;
    } catch (_) {
      return false;
    }
  }

  function setAudio(on) {
    if (!ensureAudio()) {
      showToast("Le son n'est pas disponible sur cet appareil.");
      return;
    }
    const { ctx, master } = state.audio;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const target = on ? 0.03 : 0.0001;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.exponentialRampToValueAtTime(target, now + 0.8);
    state.audio.on = !!on;
    soundBtn.classList.toggle('is-on', state.audio.on);
    soundBtn.setAttribute('aria-pressed', state.audio.on ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', state.audio.on ? 'Couper le son' : 'Activer le son');
  }

  function toggleAudio() {
    setAudio(!state.audio.on);
  }

  // ---------- Canvas particles ----------
  const canvas = $('fx-canvas');
  const ctx2d = canvas ? canvas.getContext('2d') : null;
  let W = 0, H = 0, dpr = 1, raf = null, particles = [], bursts = [], lastT = 0;

  function resizeCanvas() {
    if (!canvas || !ctx2d) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rand(min, max) { return Math.random() * (max - min) + min; }

  function makeParticle(randomY) {
    const gold = Math.random() < 0.28;
    return {
      x: rand(0, W),
      y: randomY ? rand(0, H) : H + rand(10, 80),
      r: rand(0.6, 2.2),
      vx: rand(-0.12, 0.12),
      vy: -rand(0.08, 0.28),
      a: rand(0.08, 0.38),
      base: rand(0.08, 0.38),
      tw: rand(0.002, 0.01),
      phase: rand(0, Math.PI * 2),
      c: gold ? [214,178,110] : [210,220,235]
    };
  }

  function buildParticles() {
    particles = [];
    if (!W || !H) return;
    let count = Math.floor((W * H) / 20000);
    count = Math.max(24, Math.min(count, 80));
    if (W < 600) count = Math.min(count, 38);
    for (let i = 0; i < count; i++) particles.push(makeParticle(true));
  }

  function spawnBurst() {
    if (reduceMotion() || !ctx2d) return;
    const ox = W * 0.5;
    const oy = H * 0.38;
    const count = W < 600 ? 60 : 120;
    const palette = [[214,178,110],[234,215,168],[245,241,234],[191,155,90],[243,230,200]];
    for (let i = 0; i < count; i++) {
      const angle = rand(-Math.PI, 0);
      const speed = rand(1.2, 5);
      const conf = Math.random() < 0.45;
      const col = palette[Math.floor(Math.random() * palette.length)];
      bursts.push({
        x: ox + rand(-35, 35),
        y: oy + rand(-15, 15),
        vx: Math.cos(angle) * speed * rand(0.7, 1.4) + rand(-0.5, 0.5),
        vy: Math.sin(angle) * speed * rand(0.8, 1.2) - rand(0.5, 2),
        g: rand(0.012, 0.032),
        fr: rand(0.985, 0.995),
        r: conf ? rand(2, 4) : rand(1, 2.6),
        w: conf ? rand(4, 9) : 0,
        h: conf ? rand(6, 12) : 0,
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.08, 0.08),
        a: rand(0.55, 0.95),
        decay: rand(0.0018, 0.004),
        col, conf, life: 0, max: rand(200, 380)
      });
    }
  }

  function step(dt) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.phase += p.tw * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a = p.base + Math.sin(p.phase) * 0.08;
      if (p.a < 0.03) p.a = 0.03;
      if (p.a > 0.55) p.a = 0.55;
      if (p.y < -20) { particles[i] = makeParticle(false); particles[i].y = H + rand(10, 60); }
      if (p.x < -20) p.x = W + 20;
      if (p.x > W + 20) p.x = -20;
    }
    if (bursts.length) {
      const next = [];
      for (let i = 0; i < bursts.length; i++) {
        const b = bursts[i];
        b.life += dt * 0.06;
        b.vx *= b.fr; b.vy *= b.fr; b.vy += b.g * dt;
        b.x += b.vx * dt * 0.6; b.y += b.vy * dt * 0.6;
        b.rot += b.vr * dt * 0.06;
        b.a -= b.decay * dt * 0.06;
        if (b.a > 0.02 && b.life < b.max && b.y < H + 80) next.push(b);
      }
      bursts = next;
    }
  }

  function draw() {
    ctx2d.clearRect(0, 0, W, H);
    for (const p of particles) {
      ctx2d.beginPath();
      ctx2d.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${p.a.toFixed(3)})`;
      ctx2d.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx2d.fill();
    }
    for (const b of bursts) {
      ctx2d.save();
      ctx2d.globalAlpha = Math.max(0, b.a);
      ctx2d.translate(b.x, b.y);
      ctx2d.rotate(b.rot);
      ctx2d.fillStyle = `rgb(${b.col[0]},${b.col[1]},${b.col[2]})`;
      if (b.conf) ctx2d.fillRect(-b.w/2, -b.h/2, b.w, b.h * 0.45);
      else { ctx2d.beginPath(); ctx2d.arc(0, 0, b.r, 0, Math.PI * 2); ctx2d.fill(); }
      ctx2d.restore();
    }
  }

  function loop(t) {
    if (!ctx2d) return;
    if (!lastT) lastT = t;
    let dt = t - lastT;
    if (dt > 48) dt = 48;
    lastT = t;
    step(dt);
    draw();
    raf = window.requestAnimationFrame(loop);
  }

  function startCanvas() {
    if (!canvas || !ctx2d || reduceMotion()) return;
    resizeCanvas();
    buildParticles();
    if (!raf) raf = window.requestAnimationFrame(loop);
  }

  function stopCanvas() {
    if (raf) { window.cancelAnimationFrame(raf); raf = null; }
  }

  function triggerCelebration() {
    if (state.revealDone) return;
    state.revealDone = true;
    spawnBurst();
    setTimeout(() => spawnBurst(), 700);
    setTimeout(() => spawnBurst(), 1200);
  }
  // ---------- Events ----------
  function bindEvents() {
    $('btn-start').addEventListener('click', () => {
      if (state.name && nameInput) nameInput.value = state.name;
      goTo(sceneIndex('scene-name'));
    });

    nameForm.addEventListener('submit', handleNameSubmit);
    nameInput.addEventListener('input', clearError);

    $('btn-to-message').addEventListener('click', () => goTo(sceneIndex('scene-message')));
    $('btn-to-reveal').addEventListener('click', () => goTo(sceneIndex('scene-reveal')));
    $('btn-to-final').addEventListener('click', () => goTo(sceneIndex('scene-final')));

    $('btn-restart').addEventListener('click', restart);
    soundBtn.addEventListener('click', toggleAudio);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') toastEl.classList.remove('show');
    });

    window.addEventListener('resize', () => {
      clearTimeout(window.__minuitResize);
      window.__minuitResize = setTimeout(() => {
        if (!canvas || !ctx2d) return;
        const oldW = W;
        resizeCanvas();
        if (Math.abs(oldW - W) > 80) buildParticles();
      }, 150);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopCanvas();
      else if (!reduceMotion()) { if (!raf) { lastT = 0; raf = window.requestAnimationFrame(loop); } }
    });
  }

  // ---------- Init ----------
  function init() {
    state.scenes = scenes;
    loadName();
    applyName();
    if (state.name && nameInput) nameInput.value = state.name;

    // Setup initial state
    scenes.forEach((s, i) => {
      s.classList.toggle('is-active', i === 0);
      if (i !== 0) resetReveal(s);
    });
    state.current = 0;
    updateProgress();
    bindEvents();
    startCanvas();
    runIntro();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
