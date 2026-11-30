document.documentElement.classList.add('js');

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- smooth scroll (Lenis) ---------- */
let lenis = null;
if (window.Lenis && !reduced) {
  lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  const loop = (t) => { lenis.raf(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const target = id.length > 1 && document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target, { offset: id === '#top' ? 0 : -80 });
  });
}

/* ---------- split headings into words ---------- */
function splitNode(node, counter) {
  [...node.childNodes].forEach((child) => {
    if (child.nodeType === 3) {
      const parts = child.textContent.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      parts.forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const w = document.createElement('span');
        w.className = 'w';
        const inner = document.createElement('span');
        inner.style.setProperty('--i', counter.n++);
        inner.textContent = part;
        w.append(inner);
        frag.append(w);
      });
      child.replaceWith(frag);
    } else if (child.nodeType === 1) {
      if (child.classList.contains('grad') || child.tagName === 'BR') {
        const w = document.createElement('span');
        w.className = 'w';
        const inner = document.createElement('span');
        inner.style.setProperty('--i', counter.n++);
        child.replaceWith(w);
        inner.append(child);
        w.append(inner);
      } else {
        splitNode(child, counter);
      }
    }
  });
}
$$('.split').forEach((el) => splitNode(el, { n: 0 }));

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  });
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
$$('.reveal, .split').forEach((el) => {
  const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
  const idx = sibs.indexOf(el);
  if (idx > 0) el.style.setProperty('--rd', `${Math.min(idx, 6) * 70}ms`);
  io.observe(el);
});

/* ---------- header, progress, active nav, FAB ---------- */
const header = $('#site-header');
const bar = $('.progress span');
const fab = $('.fab');
const navLinks = $$('#site-nav a');
let lastY = 0;
let ticking = false;

function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.setProperty('--p', max > 0 ? y / max : 0);
  header.classList.toggle('is-scrolled', y > 20);
  const menuOpen = $('#menu-toggle').getAttribute('aria-expanded') === 'true';
  header.classList.toggle('is-hidden', !menuOpen && y > 600 && y > lastY + 4);
  if (y < lastY - 4 || y < 600) header.classList.remove('is-hidden');
  fab.classList.toggle('is-visible', y > innerHeight * 0.8);
  lastY = y;


  updateSteps();
  updateParallax();
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

/* ---------- mobile menu ---------- */
const menuBtn = $('#menu-toggle');
const menu = $('#mobile-menu');
function setMenu(open) {
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menu.hidden = !open;
  document.body.style.overflow = open ? 'hidden' : '';
  if (lenis) open ? lenis.stop() : lenis.start();
  header.classList.remove('is-hidden');
}
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') === 'false'));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); }
});

/* ---------- neural network canvas ---------- */
(function neural() {
  const canvas = $('#neural');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, dpr, nodes = [], pulses = [], raf, visible = true;
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(80, (w * h) / 18000));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
      r: Math.random() * 1.6 + 0.6,
    }));
    pulses = [];
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);
    const link = Math.min(150, w / 7);
    for (const n of nodes) {
      if (!reduced) { n.x += n.vx; n.y += n.vy; }
      if (n.x < 0 || n.x > w) n.vx *= -1;
      if (n.y < 0 || n.y > h) n.vy *= -1;
      const dx = n.x - mouse.x, dy = n.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 140 && d > 0) { n.x += (dx / d) * 0.6; n.y += (dy / d) * 0.6; }
    }
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < link) {
          const o = (1 - d / link) * 0.35;
          ctx.strokeStyle = `rgba(123,140,255,${o})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          if (!reduced && Math.random() < 0.0009 && pulses.length < 26) pulses.push({ a, b, t: 0 });
        }
      }
    }
    for (const n of nodes) {
      const near = Math.hypot(n.x - mouse.x, n.y - mouse.y) < 180;
      ctx.fillStyle = near ? 'rgba(79,227,208,.95)' : 'rgba(180,195,255,.55)';
      ctx.beginPath(); ctx.arc(n.x, n.y, near ? n.r + 0.8 : n.r, 0, Math.PI * 2); ctx.fill();
    }
    pulses = pulses.filter((p) => {
      p.t += 0.018;
      const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 8);
      g.addColorStop(0, 'rgba(79,227,208,.95)'); g.addColorStop(1, 'rgba(79,227,208,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      return p.t < 1;
    });
    if (visible && !reduced) raf = requestAnimationFrame(frame);
  }

  resize(); frame();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); if (reduced) frame(); }, 150); });
  const hero = $('.hero');
  if (!hero) return;
  hero.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    cancelAnimationFrame(raf);
    if (visible && !reduced) raf = requestAnimationFrame(frame);
  }).observe(canvas);
})();

/* ---------- cursor glow, magnetic buttons, tilt, spotlight ---------- */
if (finePointer && !reduced) {
  const glow = $('.cursor-glow');
  addEventListener('pointermove', (e) => {
    glow.style.setProperty('--mx', `${e.clientX}px`);
    glow.style.setProperty('--my', `${e.clientY}px`);
  }, { passive: true });

  $$('.magnetic').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.25;
      const y = (e.clientY - r.top - r.height / 2) * 0.35;
      btn.style.transform = `translate(${x}px, ${y}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  });

  $$('.tilt').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateY(${px * 8}deg) rotateX(${-py * 8}deg)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    el.style.transition = 'transform .6s cubic-bezier(.22,1,.36,1)';
  });

  $$('.spot').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

