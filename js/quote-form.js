// Native quote form. Sends to the company inbox through Web3Forms; if that fails,
// offers the same message as a pre-filled email so no enquiry is lost.
import { CONFIG } from './config.js';

export function initQuoteForm() {
  const form = document.getElementById('quote-form');
  if (!form) return {};
  const status = form.querySelector('.form-status');
  const button = form.querySelector('button[type=submit]');

  const fieldError = (input, msg) => {
    const box = input.closest('.field');
    let err = box.querySelector('.err');
    if (!msg) { input.removeAttribute('aria-invalid'); err?.remove(); return; }
    input.setAttribute('aria-invalid', 'true');
    if (!err) { err = document.createElement('p'); err.className = 'err'; err.id = input.id + '-err'; box.appendChild(err); input.setAttribute('aria-describedby', err.id); }
    err.textContent = msg;
  };

  const validate = () => {
    let first = null;
    form.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.name === '_honey') return;
      let msg = '';
      if (el.required && !el.value.trim()) msg = 'Enter your ' + (el.dataset.label || 'answer').toLowerCase() + '.';
      else if (el.type === 'email' && el.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value)) msg = 'Enter an email address like name@company.com.';
      else if (el.name === 'quantity' && el.value && !(Number(el.value) > 0)) msg = 'Enter the tonnage as a number, e.g. 100.';
      fieldError(el, msg);
      if (msg && !first) first = el;
    });
    first?.focus();
    return !first;
  };

  form.querySelectorAll('input, select, textarea').forEach((el) => el.addEventListener('blur', () => { if (el.getAttribute('aria-invalid')) validate(); }));

  const summary = (d) => [
    `Name: ${d.name}`, d.company && `Company: ${d.company}`, `Email: ${d.email}`, d.phone && `Phone / WhatsApp: ${d.phone}`,
    d.country && `Country: ${d.country}`, `Product: ${d.grade}`, d.quantity && `Quantity: ${d.quantity} MT`, d.port && `Destination port: ${d.port}`,
    d.message && `\nMessage:\n${d.message}`
  ].filter(Boolean).join('\n');

  const setStatus = (kind, text, mailto) => {
    status.className = 'form-status ' + kind;
    status.replaceChildren(document.createTextNode(text));
    if (mailto) {
      const a = document.createElement('a');
      a.href = mailto; a.className = 'btn btn-ghost small'; a.textContent = 'Send by email instead';
      status.append(' ', a);
    }
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.elements._honey.value) return; // bot
    if (!validate()) { setStatus('error', 'Some fields need attention. They are marked below each field.'); return; }

    const d = Object.fromEntries(new FormData(form));
    const subject = `Quote request: ${d.grade}${d.quantity ? `, ${d.quantity} MT` : ''}${d.port ? ` to ${d.port}` : ''}`;
    const mailto = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summary(d))}`;

    button.disabled = true;
    button.dataset.label ??= button.textContent;
    button.textContent = 'Sending…';
    setStatus('pending', 'Sending your request…');

    try {
      if (!CONFIG.web3formsKey) throw new Error('no key');
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: CONFIG.web3formsKey, subject, from_name: 'IndoAfric website', replyto: d.email, botcheck: '',
          Name: d.name, Company: d.company || '-', Email: d.email, 'Phone / WhatsApp': d.phone || '-', Country: d.country || '-',
          Product: d.grade, 'Quantity (MT)': d.quantity || '-', 'Destination port': d.port || '-', Message: d.message || '-',
          Page: location.href
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success !== true) throw new Error(json.message || res.status);
      form.reset();
      form.classList.add('sent');
      setStatus('ok', `Request sent. A copy is in the IndoAfric inbox and the team will reply to ${d.email}.`);
    } catch (err) {
      setStatus('error', 'The request could not be sent from this page. Your details are still in the form.', mailto);
    } finally {
      button.disabled = false;
      button.textContent = button.dataset.label;
    }
  });

  return {
    prefill(grade) {
      const sel = form.elements.grade;
      if (grade && [...sel.options].some((o) => o.value === grade)) sel.value = grade;
      setTimeout(() => form.elements.name.focus({ preventScroll: true }), 700);
    }
  };
}

// Dot-matrix map of the Guinea coast drawn from the same land data as the globe; no tiles, no API key.
export async function drawLocationMap(canvas) {
  if (!canvas) return;
  const raw = await fetch(new URL('./land-dots.json', import.meta.url)).then((r) => r.json());
  const { lat: pLat, lon: pLon } = CONFIG.office;
  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio, 2);
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);
    const span = 34; // degrees of longitude across the card
    const sx = w / span, sy = sx;
    const cx = w * 0.42, cy = h * 0.5;
    const X = (lon) => cx + (lon - pLon) * sx, Y = (lat) => cy - (lat - pLat) * sy;
    const r = Math.max(1.6, sx * 0.36);
    for (let i = 0; i < raw.length; i += 2) {
      const lon = raw[i] / 10, lat = raw[i + 1] / 10;
      const x = X(lon), y = Y(lat);
      if (x < -10 || x > w + 10 || y < -10 || y > h + 10) continue;
      const dist = Math.hypot(lon - pLon, lat - pLat);
      ctx.fillStyle = dist < 4 ? 'rgba(255,130,0,.9)' : dist < 9 ? 'rgba(232,211,166,.75)' : 'rgba(232,211,166,.35)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // pin
    const px = X(pLon), py = Y(pLat);
    ctx.strokeStyle = 'rgba(255,130,0,.55)'; ctx.lineWidth = 1.5;
    [14, 26].forEach((rr) => { ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.stroke(); });
    ctx.fillStyle = '#FF8200'; ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.font = '600 13px Instrument, system-ui, sans-serif';
    const tw = ctx.measureText('Conakry').width;
    ctx.fillStyle = 'rgba(6,25,15,.85)'; ctx.beginPath(); ctx.roundRect(px + 12, py - 30, tw + 18, 24, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText('Conakry', px + 21, py - 13);
    ctx.font = '500 11px Instrument, system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.fillText('Atlantic Ocean', Math.max(10, px - 150), py + 60);
  };
  new ResizeObserver(draw).observe(canvas);
}
