import { CONFIG } from './config.js';
import { initAssistant } from './assistant.js';
import { initQuoteForm, drawLocationMap } from './quote-form.js';

const doc = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { gsap, ScrollTrigger } = window;
const hasGsap = !!(gsap && ScrollTrigger) && !reduced;
if (hasGsap) { gsap.registerPlugin(ScrollTrigger); doc.classList.add('js-motion'); }

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- Smooth scroll (mouse and trackpad only; touch phones scroll natively) ----------
let lenis = null;
const coarse = matchMedia('(pointer: coarse)').matches;
if (hasGsap && !coarse) {
  const s = document.createElement('script');
  s.src = 'js/vendor/lenis.min.js';
  s.onload = () => {
    lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  };
  document.head.appendChild(s);
}
const scrollToEl = (target) => {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: -70 }); else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
};
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  if (id.length < 2 || !$(id)) return;
  e.preventDefault();
  scrollToEl(id);
  history.replaceState(null, '', id);
}));

// ---------- Header ----------
const header = $('.site-header');
const hero = $('.hero');
const about = $('#about');
const onScroll = () => {
  header.classList.toggle('solid', about.getBoundingClientRect().top < 80);
  header.classList.toggle('scrolled', window.scrollY > 20);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const toggle = $('.menu-toggle'), nav = $('#site-nav');
const setMenu = (open) => {
  nav.classList.toggle('open', open);
  header.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

$('#year').textContent = new Date().getFullYear();

// ---------- WebGL scenes ----------
// 3D starts after the page has painted; low-end or data-saver devices get a lighter scene.
const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
const lite = !!(navigator.connection?.saveData || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || matchMedia('(max-width: 600px)').matches);
let globe = null, nut = null, storyP = 0;
const afterPaint = (fn) => {
  const go = () => setTimeout(() => (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(fn, { timeout: 1500 }), lite ? 1200 : 300);
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
};
if (webgl) {
  doc.classList.add('webgl');
  afterPaint(() => import('./dist/globe.js').then(async ({ createGlobe }) => {
    globe = await createGlobe($('#globe'), { labels: $('#globe-labels'), reduced, lite });
    globe.setStory(storyP);
    doc.classList.add('globe-ready');
  }).catch(() => doc.classList.remove('webgl')));

  const nutCanvas = $('#nut');
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const { createNutScene } = await import('./dist/nut.js');
    nut = createNutScene(nutCanvas, { reduced, lite });
  }, { rootMargin: '500px' });
  io.observe(nutCanvas);
}

// ---------- Grade switcher ----------
const GRADE_DATA = {
  Kankan: { region: 'Upper Guinea', kor: [42, 45], count: 200, moisture: 9, note: 'Steady out-turn for high-volume lines.' },
  'Boké': { region: 'Lower Guinea', kor: [46, 50], count: 200, moisture: 9, note: 'Our higher out-turn origin.' }
};
const gradePanel = $('#grade-panel');
const tabs = $$('[role=tab]', $('.grade-tabs'));
const countTo = (el, to, from) => {
  if (!hasGsap) { el.textContent = to; return; }
  const o = { v: from ?? Number(el.textContent) ?? 0 };
  gsap.to(o, { v: to, duration: 0.9, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } });
};
const showGrade = (name, animate = true) => {
  const g = GRADE_DATA[name];
  tabs.forEach((t) => { const on = t.dataset.grade === name; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
  gradePanel.setAttribute('aria-labelledby', 'tab-' + (name === 'Kankan' ? 'kankan' : 'boke'));
  $('[data-g=name]', gradePanel).textContent = name;
  $('[data-g=region]', gradePanel).textContent = g.region;
  $('[data-g=note]', gradePanel).textContent = g.note;
  countTo($('[data-g=kor0]', gradePanel), g.kor[0]);
  countTo($('[data-g=kor1]', gradePanel), g.kor[1]);
  const scale = (v) => ((v - 38) / (54 - 38)) * 100;
  const bar = $('.kor-range i', gradePanel);
  bar.style.left = scale(g.kor[0]) + '%';
  bar.style.width = scale(g.kor[1]) - scale(g.kor[0]) + '%';
  if (animate) nut?.bump();
  gradePanel.querySelector('.grade-name').animate?.([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: reduced ? 0 : 500, easing: 'cubic-bezier(.2,.8,.2,1)' });
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => showGrade(t.dataset.grade));
  t.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    n.focus(); showGrade(n.dataset.grade);
  });
});
showGrade('Boké', false);

// ---------- Form, map, assistant ----------
const quote = initQuoteForm();
drawLocationMap($('#loc-map'));
initAssistant({
  onQuote(grade) {
    scrollToEl('#contact');
    quote.prefill?.(grade);
  }
});
$$('[data-quote]').forEach((b) => b.addEventListener('click', () => quote.prefill?.(b.dataset.quote)));
$('#maps-link').href = `https://www.google.com/maps/search/?api=1&query=${CONFIG.office.lat},${CONFIG.office.lon}`;

// ---------- Tilt cards ----------
if (!reduced && matchMedia('(hover: hover)').matches) {
  $$('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
      card.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
      card.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%');
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });
  $$('.btn-magnetic').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
}

