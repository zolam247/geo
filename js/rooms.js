// Private rooms over Supabase Realtime: flags, capitals, reverse capitals, outlines, Pin it or Higher or lower, head to head.
// The player who makes the room is the host: it keeps the settings, picks the questions and decides who answered first.
import { G, $, esc, norm, name, flag, shuffle, CONTS, distance, num, LOC } from './state.js';
import * as online from './online.js';
import { confetti } from './fx.js';

import { silhouette, features } from './map.js';
import { landFeatures } from './globe.js';

// Room settings: any player can change them in the lobby; the host keeps the official copy and shares it.
export const RGAMES = {
  flag: { label: 'Flags', ask: 'Name the country from its flag' },
  cap: { label: 'Capitals', ask: 'Name the capital' },
  rcap: { label: 'Reverse capitals', ask: 'Name the country from its capital' },
  shape: { label: 'Outlines', ask: 'Name the country from its outline' },
  pin: { label: 'Pin it', ask: 'Click the country on the map — closest wins' },
  hl: { label: 'Higher or lower', ask: 'Pick the country with more people or land' },
};
const TYPED = new Set(['flag', 'cap', 'rcap', 'shape']);
const ROUND_OPTS = [5, 10, 20, 0], SEC_OPTS = [10, 20, 30];
let cfg = { game: 'flag', region: 'World', rounds: 10, secs: 20 };
let seen = new Map(), known = new Map(); // who was here at the last check / everyone who played this game
let pins = {}, pair = null; // Pin it: everyone's click this round / Higher or lower: the two countries and what is compared
let ch = null, code = '', host = false, phase = 'lobby', round = -1, cur = null, scores = {}, order = [], used = new Set(), claimed = false, sent = false, hostTimer = 0, tick = 0, roundStart = 0, leaveHome = () => {};
const body = () => $('#roomBody');
const myId = () => online.me.user.id;
const say = m => { const e = $('#rmsg'); if (e) e.textContent = m; };
const roundsText = n => n ? `${n} questions` : 'Endless';
const cfgHtml = c => [RGAMES[c.game].label, c.region, roundsText(c.rounds), `${c.secs}s each`].map(t => `<span>${esc(t)}</span>`).join(' · ');

function players() {
  const st = ch ? ch.presenceState() : {};
  return Object.entries(st).map(([id, metas]) => ({ id, name: metas[0]?.name || 'Player', host: !!metas[0]?.host }))
    .sort((a, b) => (b.host - a.host) || a.name.localeCompare(b.name));
}
const nameOf = id => (players().find(p => p.id === id) || {}).name || 'Someone';
const newCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join('');

function poolFor(c) {
  return G.C.filter(x => (c.region === 'World' || x.ct === c.region) &&
    (c.game === 'flag' ? G.flags && G.flags[x.c2] : c.game === 'shape' || c.game === 'pin' ? !x.dot : c.game === 'hl' ? x.pop > 0 && x.area > 0 : c.game === 'cap' || c.game === 'rcap' ? !!x.cap : true));
}
function setTitle() { const h = $('#room h1'); if (h) h.textContent = `Head-to-head · ${RGAMES[cfg.game].label}`; }

