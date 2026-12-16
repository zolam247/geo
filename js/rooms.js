// Private rooms over Supabase Realtime: flags, capitals, reverse capitals or outlines, head to head.
// The player who makes the room is the host: it keeps the settings, picks the questions and decides who answered first.
import { G, $, esc, norm, name, flag, shuffle, CONTS } from './state.js';
import * as online from './online.js';
import { confetti } from './fx.js';

import { silhouette } from './map.js';

// Room settings: any player can change them in the lobby; the host keeps the official copy and shares it.
export const RGAMES = {
  flag: { label: 'Flags', ask: 'Name the country from its flag' },
  cap: { label: 'Capitals', ask: 'Name the capital' },
  rcap: { label: 'Reverse capitals', ask: 'Name the country from its capital' },
  shape: { label: 'Outlines', ask: 'Name the country from its outline' },
};
const ROUND_OPTS = [5, 10, 20, 0], SEC_OPTS = [10, 20, 30];
let cfg = { game: 'flag', region: 'World', rounds: 10, secs: 20 };
let seen = new Map(), known = new Map(); // who was here at the last check / everyone who played this game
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
    (c.game === 'flag' ? G.flags && G.flags[x.c2] : c.game === 'shape' ? !x.dot : c.game === 'cap' || c.game === 'rcap' ? !!x.cap : true));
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
    <p class="note">How it works: everyone gets the same question. The first to type the right answer wins the point.</p><p id="rmsg" class="note"></p>`;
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
function question(c) {
  if (cfg.game === 'flag') { const f = flag(c); return f ? `<img src="${f}" alt="Flag to name">` : '<p>(flag loading)</p>'; }
  if (cfg.game === 'cap') return `<p class="rq">What is the capital of <em>${esc(name(c))}</em>?</p>`;
  if (cfg.game === 'rcap') return `<p class="rq">Which country has the capital <em>${esc(c.cap)}</em>?</p>`;
  return `<div class="shapebox">${silhouette(c, 320, 220, 'sil huge') || '<div class="sil huge wait">Loading shape…</div>'}</div>`;
}
const answerText = c => cfg.game === 'cap' ? `${c.cap} (${name(c)})` : name(c);
function isRight(v) { v = norm(v); return cfg.game === 'cap' ? cur.ca.some(x => norm(x) === v) : G.lookup[v] === cur; }
function playView(c) {
  phase = 'play'; setTitle();
  const label = cfg.rounds ? `Question ${round + 1} of ${cfg.rounds}` : `Question ${round + 1}`;
  body().innerHTML = `${board()}<div class="rflag"><small>${label} · <span id="rclock">${cfg.secs}</span>s</small>${question(c)}</div>
    <input id="rq" placeholder="${cfg.game === 'cap' ? 'Type the capital…' : 'Type the country…'}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer"><p id="rmsg" class="note" role="status"></p>
    ${host && !cfg.rounds ? '<div class="row"><button id="rstop" class="ghost">End game</button></div>' : ''}`;
  fillBoardNames();
  if (cfg.game === 'shape' && body().querySelector('.wait')) { const want = c, wait = setInterval(() => { const box = body().querySelector('.shapebox'); if (!box || cur !== want) return clearInterval(wait); const svg = silhouette(c, 320, 220, 'sil huge'); if (svg) { box.innerHTML = svg; clearInterval(wait); } }, 300); }
  if ($('#rstop')) $('#rstop').onclick = () => { clearTimeout(hostTimer); ch.send({ type: 'broadcast', event: 'end', payload: { scores } }); };
  const q = $('#rq'); q.focus();
  q.oninput = () => {
    if (sent || claimed) return;
    if (isRight(q.value)) { sent = true; q.disabled = true; say('Answer sent…'); ch.send({ type: 'broadcast', event: 'claim', payload: { i: round, uid: myId() } }); }
  };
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
  claimed = false;
  ch.send({ type: 'broadcast', event: 'round', payload: { i: round, cid, scores, cfg } });
  hostTimer = setTimeout(() => { if (!claimed) { claimed = true; ch.send({ type: 'broadcast', event: 'reveal', payload: { i: round, cid } }); hostTimer = setTimeout(hostNext, 2500); } }, cfg.secs * 1000);
}
function hostClaim({ i, uid }) {
  if (!host || i !== round || claimed) return;
  claimed = true; clearTimeout(hostTimer);
  scores[uid] = (scores[uid] || 0) + 1;
  const cid = order[i % order.length];
  ch.send({ type: 'broadcast', event: 'point', payload: { i, uid, cid, scores } });
  hostTimer = setTimeout(hostNext, 2500);
}

/* ---------- everyone ---------- */
function onRound({ i, cid, scores: s, cfg: c }) { if (c) cfg = c; if (i === 0) known = new Map(players().map(p => [p.id, p.name])); round = i; cur = G.byId[cid]; scores = s || {}; claimed = false; sent = false; playView(cur); }
function onPoint({ i, uid, cid, scores: s }) {
  if (i !== round) return; claimed = true; scores = s; clearInterval(tick);
  const c = G.byId[cid], q = $('#rq'); if (q) q.disabled = true;
  body().querySelector('.rscores').outerHTML = board(); fillBoardNames();
  say(uid === myId() ? `✓ You got it — ${answerText(c)}!` : `${nameOf(uid)} got it first: ${answerText(c)}.`);
}
function onReveal({ i, cid }) {
  if (i !== round) return; claimed = true; clearInterval(tick);
  const q = $('#rq'); if (q) q.disabled = true; say(`Time’s up — it was ${answerText(G.byId[cid])}.`);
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
