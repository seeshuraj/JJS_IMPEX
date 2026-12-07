// "Ask IndoAfric": an on-page product assistant in English and French. Answers come only from the
// facts below, so it never invents prices, terms or availability; anything else goes to the sales team.
// Language: the page's language, switched to French when a visitor writes in French.
import { CONFIG } from './config.js';

const GRADES = {
  kankan: { name: 'Kankan', region: { en: 'Upper Guinea', fr: 'Haute-Guinée' }, kor: '42–45 lbs', count: { en: '~200 per kg', fr: '~200 par kg' }, moisture: { en: 'below 9%', fr: 'moins de 9 %' } },
  boke: { name: 'Boké', region: { en: 'Lower Guinea', fr: 'Basse-Guinée' }, kor: '46–50 lbs', count: { en: '~200 per kg', fr: '~200 par kg' }, moisture: { en: 'below 9%', fr: 'moins de 9 %' } }
};
const MARKETS = { en: 'India, Vietnam, China, Sri Lanka, Malaysia and Dubai' };

const UI = {
  en: {
    quote: 'Request a quote', human: 'Talk to the sales team', email: 'Email sales', kor: 'Out-turn (KOR)', count: 'Nut count', moisture: 'Moisture',
    waText: 'Hello IndoAfric, I have a question about your raw cashew nuts.', subject: 'Enquiry from indoafric.com',
    fallback: 'I can only answer from our product details, and I don’t have that one. The sales team can help directly:',
    defaultChips: ['Which grades do you sell?', 'How do you ship?'], fallbackChips: ['Which grades do you sell?', 'What is KOR?', 'Request a quote']
  },
  fr: {
    quote: 'Demander un devis', human: 'Parler à l’équipe commerciale', email: 'Écrire par e-mail', kor: 'Rendement (KOR)', count: 'Grainage', moisture: 'Humidité',
    waText: 'Bonjour IndoAfric, j’ai une question sur vos noix de cajou brutes.', subject: 'Demande depuis indoafric.com',
    fallback: 'Je réponds uniquement à partir de nos fiches produits, et je n’ai pas cette information. L’équipe commerciale peut vous aider directement :',
    defaultChips: ['Quelles qualités vendez-vous ?', 'Comment expédiez-vous ?'], fallbackChips: ['Quelles qualités vendez-vous ?', 'Qu’est-ce que le KOR ?', 'Demander un devis']
  }
};

const spec = (g) => ({ type: 'spec', grade: g });
const quote = (grade) => ({ type: 'action', act: 'quote', grade });
const human = { type: 'action', act: 'human' };

