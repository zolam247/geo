// Continent sorter: a country appears, pick its continent. 60 seconds.
import { G, $, CONTS, esc, name, flag, shuffle, store } from '../state.js';
import { ctxRef } from './ctx.js';

const ctx = () => ctxRef.ctx;
let queue = [], cur = null, wrong = 0, lock = false, log = [];

function show(flashOk, flashBad) {
  if (!cur) return ctx().prompt('');
  const f = flag(cur);
  ctx().prompt(`<div class="sortq">${f ? `<img src="${f}" alt="">` : ''}<b>${esc(name(cur))}</b></div>
    <div class="conts">${CONTS.map((ct, i) => `<button data-ct="${ct}" class="${ct === flashOk ? 'win' : ct === flashBad ? 'lose' : ''}"><small>${i + 1}</small>${esc(ct)}</button>`).join('')}</div>`, 'sorter');
  document.querySelectorAll('.conts button').forEach(b => b.onclick = () => choose(b.dataset.ct));
}
function next() { if (!queue.length) queue = shuffle(G.C); cur = queue.shift(); lock = false; show(); }
function choose(ct) {
  if (!cur || lock || G.state !== 'run') return;
  lock = true;
  if (ct === cur.ct) {
    log.push({ n: name(cur), ok: true });
    if (G.found.has(cur.id)) G.found.delete(cur.id);
    ctx().hit(cur); show(ct); ctx().say(`✓ ${name(cur)} is in ${ct}`);
  } else {
    wrong++; G.streak = 0; log.push({ n: name(cur), ok: false, ct: cur.ct }); ctx().shake(); ctx().stats();
    show(cur.ct, ct); ctx().say(`✗ ${name(cur)} is in ${cur.ct}`);
  }
  drawLog();
  setTimeout(() => { if (G.impl === game && G.state === 'run') next(); }, ct === cur.ct ? 350 : 1100);
}
function drawLog() {
  ctx().list.innerHTML = `<h2>Answers <small>${G.found.size} right · ${wrong} wrong</small></h2><div class="chips">${log.slice().reverse().slice(0, 60).map(r => `<span class="chip ${r.ok ? 'ok' : 'miss'}">${esc(r.n)}${r.ok ? '' : ' → ' + esc(r.ct)}</span>`).join('')}</div>`;
}

const game = {
  map: false, title: 'Continent sorter', input: false, autoStart: false, pausable: false, rate: true,
  limit: () => store.get('sorterSecs', 60),
  time: { label: 'Time', options: [[30, '30 seconds'], [60, '1 minute'], [120, '2 minutes']], get: () => store.get('sorterSecs', 60), set: v => store.set('sorterSecs', +v) },
  score: () => `<b>${G.found.size}</b> right`,
  bestText: b => `${b.v} right`,
  setup() { queue = []; cur = null; wrong = 0; log = []; drawLog(); },
  start() { next(); },
  key(e) { const n = +e.key; if (n >= 1 && n <= 6) choose(CONTS[n - 1]); },
  end() { cur = null; ctx().prompt(''); },
  result() {
    const n = G.found.size, acc = n + wrong ? Math.round(100 * n / (n + wrong)) : 0;
    return { v: n, n: 0, frac: Math.min(1, n / 40), headline: `${n} sorted in ${store.get('sorterSecs', 60)} seconds (${acc}% right)`, title: 'Time’s up!',
      rank: n >= 40 ? 'Globe sorter' : n >= 25 ? 'Continental' : n >= 12 ? 'Map reader' : 'Getting there',
      stats: [[String(n), 'Right'], [String(wrong), 'Wrong'], [acc + '%', 'Accuracy']] };
  },
};
export default game;
