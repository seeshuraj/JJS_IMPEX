// Script for the content pages (products, FAQ, French): menu, language picker, assistant. No 3D or heavy animation.
import { initAssistant } from './assistant.js';
import { initLanguagePicker } from './lang.js';

const $ = (s) => document.querySelector(s);
const header = $('.site-header');
addEventListener('scroll', () => header.classList.toggle('scrolled', scrollY > 10), { passive: true });

const toggle = $('.menu-toggle'), nav = $('#site-nav');
const setMenu = (open) => {
  nav.classList.toggle('open', open);
  header.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
};
toggle?.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

const year = $('#year');
if (year) year.textContent = new Date().getFullYear();

initLanguagePicker($('#lang-select'));
initAssistant({
  onQuote(grade) {
    if (document.documentElement.lang.startsWith('fr')) { location.href = '/fr/#contact'; return; }
    location.href = '/' + (grade ? `?grade=${encodeURIComponent(grade)}` : '') + '#contact';
  }
});
