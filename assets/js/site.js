// Retoria website — small, dependency-free interactions.

// ---- Edit these in one place ------------------------------------------------
const CONFIG = {
  email: 'hello@retoria.app', // placeholder contact address
  appStore: '', // e.g. 'https://apps.apple.com/app/id…' — empty shows the badge as "Coming soon"
  googlePlay: 'https://play.google.com/store/apps/details?id=app.retoria.com',
};
// -----------------------------------------------------------------------------

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Contact email + store links + year
function fillEmails(scope = document) {
  $$('[data-email]', scope).forEach((el) => {
    el.textContent = el.dataset.email === 'text' ? CONFIG.email : el.textContent || CONFIG.email;
    if (el.tagName === 'A') el.href = `mailto:${CONFIG.email}`;
  });
}
fillEmails();
const tr = document.documentElement.lang === 'tr';
$$('[data-store]').forEach((el) => {
  const url = CONFIG[el.dataset.store];
  const small = $('small', el);
  if (url) {
    if (el.dataset.store === 'appStore') small.textContent = tr ? 'İndir:' : 'Download on the';
    el.href = url;
    el.target = '_blank';
    el.rel = 'noopener';
  } else {
    // not out yet: says "Coming soon" and goes nowhere
    small.textContent = tr ? 'Yakında' : 'Coming soon';
    el.classList.add('soon');
    el.removeAttribute('href');
    el.setAttribute('aria-disabled', 'true');
  }
});
$$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

// Theme toggle (light is the default; the choice is remembered on this device)
const root = document.documentElement;
const metaTheme = $('meta[name="theme-color"]');
const syncTheme = () => {
  const dark = root.dataset.theme === 'dark';
  metaTheme?.setAttribute('content', dark ? '#0E1014' : '#F8F7F4');
  $$('[data-theme-toggle]').forEach((b) => b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'));
};
syncTheme();
$$('[data-theme-toggle]').forEach((b) =>
  b.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    if (!reduced) {
      root.classList.add('theming');
      setTimeout(() => root.classList.remove('theming'), 450);
    }
    root.dataset.theme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem('retoria-theme', dark ? 'dark' : 'light');
    } catch (e) {}
    syncTheme();
  })
);

// Nav background once scrolled
const nav = $('.nav');
const onScroll = () => nav?.classList.toggle('scrolled', window.scrollY > 12);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Split headlines into words for the rise-in effect
$$('.split').forEach((el) => {
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) return frag.append(part);
          const w = document.createElement('span');
          w.className = 'w';
          const inner = document.createElement('span');
          inner.style.setProperty('--i', i++);
          inner.textContent = part;
          w.append(inner);
          frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
  };
  walk(el);
});

// Reveal on scroll
const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }),
  { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
);
$$('.reveal, .split, [data-in]').forEach((el) => {
  // anything already on screen at load plays straight away
  if (reduced || el.getBoundingClientRect().top < window.innerHeight * 0.95) {
    requestAnimationFrame(() => el.classList.add('in'));
  } else io.observe(el);
});

// Tracks which demo elements are on screen so their loops only run when visible
const visible = new WeakMap();
const vio = new IntersectionObserver((entries) => entries.forEach((e) => visible.set(e.target, e.isIntersecting)), { threshold: 0.1 });

/** Runs step(n) every `ms` (or ms[n]) while `el` is on screen. */
function loop(el, ms, step) {
  if (!el) return;
  vio.observe(el);
  let n = 0;
  step(0);
  if (reduced) return;
  const tick = () => {
    const d = Array.isArray(ms) ? ms[n % ms.length] : ms;
    setTimeout(() => {
      if (visible.get(el) !== false && !document.hidden) step(++n);
      tick();
    }, d);
  };
  tick();
}

// ---- Hero phone: app screen recording ---------------------------------------
// Plays only while on screen; with reduced motion it stays on the first frame.
const demo = $('.screen-video');
if (demo) {
  if (reduced) {
    demo.removeAttribute('autoplay');
    demo.pause();
  } else {
    new IntersectionObserver(
      ([e]) => (e.isIntersecting ? demo.play().catch(() => {}) : demo.pause()),
      { threshold: 0.2 }
    ).observe(demo);
  }
}

// Gentle phone drift with scroll
const heroPhone = $('.stage .phone');
if (heroPhone && !reduced) {
  window.addEventListener(
    'scroll',
    () => {
      const y = Math.min(window.scrollY, 700);
      heroPhone.style.transform = `translateY(${y * -0.06}px)`;
    },
    { passive: true }
  );
}