/* ---------- screens ---------- */
function chips(key, opts, label) {
  return `<div class="rset"><span>${label}</span><div class="chips">${opts.map(([v, t]) =>
    `<button class="chip" data-k="${key}" data-v="${v}" aria-pressed="${String(cfg[key]) === String(v)}">${esc(t)}</button>`).join('')}</div></div>`;
}
function lobby() {
  phase = 'lobby'; setTitle();
  const ps = players(), enough = ps.length >= 2;
  body().innerHTML = `<div class="rgrid"><div class="panel"><h2>Room code</h2><div class="code">${esc(code)}</div>
      <p class="note">Friends join from the Games page with this code. 2 to 8 players.</p><button id="rcopy">Copy code</button>
      <h2 class="rph">Players <small>${ps.length}</small></h2><ul class="plist">${ps.map(p => `<li><span></span>${p.host ? '<em>host</em>' : ''}</li>`).join('')}</ul></div>
    <div class="panel"><h2>Game settings</h2><p class="note">Anyone in the room can change these. Play as many games as you like.</p>
      ${chips('game', Object.entries(RGAMES).map(([k, g]) => [k, g.label]), 'Game')}
      ${chips('region', ['World', ...CONTS].map(r => [r, r]), 'Region')}
      ${chips('rounds', ROUND_OPTS.map(n => [n, n ? String(n) : '∞']), 'Questions')}
      ${chips('secs', SEC_OPTS.map(n => [n, n + 's']), 'Time per question')}
      <button id="rstart" class="cta small" ${enough ? '' : 'disabled'}>${enough ? 'Start game' : 'Waiting for a friend…'}</button><p class="note rcfg">${cfgHtml(cfg)}</p></div></div>
    <p class="note">${cfg.game === 'pin' ? 'How it works: everyone gets the same country. Click it on the map — the closest click wins the point.' : cfg.game === 'hl' ? 'How it works: two countries, one question. The first to pick the right one wins the point — a wrong pick sits you out for that round.' : 'How it works: everyone gets the same question. The first to type the right answer wins the point.'}</p><p id="rmsg" class="note"></p>`;
  body().querySelectorAll('.plist span').forEach((s, i) => { s.textContent = ps[i].name + (ps[i].id === myId() ? ' (you)' : ''); });
  $('#rcopy').onclick = async () => { try { await navigator.clipboard.writeText(code); $('#rcopy').textContent = 'Copied!'; } catch (e) { $('#rcopy').textContent = code; } };
  body().querySelectorAll('.chip[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k, v = k === 'rounds' || k === 'secs' ? +b.dataset.v : b.dataset.v;
    const next = { ...cfg, [k]: v };
    if (host) applyCfg(next); else ch.send({ type: 'broadcast', event: 'cfgReq', payload: { cfg: next } });
  });
  $('#rstart').onclick = () => { if (host) hostStart(); else { ch.send({ type: 'broadcast', event: 'startReq', payload: {} }); say('Starting…'); } };
}
function applyCfg(next) {
  if (!RGAMES[next.game] || !(next.region === 'World' || CONTS.includes(next.region)) || !ROUND_OPTS.includes(next.rounds) || !SEC_OPTS.includes(next.secs)) return;
  if (!poolFor(next).length) return;
  cfg = next; ch.send({ type: 'broadcast', event: 'cfg', payload: { cfg } });
}
function board() {
  const ps = players();
  return `<div class="rscores">${ps.map(p => `<div class="${p.id === myId() ? 'me' : ''}"><span></span><b>${scores[p.id] || 0}</b></div>`).join('')}</div>`;
}
function fillBoardNames() { const ps = players(); body().querySelectorAll('.rscores span').forEach((s, i) => { if (ps[i]) s.textContent = ps[i].name; }); }
/* ---------- Pin it: a clickable map of the room's region ---------- */
let mapCache = { key: '', html: '', proj: null };
function roomMap() {
  const feats = features().length ? features() : landFeatures();
  const key = cfg.region + '|' + feats.length;
  if (mapCache.key === key) return mapCache;
  const W = 900, H = 470, inReg = cfg.region === 'World' ? null : new Set(G.C.filter(c => c.ct === cfg.region).map(c => c.id));
  // fit a continent to its countries' centres (overseas islands would zoom the map out to the whole world)
  const fitTo = inReg ? { type: 'MultiPoint', coordinates: G.C.filter(c => inReg.has(c.id)).map(c => [c.ll[1], c.ll[0]]) } : { type: 'Sphere' };
  const proj = d3.geoNaturalEarth1().fitExtent(inReg ? [[70, 50], [W - 70, H - 50]] : [[10, 10], [W - 10, H - 10]], fitTo), path = d3.geoPath(proj);
  const html = `<svg class="rmap" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map — click the country"><rect class="sea" width="${W}" height="${H}"/>
    ${feats.map(f => `<path data-id="${f.id}" class="${!inReg || inReg.has(f.id) ? 'in' : 'out'}" d="${path(f) || ''}"/>`).join('')}<g class="pins"></g></svg>`;
  mapCache = { key, html, proj };
  return mapCache;
}
function wirePinMap() {
  const svg = body().querySelector('.rmap'); if (!svg) return;
  svg.onclick = e => {
    if (sent || claimed) return;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse()), ll = mapCache.proj.invert([p.x, p.y]);
    if (!ll) return;
    const hitId = e.target.closest('path[data-id]')?.dataset.id, c = hitId && G.byId[hitId];
    const km = c === cur ? 0 : Math.round(c ? distance(c.ll, cur.ll) : distance([ll[1], ll[0]], cur.ll));
    sent = true; drawPin(myId(), ll, true);
    say(km === 0 ? '◎ Right on it! Waiting for the others…' : `${km.toLocaleString(LOC())} km away. Waiting for the others…`);
    ch.send({ type: 'broadcast', event: 'pin', payload: { i: round, uid: myId(), km, ll } });
  };
}
function drawPin(uid, ll, me) {
  const g = body().querySelector('.rmap .pins'); if (!g || !mapCache.proj) return;
  const [x, y] = mapCache.proj(ll);
  g.insertAdjacentHTML('beforeend', `<circle cx="${x}" cy="${y}" r="7" class="${me ? 'me' : 'them'}"/>`);
}
/* ---------- Higher or lower ---------- */
const METRIC = { pop: ['Which has more people?', c => c.pop, v => num(v) + ' people'], area: ['Which is bigger?', c => c.area, v => num(v) + ' km²'] };

