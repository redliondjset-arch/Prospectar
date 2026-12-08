/* Tulha · hero do coado guiado por scroll, vitrine, cardápio, coar, reserva */
(() => {
  'use strict';

  // Quando o vídeo do hero existir, preencha os caminhos e o tamanho real em bytes.
  const CONFIG = {
    video: '',            // ex.: 'assets/hero-scrub.mp4'
    poster: '',           // ex.: 'assets/hero-poster.jpg'
    videoBytes: 6000000
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (p, e0, e1) => { const t = clamp((p - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- pausa em aba escondida ---------- */
  document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', document.hidden));

  /* ---------- navegação sólida depois do topo ---------- */
  const nav = $('.nav');
  let navSolid = null;
  function updateNav() {
    const s = scrollY > innerHeight * 0.6;
    if (s !== navSolid) { navSolid = s; nav.classList.toggle('solid', s); }
  }
  addEventListener('scroll', updateNav, { passive: true });
  updateNav();

  /* ---------- divisão de títulos em palavras e caracteres ---------- */
  $$('.split').forEach((el, n) => {
    const r = rng(101 + n * 17);
    const full = el.textContent.replace(/\s+/g, ' ').trim();
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = full;
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    let wi = 0;
    const words = [];
    [...el.childNodes].forEach(node => {
      const isEm = node.nodeType === 1 && node.tagName === 'EM';
      const host = isEm ? document.createElement('em') : document.createDocumentFragment();
      const parts = node.textContent.split(/(\s+)/);
      parts.forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { host.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span');
        w.className = 'w';
        [...part].forEach(ch => { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c); });
        words.push(w);
        host.appendChild(w);
      });
      vis.appendChild(host);
    });
    words.forEach((w, i) => { w.style.setProperty('--th', (i / Math.max(1, words.length) * 0.5 + r() * 0.05).toFixed(3)); wi++; });
    el.textContent = '';
    el.append(sr, vis);
  });

  /* =================== HERO =================== */
  const hero = $('#hero');
  const stage = $('.stage');
  const scene = $('.scene');
  const video = $('#heroVideo');
  const hud = $('.hud');
  const hudVal = $('.hud-val');
  const cue = $('.cue');
  const ring = $('.cue .ring');
  const bands = $$('.band').map((el, i, all) => ({
    el, a: +el.dataset.a, b: +el.dataset.b, first: i === 0, last: i === all.length - 1,
    ramp: el.dataset.ramp ? +el.dataset.ramp : null, op: -1, k: -1
  }));

  function heroProgress() {
    const r = hero.getBoundingClientRect();
    const range = hero.offsetHeight - innerHeight;
    return range > 0 ? clamp(-r.top / range, 0, 1) : 1;
  }

  // a cena ilustrada: cada variável escrita só quando muda
  const sceneCache = {};
  function setVar(el, cache, name, v) {
    const s = v.toFixed(3);
    if (cache[name] !== s) { cache[name] = s; el.style.setProperty(name, s); }
  }
  function updateScene(p) {
    setVar(scene, sceneCache, '--p', p);
    setVar(scene, sceneCache, '--dr', smooth(p, 0.0, 0.08));
    setVar(scene, sceneCache, '--dr-o', 1 - smooth(p, 0.07, 0.1));
    setVar(scene, sceneCache, '--st', smooth(p, 0.06, 0.2));
    setVar(scene, sceneCache, '--so', 1 - smooth(p, 0.86, 0.95));
    setVar(scene, sceneCache, '--fl', smooth(p, 0.15, 0.85));
    setVar(scene, sceneCache, '--sm', smooth(p, 0.3, 0.6));
  }

  // legendas em faixas
  let loadK = 0;
  function updateCaptions(p) {
    bands.forEach(b => {
      const f = Math.min(0.02, (b.b - b.a) / 3);
      const inO = b.first ? 1 : smooth(p, b.a, b.a + f);
      const outO = b.last ? 0 : smooth(p, b.b - f, b.b);
      let op = inO * (1 - outO);
      if (b.first) op = Math.max(op * (p <= b.b ? 1 : 0), 0) ;
      const ramp = b.ramp || Math.min(0.025, (b.b - b.a) * 0.35);
      let k = clamp((p - b.a) / ramp, 0, 1);
      if (b.first) k = Math.max(k, loadK);
      if (b.first && p > b.b) op = 0;
      if (Math.abs(op - b.op) > 0.004 || (op === 0) !== (b.op === 0)) {
        b.op = op; b.el.style.opacity = op.toFixed(3);
        b.el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
      }
      if (Math.abs(k - b.k) > 0.008 || (k === 1 && b.k !== 1)) { b.k = k; b.el.style.setProperty('--k', k.toFixed(3)); }
    });
  }

  // contador do coado no HUD, limitado a ~10Hz e só na mudança
  let lastLabel = '', lastLabelAt = 0, hudOn = null;
  function updateHud(p, now) {
    const on = p > 0.05 && p < 0.97;
    if (on !== hudOn) { hudOn = on; hud.classList.toggle('on', on); }
    if (now - lastLabelAt < 100) return;
    const secs = Math.round(p * 240);
    const txt = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
    if (txt === lastLabel) return;
    lastLabel = txt; lastLabelAt = now; hudVal.textContent = txt;
  }
  let cueGone = null;
  function updateCue(p) {
    const g = p > 0.03;
    if (g !== cueGone) { cueGone = g; cue.classList.toggle('gone', g); }
  }

  // loop rAF que descansa
  let target = 0, shown = 0, rafId = null, lastTick = 0, heroOnScreen = true;
  function tick(now) {
    const dt = Math.min(100, now - (lastTick || now));
    lastTick = now;
    const k = 0.16;
    shown += (target - shown) * (1 - Math.pow(1 - k, dt / 16.667));
    if (Math.abs(target - shown) < 0.0005) { shown = target; rafId = null; lastTick = 0; }
    else rafId = requestAnimationFrame(tick);
    if (videoReady) requestSeek(shown * video.duration);
    updateScene(shown);
    updateCaptions(shown);
    updateHud(shown, now);
    updateCue(shown);
  }
  function onScroll() {
    target = heroProgress();
    if (rafId === null && heroOnScreen) rafId = requestAnimationFrame(tick);
  }
  new IntersectionObserver(es => { heroOnScreen = es[0].isIntersecting; if (heroOnScreen && scrubOn) onScroll(); }).observe(hero);

  // rampa de carregamento da faixa um
  function runLoadRamp() {
    const t0 = performance.now();
    const step = now => {
      loadK = smooth(now - t0, 250, 1500);
      if (scrubOn) updateCaptions(shown);
      if (loadK < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // seeks travados
  let seekBusy = false, pendingTime = null, videoReady = false;
  function requestSeek(t) {
    if (!video.duration) return;
    if (seekBusy) { pendingTime = t; return; }
    seekBusy = true;
    video.currentTime = t;
  }
  video.addEventListener('seeked', () => {
    seekBusy = false;
    if (pendingTime !== null) { const t = pendingTime; pendingTime = null; requestSeek(t); }
  });
  video.addEventListener('error', () => { seekBusy = false; pendingTime = null; if (CONFIG.video) failVideo(); });

  // Blob transmitido com anel (só quando há vídeo configurado)
  let heroInit = false;
  function initHeroOnce() {
    if (heroInit) return;
    heroInit = true;
    runLoadRamp();
    if (!CONFIG.video) { ring.style.setProperty('--ld', 0); return; }
    let started = false;
    const start = () => { if (started) return; started = true; loadHeroBlob().catch(failVideo); };
    if (CONFIG.poster) {
      $('.poster').style.backgroundImage = `url('${CONFIG.poster}')`;
      const img = new Image();
      img.onload = start; img.onerror = start; img.src = CONFIG.poster;
      setTimeout(start, 4000);
    } else start();
  }
  async function loadHeroBlob() {
    const ctrl = new AbortController();
    let watchdog = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(CONFIG.video, { priority: 'low', signal: ctrl.signal });
    if (!res.ok) throw new Error('video ' + res.status);
    const total = Number(res.headers.get('Content-Length')) || CONFIG.videoBytes;
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0, lastRing = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      clearTimeout(watchdog);
      watchdog = setTimeout(() => ctrl.abort(), 20000);
      chunks.push(value);
      got += value.length;
      const frac = Math.min(1, got / total);
      const now = performance.now();
      if (now - lastRing > 100 || frac === 1) { lastRing = now; ring.style.setProperty('--ld', Math.round(126 * (1 - frac))); }
    }
    clearTimeout(watchdog);
    ring.style.setProperty('--ld', 0);
    video.src = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
    video.load();
    video.addEventListener('canplay', () => {
      videoReady = true;
      requestSeek(heroProgress() * video.duration);
      stage.classList.add('video-ready');
    }, { once: true });
  }
  function failVideo() {
    videoReady = false;
    stage.classList.remove('video-ready');
    stage.classList.add('video-failed');
    ring.style.setProperty('--ld', 0);
  }

  // os cinco portões, iguais ao CSS
  const GATES = [
    '(max-width: 720px)',
    '(orientation: portrait) and (max-width: 1024px)',
    '(orientation: portrait) and (pointer: coarse)',
    '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)',
    '(prefers-reduced-motion: reduce)'
  ];
  let scrubOn = false;
  function enableScrub() {
    if (scrubOn) return;
    scrubOn = true;
    stage.classList.add('scrub-on');
    initHeroOnce();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll, { passive: true });
    bands.forEach(b => { b.op = -1; b.k = -1; });
    for (const k in sceneCache) delete sceneCache[k];
    unpinFinalStates();
    shown = target = heroProgress();
    updateScene(shown); updateCaptions(shown); updateCue(shown);
    onScroll();
  }
  function disableScrub() {
    if (!scrubOn) return;
    scrubOn = false;
    stage.classList.remove('scrub-on');
    removeEventListener('scroll', onScroll);
    removeEventListener('resize', onScroll);
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    ['--p', '--dr', '--dr-o', '--st', '--so', '--fl', '--sm'].forEach(n => scene.style.removeProperty(n));
    for (const k in sceneCache) delete sceneCache[k];
  }
  function applyHeroMode() {
    if (GATES.some(q => matchMedia(q).matches)) disableScrub(); else enableScrub();
  }
  const MQLS = GATES.map(q => matchMedia(q));
  MQLS.forEach(m => m.addEventListener('change', applyHeroMode));

  /* =================== ENTRADAS E CONTADORES =================== */
  const revealIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    revealIO.unobserve(e.target);
    setTimeout(() => e.target.classList.add('done'), 1400);
    const n = e.target.querySelector('[data-count]');
    if (n) countUp(n);
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('.reveal').forEach(el => revealIO.observe(el));

  function countUp(el) {
    const to = +el.dataset.count;
    if (reduceMQ.matches) { el.textContent = to; return; }
    const t0 = performance.now();
    const step = now => {
      const f = smooth(now - t0, 0, 1200);
      el.textContent = Math.max(f > 0 ? 1 : 0, Math.round(to * f));
      if (f < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  }

  /* =================== VITRINE =================== */
  const COOKIES = [
    { lote: '07', nome: 'Clássico', em: 'meio amargo', preco: 14, desc: 'Massa de manteiga tostada, chocolate 70 por cento em pedaço grande e uma pitada de flor de sal por cima.', nota: 'Crocante na borda.<br>Mole no meio.', dough: ['#e5b46d', '#c98d45', '#98622c'], chunks: ['#3a1f12'], seed: 3 },
    { lote: '08', nome: 'Doce de leite', em: 'com flor de sal', preco: 16, desc: 'Recheado de doce de leite de Minas, que escorre quando você parte. Flor de sal para equilibrar.', nota: 'Parta no meio.<br>Com calma.', dough: ['#ebbe7c', '#cf9650', '#9e6830'], chunks: ['#f6efe2'], drizzle: '#d8933f', seed: 11 },
    { lote: '09', nome: 'Romeu', em: 'e Julieta', preco: 17, desc: 'Goiabada cascão e queijo canastra meia cura dentro da massa. O doce mais mineiro do forno.', nota: 'Goiabada quente.<br>Queijo puxando.', dough: ['#ecc282', '#d39d58', '#a36d33'], chunks: ['#9e2a24', '#f1d9a0'], seed: 19 },
    { lote: '10', nome: 'Café', em: 'com cacau', preco: 16, desc: 'Massa feita com o nosso café moído na hora e gotas de chocolate ao leite. Para quem quer café em dobro.', nota: 'Cheiro de coador.<br>Gosto de cacau.', dough: ['#a7703f', '#7d4b26', '#563118'], chunks: ['#c99a63', '#2a150b'], seed: 27 },
    { lote: '11', nome: 'Pé', em: 'de moleque', preco: 15, desc: 'Amendoim torrado e rapadura caramelizada. Crocante do começo ao fim, do jeito da festa junina.', nota: 'Rapadura queimada.<br>Amendoim inteiro.', dough: ['#e2ad66', '#c48640', '#93592a'], chunks: ['#e9c58a', '#b0702f'], seed: 35 },
    { lote: '12', nome: 'Recheado', em: 'de avelã', preco: 19, desc: 'O mais pedido da casa. Creme de avelã no meio, servido morno para o recheio continuar mole.', nota: 'O mais pedido.<br>Sempre morno.', dough: ['#e3b06a', '#c58a45', '#94602b'], chunks: ['#3a1f12'], core: '#5a3018', seed: 43 }
  ];

  function cookieSVG(c) {
    const r = rng(c.seed);
    const pts = [];
    const N = 28;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2;
      const rad = 92 + (r() - 0.5) * 9;
      pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
    }
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < N; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % N];
      const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
      d += ` Q${p0[0].toFixed(1)} ${p0[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    d += 'Z';
    const id = 'g' + c.lote;
    let s = `<defs><radialGradient id="${id}" cx="42%" cy="38%" r="68%"><stop offset="0" stop-color="${c.dough[0]}"/><stop offset=".62" stop-color="${c.dough[1]}"/><stop offset="1" stop-color="${c.dough[2]}"/></radialGradient></defs>`;
    s += `<path d="${d}" fill="url(#${id})"/>`;
    // rachaduras da casquinha
    for (let i = 0; i < 7; i++) {
      const a = r() * Math.PI * 2, rr = 20 + r() * 55;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      const l = 14 + r() * 22, b = (r() - 0.5) * 2;
      s += `<path d="M${(x - l / 2).toFixed(1)} ${y.toFixed(1)} q${(l / 2).toFixed(1)} ${(b * 8).toFixed(1)} ${l.toFixed(1)} ${(b * 3).toFixed(1)}" fill="none" stroke="${c.dough[2]}" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round" transform="rotate(${(r() * 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }
    if (c.core) s += `<path d="M-30 -6c10-16 44-18 60-4 8 10-4 24-20 26-18 3-44-6-40-22z" fill="${c.core}"/><path d="M-22 -4c12-8 30-8 40 0" fill="none" stroke="#8a5434" stroke-width="2" stroke-opacity=".6"/>`;
    if (c.drizzle) s += `<path d="M-70 -20c30 20 40-30 70-6s40 10 66-10M-60 30c24 10 46-24 72-4s30 12 48-4" fill="none" stroke="${c.drizzle}" stroke-width="7" stroke-linecap="round" opacity=".95"/>`;
    const count = c.core ? 9 : 14;
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 74;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (c.core && Math.abs(x) < 38 && Math.abs(y) < 26) continue;
      const sz = 7 + r() * 9;
      const col = c.chunks[i % c.chunks.length];
      const p = [];
      for (let j = 0; j < 5; j++) { const aa = j / 5 * Math.PI * 2 + r() * 0.6; const rs = sz * (0.7 + r() * 0.5); p.push(`${(x + Math.cos(aa) * rs).toFixed(1)},${(y + Math.sin(aa) * rs).toFixed(1)}`); }
      s += `<polygon points="${p.join(' ')}" fill="${col}"/>`;
    }
    // brilho da borda
    s += `<path d="${d}" fill="none" stroke="#fff3df" stroke-opacity=".12" stroke-width="3"/>`;
    return s;
  }

  const vit = $('#vitrine');
  const vitCookie = $('.vit-cookie');
  const dotsWrap = $('.dots');
  let vi = 0;
  COOKIES.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', `${c.nome} ${c.em}`);
    b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    b.addEventListener('click', () => showCookie(i));
    dotsWrap.appendChild(b);
  });
  // migalhas flutuando
  const crumbs = $('.crumbs');
  const cr = rng(7);
  [[6, 14], [86, 10], [12, 80], [84, 76], [50, 2]].forEach(([x, y], i) => {
    const el = document.createElement('span');
    el.className = 'crumb';
    el.style.cssText = `left:${x}%;top:${y}%;--s:${(14 + cr() * 16).toFixed(0)}px;--r:${(cr() * 90).toFixed(0)}deg;animation-delay:${(-cr() * 7).toFixed(2)}s`;
    crumbs.appendChild(el);
  });
  new IntersectionObserver(es => vit.classList.toggle('vit-on', es[0].isIntersecting)).observe(vit);

  function nextHour() {
    const h = new Date().getHours() + 1;
    return (h >= 8 && h <= 19) ? h : 8;
  }
  function fillCookie(i) {
    const c = COOKIES[i];
    const nx = COOKIES[(i + 1) % COOKIES.length];
    $('.vit-name').innerHTML = `${c.nome} <em>${c.em}</em>`;
    $('.vit-desc').textContent = c.desc;
    $('.vit-val').textContent = c.preco;
    $('.vit-no').textContent = String(i + 1).padStart(2, '0');
    $('.vit-stamp').textContent = `Lote ${c.lote} · fornada das ${nextHour()}h`;
    $('.vit-note').innerHTML = c.nota;
    $('.vit-next').textContent = `${nx.nome} ${nx.em}`;
    vitCookie.innerHTML = cookieSVG(c);
    $$('button', dotsWrap).forEach((b, j) => b.setAttribute('aria-selected', j === i ? 'true' : 'false'));
    $('.vit-live').textContent = `${c.nome} ${c.em}, ${c.preco} reais`;
  }
  const swapEls = ['.vit-name', '.vit-desc', '.vit-price', '.vit-no', '.vit-stamp', '.vit-note', '.vit-next'].map(s => $(s));
  swapEls.forEach(el => el.classList.add('vit-swap'));
  let swapping = false;
  function showCookie(i) {
    i = (i + COOKIES.length) % COOKIES.length;
    if (i === vi || swapping) return;
    vi = i;
    if (reduceMQ.matches) { fillCookie(i); return; }
    swapping = true;
    swapEls.forEach(el => el.classList.add('out'));
    vitCookie.classList.add('out');
    setTimeout(() => {
      fillCookie(i);
      requestAnimationFrame(() => {
        swapEls.forEach(el => el.classList.remove('out'));
        vitCookie.classList.remove('out');
        swapping = false;
      });
    }, 420);
  }
  $$('.arrow').forEach(b => b.addEventListener('click', () => showCookie(vi + +b.dataset.dir)));
  vit.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,select')) return;
    if (e.key === 'ArrowRight') showCookie(vi + 1);
    if (e.key === 'ArrowLeft') showCookie(vi - 1);
  });
  fillCookie(0);

  /* =================== CARDÁPIO: abas =================== */
  const tabs = $$('.tabs [role="tab"]');
  const ink = $('.tab-ink');
  function placeInk() {
    const t = tabs.find(x => x.getAttribute('aria-selected') === 'true');
    if (!t) return;
    ink.style.setProperty('--w', t.offsetWidth + 'px');
    ink.style.setProperty('--x', t.offsetLeft + 'px');
    ink.style.top = (t.offsetTop + t.offsetHeight - 1) + 'px';
    ink.style.bottom = 'auto';
  }
  function selectTab(t, focus) {
    tabs.forEach(x => {
      const on = x === t;
      x.setAttribute('aria-selected', on ? 'true' : 'false');
      x.tabIndex = on ? 0 : -1;
      $('#' + x.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) t.focus();
    placeInk();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', e => {
      let j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') j = 0;
      if (e.key === 'End') j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); selectTab(tabs[j], true); }
    });
  });
  addEventListener('resize', placeInk, { passive: true });
  if (document.fonts) document.fonts.ready.then(placeInk);
  placeInk();

  /* =================== COAR: segurar =================== */
  const coarBox = $('.coar-box');
  const coarArt = $('.coar-art');
  const holdBtn = $('.hold');
  let c = 0, holding = false, coarRaf = null, coarLast = 0, coarDone = false;
  function coarTick(now) {
    const dt = Math.min(64, now - (coarLast || now));
    coarLast = now;
    c += holding ? dt / 2400 : -dt / 3200;
    c = clamp(c, 0, 1);
    const s = c.toFixed(3);
    coarArt.style.setProperty('--c', s);
    holdBtn.style.setProperty('--c', s);
    if (c >= 1) return finishCoar();
    if (holding || c > 0) coarRaf = requestAnimationFrame(coarTick);
    else { coarRaf = null; coarLast = 0; }
  }
  function startHold(e) {
    if (coarDone) return;
    if (e) e.preventDefault();
    if (reduceMQ.matches) { c = 1; coarArt.style.setProperty('--c', 1); holdBtn.style.setProperty('--c', 1); return finishCoar(); }
    holding = true;
    holdBtn.classList.add('holding');
    if (coarRaf === null) { coarLast = 0; coarRaf = requestAnimationFrame(coarTick); }
  }
  function endHold() { holding = false; holdBtn.classList.remove('holding'); }
  function finishCoar() {
    coarDone = true; holding = false; coarRaf = null;
    holdBtn.classList.remove('holding');
    coarBox.classList.add('done');
    holdBtn.setAttribute('aria-disabled', 'true');
  }
  holdBtn.addEventListener('pointerdown', e => { holdBtn.setPointerCapture?.(e.pointerId); startHold(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => holdBtn.addEventListener(ev, endHold));
  holdBtn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startHold(e); else if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); });
  holdBtn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') endHold(); });
  holdBtn.addEventListener('contextmenu', e => e.preventDefault());

  /* =================== SELO DA RESERVA =================== */
  $('.res-art').innerHTML = `<svg class="seal" viewBox="0 0 400 400">
    <defs><path id="sealPath" d="M200 200m-150 0a150 150 0 1 1 300 0a150 150 0 1 1-300 0"/></defs>
    <circle cx="200" cy="200" r="182" fill="none" stroke="rgba(244,232,214,.35)" stroke-width="1.5"/>
    <circle cx="200" cy="200" r="122" fill="none" stroke="rgba(244,232,214,.35)" stroke-width="1.5"/>
    <g class="spin"><text><textPath href="#sealPath">Tulha · café da roça · safra 26 · cookie de forno ·</textPath></text></g>
    <g transform="translate(200 200) rotate(28)"><ellipse rx="46" ry="66" fill="#4a2a17" stroke="#f4e8d6" stroke-width="3"/><path d="M-6 -60c26 30 -18 70 10 118" fill="none" stroke="#b23c26" stroke-width="5" stroke-linecap="round"/></g>
  </svg>`;

  /* =================== FORMULÁRIO =================== */
  const form = $('.form');
  const ok = $('.ok');
  const err = $('.form-err');
  const onlyMesa = $('.only-mesa');
  const onlyCaixa = $('.only-caixa');
  function setMode(v) {
    onlyMesa.hidden = v !== 'mesa';
    onlyCaixa.hidden = v !== 'caixa';
  }
  $$('input[name="tipo"]', form).forEach(r => r.addEventListener('change', () => setMode(r.value)));
  const dia = form.elements.dia;
  const today = new Date();
  dia.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  $$('[data-encomenda]').forEach(a => a.addEventListener('click', () => {
    form.elements.tipo.value = 'caixa';
    $$('input[name="tipo"]', form).forEach(r => { r.checked = r.value === 'caixa'; });
    setMode('caixa');
    const ck = COOKIES[vi];
    form.elements.msg.value = `Quero na caixa: ${ck.nome} ${ck.em}.`;
  }));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const nome = form.elements.nome, fone = form.elements.fone;
    const problems = [];
    [nome, fone, dia].forEach(el => el.removeAttribute('aria-invalid'));
    if (nome.value.trim().length < 2) { problems.push('seu nome'); nome.setAttribute('aria-invalid', 'true'); }
    if (fone.value.replace(/\D/g, '').length < 10) { problems.push('um WhatsApp com DDD'); fone.setAttribute('aria-invalid', 'true'); }
    if (!dia.value) { problems.push('o dia'); dia.setAttribute('aria-invalid', 'true'); }
    if (problems.length) {
      err.textContent = 'Falta ' + problems.join(', ').replace(/, ([^,]*)$/, ' e $1') + '.';
      form.querySelector('[aria-invalid="true"]').focus();
      return;
    }
    err.textContent = '';
    const first = nome.value.trim().split(/\s+/)[0];
    const tipo = form.elements.tipo.value;
    const [y, m, d] = dia.value.split('-');
    $('.ok-msg').textContent = tipo === 'mesa'
      ? `${first}, sua mesa para ${form.elements.pessoas.value} no dia ${d}/${m} está anotada. Vamos confirmar pelo WhatsApp.`
      : `${first}, sua ${form.elements.caixa.value.split(',')[0].toLowerCase()} para o dia ${d}/${m} está anotada. Vamos confirmar pelo WhatsApp.`;
    form.hidden = true;
    ok.hidden = false;
    ok.focus();
  });
  $('.again').addEventListener('click', () => {
    form.reset(); setMode('mesa');
    ok.hidden = true; form.hidden = false;
    form.elements.nome.focus();
  });

  /* =================== MOVIMENTO REDUZIDO AO VIVO =================== */
  function pinToFinalStates() {
    $$('.reveal').forEach(el => el.classList.add('in', 'done'));
    $$('[data-count]').forEach(el => { el.textContent = el.dataset.count; });
    if (!coarDone && holding) { c = 1; finishCoar(); }
  }
  function unpinFinalStates() { /* entradas já disparadas ficam no estado final; nada fica preso ao scroll fora do hero */ }
  reduceMQ.addEventListener('change', e => { if (e.matches) pinToFinalStates(); else applyHeroMode(); });
  if (reduceMQ.matches) pinToFinalStates();

  applyHeroMode();
})();