// Each intent: keywords in both languages (stems are fine), answers per language, follow-up chips per language.
const INTENTS = [
  { id: 'hello', k: ['hi', 'hello', 'hey', 'namaste', 'vanakkam', 'good morning', 'good evening', 'bonjour', 'salut', 'bonsoir', 'allo'],
    en: () => ['Hello! I can answer questions about our Raw Cashew Nut grades, quality checks, packing and shipping from Conakry. What would you like to know?'],
    fr: () => ['Bonjour ! Je réponds à vos questions sur nos qualités de noix de cajou brutes (anacarde), le contrôle qualité, l’emballage et l’expédition depuis Conakry. Que souhaitez-vous savoir ?'],
    chips: { en: ['Which grades do you sell?', 'What is KOR?', 'How do you ship?'], fr: ['Quelles qualités vendez-vous ?', 'Qu’est-ce que le KOR ?', 'Comment expédiez-vous ?'] } },
  { id: 'grades', k: ['grade', 'grades', 'type', 'types', 'variety', 'product', 'products', 'sell', 'offer', 'rcn', 'raw cashew', 'available', 'qualite', 'qualites', 'produit', 'produits', 'vendez', 'anacarde', 'cajou', 'noix'],
    en: () => ['We export Raw Cashew Nut in shell from two Guinean origins:', spec('kankan'), spec('boke'), 'Boké has the higher out-turn of the two.'],
    fr: () => ['Nous exportons de l’anacarde (noix de cajou brute en coque) de deux origines guinéennes :', spec('kankan'), spec('boke'), 'Boké a le meilleur rendement des deux.'],
    chips: { en: ['What is KOR?', 'Can I get a sample?', 'Request a quote'], fr: ['Qu’est-ce que le KOR ?', 'Puis-je avoir un échantillon ?', 'Demander un devis'] } },
  { id: 'kankan', k: ['kankan', 'upper guinea', 'haute guinee'],
    en: () => ['Kankan grade comes from Upper Guinea.', spec('kankan'), quote('Kankan')],
    fr: () => ['La qualité Kankan vient de Haute-Guinée.', spec('kankan'), quote('Kankan')],
    chips: { en: ['Compare with Boké', 'What is KOR?'], fr: ['Comparer avec Boké', 'Qu’est-ce que le KOR ?'] } },
  { id: 'boke', k: ['boke', 'lower guinea', 'basse guinee'],
    en: () => ['Boké grade comes from Lower Guinea and is our higher out-turn origin.', spec('boke'), quote('Boké')],
    fr: () => ['La qualité Boké vient de Basse-Guinée ; c’est notre origine au meilleur rendement.', spec('boke'), quote('Boké')],
    chips: { en: ['Compare with Kankan', 'What is nut count?'], fr: ['Comparer avec Kankan', 'Qu’est-ce que le grainage ?'] } },
  { id: 'compare', k: ['compare', 'difference', 'better', 'vs', 'versus', 'which one', 'best', 'comparer', 'meilleur', 'meilleure'],
    en: () => ['Both are Raw Cashew Nut in shell from Guinea, dried below 9% moisture with a nut count around 200 per kg. The difference is out-turn:', spec('kankan'), spec('boke'), 'A higher KOR means more kernel per bag, so Boké suits buyers who price on yield. The right choice depends on your processing line and budget, and the team can advise.'],
    fr: () => ['Les deux sont des noix de cajou brutes en coque de Guinée, séchées à moins de 9 % d’humidité, avec un grainage d’environ 200 noix par kg. La différence est le rendement :', spec('kankan'), spec('boke'), 'Un KOR plus élevé donne plus d’amandes par sac : Boké convient aux acheteurs qui raisonnent au rendement. Le bon choix dépend de votre ligne de transformation et de votre budget ; l’équipe peut vous conseiller.'],
    chips: { en: ['What is KOR?', 'Request a quote'], fr: ['Qu’est-ce que le KOR ?', 'Demander un devis'] } },
  { id: 'kor', k: ['kor', 'out-turn', 'outturn', 'out turn', 'yield', 'kernel', 'rendement', 'amande', 'amandes'],
    en: () => ['KOR (kernel out-turn ratio) is the weight of good kernels, in lbs, you get from one 80 kg bag of raw nuts. It is measured with a cutting test and is the main price driver in the RCN trade.', 'Our Kankan grade runs 42–45 lbs and Boké 46–50 lbs. Each contract is backed by the inspection report for that lot.'],
    fr: () => ['Le KOR (kernel out-turn ratio) est le poids d’amandes saines, en lbs, obtenu à partir d’un sac de 80 kg de noix brutes. Il se mesure par un test de coupe et c’est le principal facteur de prix de l’anacarde.', 'Notre qualité Kankan donne 42–45 lbs et Boké 46–50 lbs. Chaque contrat s’appuie sur le rapport d’inspection du lot.'],
    chips: { en: ['What is nut count?', 'Can I get a sample?'], fr: ['Qu’est-ce que le grainage ?', 'Puis-je avoir un échantillon ?'] } },
  { id: 'count', k: ['nut count', 'count', 'size', 'per kg', 'nuts per', 'grainage', 'calibre', 'taille'],
    en: () => ['Nut count is the number of raw nuts per kilogram; a lower count means larger nuts. Both our grades run at about 200 nuts per kg.'],
    fr: () => ['Le grainage est le nombre de noix brutes par kilogramme ; plus il est bas, plus les noix sont grosses. Nos deux qualités sont à environ 200 noix par kg.'],
    chips: { en: ['What is KOR?', 'Moisture level?'], fr: ['Qu’est-ce que le KOR ?', 'Quel taux d’humidité ?'] } },
  { id: 'moisture', k: ['moisture', 'humidity', 'dry', 'drying', 'wet', 'humidite', 'sechage', 'seche', 'sec'],
    en: () => ['All lots are sun-dried on open yards to below 9% moisture before bagging, then checked again at the pre-shipment inspection. We also supply kraft paper liners and container desiccants to keep the cargo dry at sea.'],
    fr: () => ['Tous les lots sont séchés au soleil sur des aires de séchage jusqu’à moins de 9 % d’humidité avant l’ensachage, puis contrôlés à nouveau avant l’expédition. Nous fournissons aussi du papier kraft et des sacs déshydratants pour garder la marchandise au sec en mer.'],
    chips: { en: ['Tell me about the liners', 'How do you ship?'], fr: ['Les sacs déshydratants', 'Comment expédiez-vous ?'] } },
  { id: 'quality', k: ['quality', 'inspection', 'inspect', 'qc', 'check', 'test', 'cutting', 'report', 'defect', 'certificate', 'controle', 'rapport', 'defaut', 'certificat'],
    en: () => ['Every lot goes through two checks: an initial inspection for defects, foreign matter and moisture after drying, and a final pre-shipment inspection of the stacked lot. You can ask for a sample and a cutting-test report for the current crop before you contract.'],
    fr: () => ['Chaque lot passe deux contrôles : une première inspection après séchage (défauts, corps étrangers, humidité) et une inspection finale du lot empilé avant expédition. Vous pouvez demander un échantillon et un rapport de test de coupe de la récolte en cours avant de contracter.'],
    chips: { en: ['Can I get a sample?', 'How do you ship?'], fr: ['Puis-je avoir un échantillon ?', 'Comment expédiez-vous ?'] } },
  { id: 'sample', k: ['sample', 'samples', 'trial', 'cutting test', 'echantillon', 'echantillons', 'test de coupe'],
    en: () => ['Yes, ask for a sample and a cutting-test report for the current crop through the quote form. Mention your grade and destination so the team can arrange it.', quote()],
    fr: () => ['Oui, demandez un échantillon et un rapport de test de coupe de la récolte en cours. Précisez la qualité et la destination pour que l’équipe l’organise.', quote()] },
  { id: 'process', k: ['process', 'workflow', 'steps', 'source', 'sourcing', 'farm', 'farmers', 'procure', 'processus', 'etapes', 'ferme', 'producteurs', 'achat'],
    en: () => ['Our six steps: 1. sourcing directly from farms in Guinea, 2. sun-drying below 9% moisture, 3. quality check, 4. packing in jute bags, 5. final pre-shipment QC, 6. shipping from the Port of Conakry.'],
    fr: () => ['Nos six étapes : 1. achat direct auprès des fermes guinéennes, 2. séchage au soleil à moins de 9 % d’humidité, 3. contrôle qualité, 4. ensachage en sacs de jute, 5. contrôle final avant expédition, 6. expédition depuis le port de Conakry.'],
    chips: { en: ['How do you ship?', 'What packing do you use?'], fr: ['Comment expédiez-vous ?', 'Quel emballage ?'] } },
  { id: 'packing', k: ['pack', 'packing', 'packaging', 'bag', 'bags', 'jute', 'sack', 'emballage', 'sac', 'sacs', 'ensachage'],
    en: () => ['Raw nuts are packed and stitched in jute bags. KOR is quoted per 80 kg bag, which is the trade standard.'],
    fr: () => ['Les noix brutes sont ensachées et cousues en sacs de jute. Le KOR est exprimé par sac de 80 kg, la norme du commerce.'],
    chips: { en: ['How do you ship?', 'Container supplies'], fr: ['Comment expédiez-vous ?', 'Fournitures conteneur'] } },
  { id: 'supplies', k: ['kraft', 'liner', 'paper', 'drybag', 'dry bag', 'desiccant', 'container supplies', 'supplies', 'deshydratant', 'deshydratants', 'papier', 'fournitures'],
    en: () => ['Besides RCN we supply two container protection products:', 'Kraft paper liner: heavy lining for container walls and floors that prevents condensation damage and contamination.', 'Container desiccant (drybag): moisture-absorbing bags hung inside the container to keep cargo dry in transit.', quote('Container supplies')],
    fr: () => ['En plus de l’anacarde, nous fournissons deux produits de protection des conteneurs :', 'Papier kraft : revêtement épais des parois et du plancher du conteneur contre la condensation et la contamination.', 'Sacs déshydratants (drybags) : sacs absorbeurs d’humidité suspendus dans le conteneur pour garder la marchandise au sec pendant le transport.', quote('Container supplies')] },
  { id: 'markets', k: ['market', 'markets', 'countries', 'country', 'india', 'vietnam', 'china', 'sri lanka', 'malaysia', 'dubai', 'uae', 'where do you ship', 'export to', 'buyers', 'customers', 'marches', 'pays', 'inde', 'chine', 'malaisie', 'dubai', 'clients', 'acheteurs'],
    en: () => [`We supply buyers in ${MARKETS.en}, shipping from the Port of Conakry. If your port is elsewhere, send it in the quote form and the team will confirm.`, quote()],
    fr: () => ['Nous fournissons des acheteurs en Inde, au Vietnam, en Chine, au Sri Lanka, en Malaisie et à Dubaï, depuis le port de Conakry. Si votre port est ailleurs, indiquez-le et l’équipe vous répondra.', quote()],
    chips: { en: ['How do you ship?', 'Which grades do you sell?'], fr: ['Comment expédiez-vous ?', 'Quelles qualités vendez-vous ?'] } },
  { id: 'price', k: ['price', 'prices', 'cost', 'rate', 'rates', 'quote', 'quotation', 'how much', 'usd', 'dollar', 'inr', 'per ton', 'per mt', 'prix', 'tarif', 'tarifs', 'devis', 'combien', 'cout'],
    en: () => ['RCN prices move with the crop and the market, so we quote per enquiry rather than publishing a price list. Send the grade, tonnage and destination port and the team will come back with a quotation.', quote()],
    fr: () => ['Le prix de l’anacarde suit la récolte et le marché ; nous établissons un devis pour chaque demande plutôt qu’une liste de prix. Indiquez la qualité, le tonnage et le port de destination, et l’équipe vous enverra une offre.', quote()] },
  { id: 'moq', k: ['minimum', 'moq', 'quantity', 'tonnage', 'tons', 'tonnes', 'mt', 'volume', 'how many', 'quantite', 'tonne'],
    en: () => ['We ship by the ton. Tell us the tonnage you need in the quote form and the team will confirm what can be loaded for the current crop.', quote()],
    fr: () => ['Nous expédions à la tonne. Indiquez le tonnage souhaité et l’équipe confirmera ce qui peut être chargé pour la récolte en cours.', quote()] },
  { id: 'payment', k: ['payment', 'pay', 'lc', 'letter of credit', 'advance', 'terms', 'contract', 'paiement', 'payer', 'lettre de credit', 'avance', 'conditions', 'contrat'],
    en: () => ['Payment and contract terms are agreed with each buyer. The sales team can take you through them.', human],
    fr: () => ['Les conditions de paiement et de contrat sont convenues avec chaque acheteur. L’équipe commerciale vous les présentera.', human] },
  { id: 'season', k: ['season', 'crop', 'harvest', 'stock', 'availability', 'when', 'saison', 'recolte', 'campagne', 'disponible', 'disponibilite', 'quand'],
    en: () => ['Availability depends on the crop season in Guinea. Ask the team for current-crop stock and loading dates.', quote()],
    fr: () => ['La disponibilité dépend de la campagne en Guinée. Demandez à l’équipe le stock de la récolte en cours et les dates de chargement.', quote()] },
  { id: 'shipping', k: ['ship', 'shipping', 'port', 'export', 'freight', 'container', 'logistics', 'deliver', 'delivery', 'conakry', 'incoterm', 'fob', 'cif', 'cnf', 'expedier', 'expediez', 'expedition', 'conteneur', 'fret', 'livraison'],
    en: () => [`We load by the ton and ship from the Port of Conakry, Guinea, to buyers in ${MARKETS.en}. Containers are lined and protected against moisture before loading.`, 'For freight terms and timing to your port, send your destination in the quote form.', quote()],
    fr: () => ['Nous chargeons à la tonne au port de Conakry, en Guinée, pour des acheteurs en Inde, au Vietnam, en Chine, au Sri Lanka, en Malaisie et à Dubaï. Les conteneurs sont garnis et protégés contre l’humidité avant chargement.', 'Pour le fret et les délais vers votre port, indiquez votre destination dans la demande de devis.', quote()],
    chips: { en: ['What packing do you use?', 'Request a quote'], fr: ['Quel emballage ?', 'Demander un devis'] } },
  { id: 'about', k: ['who are you', 'about', 'company', 'indoafric', 'based', 'where are you', 'location', 'office', 'address', 'headquarters', 'qui etes', 'societe', 'entreprise', 'adresse', 'bureau'],
    en: () => ['IndoAfric is a cashew trading house working between Guinea and India. Our team in Conakry sources from farmers, controls drying and quality on the ground, and ships from the Port of Conakry.'],
    fr: () => ['IndoAfric est une maison de négoce de noix de cajou entre la Guinée et l’Inde. Notre équipe à Conakry achète auprès des producteurs, contrôle le séchage et la qualité sur le terrain et expédie depuis le port de Conakry.'],
    chips: { en: ['Who is on the team?', 'Contact details'], fr: ['Qui est dans l’équipe ?', 'Coordonnées'] } },
  { id: 'team', k: ['team', 'who', 'people', 'staff', 'yuvaraaj', 'jagan', 'jose', 'equipe', 'personnel'],
    en: () => ['You will work with Yuvaraaj and Jose (Executive Operations) and Jagan (Warehouse Operations), on the ground in Guinea.'],
    fr: () => ['Vous travaillerez avec Yuvaraaj et Jose (opérations) et Jagan (entrepôt), sur le terrain en Guinée.'],
    chips: { en: ['Contact details'], fr: ['Coordonnées'] } },
  { id: 'contact', k: ['contact', 'email', 'mail', 'phone', 'call', 'number', 'whatsapp', 'reach', 'talk', 'human', 'person', 'agent', 'sales', 'telephone', 'appeler', 'numero', 'coordonnees', 'parler', 'commercial'],
    en: () => [`Email: ${CONFIG.email}`, ...CONFIG.phones.map((p) => `${p.label}: ${p.display}`), human],
    fr: () => [`E-mail : ${CONFIG.email}`, ...CONFIG.phones.map((p) => `${p.label === 'India' ? 'Inde' : p.label} : ${p.display}`), human] },
  { id: 'kernel', k: ['w180', 'w240', 'w320', 'w450', 'kernels', 'processed', 'roasted', 'cashew kernel', 'split', 'decortique', 'transforme', 'grillee'],
    en: () => ['We trade Raw Cashew Nut in shell for processing units, not processed kernels. If you process RCN, our Kankan and Boké grades are the ones to look at.'],
    fr: () => ['Nous vendons de la noix de cajou brute en coque pour les usines de transformation, pas d’amandes transformées. Si vous transformez l’anacarde, nos qualités Kankan et Boké sont faites pour vous.'],
    chips: { en: ['Which grades do you sell?'], fr: ['Quelles qualités vendez-vous ?'] } },
  { id: 'thanks', k: ['thanks', 'thank you', 'great', 'ok', 'okay', 'cool', 'merci', 'parfait', 'super', 'daccord'],
    en: () => ['You are welcome. Anything else about grades, quality or shipping?'],
    fr: () => ['Avec plaisir. Autre chose sur les qualités, le contrôle ou l’expédition ?'],
    chips: { en: ['Request a quote'], fr: ['Demander un devis'] } }
];