function question(c) {
  if (cfg.game === 'pin') return `<p class="rq">Click on <em>${esc(name(c))}</em></p>${roomMap().html}`;
  if (cfg.game === 'hl') { const [q] = METRIC[pair.m]; return `<p class="rq">${esc(q)}</p><div class="rhl">${[pair.a, pair.b].map(x => `<button class="rpick" data-pick="${x.id}">${flag(x) ? `<img src="${flag(x)}" alt="">` : ''}<b>${esc(name(x))}</b><small class="rval"></small></button>`).join('')}</div>`; }
  if (cfg.game === 'flag') { const f = flag(c); return f ? `<img src="${f}" alt="Flag to name">` : '<p>(flag loading)</p>'; }
  if (cfg.game === 'cap') return `<p class="rq">What is the capital of <em>${esc(name(c))}</em>?</p>`;
  if (cfg.game === 'rcap') return `<p class="rq">Which country has the capital <em>${esc(c.cap)}</em>?</p>`;
  return `<div class="shapebox">${silhouette(c, 320, 220, 'sil huge') || '<div class="sil huge wait">Loading shape…</div>'}</div>`;
}
const answerText = c => cfg.game === 'cap' ? `${c.cap} (${name(c)})` : cfg.game === 'hl' && pair ? name(METRIC[pair.m][1](pair.a) >= METRIC[pair.m][1](pair.b) ? pair.a : pair.b) : name(c);
function isRight(v) { v = norm(v); return cfg.game === 'cap' ? cur.ca.some(x => norm(x) === v) : G.lookup[v] === cur; }
function playView(c) {
  phase = 'play'; setTitle();
  const label = cfg.rounds ? `Question ${round + 1} of ${cfg.rounds}` : `Question ${round + 1}`;
  body().innerHTML = `${board()}<div class="rflag ${cfg.game}"><small>${label} · <span id="rclock">${cfg.secs}</span>s</small>${question(c)}</div>
    ${TYPED.has(cfg.game) ? `<input id="rq" placeholder="${cfg.game === 'cap' ? 'Type the capital…' : 'Type the country…'}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer">` : ''}<p id="rmsg" class="note" role="status"></p>
    ${host && !cfg.rounds ? '<div class="row"><button id="rstop" class="ghost">End game</button></div>' : ''}`;
  fillBoardNames();
  if (cfg.game === 'shape' && body().querySelector('.wait')) { const want = c, wait = setInterval(() => { const box = body().querySelector('.shapebox'); if (!box || cur !== want) return clearInterval(wait); const svg = silhouette(c, 320, 220, 'sil huge'); if (svg) { box.innerHTML = svg; clearInterval(wait); } }, 300); }
  if ($('#rstop')) $('#rstop').onclick = () => { clearTimeout(hostTimer); ch.send({ type: 'broadcast', event: 'end', payload: { scores } }); };
  const q = $('#rq');
  if (q) {
    q.focus();
    q.oninput = () => {
      if (sent || claimed) return;
      if (isRight(q.value)) { sent = true; q.disabled = true; say('Answer sent…'); ch.send({ type: 'broadcast', event: 'claim', payload: { i: round, uid: myId() } }); }
    };
  }
  if (cfg.game === 'pin') wirePinMap();
  if (cfg.game === 'hl') body().querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
    if (sent || claimed) return;
    const [, val] = METRIC[pair.m], mine = G.byId[b.dataset.pick], other = mine === pair.a ? pair.b : pair.a;
    sent = true; body().querySelectorAll('[data-pick]').forEach(x => x.disabled = true); b.classList.add('chosen');
    if (val(mine) >= val(other)) { say('Answer sent…'); ch.send({ type: 'broadcast', event: 'claim', payload: { i: round, uid: myId() } }); }
    else { b.classList.add('wrong'); say('Wrong pick — you sit out this round.'); ch.send({ type: 'broadcast', event: 'wrong', payload: { i: round, uid: myId() } }); }
  });
  clearInterval(tick); roundStart = Date.now();
  tick = setInterval(() => { const e = $('#rclock'); if (e) e.textContent = Math.max(0, cfg.secs - Math.floor((Date.now() - roundStart) / 1000)); }, 250);
}
function endView(final, leftName = '') {
  phase = 'end'; clearInterval(tick); clearTimeout(hostTimer);
  const here = new Set(players().map(p => p.id));
  for (const p of players()) known.set(p.id, p.name);
  const ps = [...known].map(([id, nm]) => ({ id, name: nm, s: final[id] || 0, gone: !here.has(id) })).sort((a, b) => b.s - a.s);
  const top = ps[0]?.s ?? 0, winners = ps.filter(p => p.s === top);
  const iWon = leftName ? here.size === 1 : winners.length === 1 && winners[0].id === myId();
  const alone = here.size < 2;
  body().innerHTML = `<div class="panel rend">${leftName ? `<p class="rleft" role="alert"><b></b> left the game</p>` : ''}<h2>${leftName ? (alone ? 'Game ended' : 'Game over') : winners.length > 1 ? 'It’s a draw!' : iWon ? 'You win!' : 'Game over'}</h2>
    <p class="note">${cfgHtml(cfg)}</p>
    <ol class="board">${ps.map((p, i) => `<li class="${p.id === myId() ? 'me' : ''}"><span class="pos">${i + 1}</span><span class="who"></span><b>${p.s}</b><small>points</small></li>`).join('')}</ol>
    <div class="row">${alone ? '' : '<button id="ragain" class="primary">Rematch</button>'}<button id="rlobby">${alone ? 'Back to the room' : 'Change game'}</button></div>${alone ? '<p class="note">Share the room code to play again with someone else.</p>' : ''}</div>`;
  body().querySelectorAll('.who').forEach((s, i) => { s.textContent = ps[i].name + (ps[i].id === myId() ? ' (you)' : '') + (ps[i].gone ? ' — left' : ''); });
  if (leftName) body().querySelector('.rleft b').textContent = leftName;
  if (iWon && !leftName) confetti(180);
  if (ps.length >= 2 && !leftName) online.recordH2H(iWon).catch(() => {});
  if (alone) { $('#rlobby').onclick = () => { scores = {}; lobby(); }; return; }
  $('#ragain').onclick = () => { if (host) hostStart(); else ch.send({ type: 'broadcast', event: 'startReq', payload: {} }); };
  $('#rlobby').onclick = () => { if (host) { scores = {}; ch.send({ type: 'broadcast', event: 'lobby', payload: {} }); } else ch.send({ type: 'broadcast', event: 'lobbyReq', payload: {} }); };
}

