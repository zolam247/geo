// Road trip: connect two countries by naming the countries in between (land borders only).
import { G, $, esc, name, flag, pick } from '../state.js';
import { ctxRef } from './ctx.js';

const ctx = () => ctxRef.ctx;
let A = null, B = null, D = 0, dA = {}, dB = {}, guessed = [], limit = 0, path = [], won = false, linked = new Set();

function bfs(from) {
  const dist = { [from.id]: 0 }, q = [from.id];
  while (q.length) { const id = q.shift(); for (const n of G.byId[id].nb) if (dist[n] == null) { dist[n] = dist[id] + 1; q.push(n); } }
  return dist;
}
function choose() {
  const starts = G.pool.filter(c => c.nb.length);
  for (let t = 0; t < 400; t++) {
    const a = pick(starts), da = bfs(a);
    const ends = starts.filter(c => da[c.id] >= 3 && da[c.id] <= 6);
    if (!ends.length) continue;
    A = a; B = pick(ends); dA = da; dB = bfs(B); D = dA[B.id]; return true;
  }
  return false;
}
const onShortest = id => dA[id] != null && dB[id] != null && dA[id] + dB[id] === D;
const near = id => dA[id] != null && dB[id] != null && dA[id] + dB[id] <= D + 2;
function connected() {
  const ok = new Set([...guessed, B.id]), seen = new Set([A.id]), q = [A.id];
  while (q.length) { const id = q.shift(); if (id === B.id) return true; for (const n of G.byId[id].nb) if (ok.has(n) && !seen.has(n)) { seen.add(n); q.push(n); } }
  return false;
}
// Guessed countries joined to the start or the finish through other guesses: only these show on the map.
function linkedSet() {
  const ok = new Set([...guessed, A.id, B.id]), seen = new Set([A.id, B.id]), q = [A.id, B.id];
  while (q.length) { const id = q.shift(); for (const n of G.byId[id].nb) if (ok.has(n) && !seen.has(n)) { seen.add(n); q.push(n); } }
  return seen;
}
function onePath() { // one shortest route, for the reveal
  const out = [A.id]; let cur = A.id;
  while (cur !== B.id) { cur = G.byId[cur].nb.find(n => dB[n] === dB[cur] - 1); out.push(cur); }
  return out;
}
function show() {
  const fa = flag(A), fb = flag(B);
  ctx().prompt(`<span class="trip">${fa ? `<img src="${fa}" alt="">` : ''}<em>${esc(name(A))}</em><i>→ ${'·'.repeat(D - 1)} →</i><em>${esc(name(B))}</em>${fb ? `<img src="${fb}" alt="">` : ''}</span>
    <span><small>Shortest route has ${D - 1} ${D - 1 === 1 ? 'country' : 'countries'} in between · ${limit - guessed.length} guesses left</small></span>`, 'road');
}
function drawLog() {
  ctx().list.innerHTML = `<h2>Your route <small>${guessed.length} / ${limit} guesses</small></h2><div class="chips">${guessed.map(id => `<span class="chip ${onShortest(id) ? 'ok' : near(id) ? 'warm' : 'miss'}">${esc(name(G.byId[id]))}</span>`).join('') || '<span class="note">Type any country you think lies between them.</span>'}</div>
    <p class="note"><span class="chip ok">green</span> on a shortest route · <span class="chip warm">amber</span> close to one · <span class="chip miss">red</span> off course</p>
    ${G.state === 'done' ? `<p>Shortest route: <b>${path.map(id => esc(name(G.byId[id]))).join(' → ')}</b></p>` : ''}`;
}

const game = {
  map: 'reveal', // appears once a guess links up with the start or the finish
  title: 'Road trip', placeholder: 'Type a country in between…', input: true, autoStart: true, pausable: false, streak: false,
  score: () => `<b>${guessed.length}</b> / ${limit} guesses`,
  bestText: b => `${b.v} pts`,
  globeTotal: () => limit,
  setup() {
    guessed = []; won = false; path = []; linked = new Set();
    if (!choose()) { ctx().prompt('<span>No two connected countries here — pick another region.</span>'); G.state = 'done'; return; }
    limit = D - 1 + 4; show(); drawLog();
  },
  focus() { if (A) ctx().map.fit(G.state === 'done' ? path : [...linked], 8); else ctx().map.fit(); },
  cls(id) {
    if (!A) return null;
    if (id === A.id || id === B.id) return 'end';
    if (guessed.includes(id) && (linked.has(id) || G.state === 'done')) return onShortest(id) ? 'ok' : near(id) ? 'warm' : 'miss';
    if (G.state === 'done' && path.includes(id)) return 'route';
    return 'np';
  },
  known: id => A && (id === A.id || id === B.id || guessed.includes(id) || (G.state === 'done' && path.includes(id))),
  labels: () => A ? [A.id, B.id, ...guessed.filter(id => linked.has(id) || G.state === 'done'), ...(G.state === 'done' ? path : [])] : [],
  input(v, raw, el) {
    const c = G.lookup[v]; if (!c) return;
    if (c === A || c === B) { ctx().say(`${name(c)} is where you start or finish.`); return; }
    if (guessed.includes(c.id)) { ctx().say(`You already named ${name(c)}.`); return; }
    el.value = ''; guessed.push(c.id);
    if (onShortest(c.id)) { G.found.add(c.id); ctx().good(); ctx().say(`✓ ${name(c)} is on a shortest route.`); }
    else { G.missed.add(c.id); ctx().shake(); ctx().say(near(c.id) ? `${name(c)} is close, but not on a shortest route.` : `${name(c)} is off course.`); }
    const before = linked.size; linked = linkedSet();
    if (linked.has(c.id)) { if (before <= 2) ctx().showMap(true); ctx().say(`🗺️ ${name(c)} connects — it’s on the map.`); }
    ctx().map.paint(); ctx().map.pop(c.id); show(); drawLog(); ctx().stats();
    if (connected()) { won = true; ctx().finish('won'); }
    else if (guessed.length >= limit) ctx().finish('lost');
  },
  enter() { ctx().say('No match — check the spelling.'); ctx().shake(); },
  end() { if (A) { path = onePath(); drawLog(); ctx().showMap(true); } },
  result() {
    const used = guessed.length, par = D - 1, extra = used - par;
    const pts = won ? Math.max(10, 100 - extra * 15) : 0;
    return { v: pts, n: 0, win: won, frac: won ? Math.max(.25, 1 - extra * .15) : 0, atPar: won && extra <= 0,
      headline: won ? `${name(A)} → ${name(B)} in ${used} guesses (par ${par})` : `Didn’t reach ${name(B)}`,
      title: won ? (extra <= 0 ? 'Perfect route!' : 'You made it!') : 'Out of guesses',
      rank: won ? (extra <= 0 ? 'Navigator' : extra <= 2 ? 'Road tripper' : 'Scenic route') : 'Lost',
      stats: [[`${used}`, 'Guesses'], [String(par), 'Par'], [String(pts), 'Points']], againLabel: 'New trip' };
  },
};
export default game;