const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();

// French if the message has French function words or accents typical of French.
const FR_WORDS = new Set(['bonjour', 'salut', 'merci', 'quel', 'quelle', 'quels', 'quelles', 'qu', 'que', 'quoi', 'est', 'ce', 'le', 'la', 'les', 'de', 'du', 'des', 'un', 'une', 'et', 'ou', 'en', 'au', 'aux', 'vous', 'votre', 'vos', 'nous', 'notre', 'pour', 'avec', 'sans', 'combien', 'prix', 'qualite', 'expedier', 'expediez', 'livrez', 'livraison', 'anacarde', 'noix', 'cajou', 'echantillon', 'comment', 'pourquoi', 'je', 'suis', 'avez', 'pouvez', 'sac', 'sacs', 'paiement', 'conditions', 'tonnes', 'devis', 'humidite']);
const EN_WORDS = new Set(['the', 'is', 'are', 'what', 'which', 'do', 'does', 'you', 'your', 'can', 'how', 'to', 'for', 'of', 'and', 'in', 'i', 'we', 'per', 'price', 'ship']);
function looksFrench(text) {
  if (/[éèêàùçœ]/i.test(text)) return true;
  const w = normalize(text).split(' ');
  const fr = w.filter((x) => FR_WORDS.has(x)).length, en = w.filter((x) => EN_WORDS.has(x)).length;
  return fr > en && fr >= 1;
}
function looksEnglish(text) {
  const w = normalize(text).split(' ');
  return !/[éèêàùçœ]/i.test(text) && w.filter((x) => EN_WORDS.has(x)).length > w.filter((x) => FR_WORDS.has(x)).length;
}

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