/* ---------- count-up ---------- */
const countIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    const to = parseFloat(el.dataset.to);
    const dec = Number(el.dataset.dec || 0);
    countIO.unobserve(el);
    if (reduced) return;
    const start = performance.now();
    const dur = 1600;
    (function tick(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = (to * eased).toFixed(dec);
      if (t < 1) requestAnimationFrame(tick);
    })(start);
  });
}, { threshold: 0.6 });
$$('.count').forEach((el) => countIO.observe(el));

/* ---------- spine explorer ---------- */
(function explorer() {
  const g = $('#vertebrae');
  const stage = $('#spine-stage');
  if (!g) return;
  const ns = 'http://www.w3.org/2000/svg';
  // 7 cervical, 12 thoracic, 5 lumbar
  const verts = [];
  let y = 226;
  for (let i = 0; i < 24; i++) {
    const region = i < 7 ? 'neck' : i < 19 ? 'mid' : 'low';
    const size = i < 7 ? 0.68 + i * 0.03 : i < 19 ? 0.9 + (i - 7) * 0.015 : 1.12 + (i - 19) * 0.04;
    const hgt = i < 7 ? 10 : i < 19 ? 12 : 16;
    const wdt = 34 * size;
    const curve = Math.sin((i / 23) * Math.PI * 2) * 9;
    const r = document.createElementNS(ns, 'rect');
    r.setAttribute('x', 150 - wdt / 2 + curve);
    r.setAttribute('y', y);
    r.setAttribute('width', wdt);
    r.setAttribute('height', hgt);
    r.setAttribute('rx', 4);
    r.setAttribute('class', 'vert');
    r.dataset.region = region;
    g.append(r);
    verts.push(r);
    y += hgt + 3.4;
  }
  // sacrum
  const s = document.createElementNS(ns, 'path');
  s.setAttribute('d', `M128 ${y + 2}h44l-8 34q-14 10-28 0z`);
  s.setAttribute('class', 'vert');
  s.dataset.region = 'low';
  g.append(s); verts.push(s);

  const info = {
    all: ['All regions', 'Showing every condition'],
    brain: ['Brain', 'Tumour, injury, stroke, hydrocephalus'],
    neck: ['Neck', 'Neck pain, slipped disc, ACDF'],
    mid: ['Middle back', 'Spine injury, spinal tumour, TB'],
    low: ['Low back', 'PLID, back pain, spine fixation'],
  };
  const gy = { brain: '17%', neck: '35%', mid: '52%', low: '70%' };
  const readout = $('#region-readout');
  const cards = $$('#treatment-list .card');
  const spots = $$('.hotspot');

  function select(region) {
    stage.dataset.region = region;
    stage.style.setProperty('--gy', gy[region] || '30%');
    spots.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.region === region)));
    verts.forEach((v) => v.classList.toggle('is-lit', v.dataset.region === region));
    cards.forEach((c) => {
      const match = region !== 'all' && c.dataset.regions.split(' ').includes(region);
      c.classList.toggle('is-match', match);
      c.classList.toggle('is-dim', region !== 'all' && !match);
    });
    $('b', readout).textContent = info[region][0];
    $('span', readout).textContent = info[region][1];
  }
  spots.forEach((b) => b.addEventListener('click', () => {
    select(b.getAttribute('aria-pressed') === 'true' ? 'all' : b.dataset.region);
    if (innerWidth < 1000 && b.getAttribute('aria-pressed') === 'true') {
      const first = $('.card.is-match');
      if (first) first.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }
  }));
})();