/* ---------- host ---------- */
function hostStart() {
  if (players().length < 2) return;
  scores = {}; round = -1; used = new Set();
  const pool = poolFor(cfg);
  order = shuffle(pool).slice(0, cfg.rounds || pool.length).map(c => c.id);
  hostNext();
}
function hostNext() {
  clearTimeout(hostTimer); round++;
  if (cfg.rounds && round >= cfg.rounds) { ch.send({ type: 'broadcast', event: 'end', payload: { scores } }); return; }
  if (!cfg.rounds && round % order.length === 0 && round) order = shuffle(poolFor(cfg)).map(c => c.id); // endless: reshuffle when every country was asked
  const cid = order[round % order.length];
  claimed = false; pins = {};
  let extra = {};
  if (cfg.game === 'hl') { // a second country with a different value, and what to compare
    const m = Math.random() < .5 ? 'pop' : 'area', val = METRIC[m][1], pool = poolFor(cfg).filter(x => x.id !== cid && val(x) && val(x) !== val(G.byId[cid]));
    extra = { cid2: shuffle(pool)[0]?.id, m };
  }
  ch.send({ type: 'broadcast', event: 'round', payload: { i: round, cid, scores, cfg, ...extra } });
  hostTimer = setTimeout(() => {
    if (claimed) return;
    if (cfg.game === 'pin') { resolvePins(round); return; }
    claimed = true; ch.send({ type: 'broadcast', event: 'reveal', payload: { i: round, cid } }); hostTimer = setTimeout(hostNext, 2500);
  }, cfg.secs * 1000);
}
function hostClaim({ i, uid }) {
  if (!host || i !== round || claimed) return;
  claimed = true; clearTimeout(hostTimer);
  scores[uid] = (scores[uid] || 0) + 1;
  const cid = order[i % order.length];
  ch.send({ type: 'broadcast', event: 'point', payload: { i, uid, cid, scores } });
  hostTimer = setTimeout(hostNext, 2500);
}