const PRIORITY = ['price', 'moq', 'payment', 'sample', 'shipping', 'markets', 'compare', 'kor', 'count', 'moisture', 'supplies'];
export function match(text) {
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
    if (PRIORITY.includes(it.id)) score *= 1.25;
    if (['hello', 'thanks'].includes(it.id) && words.length > 3) score *= 0.3;
    if (it.id === 'grades' && words.length > 4) score *= 0.8; // "noix/cajou" appear in most French questions
    if (score > bestScore) { bestScore = score; best = it; }
  }
  return bestScore >= 1.5 ? best : null;
}

const ALIASES = {
  'compare with boke': 'compare', 'compare with kankan': 'compare', 'comparer avec boke': 'compare', 'comparer avec kankan': 'compare',
  'tell me about the liners': 'supplies', 'container supplies': 'supplies', 'les sacs deshydratants': 'supplies', 'fournitures conteneur': 'supplies',
  'contact details': 'contact', 'coordonnees': 'contact', 'moisture level': 'moisture', 'quel taux d humidite': 'moisture', 'quel emballage': 'packing'
};

export function initAssistant({ onQuote }) {
  const root = document.getElementById('assistant');
  if (!root) return;
  const toggle = root.querySelector('.as-toggle');
  const panel = root.querySelector('.as-panel');
  const log = root.querySelector('.as-log');
  const chipsEl = root.querySelector('.as-chips');
  const form = root.querySelector('.as-form');
  const input = form.querySelector('input');
  const pageLang = document.documentElement.lang.startsWith('fr') ? 'fr' : 'en';
  let lang = pageLang;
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
    const u = UI[lang];
    if (typeof part === 'string') return bubble('bot', part);
    if (part.type === 'spec') {
      const g = GRADES[part.grade];
      const card = document.createElement('div');
      card.className = 'as-spec';
      const h = document.createElement('strong'); h.textContent = `${g.name} · ${g.region[lang]}`;
      card.appendChild(h);
      [[u.kor, g.kor], [u.count, g.count[lang]], [u.moisture, g.moisture[lang]]].forEach(([k, v]) => {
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
        btn.type = 'button'; btn.className = 'as-btn'; btn.textContent = u.quote;
        btn.addEventListener('click', () => { setOpen(false); onQuote?.(part.grade); });
        wrap.appendChild(btn);
      } else {
        const mail = document.createElement('a');
        mail.className = 'as-btn'; mail.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(u.subject)}`; mail.textContent = u.email;
        const wa = document.createElement('a');
        wa.className = 'as-btn ghost'; wa.target = '_blank'; wa.rel = 'noopener';
        wa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(u.waText)}`; wa.textContent = 'WhatsApp';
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
    const u = UI[lang];
    const parts = intent ? intent[lang]() : [u.fallback, human];
    setTimeout(() => {
      typing.remove();
      parts.forEach(render);
      setChips(intent ? (intent.chips?.[lang] || u.defaultChips) : u.fallbackChips);
    }, 450 + Math.min(600, parts.length * 120));
  }

  function ask(text) {
    if (!text.trim()) return;
    bubble('me', text);
    lang = looksFrench(text) ? 'fr' : looksEnglish(text) ? 'en' : lang;
    const key = normalize(text);
    if (key === 'request a quote' || key === 'demander un devis') { setOpen(false); onQuote?.(); return; }
    const it = ALIASES[key] ? INTENTS.find((i) => i.id === ALIASES[key]) : match(text);
    reply(it);
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; ask(v); });
}
