/* Tulha v2 · vitrine guiada pelo scroll e partes interativas */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const brl = v => 'R$ ' + v.toFixed(2).replace('.', ',');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ease = t => 1 - Math.pow(1 - t, 3);
  const io = (fn, opt) => new IntersectionObserver(fn, opt);

  /* ---------- dados ---------- */
  const COOKIES = [
    { id: 'classico', nome: 'Clássico', em: 'meio amargo', preco: 14, desc: 'Manteiga tostada, chocolate 70 por cento em pedaço grande e flor de sal.' },
    { id: 'doce-de-leite', nome: 'Doce de leite', em: 'com flor de sal', preco: 16, desc: 'Recheado de doce de leite mineiro, que escorre quando você parte.' },
    { id: 'romeu-julieta', nome: 'Romeu e Julieta', em: 'com canastra', preco: 17, desc: 'Goiabada cascão e queijo canastra meia cura dentro da massa.' },
    { id: 'limao', nome: 'Limão siciliano', em: 'com chocolate branco', preco: 15, desc: 'Raspas de limão na massa e chocolate branco por cima. O mais fresco.' },
    { id: 'cafe-cacau', nome: 'Café com cacau', em: 'café em dobro', preco: 16, desc: 'Massa com o nosso café moído na hora e gotas de chocolate ao leite.' },
    { id: 'pe-de-moleque', nome: 'Pé de moleque', em: 'com rapadura', preco: 15, desc: 'Amendoim torrado e rapadura caramelizada, crocante do começo ao fim.' },
    { id: 'avela', nome: 'Avelã', em: 'recheado', preco: 19, desc: 'O mais pedido. Creme de avelã no meio, servido morno.' },
    { id: 'cocada', nome: 'Cocada', em: 'de forno', preco: 15, desc: 'Coco fresco ralado e açúcar mascavo. Tostado nas pontas.' },
    { id: 'duplo', nome: 'Duplo', em: 'chocolate', preco: 17, desc: 'Massa de cacau com chocolate branco e meio amargo. Para os fortes.' }
  ];
  const HERO = COOKIES.slice(0, 4);
  const BREAKS = [0.18, 0.34, 0.50];         /* troca de sabor no hero */
  const STAMP = [0.74, 0.80], REVEAL = [0.80, 0.90], FINAL = [0.86, 0.97];

  const MENU = [
    { tab: 'Cafés', lote: '01', txt: 'Grão do sítio da semana, torra média, passado na hora.', dl: [['Origem', 'Sul de Minas'], ['Altitude', '1.100 m'], ['Torra', 'Toda segunda']],
      sub: 'Todo café sai do lote da semana. Pergunte de qual sítio é.',
      itens: [['Coado de pano', 'Xícara de 180 ml, quatro minutos no coador', 9], ['Espresso', 'Curto e encorpado', 7], ['Coado na prensa', 'Para dividir, serve duas xícaras', 16], ['Pingado', 'Coado com um dedo de leite quente', 10], ['Cappuccino da roça', 'Espresso, leite vaporizado e canela em pau', 14], ['Café gelado de cumbuca', 'Coado frio por doze horas, com rapadura', 15]] },
    { tab: 'Da roça', lote: '02', txt: 'O que a vó punha na mesa junto do café. Feito aqui, toda manhã.', dl: [['Queijo', 'Canastra'], ['Farinha', 'Moinho de pedra'], ['Fornada', 'Das 7h']],
      sub: 'Sai quente até acabar. Depois das 15h, pergunte o que sobrou.',
      itens: [['Pão de queijo', 'Porção com quatro, de queijo canastra', 12], ['Broa de fubá', 'Com erva-doce, fatia generosa', 9], ['Biscoito de polvilho', 'Saquinho para beliscar com o café', 8], ['Pão na chapa', 'Com manteiga de garrafa', 11], ['Misto de forno', 'Pão de fermentação longa, presunto e canastra', 22], ['Ovos mexidos da roça', 'Com couve fininha e pão da casa', 24]] },
    { tab: 'Bolos e tortas', lote: '03', txt: 'Bolo caseiro de massa úmida, cortado na hora. Um sabor novo por semana.', dl: [['Fatia', 'Generosa'], ['Inteiro', 'Sob encomenda'], ['Prazo', '1 dia']],
      sub: 'Bolo inteiro sob encomenda, com um dia de antecedência.',
      itens: [['Bolo de fubá cremoso', 'Com goiabada derretida por cima', 13], ['Bolo de laranja', 'Com calda de laranja da casa', 12], ['Bolo de chocolate', 'Com ganache de café', 15], ['Torta de banana', 'Banana caramelizada e farofa de aveia', 16], ['Pudim de doce de leite', 'Fatia, com calda de rapadura', 14]] },
    { tab: 'Para levar', lote: '04', txt: 'Para fazer a Tulha em casa. Grão, massa e coador.', dl: [['Grão', 'Moído na hora'], ['Massa', 'Congelada'], ['Validade', '60 dias']],
      sub: 'Peça a moagem do jeito que você passa o café em casa.',
      itens: [['Café do lote, 250 g', 'Em grão ou moído para coador de pano', 46], ['Massa de cookie congelada', 'Seis bolinhas, é só assar 12 minutos', 58], ['Coador de pano', 'Flanela de algodão com cabo de madeira', 34], ['Caixa de 6 cookies', 'Monte a sua lá em cima nesta página', 84]] }
  ];

  const SITIOS = [
    { nome: 'Sítio Boa Vista', onde: 'Carmo de Minas', alt: '1.250 m', notas: ['Mel', 'Laranja', 'Cacau'], quem: 'Dona Lurdes e os dois filhos colhem tudo à mão.' },
    { nome: 'Sítio Pedra Branca', onde: 'Cristina', alt: '1.100 m', notas: ['Caramelo', 'Castanha', 'Corpo alto'], quem: 'Seu Tião seca o café no terreiro de tijolo, como o pai fazia.' },
    { nome: 'Sítio Três Águas', onde: 'Santa Rita do Sapucaí', alt: '1.050 m', notas: ['Rapadura', 'Frutas vermelhas'], quem: 'A Ana voltou da cidade para cuidar do cafezal da família.' }
  ];

  /* ---------- portões do movimento (iguais ao CSS) ---------- */
  const GATES = ['(max-width: 720px)', '(orientation: portrait) and (max-width: 1024px)', '(orientation: portrait) and (pointer: coarse)', '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)', '(prefers-reduced-motion: reduce)'].map(q => matchMedia(q));
  const reduceMQ = GATES[4];
  const isStatic = () => GATES.some(m => m.matches);

  /* ---------- montagem do hero ---------- */
  const hero = $('.hero'), stage = $('#stage'), plate = $('.plate');
  const cks = $('.cks'), ghosts = $('.ghosts'), crumbsEl = $('.crumbs');
  const stack = $('.fc-stack'), dotsEl = $('.fdots');
  HERO.forEach((c, i) => {
    const d = document.createElement('div');
    d.className = 'ck';
    d.innerHTML = `<img src="assets/img/c-${c.id}.webp" alt="" width="820" height="820"${i ? '' : ' fetchpriority="high"'} decoding="async">`;
    cks.appendChild(d);
    const g = document.createElement('p');
    g.className = 'ghost'; g.textContent = c.nome;
    ghosts.appendChild(g);
    const f = document.createElement('div');
    f.className = 'fc';
    f.innerHTML = `<p class="num">0${i + 1} / 0${HERO.length}</p><h3>${c.nome} <span class="em">${c.em}</span></h3><p>${c.desc}</p><span class="pr">${brl(c.preco)}</span>`;
    stack.appendChild(f);
    dotsEl.appendChild(document.createElement('i'));
  });
  /* farelos com profundidade */
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const CR = Array.from({ length: 18 }, () => {
    const el = document.createElement('span');
    const depth = 0.3 + rnd() * 1.2, size = 6 + rnd() * 16 * depth;
    el.className = 'crumb' + (rnd() < .4 ? ' choc' : '') + (depth < .55 ? ' far' : '');
    el.style.cssText = `left:${(rnd() * 96).toFixed(1)}%;top:${(rnd() * 110).toFixed(1)}%;width:${size.toFixed(1)}px;height:${(size * (0.7 + rnd() * .4)).toFixed(1)}px`;
    crumbsEl.appendChild(el);
    return { el, depth, spin: (rnd() - .5) * 720 };
  });

  const ckEls = $$('.ck', cks), ghostEls = $$('.ghost', ghosts), fcEls = $$('.fc', stack), dotEls = $$('i', dotsEl);
  const tints = $$('.tint', stage), bands = $$('.band', stage);
  const stamp = $('.stamp'), cream = $('.reveal-cream'), finalEl = $('.final'), fItems = $$('.f-item', finalEl), hint = $('.hint');
  const nav = $('.nav');

  /* palavras do título entram uma a uma */
  bands.forEach(b => {
    const h = $('.split', b);
    const label = h.textContent;
    const walk = (node, out) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(w => {
            if (!w) return;
            if (/^\s+$/.test(w)) { out.appendChild(document.createTextNode(w)); return; }
            const s = document.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true'); s.textContent = w; out.appendChild(s);
          });
        } else {
          const c = n.cloneNode(false); out.appendChild(c); walk(n, c);
        }
      });
    };
    const frag = document.createElement('span');
    walk(h, frag);
    const words = $$('.w', frag);
    words.forEach((w, i) => w.style.setProperty('--th', (i / Math.max(words.length, 1) * .45).toFixed(3)));
    const sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = label;
    h.replaceChildren(sr, ...frag.childNodes);
  });

  /* escreve no DOM só quando o valor muda */
  const cache = new Map();
  const put = (el, prop, val) => {
    let c = cache.get(el); if (!c) cache.set(el, c = {});
    if (c[prop] === val) return;
    c[prop] = val;
    if (prop.startsWith('--')) el.style.setProperty(prop, val); else el.style[prop] = val;
  };
  const resetInline = () => {
    cache.forEach((c, el) => Object.keys(c).forEach(p => p.startsWith('--') ? el.style.removeProperty(p) : (el.style[p] = '')));
    cache.clear();
    dotEls.forEach(d => d.classList.remove('on'));
    hint.classList.remove('gone');
  };

  let W = innerWidth, H = innerHeight, CS = 440;
  const measure = () => {
    W = innerWidth; H = innerHeight;
    CS = Math.round(Math.min(H * .46, W * .34, 560));
    if (!staticMode) put(plate, '--cs', CS + 'px');
  };

  let target = 0, shown = 0, last = 0, raf = 0, staticMode = isStatic(), heroInView = true;
  const loadT0 = performance.now();
  const heroProgress = () => {
    const span = hero.offsetHeight - H;
    return span > 0 ? clamp(-hero.getBoundingClientRect().top / span, 0, 1) : 0;
  };

  function render(p, now) {
    /* fundo e nomes fantasmas */
    const w = [1, ...BREAKS.map(b => sstep(b - .04, b + .04, p))];
    tints.forEach((t, i) => i && put(t, 'opacity', w[i].toFixed(3)));
    const wt = HERO.map((_, i) => clamp(w[i] - (w[i + 1] ?? 0), 0, 1));
    const out = 1 - sstep(STAMP[0] - .05, STAMP[0], p);
    ghostEls.forEach((g, i) => {
      put(g, 'opacity', (wt[i] * out).toFixed(3));
      put(g, 'transform', `translate(calc(-50% + ${((.4 - p) * W * .3).toFixed(1)}px),-50%)`);
    });

    /* cookies rolando: entra pela direita, para no centro, sai pela esquerda */
    const R = CS / 2, travel = W * .5 + CS;
    ckEls.forEach((el, i) => {
      const inAt = i ? BREAKS[i - 1] : -1, outAt = BREAKS[i] ?? 9;
      const a = i ? ease(sstep(inAt - .05, inAt + .05, p)) : 1;
      const b = ease(sstep(outAt - .05, outAt + .05, p));
      const x = (1 - a) * travel - b * travel;
      const vis = a > 0.001 && b < .999;
      const rot = x / R * 57.2958 + p * 140;
      const lift = Math.sin(Math.PI * clamp(Math.abs(x) / travel, 0, 1)) * -18;
      put(el, 'visibility', vis ? 'visible' : 'hidden');
      if (vis) put(el, 'transform', `translate3d(${x.toFixed(1)}px,${lift.toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg)`);
    });

    /* cartão do sabor */
    const fi = p < BREAKS[0] ? 0 : p < BREAKS[1] ? 1 : p < BREAKS[2] ? 2 : 3;
    fcEls.forEach((f, i) => {
      const o = wt[i] * out;
      put(f, 'opacity', o.toFixed(3));
      put(f, 'visibility', o > .01 ? 'visible' : 'hidden');
      put(f, 'transform', `translateY(${((1 - wt[i]) * (i <= fi ? -18 : 18)).toFixed(1)}px)`);
    });
    dotEls.forEach((d, i) => d.classList.toggle('on', i === fi));
    put(dotsEl, 'opacity', out.toFixed(3));

    /* faixas de texto */
    const loadK = clamp((now - loadT0) / 1400, 0, 1);
    bands.forEach((b, i) => {
      const A = +b.dataset.a, B = +b.dataset.b, span = B - A;
      let k = clamp((p - A) / (span * .45), 0, 1);
      if (i === 0) k = Math.max(k, loadK);
      const o = (i === 0 ? 1 : sstep(A, A + span * .2, p)) * (1 - sstep(B - span * .2, B, p));
      put(b, '--k', k.toFixed(3));
      put(b, 'opacity', o.toFixed(3));
      put(b, 'visibility', o > .01 ? 'visible' : 'hidden');
    });

    /* farelos em profundidade */
    CR.forEach(c => put(c.el, 'transform', `translate3d(0,${(-p * H * 1.4 * c.depth).toFixed(1)}px,0) rotate(${(p * c.spin).toFixed(0)}deg)`));

    /* carimbo bate no cookie */
    const s = sstep(STAMP[0], STAMP[1], p);
    const slam = s < .6 ? 1.9 - s / .6 * .95 : .95 + (s - .6) / .4 * .05;
    put(stamp, 'opacity', (Math.min(1, s * 2.4) * (1 - sstep(REVEAL[1] - .02, REVEAL[1], p))).toFixed(3));
    put(stamp, 'transform', `scale(${slam.toFixed(3)}) rotate(${(-18 + s * 18).toFixed(1)}deg)`);
    const shake = s > .55 && s < .8 ? Math.sin(s * 90) * 4 * (1 - (s - .55) / .25) : 0;
    put(plate, 'transform', `translate(calc(-50% + ${shake.toFixed(1)}px),-50%)`);

    /* círculo creme abre a página */
    const r = sstep(REVEAL[0], REVEAL[1], p);
    put(cream, 'clipPath', `circle(${(r * Math.hypot(W, H) * .62).toFixed(1)}px at 50% 53%)`);
    put(finalEl, 'visibility', p > FINAL[0] - .01 ? 'visible' : 'hidden');
    fItems.forEach((f, i) => { const a = FINAL[0] + i * .022; put(f, '--o', sstep(a, a + .05, p).toFixed(3)); });

    hint.classList.toggle('gone', p > .02);
    if (heroInView) nav.classList.toggle('on-light', p > .86);
  }

  function frame(now) {
    raf = 0;
    if (staticMode) return;
    const dt = Math.min(64, now - (last || now - 16.667)); last = now;
    target = heroProgress();
    shown += (target - shown) * (1 - Math.pow(1 - .14, dt / 16.667));
    if (Math.abs(target - shown) < 1e-4) shown = target;
    render(shown, now);
    if (shown !== target || now - loadT0 < 1500) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  const kick = () => { if (!raf && !staticMode && !document.hidden) raf = requestAnimationFrame(frame); };

  const applyMode = () => {
    staticMode = isStatic();
    if (staticMode) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      resetInline();
      onScroll();
    } else {
      measure();
      shown = target = heroProgress();
      kick();
    }
  };
  GATES.forEach(m => m.addEventListener('change', applyMode));

  /* ---------- navegação ---------- */
  const lightSecs = $$('main section.light');
  function onScroll() {
    nav.classList.toggle('solid', scrollY > 40);
    const y = 36;
    heroInView = hero.getBoundingClientRect().bottom > y;
    if (!heroInView || staticMode) {
      let light = false;
      for (const s of lightSecs) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { light = true; break; } }
      nav.classList.toggle('on-light', light);
    }
    kick();
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); onScroll(); }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('paused', document.hidden);
    if (!document.hidden) { last = 0; kick(); }
  });

  /* ---------- revelar ao entrar ---------- */
  const rvObs = io(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rvObs.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .05 });

  /* contagem dos números */
  const cntObs = io(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    cntObs.unobserve(e.target);
    const el = e.target, to = +el.dataset.count;
    if (reduceMQ.matches) return;
    const t0 = performance.now();
    const step = t => { const k = clamp((t - t0) / 1100, 0, 1); el.textContent = Math.round(ease(k) * to); if (k < 1) requestAnimationFrame(step); };
    el.textContent = '0'; requestAnimationFrame(step);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => cntObs.observe(el));

  /* ---------- monte sua caixa ---------- */
  const MAX = 6, DEAL = 84;
  const list = $('.cookies'), tray = $('.tray'), sumEl = $('.sum'), send = $('.send'), note = $('.box-note'), clearBtn = $('.clear'), dealEl = $('.box-deal');
  const box = [];
  COOKIES.forEach((c, i) => {
    const li = document.createElement('li');
    li.className = 'ck-card rv';
    li.dataset.i = i;
    li.innerHTML = `<div class="ck-ph"><img src="assets/img/c-${c.id}-sm.webp" alt="" width="360" height="360" loading="lazy" decoding="async"></div>
      <span class="qty" aria-hidden="true">0</span>
      <h3>${c.nome}</h3><p>${c.desc}</p>
      <div class="ck-foot"><span class="price">${brl(c.preco)}</span>
      <button type="button" class="add" aria-label="Colocar ${c.nome} na caixa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>`;
    list.appendChild(li);
  });
  const cards = $$('.ck-card', list);
  for (let i = 0; i < MAX; i++) {
    const s = document.createElement('button');
    s.type = 'button'; s.className = 'slot'; s.setAttribute('role', 'listitem'); s.disabled = true;
    tray.appendChild(s);
  }
  const slots = $$('.slot', tray);
  const rawSum = () => box.reduce((a, i) => a + COOKIES[i].preco, 0);
  const total = () => box.length === MAX ? Math.min(rawSum(), DEAL) : rawSum();
  let order = null;
  function drawBox() {
    slots.forEach((s, k) => {
      const i = box[k];
      const want = i === undefined ? '' : COOKIES[i].id;
      if (s.dataset.id !== want) {
        s.dataset.id = want;
        s.innerHTML = want ? `<img src="assets/img/c-${want}-sm.webp" alt="" width="360" height="360">` : '';
      }
      s.classList.toggle('full', !!want);
      s.disabled = !want;
      s.setAttribute('aria-label', want ? `Tirar ${COOKIES[i].nome} da caixa` : 'Espaço vazio');
    });
    cards.forEach((c, i) => {
      const n = box.filter(x => x === i).length;
      c.classList.toggle('has', n > 0);
      $('.qty', c).textContent = n;
      $('.add', c).disabled = box.length >= MAX;
    });
    const sum = rawSum(), t = total();
    sumEl.textContent = brl(t);
    send.disabled = box.length === 0;
    clearBtn.hidden = box.length === 0;
    dealEl.innerHTML = box.length === MAX && sum > t ? `Caixa completa: você economizou <b>${brl(sum - t)}</b>.`
      : box.length === 0 ? `Caixa completa com 6 sai por <b>${brl(DEAL)}</b>.`
      : `Faltam ${MAX - box.length} para fechar a caixa por <b>${brl(DEAL)}</b>.`;
    if (order) { order.remove(); order = null; }
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('.add'); if (!b || box.length >= MAX) return;
    const i = +b.closest('.ck-card').dataset.i;
    box.push(i);
    drawBox();
    note.textContent = `${COOKIES[i].nome} na caixa. ${box.length} de ${MAX}.`;
  });
  tray.addEventListener('click', e => {
    const s = e.target.closest('.slot.full'); if (!s) return;
    const k = slots.indexOf(s), i = box[k];
    box.splice(k, 1);
    slots.forEach(x => (x.dataset.id = '?'));
    drawBox();
    note.textContent = `${COOKIES[i].nome} saiu da caixa. ${box.length} de ${MAX}.`;
    const nextSlot = slots[Math.min(k, box.length - 1)];
    (box.length ? nextSlot : cards[i].querySelector('.add')).focus();
  });
  clearBtn.addEventListener('click', () => { box.length = 0; drawBox(); note.textContent = 'Caixa vazia.'; cards[0].querySelector('.add').focus(); });
  send.addEventListener('click', () => {
    if (!box.length) return;
    const counts = new Map();
    box.forEach(i => counts.set(i, (counts.get(i) || 0) + 1));
    const lines = [...counts].map(([i, n]) => `${n}x ${COOKIES[i].nome}`).join('\n');
    drawBox();
    order = document.createElement('p');
    order.className = 'order';
    order.textContent = `${lines}\nTotal: ${brl(total())}\nPronta em uma hora, na Rua das Tulhas, 120.`;
    send.insertAdjacentElement('afterend', order);
    note.textContent = 'Pedido montado. A Tulha é uma marca de demonstração, então nada foi enviado.';
  });
  drawBox();

  /* ---------- cardápio ---------- */
  const tabs = $('.tabs'), panels = $('.panels'), ficha = $('.ficha');
  MENU.forEach((m, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.id = `tab-${i}`;
    b.setAttribute('aria-controls', `pan-${i}`); b.textContent = m.tab;
    tabs.appendChild(b);
    const p = document.createElement('div');
    p.className = 'panel'; p.id = `pan-${i}`; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.tabIndex = 0;
    p.innerHTML = `<h3>${m.tab}</h3><p>${m.sub}</p><ul role="list">${m.itens.map(([n, d, v]) =>
      `<li class="mi"><span class="mi-n">${n}</span><span class="mi-dots" aria-hidden="true"></span><span class="mi-p">${brl(v)}</span><span class="mi-d">${d}</span></li>`).join('')}</ul>`;
    panels.appendChild(p);
  });
  const tabBtns = $$('[role=tab]', tabs), panEls = $$('.panel', panels);
  const selectTab = (i, focus, anim = true) => {
    tabBtns.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    panEls.forEach((p, k) => (p.hidden = k !== i));
    const m = MENU[i];
    $('.ficha-lote', ficha).textContent = `Lote ${m.lote}`;
    $('.ficha-cat', ficha).textContent = m.tab;
    $('.ficha-txt', ficha).textContent = m.txt;
    $('.ficha-dl', ficha).innerHTML = m.dl.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('');
    if (anim) { ficha.classList.remove('swap'); void ficha.offsetWidth; ficha.classList.add('swap'); }
    if (focus) tabBtns[i].focus();
  };
  tabs.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) selectTab(tabBtns.indexOf(b)); });
  tabs.addEventListener('keydown', e => {
    const i = tabBtns.indexOf(document.activeElement); if (i < 0) return;
    const n = tabBtns.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); selectTab(to, true); }
  });
  selectTab(0, false, false);

  /* ---------- sítios ---------- */
  const nowSitio = Math.floor((Date.now() / 864e5 + 3) / 7) % SITIOS.length;
  $('.sit-row').innerHTML = SITIOS.map((s, i) => `<li class="sit rv${i === nowSitio ? ' now' : ''}">
    ${i === nowSitio ? '<span class="badge">Na xícara esta semana</span>' : ''}
    <svg viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map(k => `<path d="M0 ${30 + k * 16 + i * 4}c60 ${-18 - i * 4} 110 ${12 + k * 2} 160 -4s100 -${14 + i * 3} 140 2"/>`).join('')}</svg>
    <p class="alt">${s.alt} de altitude</p><h3>${s.nome}</h3><p class="where">${s.onde}, sul de Minas</p>
    <p class="notes">${s.notas.map(n => `<span>${n}</span>`).join('')}</p><p class="who">${s.quem}</p></li>`).join('');

  /* ---------- horários ---------- */
  const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const NOMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const sp = (() => {
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      const g = t => parts.find(x => x.type === t).value;
      return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday')), h: +g('hour') + +g('minute') / 60 };
    } catch { const d = new Date(); return { d: d.getDay(), h: d.getHours() + d.getMinutes() / 60 }; }
  })();
  $('.days').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => `<li${d === sp.d ? ' class="today" aria-current="date"' : ''}><b>${DIAS[d]}</b><small>7h às 20h</small></li>`).join('');
  const nextFornada = Math.ceil(sp.h + .001);
  $('.today-line').innerHTML = sp.h >= 7 && sp.h < 20
    ? `Hoje é ${NOMES[sp.d]} e estamos <b>abertos até as 20h</b>.${nextFornada < 20 ? ` Próxima fornada às ${nextFornada}h.` : ''}`
    : `Agora estamos fechados. <b>Abrimos às 7h</b>, com a primeira fornada.`;

  /* ---------- reserva ---------- */
  const form = $('#reserva'), err = $('.ferr', form), ok = $('.fok', form);
  const dia = form.elements.dia;
  const td = new Date();
  dia.min = `${td.getFullYear()}-${String(td.getMonth() + 1).padStart(2, '0')}-${String(td.getDate()).padStart(2, '0')}`;
  const formParts = () => $$('.fgrid, .ferr, button[type=submit]', form);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = form.elements;
    [f.nome, f.fone, f.dia].forEach(x => x.removeAttribute('aria-invalid'));
    let bad = null, msg = '';
    if (f.nome.value.trim().length < 2) { bad = f.nome; msg = 'Escreva seu nome para a gente anotar.'; }
    else if (f.fone.value.replace(/\D/g, '').length < 10) { bad = f.fone; msg = 'Confira o WhatsApp, com DDD.'; }
    else if (!f.dia.value || f.dia.value < dia.min) { bad = f.dia; msg = 'Escolha um dia de hoje em diante.'; }
    if (bad) { err.textContent = msg; bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    err.textContent = '';
    const quando = new Date(f.dia.value + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    const pess = f.pessoas.value === '1' ? '1 pessoa' : `${f.pessoas.value} pessoas`;
    $('.fok-m', ok).textContent = `Mesa para ${pess} na ${quando}, em nome de ${f.nome.value.trim().split(' ')[0]}. Como a Tulha é uma marca de demonstração, nenhuma mensagem vai chegar.`;
    formParts().forEach(x => (x.hidden = true));
    ok.hidden = false; ok.focus();
  });
  $('.again', form).addEventListener('click', () => {
    form.reset();
    formParts().forEach(x => (x.hidden = false));
    ok.hidden = true; form.elements.nome.focus();
  });

  /* ---------- créditos ---------- */
  $('.credits').textContent = 'Os cookies são ilustrações feitas em código.';

  /* ---------- início ---------- */
  $$('.rv').forEach(el => rvObs.observe(el));
  measure();
  applyMode();
})();
