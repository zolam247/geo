// Daily mystery country: one hidden country per day, six guesses.
// Each wrong guess shows how far away it is and in which direction.
import { G, $, esc, name, flag, store, today, seeded, pick, distance, bearing, arrow, LOC } from '../state.js';
import { ctxRef } from './ctx.js';
import { submitDaily } from '../online.js';

const MAX = 3;
let target = null, guesses = [], won = false, day = '';
const ctx = () => ctxRef.ctx;
const key = () => 'daily:' + day;
const pct = c => Math.max(0, Math.round((1 - distance(c.ll, target.ll) / 20015) * 100));
const heat = p => p >= 100 ? 'ok' : p >= 90 ? 'h4' : p >= 75 ? 'h3' : p >= 55 ? 'h2' : p >= 35 ? 'h1' : 'h0';
const squares = p => { const full = Math.floor(p / 20), half = p % 20 >= 10 ? 1 : 0; return '🟩'.repeat(full) + '🟨'.repeat(half) + '⬜'.repeat(5 - full - half); };

export function dailyTarget(d = today()) {
  const cands = G.C.filter(c => !c.dot && c.area >= 10000);
  return pick(cands, seeded('mystery-' + d));
}
export function dailyStreak() {
  const log = store.get('dailyLog', {}); let n = 0; const d = new Date();
  if (!log[today(d)]) d.setDate(d.getDate() - 1); // today not played yet: count up to yesterday
  while (log[today(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function untilTomorrow() { const n = new Date(), t = new Date(n); t.setHours(24, 0, 0, 0); const m = Math.round((t - n) / 60000); return `${Math.floor(m / 60)}h ${m % 60}m`; }

function silhouette() {
  const feats = ctx().map.features();
  const f = feats.find(f => f.id === target.id);
  if (!f) return '<div class="sil wait">Loading shape…</div>';
  // draw the mainland only: far-off islands would shrink the shape to a dot
  let shape = f;
  if (f.geometry.type === 'MultiPolygon') {
    const polys = f.geometry.coordinates.map(c => ({ type: 'Polygon', coordinates: c }));
    shape = polys.reduce((a, b) => d3.geoArea(b) > d3.geoArea(a) ? b : a);
  }
  const proj = d3.geoMercator().fitExtent([[6, 6], [154, 114]], shape), p = d3.geoPath(proj);
  return `<svg class="sil" viewBox="0 0 160 120" role="img" aria-label="Outline of the mystery country"><path d="${p(shape)}"/></svg>`;
}
function showPrompt() {
  const done = won || guesses.length >= MAX;
  ctx().prompt(`${silhouette()}<span>${done ? (won ? `It was <em>${esc(name(target))}</em>!` : `It was <em>${esc(name(target))}</em>.`) + ` <small>New mystery in ${untilTomorrow()}</small>`
    : `Which country is this? <small>Type a guess — ${MAX - guesses.length} left</small>`}</span>`, 'daily');
  if (!ctx().map.features().length) setTimeout(() => { if (G.impl === game) showPrompt(); }, 500);
}
function drawRows() {
  const rows = guesses.map(id => {
    const c = G.byId[id], p = pct(c), right = c === target;
    const km = Math.round(distance(c.ll, target.ll)).toLocaleString(LOC());
    return `<div class="grow ${right ? 'win' : ''}"><span class="gn">${flag(c) ? `<img src="${flag(c)}" alt="">` : ''}${esc(name(c))}</span><span>${right ? '🎉' : km + ' km'}</span><span class="ar">${right ? '' : arrow(bearing(c.ll, target.ll))}</span><span class="pc"><i style="width:${p}%"></i><b>${p}%</b></span></div>`;
  });
  for (let i = guesses.length; i < MAX; i++) rows.push('<div class="grow empty"><span></span></div>');
  const logD = store.get('dailyLog', {}), cal = [];
  for (let k = 13; k >= 0; k--) { const d = new Date(); d.setDate(d.getDate() - k); const r = logD[today(d)]; cal.push(`<i class="${r == null ? '' : r === 'X' ? 'x' : 'w'}" title="${today(d)}${r == null ? ': not played' : ': ' + r + '/' + MAX}">${r == null ? '' : r}</i>`); }
  ctx().list.innerHTML = `<h2>Your guesses <small>Daily streak: ${dailyStreak()} 🔥</small></h2><div class="guesses">${rows.join('')}</div>
    <h3 class="calh">Last 14 days</h3><div class="cal">${cal.join('')}</div>
    <p class="note">The percentage is how close you are: 100% is the right country. Distances are between country centres.</p>`;
}
function save() {
  store.set(key(), { guesses, won });
  G.found = new Set(won ? [target.id] : []); G.missed = new Set(guesses.filter(id => id !== target.id));
}

const game = {
  intro: 'Type your first guess. Three tries — each one tells you how far and which way.',
  title: 'Daily mystery country', placeholder: 'Guess a country…', input: true, autoStart: true, pausable: false, streak: false, timed: false,
  map: false, allDots: true, revealAll: false,
  score: () => `<b>${guesses.length}</b> / ${MAX} guesses`,
  clock: () => ({ text: `${MAX - guesses.length} left`, low: MAX - guesses.length <= 1 }),
  globeTotal: () => MAX,
  bestText: b => b.v ? `${MAX + 1 - b.v}/${MAX}` : `X/${MAX}`,
  setup() {
    day = today(); target = dailyTarget(day);
    const saved = store.get(key(), null);
    guesses = saved ? saved.guesses.filter(id => G.byId[id]) : []; won = !!(saved && saved.won);
    G.found = new Set(won ? [target.id] : []); G.missed = new Set(guesses.filter(id => id !== target.id));
    showPrompt(); drawRows();
    if (won || guesses.length >= MAX) {
      G.state = 'done';
      ctx().say(`You’ve played today’s mystery. A new one arrives in ${untilTomorrow()}.`);
    }
  },
  cls(id) {
    if (target && id === target.id && (won || guesses.length >= MAX)) return won ? 'ok' : 'miss';
    if (guesses.includes(id)) return heat(pct(G.byId[id]));
    return 'pl';
  },
  known: id => guesses.includes(id) || ((won || guesses.length >= MAX) && id === target.id),
  labels: () => [...guesses, ...((won || guesses.length >= MAX) ? [target.id] : [])],
  input(v, raw, el) {
    const c = G.lookup[v]; if (!c) return;
    if (guesses.includes(c.id)) { ctx().say(`You already guessed ${name(c)}.`); return; }
    el.value = ''; guesses.push(c.id);
    if (c === target) { won = true; save(); drawRows(); showPrompt(); ctx().map.paint(); ctx().good(); ctx().finish('won'); return; }
    save(); drawRows(); showPrompt(); ctx().map.paint(); ctx().map.pop(c.id); ctx().stats();
    ctx().say(`${name(c)}: ${Math.round(distance(c.ll, target.ll)).toLocaleString(LOC())} km away, go ${['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(bearing(c.ll, target.ll) / 45) % 8]}.`);
    if (guesses.length >= MAX) ctx().finish('lost');
  },
  enter() { ctx().say('That isn’t a country name I know — check the spelling.'); ctx().shake(); },
  end() {
    const log = store.get('dailyLog', {}); log[day] = won ? guesses.length : 'X'; store.set('dailyLog', log);
    save(); showPrompt(); drawRows();
    ctx().map.fit([target.id], 6);
    submitDaily(day, guesses.length, won, '').catch(() => {});
  },
  result(why) {
    const n = guesses.length;
    const share = `🌍 Terle mystery country ${day} — ${won ? n : 'X'}/${MAX}\n` + guesses.map(id => {
      const c = G.byId[id], p = pct(c); return c === target ? '🟩🟩🟩🟩🟩 🎉' : `${squares(p)} ${arrow(bearing(c.ll, target.ll))}`;
    }).join('\n');
    return { v: won ? MAX + 1 - n : 0, n: MAX, win: won, frac: won ? 1 - (n - 1) / MAX : 0,
      rank: won ? (n === 1 ? 'Mind reader' : n === 2 ? 'Sharp navigator' : 'Explorer') : 'Lost at sea',
      title: won ? `Found it in ${n}!` : `It was ${name(target)}.`, headline: `${won ? n : 'X'}/${MAX}`,
      stats: [[`${won ? n : 'X'}/${MAX}`, 'Guesses'], [String(dailyStreak()), 'Daily streak'], [untilTomorrow(), 'Next mystery']],
      share, againLabel: 'See board' };
  },
};
export default game;