// Pin it: once everyone has clicked (or time is up), the closest click wins the point
// Higher or lower: if every player picked wrong, show the answer straight away
function hostWrong({ i, uid }) {
  if (!host || i !== round || claimed) return;
  pins[uid] = { wrong: true };
  if (players().every(p => pins[p.id])) { claimed = true; clearTimeout(hostTimer); ch.send({ type: 'broadcast', event: 'reveal', payload: { i, cid: order[i % order.length] } }); hostTimer = setTimeout(hostNext, 2500); }
}
function hostPin({ i, uid, km, ll }) {
  if (!host || i !== round || claimed || pins[uid]) return;
  pins[uid] = { km, ll };
  if (players().every(p => pins[p.id])) resolvePins(i);
}
function resolvePins(i) {
  if (claimed) return; claimed = true; clearTimeout(hostTimer);
  const vals = Object.values(pins).map(p => p.km), best = vals.length ? Math.min(...vals) : null;
  const winners = Object.entries(pins).filter(([, p]) => p.km === best).map(([u]) => u);
  for (const u of winners) scores[u] = (scores[u] || 0) + 1;
  ch.send({ type: 'broadcast', event: 'pins', payload: { i, cid: order[i % order.length], pins, winners, scores } });
  hostTimer = setTimeout(hostNext, 3500);
}