// ---------- Scroll choreography ----------
if (hasGsap) {
  // Hero headline: lines rise out of a mask
  const lines = $$('.hero h1 .line > span');
  gsap.timeline({ delay: 0.15 })
    .from(lines, { yPercent: 115, duration: 1.1, ease: 'power4.out', stagger: 0.09 })
    .from('.hero .lede, .hero .actions, .hero .hint', { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 }, '-=0.6')
    .from('.marquee', { opacity: 0, duration: 0.8 }, '-=0.4');

  // Story: the hero holds while the globe zooms into Guinea and names the two origins
  gsap.timeline({
    scrollTrigger: {
      trigger: hero, start: 'top top', end: () => '+=' + Math.round(innerHeight * 1.1), pin: true, scrub: 0.6, anticipatePin: 1,
      onUpdate: (st) => { storyP = Math.min(1, st.progress * 1.35); globe?.setStory(storyP); }
    }
  })
    .to('.hero-copy', { opacity: 0, y: -40, ease: 'power1.in', duration: 0.35 }, 0)
    .to('.marquee', { opacity: 0, duration: 0.25 }, 0)
    .fromTo('.story-cap', { opacity: 0, y: 30 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.3 }, 0.55)
    .to({}, { duration: 0.15 });

  // Statement: words light up as you read
  $$('.statement').forEach((p) => {
    const words = p.textContent.trim().split(/\s+/);
    p.innerHTML = words.map((w) => `<span class="w">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')} </span>`).join('');
    p.setAttribute('aria-label', words.join(' '));
    gsap.fromTo($$('.w', p), { opacity: 0.56 }, { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  });

  // Image reveals and parallax
  $$('[data-reveal]').forEach((el) => {
    gsap.fromTo(el, { clipPath: 'inset(18% 12% 18% 12% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 6px)', ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 40%', scrub: true } });
    const img = el.querySelector('img');
    if (img) gsap.fromTo(img, { scale: 1.25 }, { scale: 1.02, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // Process: the six steps slide sideways as the page scrolls, settling on each step
  const track = $('.journey-track');
  const ship = $('.journey-ship');
  const stepsEls = $$('.journey-steps li');
  const amount = () => track.scrollWidth - window.innerWidth + parseFloat(getComputedStyle(track).paddingLeft);
  const tween = gsap.to(track, {
    x: () => -amount(), ease: 'none',
    scrollTrigger: {
      trigger: '.journey', start: 'top top', end: () => '+=' + amount() * 1.15, pin: true, scrub: 0.8,
      invalidateOnRefresh: true, anticipatePin: 1,
      snap: { snapTo: 1 / 5, duration: { min: 0.25, max: 0.7 }, delay: 0.08, ease: 'power2.inOut' },
      onUpdate: (st) => {
        $('.journey-progress i').style.transform = `scaleX(${st.progress})`;
        ship.style.left = (st.progress * 100).toFixed(2) + '%';
        const idx = Math.round(st.progress * 5);
        stepsEls.forEach((li, i) => li.classList.toggle('on', i <= idx));
      }
    }
  });
  $$('.stop img').forEach((img) => gsap.fromTo(img, { xPercent: -8 }, { xPercent: 8, ease: 'none', scrollTrigger: { trigger: img.closest('.stop'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } }));

  // Section headings
  $$('.section-head h2, .grades h2').forEach((h) => gsap.from(h, { y: 40, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 88%' } }));
  $$('.people li, .supply').forEach((el, i) => gsap.from(el, { y: 60, opacity: 0, duration: 1, delay: (i % 3) * 0.08, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));

  addEventListener('load', () => ScrollTrigger.refresh());
}

// ---------- Language picker (drives Google Translate) ----------
const LANGS = [...$('#lang-select').options].map((o) => o.value);
const langSelect = $('#lang-select');
const readLang = () => (document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]+\/([^;]+)/) || [])[1] || 'en';
const writeCookie = (v) => {
  const host = location.hostname;
  const exp = v ? '' : ';expires=Thu, 01 Jan 1970 00:00:00 GMT';
  const val = v ? `/en/${v}` : '';
  document.cookie = `googtrans=${val};path=/${exp}`;
  if (host.includes('.')) document.cookie = `googtrans=${val};path=/;domain=.${host.replace(/^www\./, '')}${exp}`;
};
langSelect.value = LANGS.includes(readLang()) ? readLang() : 'en';
doc.lang = langSelect.value === 'zh-CN' ? 'zh' : langSelect.value;
langSelect.addEventListener('change', () => {
  const v = langSelect.value;
  if (v === 'en') { writeCookie(''); location.reload(); return; }
  writeCookie(v);
  const combo = $('.goog-te-combo');
  if (combo) { combo.value = v; combo.dispatchEvent(new Event('change')); }
  else location.reload();
});

window.googleTranslateElementInit = () => {
  new window.google.translate.TranslateElement({
    pageLanguage: 'en',
    includedLanguages: LANGS.filter((l) => l !== 'en').join(','),
    autoDisplay: false
  }, 'google_translate_element');
};
// Load immediately if a language is already chosen, otherwise when the browser is idle.
const loadTranslate = () => {
  const s = document.createElement('script');
  s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  s.async = true;
  document.head.appendChild(s);
};
if (langSelect.value !== 'en') loadTranslate();
else (window.requestIdleCallback || ((fn) => setTimeout(fn, 1800)))(loadTranslate);
