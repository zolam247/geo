// Speed run: answer as many questions as you can before the clock runs out.
// The player picks the question types (flags, capitals, reverse capitals, outlines) and the time.
import { G, $, esc, name, flag, shuffle, norm, store } from '../state.js';
import { ctxRef } from './ctx.js';

const ctx = () => ctxRef.ctx;
const TYPES = [['flag', 'Flags'], ['cap', 'Capitals'], ['rcap', 'Reverse capitals'], ['shape', 'Outlines']];
let queue = [], cur = null, kind = 'flag', log = [], right = 0, skipped = 0;
const types = () => { const t = store.get('speedTypes', ['flag', 'cap', 'rcap']).filter(k => TYPES.some(([x]) => x === k)); return t.length ? t : ['flag']; };
const secs = () => store.get('speedSecs', 60);

function next() {
  if (!queue.length) queue = shuffle(G.pool);
  const ts = types();
  for (let tries = 0; tries < 20; tries++) {
    cur = queue.shift() || shuffle(G.pool)[0]; kind = ts[Math.random() * ts.length | 0];
    if (kind === 'flag' && !flag(cur)) continue;
    if (kind === 'shape' && (cur.dot || !ctx().map.silhouette(cur))) continue;
    break;
  }
  $('#q').value = '';
  if (kind === 'flag') ctx().prompt(`<img src="${flag(cur)}" alt="Flag to guess"><span>Which country has this flag?</span>`);
  else if (kind === 'rcap') ctx().prompt(`<span>Which country has the capital <em>${esc(cur.cap)}</em>?</span>`);
  else if (kind === 'shape') ctx().prompt(`${ctx().map.silhouette(cur, 160, 120, 'sil')}<span>Which country has this shape?</span>`);
  else ctx().prompt(`<span>What is the capital of <em>${esc(name(cur))}</em>?</span>`);
  $('#q').placeholder = kind === 'cap' ? 'Type the capital…' : 'Type the country…';
}
function drawLog() {
  ctx().list.innerHTML = `<h2>Answers <small>${right} right · ${skipped} skipped</small></h2><div class="chips">${log.slice().reverse().map(r => `<span class="chip ${r.ok ? 'ok' : 'miss'}">${esc(r.t)}</span>`).join('') || '<span class="note">Your answers appear here.</span>'}</div>`;
}
// Settings chosen before the run starts
const TIMES = [[30, '30 s'], [60, '1 min'], [120, '2 min'], [300, '5 min']];
function setupPanel() {
  ctx().prompt(`<div class="setupbox"><h3>Set up your speed run</h3>
    <p class="note">Pick what to be asked and how long you have, then press Start.</p>
    <div class="setrow"><span>Questions</span><div class="chips">${TYPES.map(([k, l]) => `<button data-type="${k}" aria-pressed="${types().includes(k)}">${l}</button>`).join('')}</div></div>
    <div class="setrow"><span>Time</span><div class="chips">${TIMES.map(([v, l]) => `<button data-secs="${v}" aria-pressed="${secs() === v}">${l}</button>`).join('')}</div></div>
    <button id="srStart" class="cta small">Start speed run →</button></div>`, 'setup');
  document.querySelectorAll('.setupbox [data-type]').forEach(b => b.onclick = () => {
    let t = types(); t = t.includes(b.dataset.type) ? t.filter(x => x !== b.dataset.type) : [...t, b.dataset.type];
    if (t.length) store.set('speedTypes', t); setupPanel();
  });
  document.querySelectorAll('.setupbox [data-secs]').forEach(b => b.onclick = () => { store.set('speedSecs', +b.dataset.secs); setupPanel(); ctx().stats(); });
  $('#srStart').onclick = () => ctx().begin();
  ctx().say('');
}
const answer = () => kind === 'cap' ? cur.cap : name(cur);

const game = {
  map: false, title: 'Speed run', placeholder: 'Type the country…', input: true, skip: true, autoStart: false, manualStart: true, pausable: false, rate: true,
  limit: () => secs(),
  score: () => `<b>${right}</b> correct`,
  bestText: b => `${b.v} correct`,
  setup() { queue = []; cur = null; log = []; right = 0; skipped = 0; drawLog(); setupPanel(); },
  start() { next(); },
  input(v, raw, el) {
    if (!cur) return;
    const ok = kind === 'cap' ? cur.ca.some(x => norm(x) === v) : G.lookup[v] === cur;
    if (!ok) return;
    right++; log.push({ ok: true, t: answer() }); ctx().say('✓ ' + answer());
    G.found.delete(cur.id); ctx().hit(cur); drawLog(); next();
  },
  enter() { ctx().shake(); },
  skip() { if (!cur) return; skipped++; log.push({ ok: false, t: answer() }); ctx().say('It was ' + answer()); ctx().miss(cur); drawLog(); next(); },
  end() { cur = null; ctx().prompt(''); },
  result() {
    const per = right / (secs() / 60), label = types().map(t => TYPES.find(([k]) => k === t)[1].toLowerCase()).join(', ');
    return { v: right, n: 0, frac: Math.min(1, per / 30), headline: `${right} correct in ${secs() >= 60 ? secs() / 60 + ' min' : secs() + ' s'} (${label})`, title: 'Time’s up!',
      rank: per >= 30 ? 'Lightning' : per >= 20 ? 'Speed demon' : per >= 10 ? 'Quick thinker' : 'Warming up',
      stats: [[String(right), 'Correct'], [String(skipped), 'Skipped'], [per.toFixed(1), 'Per minute']], listTitle: `Skipped (${skipped})`, list: log.filter(r => !r.ok).map(r => r.t) };
  },
};
export default game;