/* ---------- everyone ---------- */
function onPins({ i, cid, pins: all, winners, scores: s }) {
  if (i !== round) return; claimed = true; scores = s; clearInterval(tick);
  const svg = body().querySelector('.rmap');
  if (svg) { svg.querySelector(`path[data-id="${cid}"]`)?.classList.add('tgt'); svg.querySelector('.pins').innerHTML = ''; for (const [u, p] of Object.entries(all)) drawPin(u, p.ll, u === myId()); }
  body().querySelector('.rscores').outerHTML = board(); fillBoardNames();
  const parts = Object.entries(all).sort((a, b) => a[1].km - b[1].km).map(([u, p]) => `${u === myId() ? 'You' : nameOf(u)}: ${p.km ? p.km.toLocaleString(LOC()) + ' km' : 'bullseye'}`);
  say(!winners.length ? `Nobody clicked — it was ${name(G.byId[cid])}.` : `${winners.includes(myId()) ? '✓ Closest!' : `${winners.map(nameOf).join(' and ')} closest.`} ${parts.join(' · ')}`);
}
function onRound({ i, cid, cid2, m, scores: s, cfg: c }) { if (c) cfg = c; if (i === 0) known = new Map(players().map(p => [p.id, p.name])); round = i; cur = G.byId[cid]; pair = cid2 ? { a: G.byId[cid], b: G.byId[cid2], m } : null; scores = s || {}; claimed = false; sent = false; playView(cur); }
function onPoint({ i, uid, cid, scores: s }) {
  if (i !== round) return; claimed = true; scores = s; clearInterval(tick);
  const c = G.byId[cid], q = $('#rq'); if (q) q.disabled = true;
  body().querySelector('.rscores').outerHTML = board(); fillBoardNames();
  showValues();
  say(uid === myId() ? `✓ You got it — ${answerText(c)}!` : `${nameOf(uid)} got it first: ${answerText(c)}.`);
}
function onReveal({ i, cid }) {
  if (i !== round) return; claimed = true; clearInterval(tick);
  const q = $('#rq'); if (q) q.disabled = true; showValues(); say(`Time’s up — it was ${answerText(G.byId[cid])}.`);
}
function showValues() { // Higher or lower: reveal both numbers
  if (cfg.game !== 'hl' || !pair) return;
  const [, val, fmtv] = METRIC[pair.m], win = val(pair.a) >= val(pair.b) ? pair.a : pair.b;
  body().querySelectorAll('[data-pick]').forEach(b => { const c = G.byId[b.dataset.pick]; b.disabled = true; b.querySelector('.rval').textContent = fmtv(val(c)); b.classList.toggle('right', c === win); });
}

