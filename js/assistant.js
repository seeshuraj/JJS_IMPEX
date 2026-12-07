// "Ask IndoAfric": an on-page product assistant. Answers come only from the facts below,
// so it never invents prices, terms or availability; anything else is handed to the sales team.
import { CONFIG } from './config.js';

const GRADES = {
  kankan: { name: 'Kankan', region: 'Upper Guinea', kor: '42–45 lbs', count: '~200 per kg', moisture: 'below 9%' },
  boke: { name: 'Boké', region: 'Lower Guinea', kor: '46–50 lbs', count: '~200 per kg', moisture: 'below 9%' }
};

const spec = (g) => ({ type: 'spec', grade: g });
const quote = (grade) => ({ type: 'action', label: 'Request a quote', act: 'quote', grade });
const human = { type: 'action', label: 'Talk to the sales team', act: 'human' };

// Each intent: keywords (stems are fine), an answer, and optional follow-up chips.
const INTENTS = [
  { id: 'hello', k: ['hi', 'hello', 'hey', 'bonjour', 'salut', 'namaste', 'vanakkam', 'good morning', 'good evening'],
    a: () => ['Hello! I can answer questions about our Raw Cashew Nut grades, quality checks, packing and shipping from Conakry. What would you like to know?'],
    chips: ['Which grades do you sell?', 'What is KOR?', 'How do you ship?'] },
  { id: 'grades', k: ['grade', 'grades', 'type', 'types', 'variety', 'product', 'products', 'sell', 'offer', 'rcn', 'raw cashew', 'available'],
    a: () => ['We export Raw Cashew Nut in shell from two Guinean origins:', spec('kankan'), spec('boke'), 'Boké has the higher out-turn of the two.'],
    chips: ['What is KOR?', 'Can I get a sample?', 'Request a quote'] },
  { id: 'kankan', k: ['kankan', 'upper guinea'],
    a: () => ['Kankan grade comes from Upper Guinea.', spec('kankan'), quote('Kankan')], chips: ['Compare with Boké', 'What is KOR?'] },
  { id: 'boke', k: ['boke', 'boké', 'lower guinea'],
    a: () => ['Boké grade comes from Lower Guinea and is our higher out-turn origin.', spec('boke'), quote('Boké')], chips: ['Compare with Kankan', 'What is nut count?'] },
  { id: 'compare', k: ['compare', 'difference', 'better', 'vs', 'versus', 'which one', 'best'],
    a: () => ['Both are Raw Cashew Nut in shell from Guinea, dried below 9% moisture with a nut count around 200 per kg. The difference is out-turn:', spec('kankan'), spec('boke'), 'A higher KOR means more kernel per bag, so Boké suits buyers who price on yield. The right choice depends on your processing line and budget, and the team can advise.'],
    chips: ['What is KOR?', 'Request a quote'] },
  { id: 'kor', k: ['kor', 'out-turn', 'outturn', 'out turn', 'yield', 'kernel'],
    a: () => ['KOR (kernel out-turn ratio) is the weight of good kernels, in lbs, you get from one 80 kg bag of raw nuts. It is the main price driver in the RCN trade.', 'Our Kankan grade runs 42–45 lbs and Boké 46–50 lbs. Each contract is backed by the inspection report for that lot.'],
    chips: ['What is nut count?', 'Can I get a sample?'] },
  { id: 'count', k: ['nut count', 'count', 'size', 'per kg', 'nuts per'],
    a: () => ['Nut count is the number of raw nuts per kilogram; a lower count means larger nuts. Both our grades run at about 200 nuts per kg.'], chips: ['What is KOR?', 'Moisture level?'] },
  { id: 'moisture', k: ['moisture', 'humidity', 'dry', 'drying', 'wet'],
    a: () => ['All lots are sun-dried on open yards to below 9% moisture before bagging, then checked again at the pre-shipment inspection. We also supply kraft paper liners and container desiccants to keep the cargo dry at sea.'],
    chips: ['Tell me about the liners', 'How do you ship?'] },
  { id: 'quality', k: ['quality', 'inspection', 'inspect', 'qc', 'check', 'test', 'cutting', 'report', 'defect', 'certificate'],
    a: () => ['Every lot goes through two checks: an initial inspection for defects, foreign matter and moisture after drying, and a final pre-shipment inspection of the stacked lot. You can ask for a sample and a cutting-test report for the current crop before you contract.'],
    chips: ['Can I get a sample?', 'How do you ship?'] },
  { id: 'sample', k: ['sample', 'samples', 'trial', 'cutting test'],
    a: () => ['Yes, ask for a sample and a cutting-test report for the current crop through the quote form. Mention your grade and destination so the team can arrange it.', quote()], chips: [] },
  { id: 'process', k: ['process', 'workflow', 'steps', 'source', 'sourcing', 'farm', 'farmers', 'procure'],
    a: () => ['Our six steps: 1. sourcing directly from farms in Guinea, 2. sun-drying below 9% moisture, 3. quality check, 4. packing in jute bags, 5. final pre-shipment QC, 6. shipping from the Port of Conakry.'],
    chips: ['How do you ship?', 'What packing do you use?'] },
  { id: 'packing', k: ['pack', 'packing', 'packaging', 'bag', 'bags', 'jute', 'sack'],
    a: () => ['Raw nuts are packed and stitched in jute bags. KOR is quoted per 80 kg bag, which is the trade standard.'], chips: ['How do you ship?', 'Container supplies'] },
  { id: 'supplies', k: ['kraft', 'liner', 'paper', 'drybag', 'dry bag', 'desiccant', 'container supplies', 'supplies'],
    a: () => ['Besides RCN we supply two container protection products:', 'Kraft paper liner: heavy lining for container walls and floors that prevents condensation damage and contamination.', 'Container desiccant (drybag): moisture-absorbing bags hung inside the container to keep cargo dry in transit.', quote('Container supplies')],
    chips: [] },
  { id: 'shipping', k: ['ship', 'shipping', 'port', 'export', 'freight', 'container', 'logistics', 'deliver', 'delivery', 'conakry', 'incoterm', 'fob', 'cif', 'cnf'],
    a: () => ['We load by the ton and ship from the Port of Conakry, Guinea, to buyers in India, Vietnam, China, Sri Lanka, Malaysia and Dubai. Containers are lined and protected against moisture before loading.', 'For freight terms and timing to your port, send your destination in the quote form.', quote()],
    chips: ['What packing do you use?', 'Request a quote'] },
  { id: 'markets', k: ['market', 'markets', 'countries', 'country', 'india', 'vietnam', 'china', 'sri lanka', 'malaysia', 'dubai', 'uae', 'where do you ship', 'export to', 'buyers', 'customers'],
    a: () => ['We supply buyers in India, Vietnam, China, Sri Lanka, Malaysia and Dubai, shipping from the Port of Conakry. If your port is elsewhere, send it in the quote form and the team will confirm.', quote()],
    chips: ['How do you ship?', 'Which grades do you sell?'] },
  { id: 'price', k: ['price', 'prices', 'cost', 'rate', 'rates', 'quote', 'quotation', 'how much', 'usd', 'dollar', 'inr', 'per ton', 'per mt', 'prix'],
    a: () => ['RCN prices move with the crop and the market, so we quote per enquiry rather than publishing a price list. Send the grade, tonnage and destination port and the team will come back with a quotation.', quote()], chips: [] },
  { id: 'moq', k: ['minimum', 'moq', 'quantity', 'tonnage', 'tons', 'tonnes', 'mt', 'volume', 'how many'],
    a: () => ['We ship by the ton. Tell us the tonnage you need in the quote form and the team will confirm what can be loaded for the current crop.', quote()], chips: [] },
  { id: 'payment', k: ['payment', 'pay', 'lc', 'letter of credit', 'advance', 'terms', 'contract'],
    a: () => ['Payment and contract terms are agreed with each buyer. The sales team can take you through them.', human], chips: [] },
  { id: 'season', k: ['season', 'crop', 'harvest', 'stock', 'availability', 'when'],
    a: () => ['Availability depends on the crop season in Guinea. Ask the team for current-crop stock and loading dates.', quote()], chips: [] },
  { id: 'about', k: ['who are you', 'about', 'company', 'indoafric', 'based', 'where are you', 'location', 'office', 'address', 'headquarters'],
    a: () => ['IndoAfric is a cashew trading house working between Guinea and India. Our team in Conakry sources from farmers, controls drying and quality on the ground, and ships from the Port of Conakry.'],
    chips: ['Who is on the team?', 'Contact details'] },
  { id: 'team', k: ['team', 'who', 'people', 'staff', 'yuvaraaj', 'jagan', 'jose'],
    a: () => ['You will work with Yuvaraaj and Jose (Executive Operations) and Jagan (Warehouse Operations), on the ground in Guinea.'], chips: ['Contact details'] },
  { id: 'contact', k: ['contact', 'email', 'mail', 'phone', 'call', 'number', 'whatsapp', 'reach', 'talk', 'human', 'person', 'agent', 'sales'],
    a: () => [`Email: ${CONFIG.email}`, ...CONFIG.phones.map((p) => `${p.label}: ${p.display}`), human], chips: [] },
  { id: 'kernel', k: ['w180', 'w240', 'w320', 'w450', 'kernels', 'processed', 'roasted', 'cashew kernel', 'split'],
    a: () => ['We trade Raw Cashew Nut in shell for processing units, not processed kernels. If you process RCN, our Kankan and Boké grades are the ones to look at.'],
    chips: ['Which grades do you sell?'] },
  { id: 'thanks', k: ['thanks', 'thank you', 'merci', 'great', 'ok', 'okay', 'cool'],
    a: () => ['You are welcome. Anything else about grades, quality or shipping?'], chips: ['Request a quote'] }
];

