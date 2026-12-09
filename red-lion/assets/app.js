/* Red Lion (BR) · voo de drone guiado pelo scroll e o resto da página */
(() => {
  'use strict';

  // Contato que recebe as propostas do formulário.
  const CONFIG = { email: 'contatoredlionemusic@gmail.com' };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (p, e0, e1) => { const t = clamp((p - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- divisão de texto (uma vez, com semente) ---------- */
  function split(el, seed) {
    const text = el.textContent.trim();
    const R = rng(seed);
    el.textContent = '';
    const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text; el.append(sr);
    const vis = document.createElement('span'); vis.className = 'vis'; vis.setAttribute('aria-hidden', 'true');
    const words = text.split(/\s+/);
    words.forEach((w, wi) => {
      const ws = document.createElement('span'); ws.className = 'w';
      ws.style.setProperty('--th', (wi / words.length * 0.55 + R() * 0.04).toFixed(3));
      ws.textContent = w;
      vis.append(ws);
      if (wi < words.length - 1) vis.append(' ');
    });
    el.append(vis);
  }
  $$('.band .split').forEach((el, i) => split(el, 41 + i * 13));

  /* ---------- hero ---------- */
  const hero = $('.hero');
  const stage = $('.stage');
  const video = $('#hero');
  const posterLayer = $('.poster');
  const cue = $('.cue');
  const VIDEO_URL = 'assets/video/hero-scrub.mp4';
  const POSTER_URL = 'assets/img/hero-poster.jpg';
  const VIDEO_BYTES = 7826173;
  const bands = $$('.band').map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, ramp: +el.dataset.ramp || 0, op: -1, k: -1 }));

  let target = 0, shown = 0, rafId = null, lastTick = 0, heroOnScreen = true, scrubOn = false;
  let loadK = 0, loadStart = 0, cueGone = false;

  function heroProgress() {
    const r = hero.getBoundingClientRect();
    const range = r.height - innerHeight;
    return range > 0 ? clamp(-r.top / range, 0, 1) : 0;
  }

  function updateCaptions(p) {
    const n = bands.length;
    bands.forEach((b, i) => {
      const f = Math.min(0.02, (b.b - b.a) / 3);
      let op = (i === 0 ? 1 : smooth(p, b.a, b.a + f)) * (i === n - 1 ? 1 : 1 - smooth(p, b.b - f, b.b));
      let k = clamp((p - b.a) / (b.ramp || Math.min(0.025, (b.b - b.a) * 0.35)), 0, 1);
      if (i === 0) k = Math.max(k, loadK);
      op = Math.round(op * 1000) / 1000;
      if (Math.abs(op - b.op) > 0.002 || (op === 0 && b.op !== 0) || (op === 1 && b.op !== 1)) {
        b.op = op; b.el.style.opacity = op; b.el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
      }
      if (Math.abs(k - b.k) > 0.008 || (k === 1 && b.k !== 1) || (k === 0 && b.k !== 0)) {
        b.k = k; b.el.style.setProperty('--k', k.toFixed(3));
      }
    });
    const gone = p > 0.02;
    if (gone !== cueGone) { cueGone = gone; cue.classList.toggle('gone', gone); }
  }

  // seeks travados: nunca escreve currentTime com um seek em voo
  let seekBusy = false, pendingTime = null;
  function requestSeek(t) {
    if (!video.duration || !isFinite(video.duration)) return;
    t = clamp(t, 0, video.duration - 0.04);
    if (seekBusy) { pendingTime = t; return; }
    seekBusy = true;
    video.currentTime = t;
  }
  video.addEventListener('seeked', () => {
    seekBusy = false;
    if (pendingTime !== null) { const t = pendingTime; pendingTime = null; requestSeek(t); }
  });
  video.addEventListener('error', () => { seekBusy = false; pendingTime = null; failVideo(); });

  function tick(now) {
    rafId = null;
    if (!scrubOn || !heroOnScreen) { lastTick = 0; return; }
    const dt = Math.min(100, now - (lastTick || now));
    lastTick = now;
    shown += (target - shown) * (1 - Math.pow(1 - 0.16, dt / 16.667));
    if (loadK < 1) loadK = clamp((now - loadStart) / 1300, 0, 1);
    const moving = Math.abs(target - shown) >= 0.0005;
    if (!moving) shown = target;
    if (video.duration) requestSeek(shown * video.duration);
    updateCaptions(shown);
    if (moving || loadK < 1) rafId = requestAnimationFrame(tick);
    else lastTick = 0;   // convergiu: descansa
  }
  function kick() { if (rafId === null && scrubOn && heroOnScreen) rafId = requestAnimationFrame(tick); }
  function onScroll() { target = heroProgress(); kick(); }
  new IntersectionObserver(([e]) => { heroOnScreen = e.isIntersecting; kick(); }).observe(hero);

  /* carregamento do vídeo como Blob, com anel honesto */
  let heroInit = false;
  function initHeroOnce() {
    if (heroInit) return; heroInit = true;
    posterLayer.style.backgroundImage = `url('${POSTER_URL}')`;
    let started = false;
    const start = () => { if (started) return; started = true; loadHeroBlob().catch(failVideo); };
    const img = new Image(); img.onload = start; img.onerror = start; img.src = POSTER_URL;
    setTimeout(start, 4000);
  }
  async function loadHeroBlob() {
    const ctrl = new AbortController();
    let watchdog = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(VIDEO_URL, { priority: 'low', signal: ctrl.signal });
    if (!res.ok || !res.body) throw new Error('video ' + res.status);
    const total = Number(res.headers.get('Content-Length')) || VIDEO_BYTES;
    const reader = res.body.getReader();
    const chunks = []; let got = 0, lastRing = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      clearTimeout(watchdog); watchdog = setTimeout(() => ctrl.abort(), 20000);
      chunks.push(value); got += value.length;
      const frac = Math.min(1, got / total), now = performance.now();
      if (now - lastRing > 100 || frac === 1) { lastRing = now; cue.style.setProperty('--ld', Math.round(126 * (1 - frac))); }
    }
    clearTimeout(watchdog);
    cue.style.setProperty('--ld', 0);
    video.src = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
    video.load();
    video.addEventListener('loadeddata', () => {
      requestSeek(heroProgress() * video.duration);
      stage.classList.add('video-ready');
      setTimeout(() => swapRingForChevron(), 400);
    }, { once: true });
  }
  function swapRingForChevron() {
    const ring = $('.ring', cue);
    if (!ring || ring.dataset.swapped) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'chev');
    svg.innerHTML = '<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
    ring.replaceWith(svg);
  }
  function failVideo() {
    swapRingForChevron();
    stage.classList.add('video-failed');   // o pôster segura a jornada inteira
  }

  /* os cinco portões, vivos */
  const GATES = [
    '(max-width: 720px)',
    '(orientation: portrait) and (max-width: 1024px)',
    '(orientation: portrait) and (pointer: coarse)',
    '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)',
    '(prefers-reduced-motion: reduce)'
  ];
  function enableScrub() {
    if (scrubOn) return; scrubOn = true;
    if (!loadStart) loadStart = performance.now();
    initHeroOnce();
    addEventListener('scroll', onScroll, { passive: true });
    bands.forEach(b => { b.op = -1; b.k = -1; b.el.style.removeProperty('--k'); });
    unpinFinalStates();
    target = shown = heroProgress();
    updateCaptions(shown);
    onScroll();
  }
  function disableScrub() {
    if (!scrubOn) return; scrubOn = false;
    removeEventListener('scroll', onScroll);
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    bands.forEach(b => { b.el.style.opacity = ''; b.el.style.visibility = ''; b.el.style.removeProperty('--k'); b.op = -1; b.k = -1; });
  }
  function applyHeroMode() { if (GATES.some(q => matchMedia(q).matches)) disableScrub(); else enableScrub(); }
  const MQLS = GATES.map(q => matchMedia(q));
  MQLS.forEach(m => m.addEventListener('change', applyHeroMode));

  /* ---------- navegação ---------- */
  const nav = $('#nav'), menuBtn = $('.menu-btn');
  let navSolid = null;
  function navState() {
    const pastHero = scrubOn ? scrollY > hero.offsetHeight - innerHeight * 1.05 : scrollY > innerHeight * 0.5;
    const solid = pastHero || nav.classList.contains('open');
    if (solid !== navSolid) { navSolid = solid; nav.classList.toggle('solid', solid); }
  }
  addEventListener('scroll', navState, { passive: true });
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    $('.sr', menuBtn).textContent = open ? 'Fechar menu' : 'Abrir menu';
    navSolid = null; navState();
  }
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

  /* ---------- entradas ---------- */
  const revealIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add('in'); revealIO.unobserve(el);
    if (el.classList.contains('stagger')) setTimeout(() => el.classList.add('settled'), 1700);
    if ($('[data-count]', el)) countUp(el);
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .stagger').forEach(el => revealIO.observe(el));

  function countUp(root) {
    $$('[data-count]', root).forEach(el => {
      const end = +el.dataset.count;
      if (reduceMQ.matches || el.dataset.pinned) { el.textContent = end; return; }
      const from = end > 1000 ? end - 10 : 0;
      const t0 = performance.now(), dur = 1400;
      const step = now => {
        const f = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - f, 3);
        const v = String(Math.round(from + (end - from) * e));
        if (el.textContent !== v) el.textContent = v;
        if (f < 1 && !el.dataset.pinned) requestAnimationFrame(step); else el.textContent = end;
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- linhas que se traçam: a onda e o leão ---------- */
  const wave = $('.wave path');
  (() => {   // forma de onda estilizada, sempre igual
    const R = rng(77); let d = 'M0 40';
    for (let x = 0; x <= 1200; x += 6) {
      const env = Math.sin(x / 1200 * Math.PI) ** 1.4;
      const y = 40 + (R() - 0.5) * 70 * env * (0.4 + 0.6 * Math.abs(Math.sin(x / 37)));
      d += ` L${x} ${y.toFixed(1)}`;
    }
    wave.setAttribute('d', d);
  })();
  const traces = [
    { el: $('.wave'), prop: wave, last: -1, start: 0.95, span: 0.5 },
    { el: $('.lion-trace'), prop: $('.lion-trace'), last: -1, start: 0.9, span: 0.75 }
  ];
  let tracesPinned = false;
  function trace() {
    if (tracesPinned) return;
    traces.forEach(t => {
      const r = t.el.getBoundingClientRect();
      const f = clamp((innerHeight * t.start - r.top) / (innerHeight * t.span), 0, 1);
      const v = Math.round((1 - f) * 1000) / 1000;
      if (v !== t.last) { t.last = v; t.prop.style.setProperty('--draw', v); }
    });
  }
  addEventListener('scroll', trace, { passive: true });

  /* ---------- players: só carregam quando o visitante pede ---------- */
  $$('.player').forEach(box => {
    $('.player-btn', box).addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = box.dataset.embed; f.title = box.dataset.title; f.height = box.dataset.h || 152;
      f.loading = 'lazy'; f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      box.replaceChildren(f);
      f.focus();
    });
  });
  const vids = [];
  $$('.vplayer').forEach(box => {
    const btn = $('.vplay', box);
    btn.addEventListener('click', () => {
      vids.forEach(v => { if (v !== box._v) v.pause(); });
      if (!box._v) {
        const v = document.createElement('video');
        v.src = box.dataset.src; v.controls = true; v.playsInline = true; v.preload = 'auto';
        v.setAttribute('aria-label', btn.getAttribute('aria-label').replace(/^Assistir ao /, ''));
        v.addEventListener('play', () => vids.forEach(o => { if (o !== v) o.pause(); }));
        box.prepend(v); box._v = v; vids.push(v);
      }
      box.classList.add('playing');
      box._v.play().catch(() => {});
      box._v.focus();
    });
  });
  // vídeo que sai da tela pausa sozinho
  const vidIO = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting && e.target._v) e.target._v.pause(); }), { threshold: 0.1 });
  $$('.vplayer').forEach(b => vidIO.observe(b));

  /* ---------- o momento interativo: segure para o drop ---------- */
  const drop = $('#drop'), holdBtn = $('#holdBtn'), eq = $('.eq', drop), after = $('.drop-after'), booking = $('#booking');
  (() => {
    const R = rng(145); const n = innerWidth < 700 ? 22 : 44; const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const i0 = document.createElement('i');
      const mid = 1 - Math.abs(i / (n - 1) - 0.5) * 1.3;
      i0.style.setProperty('--h', (0.25 + 0.75 * clamp(mid * (0.55 + R() * 0.6), 0, 1)).toFixed(3));
      i0.style.setProperty('--d', (R() * 1.6).toFixed(2));
      frag.append(i0);
    }
    eq.append(frag);
  })();
  let holdP = 0, holding = false, holdRaf = null, holdLast = 0, dropped = false, lastP = -1;
  function setHold(p) { const v = Math.round(p * 200) / 200; if (v !== lastP) { lastP = v; drop.style.setProperty('--p', v); } }
  function completeDrop() {
    dropped = true; holding = false; holdP = 1; setHold(1);
    drop.classList.remove('holding'); drop.classList.add('done');
    $('.hold-label', holdBtn).textContent = 'Drop';
    after.innerHTML = 'É isso que o Red Lion leva para a sua pista. <a href="#booking">Fazer booking</a>';
    booking.classList.add('lit');
  }
  function holdTick(now) {
    holdRaf = null;
    const dt = Math.min(64, now - (holdLast || now)) / 1000; holdLast = now;
    if (holding) holdP = Math.min(1, holdP + dt / 2.2);
    else holdP = Math.max(0, holdP - dt * 0.6 * (0.4 + holdP));
    setHold(holdP);
    if (holdP >= 1) { completeDrop(); return; }
    if (holding || holdP > 0) holdRaf = requestAnimationFrame(holdTick); else holdLast = 0;
  }
  function startHold(e) {
    if (dropped) return;
    if (e && e.cancelable) e.preventDefault();
    if (reduceMQ.matches) { completeDrop(); return; }
    holding = true; drop.classList.add('holding');
    if (holdRaf === null) { holdLast = 0; holdRaf = requestAnimationFrame(holdTick); }
  }
  function endHold() {
    if (!holding) return; holding = false; drop.classList.remove('holding');
    if (holdRaf === null && !dropped) { holdLast = 0; holdRaf = requestAnimationFrame(holdTick); }
  }
  holdBtn.addEventListener('pointerdown', e => { holdBtn.setPointerCapture?.(e.pointerId); startHold(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => holdBtn.addEventListener(t, endHold));
  holdBtn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) startHold(e); } });
  holdBtn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') endHold(); });
  holdBtn.addEventListener('contextmenu', e => e.preventDefault());
  // animações em loop só rodam com a seção na tela
  $$('.drop, .release, .disco').forEach(sec => {
    new IntersectionObserver(([e]) => sec.classList.toggle('paused-anim', !e.isIntersecting)).observe(sec);
  });

  /* ---------- movimento reduzido ao vivo, nas duas direções ---------- */
  function pinToFinalStates() {
    tracesPinned = true; traces.forEach(t => { t.prop.style.setProperty('--draw', 0); t.last = 0; });
    $$('[data-count]').forEach(el => { el.dataset.pinned = '1'; el.textContent = el.dataset.count; });
    if (!dropped && holdP > 0) completeDrop();
    $$('.reveal, .stagger').forEach(el => el.classList.add('in'));
  }
  function unpinFinalStates() {
    tracesPinned = false; traces.forEach(t => { t.last = -1; }); trace();
    $$('[data-count]').forEach(el => { delete el.dataset.pinned; });
  }
  reduceMQ.addEventListener('change', e => { if (e.matches) pinToFinalStates(); else applyHeroMode(); });

  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('paused', document.hidden);
    if (document.hidden) vids.forEach(v => v.pause());
  });

  /* ---------- formulário de booking (mailto) ---------- */
  const form = $('#bookForm');
  const dateIn = form.data;
  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  dateIn.min = today.toISOString().slice(0, 10);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const err = $('.form-error', form);
    const need = ['nome', 'email', 'evento'];
    let first = null;
    need.forEach(n => {
      const el = form[n];
      const bad = !el.value.trim() || (n === 'email' && !el.checkValidity());
      el.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad && !first) first = el;
    });
    if (first) {
      err.textContent = first.name === 'email' && first.value.trim() ? 'Confira o e-mail: parece faltar alguma parte.' : 'Preencha nome, e-mail e nome do evento para continuar.';
      err.hidden = false; first.focus(); return;
    }
    err.hidden = true;
    const v = n => form[n].value.trim();
    let quando = 'a definir';
    if (v('data')) { const [y, m, d] = v('data').split('-'); quando = new Date(+y, +m - 1, +d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }); }
    const subject = `Booking Red Lion: ${v('evento')}${v('cidade') ? ' (' + v('cidade') + ')' : ''}`;
    const body = [
      'Olá, Red Lion!', '',
      `Evento: ${v('evento')}`,
      `Tipo: ${form.tipo.value}`,
      `Cidade: ${v('cidade') || 'a definir'}`,
      `Data: ${quando}`, '',
      v('mensagem') || '(sem mensagem adicional)', '',
      `${v('nome')}`, `${v('email')}`
    ].join('\n');
    location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const ok = $('.form-ok', form);
    $('.ok-summary', form).textContent = `Para: ${CONFIG.email}\nAssunto: ${subject}\n\n${body}`;
    ok.hidden = false; ok.focus({ preventScroll: true });
    ok.scrollIntoView({ behavior: reduceMQ.matches ? 'auto' : 'smooth', block: 'nearest' });
  });
  $('.ok-copy', form).addEventListener('click', async ev => {
    try { await navigator.clipboard.writeText($('.ok-summary', form).textContent); ev.target.textContent = 'Copiado'; }
    catch { ev.target.textContent = 'Selecione e copie o texto acima'; }
  });
  $$('input', form).forEach(i => i.addEventListener('input', () => i.removeAttribute('aria-invalid')));

  /* ---------- partida ---------- */
  applyHeroMode();
  navState();
  trace();
  if (reduceMQ.matches) pinToFinalStates();
  addEventListener('resize', () => { onScroll(); trace(); navState(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onScroll);
})();