async function join(c, asHost) {
  await leave();
  code = c; host = asHost; phase = 'lobby'; scores = {}; seen = new Map(); known = new Map(); if (asHost) cfg = { game: 'flag', region: 'World', rounds: 10, secs: 20 };
  $('#roomCode').textContent = code;
  body().innerHTML = '<p class="note">Connecting…</p>';
  ch = online.sb.channel('room-' + code, { config: { presence: { key: myId() }, broadcast: { self: true } } });
  ch.on('presence', { event: 'sync' }, () => {
    const now = players(), ids = new Set(now.map(p => p.id));
    const gone = [...seen].filter(([id]) => !ids.has(id) && id !== myId());
    seen = new Map(now.map(p => [p.id, { name: p.name, host: p.host }]));
    if (phase === 'play') for (const p of now) known.set(p.id, p.name);
    if (host) ch.send({ type: 'broadcast', event: 'cfg', payload: { cfg } }); // newcomers get the current settings
    const goneNames = gone.map(([, p]) => p.name).join(', ');
    if (!host && gone.some(([, p]) => p.host)) { // the host is the room: without it, everything stops
      phase = 'end'; clearInterval(tick);
      body().innerHTML = '<div class="panel"><p class="rleft" role="alert"><b></b> left the game</p><h2>The host left</h2><p class="note">This room has closed. Make a new one from the Games page.</p></div>';
      body().querySelector('.rleft b').textContent = gone.find(([, p]) => p.host)[1].name;
      return;
    }
    if (phase === 'play' && gone.length && now.length < 2) { endView(scores, goneNames); return; } // the other player left: end the game
    if (phase === 'lobby') { lobby(); if (gone.length) say(`${goneNames} left the room.`); }
    else if (phase === 'play') { const r = body().querySelector('.rscores'); if (r) { r.outerHTML = board(); fillBoardNames(); } if (gone.length) say(`${goneNames} left the game.`); }
    else if (phase === 'end' && gone.length && now.length < 2 && $('#ragain')) endView(scores, goneNames);
  });
  ch.on('broadcast', { event: 'round' }, ({ payload }) => onRound(payload));
  ch.on('broadcast', { event: 'claim' }, ({ payload }) => hostClaim(payload));
  ch.on('broadcast', { event: 'pin' }, ({ payload }) => hostPin(payload));
  ch.on('broadcast', { event: 'wrong' }, ({ payload }) => hostWrong(payload));
  ch.on('broadcast', { event: 'pins' }, ({ payload }) => onPins(payload));
  ch.on('broadcast', { event: 'point' }, ({ payload }) => onPoint(payload));
  ch.on('broadcast', { event: 'reveal' }, ({ payload }) => onReveal(payload));
  ch.on('broadcast', { event: 'end' }, ({ payload }) => endView(payload.scores || {}));
  ch.on('broadcast', { event: 'lobby' }, () => { scores = {}; lobby(); });
  ch.on('broadcast', { event: 'cfg' }, ({ payload }) => { if (payload?.cfg) { cfg = payload.cfg; if (phase === 'lobby') lobby(); else setTitle(); } });
  ch.on('broadcast', { event: 'cfgReq' }, ({ payload }) => { if (host && phase !== 'play' && payload?.cfg) applyCfg(payload.cfg); });
  ch.on('broadcast', { event: 'startReq' }, () => { if (host && phase !== 'play') hostStart(); });
  ch.on('broadcast', { event: 'lobbyReq' }, () => { if (host && phase === 'end') { scores = {}; ch.send({ type: 'broadcast', event: 'lobby', payload: {} }); } });
  ch.subscribe(async status => {
    if (status === 'SUBSCRIBED') {
      if (!asHost && phase === 'lobby') {
        // a joiner checks that the room exists (someone is hosting it) before settling in
        setTimeout(() => { if (ch && !players().some(p => p.host)) { body().innerHTML = `<div class="panel"><h2>No room called ${esc(code)}</h2><p class="note">Check the code with your friend, or make a room yourself.</p></div>`; leave(); } }, 3000);
      }
      await ch.track({ name: online.me.profile.username, host: asHost });
    } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') body().innerHTML = '<p class="note">Couldn’t connect to the room. Check your connection and try again.</p>';
  });
}
export async function leave() {
  clearTimeout(hostTimer); clearInterval(tick);
  if (ch) { const c = ch; ch = null; try { await c.untrack(); } catch (e) { /* ignore */ } online.sb.removeChannel(c); }
}

export function initRooms(goHome) {
  leaveHome = goHome;
  addEventListener('pagehide', () => { if (ch) { try { ch.untrack(); } catch (e) { /* closing */ } } }); // closing the tab tells the others right away
  $('#roomHome').onclick = async () => { await leave(); leaveHome(); };
}
export function createRoom(show) { show(); join(newCode(), true); }
export function joinRoom(c, show) { show(); join(c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5), false); }
