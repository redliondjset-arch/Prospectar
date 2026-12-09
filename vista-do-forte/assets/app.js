/* Vista do Forte · scroll do pôr do sol, ilustração em canvas */
(() => {
  'use strict';

  // Ajuste aqui os canais oficiais de agendamento.
  // agendamento: o link completo da bio (bit.ly/agendamento-...). whatsapp: só números, com DDI e DDD.
  const CONFIG = {
    agendamento: 'https://www.instagram.com/cafeteriavistadoforte/',
    whatsapp: '',
    // Checkout Pro (Mercado Pago). Com o servidor configurado (api/config.php), o formulário
    // passa a cobrar o sinal de reserva. Sem ele, o formulário segue com o agendamento acima.
    checkout: 'api/checkout.php'
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, f) => a + (b - a) * f;
  const smooth = (p, e0, e1) => { const t = clamp((p - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- paleta do céu ao longo da tarde (t: 0 = 14h, 1 = 20h) ---------- */
  const K = arr => arr.map(([t, ...cs]) => [t, cs.map(hex)]);
  const SKY = K([
    [0.00, '#5b8fbd', '#9dbfd6', '#ece2c9'],
    [0.38, '#4f7096', '#c3a789', '#f5c47f'],
    [0.62, '#363a62', '#b35a68', '#ffa95c'],
    [0.80, '#1d2242', '#5a3a5b', '#e07a4c'],
    [1.00, '#0f1429', '#262641', '#6e4550']
  ]);
  const SUN = K([[0, '#fff7dc'], [0.45, '#ffcf7e'], [0.7, '#ff8a48'], [0.85, '#ff5a3a'], [1, '#a8324a']]);
  const STONE = K([[0, '#d8cfb9'], [0.45, '#e6c69c'], [0.68, '#c98f72'], [0.84, '#6e5a63'], [1, '#33323f']]);
  function keyed(keys, t) {
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, c0] = keys[i], [t1, c1] = keys[i + 1];
      if (t <= t1) { const f = smooth(t, t0, t1); return c0.map((c, j) => mix(c, c1[j], f)); }
    }
    return keys[keys.length - 1][1];
  }

  /* ---------- a cena: baía de Vitória vista da muralha ---------- */
  function makeScene(canvas, opts = {}) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0;
    const R = rng(1702);
    const buildings = [];
    for (let x = 0.0; x < 0.6;) {
      const core = x > 0.16 && x < 0.48;
      const w = 0.007 + R() * 0.016;
      const h = (core ? 0.03 : 0.012) + R() * (core ? 0.07 : 0.03);
      const wins = [];
      const rows = Math.max(1, Math.floor(h / 0.009)), cols = Math.max(1, Math.floor(w / 0.0055));
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (R() > 0.35) wins.push([(c + 0.5) / cols, (r + 0.6) / rows, 0.5 + R() * 0.42]);
      buildings.push({ x, w, h, wins });
      x += w + R() * 0.003;
    }
    const stars = Array.from({ length: 150 }, () => ({ x: R(), y: R() * 0.55, r: 0.6 + R() * 1.2, a: 0.4 + R() * 0.6, ph: R() * 6.28, sp: 0.6 + R() * 1.6 }));
    const boats = [{ x0: 0.15, v: 0.004, y: 0.06, s: 1 }, { x0: 0.7, v: -0.0025, y: 0.12, s: 1.4 }];

    function resize() {
      const dpr = Math.min(opts.dpr || 1.5, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      if (!W || !H) return false;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    }

    function ridge(x0, x1, base, fn, color) {
      ctx.beginPath(); ctx.moveTo(x0 * W, base);
      for (let x = x0; x <= x1 + 0.0001; x += 0.005) ctx.lineTo(x * W, base - fn(x) * H);
      ctx.lineTo(x1 * W, base); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    }

    function draw(t, time) {
      if (!W) return;
      const portrait = H > W * 1.05;
      const hy = H * (portrait ? 0.56 : 0.6);
      const bgShift = -t * H * 0.025;
      const fgShift = -t * H * 0.06;
      const [top, mid, hor] = keyed(SKY, t);
      const sunC = keyed(SUN, t)[0];
      const night = smooth(t, 0.72, 1);
      const sx = W * (portrait ? 0.66 : 0.62);
      const sunP = clamp(t / 0.84, 0, 1);
      const sy = lerp(H * 0.13, hy + H * 0.06, sunP * 0.55 + sunP * sunP * 0.45);
      const u = Math.min(W, H);

      ctx.save();
      ctx.translate(0, bgShift);

      // céu
      let g = ctx.createLinearGradient(0, -H * 0.1, 0, hy);
      g.addColorStop(0, rgba(top)); g.addColorStop(0.62, rgba(mid)); g.addColorStop(1, rgba(hor));
      ctx.fillStyle = g; ctx.fillRect(0, -H * 0.1, W, hy + H * 0.1 + 2);

      // estrelas
      if (night > 0) for (const s of stars) {
        const tw = 0.45 + 0.55 * Math.sin(time * s.sp + s.ph) ** 2;
        ctx.fillStyle = rgba([255, 244, 222], night * s.a * tw);
        ctx.fillRect(s.x * W, s.y * hy, s.r, s.r);
      }

      // brilho e disco do sol
      const glowA = 0.6 * (1 - smooth(t, 0.82, 1)) + 0.08;
      let rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(W, H) * 0.6);
      rg.addColorStop(0, rgba(sunC, glowA)); rg.addColorStop(0.22, rgba(sunC, glowA * 0.32)); rg.addColorStop(1, rgba(sunC, 0));
      ctx.fillStyle = rg; ctx.fillRect(0, -H * 0.1, W, hy + H * 0.1);
      if (sy < hy + u * 0.05) {
        ctx.beginPath(); ctx.arc(sx, sy, u * 0.042, 0, Math.PI * 2);
        ctx.fillStyle = rgba(mix(sunC, [255, 255, 245], 0.55 * (1 - t))); ctx.fill();
      }

      // morros distantes
      const far = mix(mix(hor, top, 0.45), [40, 38, 58], 0.35 + night * 0.3);
      ridge(0.42, 1.0, hy + 1, x => 0.035 + 0.02 * Math.sin(x * 9 + 1) + 0.012 * Math.sin(x * 23), rgba(far, 0.85));
      const nearHill = mix(mix(mid, [26, 26, 34], 0.55), [14, 14, 22], night * 0.6);
      ridge(0.0, 0.2, hy + 1, x => 0.13 * Math.exp(-((x - 0.07) ** 2) / 0.004) + 0.02, rgba(nearHill));
      // convento no alto do morro
      const cvx = 0.07 * W, cvy = hy - (0.13 + 0.02) * H;
      ctx.fillStyle = rgba(nearHill);
      ctx.fillRect(cvx - u * 0.018, cvy - u * 0.012, u * 0.036, u * 0.016);
      ctx.fillRect(cvx + u * 0.008, cvy - u * 0.028, u * 0.008, u * 0.018);

      // cidade de Vitória
      const city = mix(mix(mid, [22, 24, 32], 0.68), [12, 13, 20], night * 0.5);
      const winOn = smooth(t, 0.5, 0.9);
      for (const b of buildings) {
        const bx = (0.2 + b.x) * W, bw = b.w * W, bh = b.h * H, by = hy - bh;
        ctx.fillStyle = rgba(city); ctx.fillRect(bx, by, bw + 0.5, bh + 1);
        if (winOn > 0) for (const [wx, wy, th] of b.wins) {
          const a = smooth(t, th, th + 0.08);
          if (a > 0) { ctx.fillStyle = rgba([255, 205, 130], a * 0.9); ctx.fillRect(bx + wx * bw - 0.6, by + wy * bh - 0.6, 1.4, 1.4); }
        }
      }

      // mar
      g = ctx.createLinearGradient(0, hy, 0, H * 1.1);
      const seaTop = mix(mix(hor, [30, 58, 76], 0.45), [16, 22, 40], night * 0.4);
      const seaBot = mix(top, [8, 14, 22], 0.72);
      g.addColorStop(0, rgba(seaTop)); g.addColorStop(1, rgba(seaBot));
      ctx.fillStyle = g; ctx.fillRect(0, hy, W, H * 1.1 - hy);

      // reflexo do sol na água
      const refl = 1 - smooth(t, 0.8, 0.95);
      if (refl > 0) {
        for (let y = hy + 2; y < H * 0.9; y += 3) {
          const d = (y - hy) / (H * 0.3);
          const w = (W * 0.012 + d * W * 0.05) * (0.7 + 0.3 * Math.sin(time * 0.8 + y * 0.6));
          const a = refl * 0.5 * Math.max(0, 1 - d * 0.6) * (0.3 + 0.7 * Math.sin(time * 1.7 + y * 0.9) ** 2);
          ctx.fillStyle = rgba(mix(sunC, [255, 250, 230], 0.3), a);
          ctx.fillRect(sx - w / 2 + Math.sin(time * 1.1 + y * 0.37) * w * 0.12, y, w, 1.5);
        }
      }
      // linha do horizonte
      ctx.fillStyle = rgba(mix(hor, [255, 255, 255], 0.2), 0.35);
      ctx.fillRect(0, hy, W, 1);

      // Terceira Ponte
      const P0 = [-0.05 * W, hy + H * 0.03], C = [0.4 * W, hy - H * 0.2], P2 = [1.06 * W, hy + H * 0.002];
      const qp = s => [(1 - s) ** 2 * P0[0] + 2 * (1 - s) * s * C[0] + s * s * P2[0], (1 - s) ** 2 * P0[1] + 2 * (1 - s) * s * C[1] + s * s * P2[1]];
      const bridgeC = mix(mix(mid, [20, 22, 30], 0.72), [10, 11, 18], night * 0.5);
      const water = hy + H * 0.014;
      ctx.fillStyle = rgba(bridgeC);
      for (let i = 1; i < 28; i++) {
        const [px, py] = qp(i / 28);
        if (py < water) ctx.fillRect(px - u * 0.0035, py, u * 0.007, water - py);
      }
      ctx.beginPath(); ctx.moveTo(P0[0], P0[1]); ctx.quadraticCurveTo(C[0], C[1], P2[0], P2[1]);
      ctx.strokeStyle = rgba(bridgeC); ctx.lineWidth = Math.max(3, H * 0.011); ctx.stroke();
      // borda iluminada pelo sol
      ctx.beginPath(); ctx.moveTo(P0[0], P0[1] - H * 0.006); ctx.quadraticCurveTo(C[0], C[1] - H * 0.006, P2[0], P2[1] - H * 0.006);
      ctx.strokeStyle = rgba(sunC, 0.35 * (1 - night)); ctx.lineWidth = 1; ctx.stroke();
      // luzes da ponte
      const lights = smooth(t, 0.6, 0.78);
      if (lights > 0) {
        for (let i = 0; i <= 44; i++) {
          const [lx, ly] = qp(i / 44);
          const pulse = 0.8 + 0.2 * Math.sin(time * 2 + i);
          const lg = ctx.createRadialGradient(lx, ly - 3, 0, lx, ly - 3, u * 0.012);
          lg.addColorStop(0, rgba([255, 214, 140], lights * pulse)); lg.addColorStop(1, rgba([255, 190, 110], 0));
          ctx.fillStyle = lg; ctx.fillRect(lx - u * 0.012, ly - 3 - u * 0.012, u * 0.024, u * 0.024);
          if (ly < water && i % 2 === 0) {
            ctx.fillStyle = rgba([255, 200, 120], lights * 0.18 * pulse);
            ctx.fillRect(lx - 1, water + 2 + Math.sin(time * 3 + i) * 1.5, 2, H * 0.05);
          }
        }
      }

      // barcos
      for (const b of boats) {
        const bx = ((((b.x0 + time * b.v) % 1.2) + 1.2) % 1.2 - 0.1) * W;
        const by = hy + H * b.y + Math.sin(time * 1.4 + b.x0 * 9) * 1.2;
        const s = u * 0.012 * b.s;
        ctx.fillStyle = rgba(mix(seaBot, [10, 10, 16], 0.6));
        ctx.beginPath(); ctx.moveTo(bx - s * 1.6, by); ctx.lineTo(bx + s * 1.6, by); ctx.lineTo(bx + s * 1.1, by + s * 0.5); ctx.lineTo(bx - s * 1.1, by + s * 0.5); ctx.fill();
        ctx.beginPath(); ctx.moveTo(bx, by - s * 2.6); ctx.lineTo(bx, by); ctx.lineTo(bx + s * 1.3, by); ctx.closePath(); ctx.fill();
        if (lights > 0) { ctx.fillStyle = rgba([255, 220, 160], lights); ctx.fillRect(bx - 1, by - s * 2.7, 2, 2); }
      }
      ctx.restore();

      // primeiro plano: muralha, guarita e a xícara
      ctx.save();
      ctx.translate(0, fgShift);
      const stone = keyed(STONE, t)[0];
      const wallTop = H * (portrait ? 0.8 : 0.79);
      g = ctx.createLinearGradient(0, wallTop, 0, H * 1.1);
      g.addColorStop(0, rgba(stone)); g.addColorStop(0.08, rgba(mix(stone, [30, 28, 32], 0.25))); g.addColorStop(1, rgba(mix(stone, [20, 18, 22], 0.7)));
      ctx.fillStyle = g; ctx.fillRect(0, wallTop, W, H * 1.1 - wallTop);
      // juntas das pedras
      ctx.fillStyle = rgba([20, 18, 20], 0.12);
      for (let r = 0; r < 6; r++) {
        const y = wallTop + H * 0.035 + r * H * 0.035;
        ctx.fillRect(0, y, W, 1);
        for (let x = (r % 2) * 40; x < W; x += 80) ctx.fillRect(x, y, 1, H * 0.035);
      }
      // luz de borda no topo
      ctx.fillStyle = rgba(mix(stone, sunC, 0.35), 0.9 - night * 0.5);
      ctx.fillRect(0, wallTop - 2, W, 3);

      // guarita
      const gx = W * (portrait ? 0.9 : 0.935), gw = u * 0.11, gTop = wallTop - u * 0.26;
      const gg = ctx.createLinearGradient(gx - gw / 2, 0, gx + gw / 2, 0);
      gg.addColorStop(0, rgba(mix(stone, sunC, 0.15))); gg.addColorStop(0.55, rgba(stone)); gg.addColorStop(1, rgba(mix(stone, [20, 18, 24], 0.55)));
      ctx.fillStyle = gg;
      ctx.fillRect(gx - gw / 2, gTop, gw, wallTop - gTop + 2);
      ctx.beginPath(); ctx.ellipse(gx, gTop, gw * 0.56, gw * 0.42, 0, Math.PI, 0); ctx.fill();
      ctx.fillRect(gx - gw * 0.6, gTop - 2, gw * 1.2, u * 0.012);
      ctx.beginPath(); ctx.moveTo(gx, gTop - gw * 0.62); ctx.lineTo(gx - u * 0.008, gTop - gw * 0.4); ctx.lineTo(gx + u * 0.008, gTop - gw * 0.4); ctx.fill();
      ctx.fillStyle = rgba([16, 14, 18], 0.85);
      ctx.fillRect(gx - u * 0.006, gTop + gw * 0.45, u * 0.012, u * 0.05);

      // xícara
      if (!opts.noCup) {
        const cx = W * (portrait ? 0.62 : 0.7), cu = Math.min(W * 0.085, H * 0.13);
        const base = wallTop;
        const porcelain = mix(mix(stone, [250, 246, 236], 0.55), [40, 40, 52], night * 0.55);
        ctx.fillStyle = rgba([10, 8, 8], 0.25);
        ctx.beginPath(); ctx.ellipse(cx + cu * 0.15, base + cu * 0.04, cu * 0.85, cu * 0.12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgba(mix(porcelain, [20, 18, 22], 0.18));
        ctx.beginPath(); ctx.ellipse(cx, base - cu * 0.04, cu * 0.78, cu * 0.15, 0, 0, Math.PI * 2); ctx.fill();
        const cTop = base - cu * 0.72, cBot = base - cu * 0.1;
        const cg = ctx.createLinearGradient(cx - cu * 0.5, 0, cx + cu * 0.5, 0);
        cg.addColorStop(0, rgba(mix(porcelain, sunC, 0.25))); cg.addColorStop(0.5, rgba(porcelain)); cg.addColorStop(1, rgba(mix(porcelain, [30, 28, 36], 0.45)));
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(cx - cu * 0.48, cTop);
        ctx.lineTo(cx + cu * 0.48, cTop);
        ctx.quadraticCurveTo(cx + cu * 0.44, cBot, cx + cu * 0.18, cBot);
        ctx.lineTo(cx - cu * 0.18, cBot);
        ctx.quadraticCurveTo(cx - cu * 0.44, cBot, cx - cu * 0.48, cTop);
        ctx.fill();
        ctx.strokeStyle = rgba(mix(porcelain, [30, 28, 36], 0.35)); ctx.lineWidth = cu * 0.07;
        ctx.beginPath(); ctx.arc(cx + cu * 0.5, cTop + cu * 0.24, cu * 0.15, -Math.PI / 2, Math.PI / 2); ctx.stroke();
        ctx.fillStyle = rgba([70, 40, 24]);
        ctx.beginPath(); ctx.ellipse(cx, cTop + 1, cu * 0.44, cu * 0.07, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgba([186, 128, 74], 0.8); ctx.lineWidth = cu * 0.025;
        ctx.beginPath(); ctx.ellipse(cx, cTop + 1, cu * 0.36, cu * 0.05, 0, 0, Math.PI * 2); ctx.stroke();
        // vapor
        ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          const x0 = cx + (k - 1) * cu * 0.17, y0 = cTop - cu * 0.04;
          const ph = time * 0.7 + k * 2.1;
          ctx.beginPath(); ctx.moveTo(x0, y0);
          ctx.bezierCurveTo(x0 + Math.sin(ph) * cu * 0.22, y0 - cu * 0.45, x0 - Math.sin(ph + 1) * cu * 0.25, y0 - cu * 0.85, x0 + Math.sin(ph + 2) * cu * 0.18, y0 - cu * 1.3);
          ctx.strokeStyle = rgba([255, 250, 240], 0.07 + 0.05 * Math.sin(ph * 1.3) ** 2); ctx.lineWidth = cu * 0.14; ctx.stroke();
          ctx.strokeStyle = rgba([255, 250, 240], 0.12); ctx.lineWidth = cu * 0.045; ctx.stroke();
        }
      }
      ctx.restore();
    }
    return { resize, draw };
  }

  /* ---------- divisão de texto para as entradas ---------- */
  function split(el, seed) {
    const text = el.textContent.trim();
    const R = rng(seed);
    el.textContent = '';
    const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text; el.append(sr);
    const vis = document.createElement('span'); vis.className = 'vis'; vis.setAttribute('aria-hidden', 'true');
    const words = text.split(/\s+/);
    words.forEach((w, wi) => {
      const ws = document.createElement('span'); ws.className = 'w';
      ws.style.setProperty('--th', (wi / words.length * 0.5).toFixed(3));
      for (const ch of w) {
        const c = document.createElement('span'); c.className = 'c'; c.textContent = ch;
        c.style.setProperty('--th', (R() * 0.55).toFixed(3));
        c.style.setProperty('--jx', ((R() - 0.5) * 90).toFixed(1) + 'px');
        c.style.setProperty('--jy', ((R() - 0.5) * 70).toFixed(1) + 'px');
        c.style.setProperty('--jr', ((R() - 0.5) * 60).toFixed(1) + 'deg');
        ws.append(c);
      }
      vis.append(ws);
      if (wi < words.length - 1) vis.append(' ');
    });
    el.append(vis);
  }
  $$('.band .split').forEach((el, i) => split(el, 38 + i * 7));

  /* ---------- hero ---------- */
  const hero = $('.hero');
  const stage = $('.stage');
  const sceneCanvas = $('.scene');
  const scene = makeScene(sceneCanvas);
  const clockEl = $('.clock-time');
  const cue = $('.cue');
  const bands = $$('.band').map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, ramp: +el.dataset.ramp || 0, op: -1, k: -1 }));

  let target = 0, shown = 0, rafId = null, lastTick = 0, heroOnScreen = true, scrubOn = false;
  let loadK = 0, loadStart = 0, clock0 = performance.now();
  let lastClock = '', lastClockAt = 0, cueGone = false;

  function heroProgress() {
    const r = hero.getBoundingClientRect();
    const range = r.height - innerHeight;
    return range > 0 ? clamp(-r.top / range, 0, 1) : 0;
  }

  function updateCaptions(p) {
    const n = bands.length;
    bands.forEach((b, i) => {
      const f = Math.min(0.035, (b.b - b.a) / 3);
      let op = (i === 0 ? 1 : smooth(p, b.a, b.a + f)) * (i === n - 1 ? 1 : 1 - smooth(p, b.b - f, b.b));
      let k = clamp((p - b.a) / (b.ramp || Math.min(0.04, (b.b - b.a) * 0.35)), 0, 1);
      if (i === 0) k = Math.max(k, loadK);
      op = Math.round(op * 1000) / 1000;
      if (Math.abs(op - b.op) > 0.002 || (op === 0 && b.op !== 0) || (op === 1 && b.op !== 1)) {
        b.op = op; b.el.style.opacity = op; b.el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
      }
      if (Math.abs(k - b.k) > 0.008 || (k === 1 && b.k !== 1) || (k === 0 && b.k !== 0)) {
        b.k = k; b.el.style.setProperty('--k', k.toFixed(3));
      }
    });
  }

  function updateClock(p, now) {
    if (now - lastClockAt < 100) return;
    const mins = Math.round((14 * 60 + p * 360) / 5) * 5;
    const label = Math.floor(mins / 60) + 'h' + String(mins % 60).padStart(2, '0');
    if (label === lastClock) return;
    lastClock = label; lastClockAt = now; clockEl.textContent = label;
    if (!cueGone && p > 0.03) { cueGone = true; cue.classList.add('gone'); }
    else if (cueGone && p <= 0.03) { cueGone = false; cue.classList.remove('gone'); }
  }

  // A cena tem vida própria (vapor, água, barcos), então o loop roda enquanto o hero está visível,
  // limitado a ~30 quadros por segundo quando o scroll está parado, e para fora da tela ou com a aba escondida.
  let lastDraw = 0;
  function tick(now) {
    rafId = null;
    if (!scrubOn || !heroOnScreen || document.hidden) { lastTick = 0; return; }
    const dt = Math.min(100, now - (lastTick || now));
    lastTick = now;
    shown += (target - shown) * (1 - Math.pow(1 - 0.14, dt / 16.667));
    const moving = Math.abs(target - shown) > 0.0005;
    if (!moving) shown = target;
    if (loadK < 1) { loadK = clamp((now - loadStart) / 1400, 0, 1); }
    if (moving || loadK < 1 || now - lastDraw > 33) {
      scene.draw(shown, (now - clock0) / 1000);
      lastDraw = now;
      updateCaptions(shown);
      updateClock(shown, now);
    }
    rafId = requestAnimationFrame(tick);
  }
  function kick() { if (rafId === null && scrubOn && heroOnScreen && !document.hidden) rafId = requestAnimationFrame(tick); }
  function onScroll() { target = heroProgress(); kick(); }

  new IntersectionObserver(([e]) => { heroOnScreen = e.isIntersecting; kick(); }).observe(hero);

  function sizeScene() {
    if (!scene.resize()) return;
    if (scrubOn) { scene.draw(shown, (performance.now() - clock0) / 1000); }
    else scene.draw(0.66, 2);
  }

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
    addEventListener('scroll', onScroll, { passive: true });
    bands.forEach(b => { b.op = -1; b.k = -1; });
    unpinFinalStates();
    target = shown = heroProgress();
    sizeScene();
    updateCaptions(shown);
    onScroll();
  }
  function disableScrub() {
    if (!scrubOn) { sizeScene(); return; }
    scrubOn = false;
    removeEventListener('scroll', onScroll);
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    sizeScene();
  }
  function applyHeroMode() {
    if (GATES.some(q => matchMedia(q).matches)) disableScrub(); else enableScrub();
  }
  const MQLS = GATES.map(q => matchMedia(q));
  MQLS.forEach(m => m.addEventListener('change', applyHeroMode));

  let rsT = 0;
  addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { sizeScene(); paintCards(); onScroll(); }, 120); });

  /* ---------- cartões-postais e fundo do agendamento (mesma cena, horários fixos) ---------- */
  const cardCanvases = $$('canvas[data-t]');
  const cardScenes = new Map();
  function paintCard(c) {
    let s = cardScenes.get(c);
    if (!s) { s = makeScene(c, { dpr: 2, noCup: c.classList.contains('agendar-bg') }); cardScenes.set(c, s); }
    if (s.resize()) s.draw(+c.dataset.t, 3.2);
  }
  function paintCards() { cardCanvases.forEach(c => { if (c.dataset.painted) paintCard(c); }); }
  const cardIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !e.target.dataset.painted) { e.target.dataset.painted = '1'; paintCard(e.target); }
  }), { rootMargin: '300px' });
  cardCanvases.forEach(c => cardIO.observe(c));

  /* ---------- nav sólida ---------- */
  const nav = $('#nav');
  let navSolid = null;
  function navState() {
    const solid = hero.getBoundingClientRect().bottom < innerHeight * 0.6 || scrollY > (scrubOn ? hero.offsetHeight - innerHeight * 1.2 : innerHeight * 0.6);
    if (solid !== navSolid) { navSolid = solid; nav.classList.toggle('solid', solid); }
  }
  addEventListener('scroll', navState, { passive: true });

  /* ---------- entradas ---------- */
  const revealIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add('in'); revealIO.unobserve(el);
    if (el.classList.contains('stagger')) setTimeout(() => el.classList.add('settled'), 1500);
    if (el.querySelector && el.querySelector('[data-count]')) countUp(el);
  }), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .stagger').forEach(el => revealIO.observe(el));

  function countUp(root) {
    $$('[data-count]', root).forEach(el => {
      const end = +el.dataset.count;
      if (reduceMQ.matches) { el.textContent = end; return; }
      const start = end > 1000 ? 1500 : 0;
      const t0 = performance.now(), dur = 1600;
      const step = now => {
        const f = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - f, 3);
        const v = String(Math.round(lerp(start, end, e)));
        if (el.textContent !== v) el.textContent = v;
        if (f < 1 && !el.dataset.pinned) requestAnimationFrame(step); else el.textContent = end;
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- linha do tempo que se traça no scroll ---------- */
  const timeline = $('.timeline');
  const tlPath = $('.tl-line path');
  let tlLast = -1, tlPinned = false;
  function traceTimeline() {
    if (tlPinned) return;
    const r = timeline.getBoundingClientRect();
    const f = clamp((innerHeight * 0.7 - r.top) / r.height, 0, 1);
    const v = Math.round((1 - f) * 1000) / 1000;
    if (v !== tlLast) { tlLast = v; tlPath.style.setProperty('--draw', v); }
  }
  addEventListener('scroll', traceTimeline, { passive: true });

  /* ---------- o momento interativo: segure para passar o café ---------- */
  const pour = $('#pour'), holdBtn = $('#holdBtn'), visitar = $('#visitar');
  let holdP = 0, holding = false, holdRaf = null, holdLast = 0, poured = false;
  function setHold(p) { pour.style.setProperty('--p', p.toFixed(3)); holdBtn.style.setProperty('--p', p.toFixed(3)); }
  function completePour() {
    poured = true; holding = false; holdP = 1; setHold(1);
    pour.classList.remove('holding'); pour.classList.add('done'); visitar.classList.add('lit');
  }
  function holdTick(now) {
    holdRaf = null;
    const dt = Math.min(64, now - (holdLast || now)) / 1000; holdLast = now;
    if (holding) holdP = Math.min(1, holdP + dt / 1.6);
    else holdP = Math.max(0, holdP - dt * 0.7 * (0.4 + holdP));
    setHold(holdP);
    if (holdP >= 1) { completePour(); return; }
    if (holding || holdP > 0) holdRaf = requestAnimationFrame(holdTick); else holdLast = 0;
  }
  function startHold(e) {
    if (poured) return;
    if (e && e.cancelable) e.preventDefault();
    if (reduceMQ.matches) { completePour(); return; }
    holding = true; pour.classList.add('holding');
    if (holdRaf === null) { holdLast = 0; holdRaf = requestAnimationFrame(holdTick); }
  }
  function endHold() {
    if (!holding) return; holding = false; pour.classList.remove('holding');
    if (holdRaf === null && !poured) { holdLast = 0; holdRaf = requestAnimationFrame(holdTick); }
  }
  holdBtn.addEventListener('pointerdown', e => { holdBtn.setPointerCapture?.(e.pointerId); startHold(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => holdBtn.addEventListener(t, endHold));
  holdBtn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startHold(e); else if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); });
  holdBtn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') endHold(); });
  holdBtn.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- movimento reduzido ao vivo ---------- */
  function pinToFinalStates() {
    tlPinned = true; tlPath.style.setProperty('--draw', 0);
    $$('[data-count]').forEach(el => { el.dataset.pinned = '1'; el.textContent = el.dataset.count; });
    if (!poured && holdP > 0) completePour();
  }
  function unpinFinalStates() {
    tlPinned = false; tlLast = -1; traceTimeline();
    $$('[data-count]').forEach(el => { delete el.dataset.pinned; });
  }
  reduceMQ.addEventListener('change', e => { if (e.matches) pinToFinalStates(); else applyHeroMode(); });

  /* ---------- pausa com a aba escondida ---------- */
  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('paused', document.hidden);
    if (!document.hidden) { lastTick = 0; kick(); }
  });

  /* ---------- formulário ---------- */
  const form = $('#visitForm');
  const dateIn = $('#f-data');
  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  dateIn.min = today.toISOString().slice(0, 10);
  const officialUrl = () => CONFIG.whatsapp ? null : CONFIG.agendamento;
  const submitBtn = $('button[type="submit"]', form);
  const err = $('.form-error', form);
  const brl = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  let pagamento = null; // { preco_por_pessoa } quando o Checkout Pro está ativo

  function validar() {
    const nome = form.nome.value.trim(), data = form.data.value;
    if (!nome || !data) { err.textContent = 'Preencha seu nome e o dia, por favor.'; err.hidden = false; (nome ? dateIn : form.nome).focus(); return null; }
    err.hidden = true;
    const [y, m, d] = data.split('-');
    const dt = new Date(+y, +m - 1, +d);
    return { nome, data, dia: dt.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }), segunda: dt.getDay() === 1 };
  }

  function agendarSemPagar(v) {
    const resumo = `Olá! Quero agendar uma visita na Vista do Forte.\nNome: ${v.nome}\nDia: ${v.dia}\nPessoas: ${form.pessoas.value}\nMomento: ${form.periodo.value}`;
    const url = CONFIG.whatsapp ? `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(resumo)}` : officialUrl();
    window.open(url, '_blank', 'noopener');
    const ok = $('.form-ok', form);
    $('.ok-summary', form).textContent = resumo + (v.segunda ? '\n\nAtenção: às segundas a cafeteria fica fechada.' : '');
    $('.ok-link', form).href = url;
    ok.hidden = false; ok.focus();
  }

  async function pagar(v) {
    if (v.segunda) { err.textContent = 'Às segundas a cafeteria fica fechada. Escolha outro dia.'; err.hidden = false; dateIn.focus(); return; }
    const rotulo = submitBtn.textContent;
    submitBtn.disabled = true; submitBtn.setAttribute('aria-busy', 'true'); submitBtn.textContent = 'Abrindo o Mercado Pago…';
    try {
      const r = await fetch(CONFIG.checkout, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: v.nome, email: form.email.value.trim(), data: v.data, pessoas: +form.pessoas.value, periodo: form.periodo.value, site: form.site.value })
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res.url) throw new Error(res.erro || 'Não conseguimos abrir o pagamento agora. Tente de novo em instantes.');
      location.href = res.url;
    } catch (e) {
      err.textContent = e.message; err.hidden = false;
      submitBtn.disabled = false; submitBtn.removeAttribute('aria-busy'); submitBtn.textContent = rotulo;
    }
  }

  function atualizarTotal() {
    if (!pagamento) return;
    const n = Math.max(1, Math.min(20, parseInt(form.pessoas.value, 10) || 1));
    $('#payTotal').textContent = brl(pagamento.preco_por_pessoa * n);
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = validar();
    if (!v) return;
    if (pagamento) pagar(v); else agendarSemPagar(v);
  });
  $('.pay-alt', form).addEventListener('click', e => {
    e.preventDefault();
    const v = validar();
    if (v) agendarSemPagar(v);
  });
  form.pessoas.addEventListener('input', atualizarTotal);

  // Liga o Checkout Pro só se o servidor responder que está configurado.
  if (CONFIG.checkout && location.protocol !== 'file:') {
    fetch(CONFIG.checkout, { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(info => {
        if (!info || !info.ativo) return;
        pagamento = info;
        $$('.pay-only', form).forEach(el => { el.hidden = false; });
        submitBtn.textContent = 'Reservar e pagar o sinal';
        $('.form-note:not(.pay-only)', form).textContent = 'Você paga o sinal no Mercado Pago, com Pix ou cartão. A reserva vale assim que o pagamento é aprovado.';
        atualizarTotal();
      })
      .catch(() => {});
  }
  $('.ok-copy', form).addEventListener('click', async ev => {
    try { await navigator.clipboard.writeText($('.ok-summary', form).textContent); ev.target.textContent = 'Copiado'; }
    catch { ev.target.textContent = 'Selecione e copie o texto acima'; }
  });

  /* ---------- partida ---------- */
  applyHeroMode();
  navState();
  traceTimeline();
  if (reduceMQ.matches) pinToFinalStates();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => onScroll());
})();