// ---- Topic & level picker ---------------------------------------------------
const PICKS = [
  { topic: 0, level: 0, word: 'House', pos: 'noun', bg: 'linear-gradient(135deg,#64748B,#334155)' },
  { topic: 1, level: 1, word: 'Itinerary', pos: 'noun', bg: 'linear-gradient(135deg,#38BDF8,#4F46E5)' },
  { topic: 2, level: 2, word: 'Elated', pos: 'adjective', bg: 'linear-gradient(135deg,#F472B6,#E11D48)' },
  { topic: 3, level: 3, word: 'Chiaroscuro', pos: 'noun', bg: 'linear-gradient(135deg,#FBBF24,#EA580C)' },
];
const picker = $('#picker');
if (picker) {
  const chips = $$('.chips .chip', picker);
  const lv = $$('.levels span:not(.knob)', picker);
  const knob = $('.levels .knob', picker);
  const card = $('.pick-card', picker);
  const word = $('b', card);
  const pos = $('small', card);
  const place = (i) => {
    const s = lv[i];
    knob.style.width = `${s.offsetWidth}px`;
    knob.style.transform = `translateX(${s.offsetLeft}px)`;
  };
  loop(picker, 2400, (n) => {
    const p = PICKS[n % PICKS.length];
    chips.forEach((c, i) => c.classList.toggle('on', i === p.topic));
    lv.forEach((c, i) => c.classList.toggle('on', i === p.level));
    place(p.level);
    card.style.background = p.bg;
    card.classList.add('swap');
    setTimeout(() => {
      word.textContent = p.word;
      pos.textContent = `${['Everyday', 'Travel', 'Emotions', 'Art'][p.topic]} · ${p.pos}`;
      card.classList.remove('swap');
    }, 220);
  });
  const replace = () => place(Math.max(0, lv.findIndex((s) => s.classList.contains('on'))));
  window.addEventListener('resize', replace);
  document.fonts?.ready.then(replace);
  window.addEventListener('load', replace);
}

// ---- Word guess tiles ---------------------------------------------------------
const tiles = $('#tiles');
if (tiles) {
  const GUESSES = [
    { w: 'GRACE', s: ['', 'near', '', '', 'hit'] },
    { w: 'BRAVE', s: ['', 'hit', 'hit', '', 'hit'] },
    { w: 'TRUCE', s: ['near', 'hit', 'hit', '', 'hit'] },
    { w: 'CRUDE', s: ['hit', 'hit', 'hit', 'hit', 'hit'] },
  ];
  const cells = $$('span', tiles);
  loop(tiles, [1500, 1500, 1500, 2600], (n) => {
    const g = GUESSES[n % GUESSES.length];
    cells.forEach((c, i) => {
      c.className = '';
      setTimeout(() => {
        c.textContent = g.w[i];
        c.className = g.s[i];
      }, i * 90);
    });
  });
}

// ---- Reader: tap a highlighted word ---------------------------------------
const reader = $('#reader');
if (reader) {
  const WORDS = {
    scarcity: { pos: 'Noun', def: 'A lack; too few of something.' },
    obliged: { pos: 'Verb', def: 'Made to do something; felt it was a duty.' },
  };
  const marks = $$('mark', reader);
  const pop = $('.pop', reader);
  const show = (m) => {
    marks.forEach((x) => x.classList.toggle('on', x === m));
    if (!m) return pop.classList.remove('on');
    const w = WORDS[m.dataset.w];
    $('small', pop).textContent = w.pos;
    $('b', pop).textContent = m.dataset.w;
    $('span', pop).textContent = w.def;
    pop.classList.add('on');
  };
  marks.forEach((m) => m.addEventListener('click', () => show(m)));
  loop(reader, [1600, 2600, 900, 2600, 900], (n) => {
    const p = n % 5;
    show(p === 1 ? marks[1] : p === 3 ? marks[0] : null);
  });
}

// ---- Showcase: steps drive which phone screen is shown --------------------
const showcase = $('#showcase');
if (showcase) {
  const steps = $$('.step', showcase);
  const screens = $$('.scr', showcase);
  let cur = 0;
  let timer;
  const go = (i) => {
    cur = i;
    steps.forEach((s, j) => {
      s.classList.toggle('on', j === i);
      s.setAttribute('aria-selected', j === i);
      // restart progress bar
      const bar = $('.bar i', s);
      if (bar) {
        bar.style.animation = 'none';
        void bar.offsetWidth;
        bar.style.animation = '';
      }
    });
    screens.forEach((s, j) => s.classList.toggle('on', j === i));
    clearTimeout(timer);
    if (!reduced) timer = setTimeout(() => (visible.get(showcase) !== false ? go((cur + 1) % steps.length) : go(cur)), 5500);
  };
  vio.observe(showcase);
  steps.forEach((s, i) => s.addEventListener('click', () => go(i)));
  go(0);
}

// ---- Count-up numbers ------------------------------------------------------
const cio = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      const el = e.target;
      const to = Number(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      if (reduced) return (el.textContent = to + suffix);
      const t0 = performance.now();
      const dur = 1400;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - k, 4);
        el.textContent = Math.round(to * eased) + suffix;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }),
  { threshold: 0.6 }
);
$$('[data-count]').forEach((el) => cio.observe(el));

// ---- Legal pages: highlight the section in view ----------------------------
// Table of contents: highlights the section being read. Called again by legal.js when the
// policy text arrives from the server.
let tio;
function setupToc() {
  tio?.disconnect();
  const tocLinks = $$('.toc a');
  if (!tocLinks.length) return;
  const map = new Map(tocLinks.map((a) => [a.getAttribute('href').slice(1), a]));
  tio = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        tocLinks.forEach((a) => a.classList.remove('on'));
        map.get(e.target.id)?.classList.add('on');
      }),
    { rootMargin: '-30% 0px -60% 0px' }
  );
  map.forEach((_, id) => {
    const s = document.getElementById(id);
    if (s) tio.observe(s);
  });
}
setupToc();
