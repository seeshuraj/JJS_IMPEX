// Language picker shared by every page. French goes to the real French page (indexable);
// other languages are machine-translated in place by Google Translate.
export function initLanguagePicker(select) {
  if (!select) return;
  const doc = document.documentElement;
  const pageLang = doc.lang.startsWith('fr') ? 'fr' : 'en';
  const langs = [...select.options].map((o) => o.value);
  const readLang = () => (document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]+\/([^;]+)/) || [])[1] || null;
  const writeCookie = (v) => {
    const host = location.hostname;
    const exp = v ? '' : ';expires=Thu, 01 Jan 1970 00:00:00 GMT';
    const val = v ? `/${pageLang}/${v}` : '';
    document.cookie = `googtrans=${val};path=/${exp}`;
    if (host.includes('.')) document.cookie = `googtrans=${val};path=/;domain=.${host.replace(/^www\./, '')}${exp}`;
  };
  const machine = readLang();
  select.value = machine && langs.includes(machine) ? machine : pageLang;

  select.addEventListener('change', () => {
    const v = select.value;
    if (v === 'fr' && pageLang !== 'fr') { writeCookie(''); location.href = '/fr/'; return; }
    if (v === 'en' && pageLang === 'fr') { writeCookie(''); location.href = '/'; return; }
    if (v === pageLang) { writeCookie(''); location.reload(); return; }
    writeCookie(v);
    const combo = document.querySelector('.goog-te-combo');
    if (combo) { combo.value = v; combo.dispatchEvent(new Event('change')); } else location.reload();
  });

  window.googleTranslateElementInit = () => {
    new window.google.translate.TranslateElement({
      pageLanguage: pageLang,
      includedLanguages: langs.filter((l) => l !== pageLang).join(','),
      autoDisplay: false
    }, 'google_translate_element');
  };
  const load = () => {
    const s = document.createElement('script');
    s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    s.async = true;
    document.head.appendChild(s);
  };
  if (machine && machine !== pageLang) load();
  else (window.requestIdleCallback || ((fn) => setTimeout(fn, 1800)))(load);
}