const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

function match(text) {
  const q = normalize(text);
  const words = q.split(' ');
  let best = null, bestScore = 0;
  for (const it of INTENTS) {
    let score = 0;
    for (const kw of it.k) {
      const k = normalize(kw);
      if (k.includes(' ')) { if (q.includes(k)) score += 3; continue; }
      if (words.includes(k)) score += 2;
      else if (k.length >= 5 && words.some((w) => w.length >= 4 && (w.startsWith(k.slice(0, 5)) || lev(w, k) <= 1))) score += 1.5;
    }
    if (['price', 'moq', 'payment', 'sample', 'shipping', 'markets', 'compare', 'kor', 'count', 'moisture'].includes(it.id)) score *= 1.25;
    if (it.id === 'hello' && words.length > 3) score *= 0.3;
    if (it.id === 'thanks' && words.length > 3) score *= 0.3;
    if (score > bestScore) { bestScore = score; best = it; }
  }
  return bestScore >= 1.5 ? best : null;
}

export function initAssistant({ onQuote }) {
  const root = document.getElementById('assistant');
  if (!root) return;
  const toggle = root.querySelector('.as-toggle');
  const panel = root.querySelector('.as-panel');
  const log = root.querySelector('.as-log');
  const chipsEl = root.querySelector('.as-chips');
  const form = root.querySelector('.as-form');
  const input = form.querySelector('input');
  let started = false;

  const setOpen = (open) => {
    root.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    if (open) {
      if (!started) { started = true; reply(INTENTS[0]); }
      setTimeout(() => input.focus(), 60);
    }
  };
  toggle.addEventListener('click', () => setOpen(!root.classList.contains('open')));
  root.querySelector('.as-close').addEventListener('click', () => { setOpen(false); toggle.focus(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('open')) setOpen(false); });

  const scroll = () => { log.scrollTop = log.scrollHeight; };

  function bubble(who, nodeOrText) {
    const b = document.createElement('div');
    b.className = 'as-msg ' + who;
    if (typeof nodeOrText === 'string') b.textContent = nodeOrText; else b.appendChild(nodeOrText);
    log.appendChild(b);
    scroll();
    return b;
  }

  function render(part) {
    if (typeof part === 'string') return bubble('bot', part);
    if (part.type === 'spec') {
      const g = GRADES[part.grade];
      const card = document.createElement('div');
      card.className = 'as-spec';
      const h = document.createElement('strong'); h.textContent = `${g.name} · ${g.region}`;
      card.appendChild(h);
      [['Out-turn (KOR)', g.kor], ['Nut count', g.count], ['Moisture', g.moisture]].forEach(([k, v]) => {
        const row = document.createElement('div');
        const a = document.createElement('span'); a.textContent = k;
        const b = document.createElement('b'); b.textContent = v;
        row.append(a, b); card.appendChild(row);
      });
      return bubble('bot card', card);
    }
    if (part.type === 'action') {
      const wrap = document.createElement('div');
      wrap.className = 'as-actions';
      if (part.act === 'quote') {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'as-btn'; btn.textContent = part.label;
        btn.addEventListener('click', () => { setOpen(false); onQuote?.(part.grade); });
        wrap.appendChild(btn);
      } else {
        const mail = document.createElement('a');
        mail.className = 'as-btn'; mail.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Enquiry from indoafric.com')}`; mail.textContent = 'Email sales';
        const wa = document.createElement('a');
        wa.className = 'as-btn ghost'; wa.target = '_blank'; wa.rel = 'noopener';
        wa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent('Hello IndoAfric, I have a question about your raw cashew nuts.')}`; wa.textContent = 'WhatsApp';
        wrap.append(mail, wa);
      }
      return bubble('bot bare', wrap);
    }
  }

  function setChips(list) {
    chipsEl.replaceChildren();
    list.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = c;
      b.addEventListener('click', () => ask(c));
      chipsEl.appendChild(b);
    });
  }

  function reply(intent) {
    const typing = bubble('bot typing', document.createElement('i'));
    typing.firstChild.append(document.createElement('span'), document.createElement('span'), document.createElement('span'));
    const parts = intent ? intent.a() : [
      'I can only answer from our product details, and I don’t have that one. The sales team can help directly:', human
    ];
    setTimeout(() => {
      typing.remove();
      parts.forEach(render);
      setChips(intent ? (intent.chips?.length ? intent.chips : ['Which grades do you sell?', 'How do you ship?']) : ['Which grades do you sell?', 'What is KOR?', 'Request a quote']);
    }, 450 + Math.min(600, parts.length * 120));
  }

  function ask(text) {
    if (!text.trim()) return;
    bubble('me', text);
    if (/^request a quote$/i.test(text.trim())) { setOpen(false); onQuote?.(); return; }
    const alias = { 'compare with boke': 'compare', 'compare with kankan': 'compare', 'tell me about the liners': 'supplies', 'container supplies': 'supplies', 'contact details': 'contact', 'moisture level': 'moisture' };
    const key = normalize(text);
    const it = alias[key] ? INTENTS.find((i) => i.id === alias[key]) : match(text);
    reply(it);
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; ask(v); });
}
