// Flag memory: turn over cards to match each flag with its country name. Fewest moves wins.
import { G, $, esc, name, flag, shuffle } from '../state.js';
import { ctxRef } from './ctx.js';

const PAIRS = 8;
const ctx = () => ctxRef.ctx;
let cards = [], open = [], moves = 0, matched = 0, lock = false;

function draw() {
  ctx().list.innerHTML = `<div class="mem">${cards.map((c, i) => {
    const up = c.done || open.includes(i), co = G.byId[c.id];
    return `<button class="mc ${up ? 'up' : ''} ${c.done ? 'done' : ''}" data-i="${i}" aria-label="${up ? esc(c.kind === 'f' ? 'Flag of ' + name(co) : name(co)) : 'Hidden card'}">
      ${up ? (c.kind === 'f' ? `<img src="${flag(co)}" alt="">` : `<b>${esc(name(co))}</b>`) : '<i>?</i>'}</button>`;
  }).join('')}</div>`;
  ctx().list.querySelectorAll('.mc').forEach(b => b.onclick = () => flip(+b.dataset.i));
}
function flip(i) {
  if (G.state === 'idle') document.getElementById('go').click();
  if (G.state !== 'run' || lock || cards[i].done || open.includes(i)) return;
  open.push(i); draw();
  if (open.length < 2) return;
  moves++; ctx().stats();
  const [a, b] = open.map(k => cards[k]);
  if (a.id === b.id && a.kind !== b.kind) {
    a.done = b.done = true; matched++; open = []; G.found.add(a.id); ctx().good(); ctx().say(`✓ ${name(G.byId[a.id])}`); draw();
    if (matched === PAIRS) setTimeout(() => ctx().finish('done'), 500);
  } else {
    lock = true; ctx().shake();
    setTimeout(() => { open = []; lock = false; draw(); }, 900);
  }
}

const game = {
  map: false, title: 'Flag memory', input: false, autoStart: false, pausable: false, streak: false,
  intro: 'Press Start (or tap a card): match each flag with its country. Fewer moves is better.',
  score: () => `<b>${matched}</b> / ${PAIRS} pairs · ${moves} moves`,
  bestText: b => `${Math.max(0, 100 - b.v)} moves`,
  globeTotal: () => PAIRS,
  setup() {
    const picks = shuffle(G.pool.filter(c => G.flags && G.flags[c.c2])).slice(0, PAIRS);
    cards = shuffle(picks.flatMap(c => [{ id: c.id, kind: 'f' }, { id: c.id, kind: 'n' }]));
    open = []; moves = 0; matched = 0; lock = false; draw();
  },
  result() {
    const v = matched === PAIRS ? Math.max(1, 100 - moves) : 0; // higher is better on the boards
    return { v, n: 0, win: matched === PAIRS, frac: matched === PAIRS ? Math.min(1, PAIRS / moves * 1.25) : matched / PAIRS / 2,
      headline: matched === PAIRS ? `${PAIRS} pairs in ${moves} moves` : `${matched}/${PAIRS} pairs`, title: matched === PAIRS ? 'All pairs found!' : 'Game over',
      rank: matched < PAIRS ? 'Forgetful' : moves <= 12 ? 'Photographic memory' : moves <= 18 ? 'Sharp memory' : 'Good memory',
      stats: [[String(moves), 'Moves'], [`${matched}/${PAIRS}`, 'Pairs']] };
  },
};
export default game;
