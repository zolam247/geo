// Speed run: 60 seconds of mixed flag and capital questions.
import { G, $, esc, name, flag, shuffle, norm } from '../state.js';
import { ctxRef } from './ctx.js';

const ctx = () => ctxRef.ctx;
let queue = [], cur = null, kind = 'flag', log = [];
const KINDS = ['flag', 'rcap', 'cap'];

function next() {
  if (!queue.length) queue = shuffle(G.pool);
  cur = queue.shift(); kind = KINDS[Math.random() * 3 | 0];
  if (kind === 'flag' && !flag(cur)) kind = 'rcap';
  $('#q').value = '';
  if (kind === 'flag') ctx().prompt(`<img src="${flag(cur)}" alt="Flag to guess"><span>Which country has this flag?</span>`);
  else if (kind === 'rcap') ctx().prompt(`<span>Which country has the capital <em>${esc(cur.cap)}</em>?</span>`);
  else ctx().prompt(`<span>What is the capital of <em>${esc(name(cur))}</em>?</span>`);
  $('#q').placeholder = kind === 'cap' ? 'Type the capital…' : 'Type the country…';
  ctx().map.paint();
}
function drawLog() {
  ctx().list.innerHTML = `<h2>Answers <small>${G.found.size} right · ${G.missed.size} skipped</small></h2><div class="chips">${log.slice().reverse().map(r => `<span class="chip ${r.ok ? 'ok' : 'miss'}">${esc(r.t)}</span>`).join('')}</div>`;
}
const answer = () => kind === 'cap' ? cur.cap : name(cur);

const game = {
  map: false, // not needed to play
  title: 'Speed run', placeholder: 'Type the country…', input: true, skip: true, autoStart: false, pausable: false, rate: true,
  intro: 'Press Start: 60 seconds of mixed flags and capitals. Skip freely.',
  limit: () => 60,
  score: () => `<b>${G.found.size}</b> correct`,
  bestText: b => `${b.v} correct`,
  setup() { queue = []; cur = null; log = []; drawLog(); },
  start() { next(); },
  cls: id => kind === 'cap' && cur && id === cur.id && G.state === 'run' ? 'cur' : null,
  input(v, raw, el) {
    if (!cur) return;
    const ok = kind === 'cap' ? cur.ca.some(x => norm(x) === v) : G.lookup[v] === cur;
    if (!ok) return;
    log.push({ ok: true, t: answer() }); ctx().say('✓ ' + answer());
    if (G.found.has(cur.id)) G.found.delete(cur.id); // the same country can come up again
    ctx().hit(cur); drawLog(); next();
  },
  enter() { ctx().shake(); },
  skip() { if (!cur) return; log.push({ ok: false, t: answer() }); ctx().say('It was ' + answer()); ctx().miss(cur); drawLog(); next(); },
  end() { cur = null; ctx().prompt(''); },
  result() {
    const n = G.found.size;
    return { v: n, n: 0, frac: Math.min(1, n / 30), headline: `${n} correct in 60 seconds`, title: 'Time’s up!',
      rank: n >= 30 ? 'Lightning' : n >= 20 ? 'Speed demon' : n >= 10 ? 'Quick thinker' : 'Warming up',
      stats: [[String(n), 'Correct'], [String(G.missed.size), 'Skipped']], listTitle: `Skipped (${G.missed.size})`, list: log.filter(r => !r.ok).map(r => r.t) };
  },
};
export default game;