/* ---------- disc stages ---------- */
(function disc() {
  const viz = $('#disc-viz');
  const copy = $('#stage-copy');
  const tabs = $$('.stage-tab');
  if (!viz) return;
  const text = [
    'A tough outer ring surrounds a soft centre that cushions the vertebrae.',
    'When the outer ring weakens, the disc can bulge toward the nerves nearby.',
    'If the soft centre pushes out and presses on a nerve root, pain can shoot down the leg.',
  ];
  let auto = null;
  function set(i, user) {
    viz.dataset.stage = i;
    copy.textContent = text[i];
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    if (user && auto) { clearInterval(auto); auto = null; }
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => set(i, true));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const n = (i + d + tabs.length) % tabs.length;
      set(n, true); tabs[n].focus();
    });
  });
  set(0);
  if (!reduced) {
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      let i = 0;
      auto = setInterval(() => { i = (i + 1) % 3; set(i); }, 3200);
    }, { threshold: 0.5 }).observe(viz);
  }
})();

/* ---------- steps progress line + parallax ---------- */
const stepsEl = $('#steps');
const stepsLine = $('.steps-line');
function updateSteps() {
  if (!stepsEl || !stepsLine) return;
  const r = stepsEl.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3)));
  stepsLine.style.setProperty('--sp', p);
}
const parallax = $$('[data-parallax]');
function updateParallax() {
  if (reduced) return;
  parallax.forEach((img) => {
    const r = img.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const off = (r.top + r.height / 2 - innerHeight / 2) * parseFloat(img.dataset.parallax);
    const py = Math.max(-r.height * 0.14, Math.min(0, off - r.height * 0.07));
    img.style.setProperty('--py', `${py}px`);
  });
}

/* ---------- lazy autoplay videos ---------- */
(function videos() {
  const vids = $$('video[data-auto]');
  if (!vids.length) return;
  const vio = new IntersectionObserver((entries) => {
    entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) {
        if (!v.src && v.dataset.src) v.src = v.dataset.src;
        if (!reduced) v.play().catch(() => {});
      } else if (!v.paused) v.pause();
    });
  }, { rootMargin: '200px 0px' });
  vids.forEach((v) => vio.observe(v));
})();

/* ---------- reviews: duplicate track for seamless loop ---------- */
(function reviews() {
  const track = $('.review-track');
  if (!track || reduced) return;
  [...track.children].forEach((c) => {
    const clone = c.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.append(clone);
  });
})();

/* ---------- live chamber status (Asia/Dhaka) ---------- */
(function liveStatus() {
  const el = $('#live-status') || document.createElement('div');
  const text = $('.live-text', el) || document.createElement('span');
  const names = { m: 'Monowara, Siddheswari', a: 'Aurora, Kakrail' };
  // day: 0 Sun ... 6 Sat. Hours in local Dhaka time.
  const sessions = [
    { c: 'a', days: [6, 1], from: 15, to: 18 },
    { c: 'm', days: [6, 0, 1, 2, 3, 4], from: 18, to: 20 },
  ];
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const fmt = (h) => `${h > 12 ? h - 12 : h} pm`;

  function dhakaNow() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dhaka', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day, hour: Number(get('hour')) + Number(get('minute')) / 60 };
  }

  function update() {
    const { day, hour } = dhakaNow();
    $$('.day').forEach((d) => d.classList.toggle('is-today', Number(d.dataset.day) === day));
    $$('.slot').forEach((s) => s.classList.remove('is-live'));
    $$('.chamber-state').forEach((s) => { s.textContent = ''; s.classList.remove('is-open'); });
    el.classList.remove('is-open', 'is-soon');

    const live = sessions.find((s) => s.days.includes(day) && hour >= s.from && hour < s.to);
    if (live) {
      el.classList.add('is-open');
      text.innerHTML = `<b>Chamber open now</b> · ${names[live.c]} until ${fmt(live.to)}`;
      const today = $(`.day[data-day="${day}"] .slot.${live.c}`);
      if (today) today.classList.add('is-live');
      const st = $(`.chamber-state[data-chamber="${live.c}"]`);
      if (st) { st.textContent = 'Open now'; st.classList.add('is-open'); }
      return;
    }
    // find next session
    for (let add = 0; add < 8; add++) {
      const d = (day + add) % 7;
      const next = sessions
        .filter((s) => s.days.includes(d) && (add > 0 || s.from > hour))
        .sort((a, b) => a.from - b.from)[0];
      if (next) {
        const when = add === 0 ? 'today' : add === 1 ? 'tomorrow' : dayNames[d];
        if (add === 0) el.classList.add('is-soon');
        text.innerHTML = `Next chamber <b>${when}, ${fmt(next.from)}</b> · ${names[next.c]}`;
        return;
      }
    }
  }
  update();
  setInterval(update, 60000);
})();

onScroll();
