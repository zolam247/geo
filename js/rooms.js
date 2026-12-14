// Private rooms and head-to-head flags, over Supabase Realtime.
// The player who makes the room is the host: it picks the flags and decides who answered first.
import { G, $, esc, norm, name, flag, shuffle } from './state.js';
import * as online from './online.js';
import { confetti } from './fx.js';

const ROUNDS = 10, ROUND_SECS = 20;
let ch = null, code = '', host = false, phase = 'lobby', round = -1, cur = null, scores = {}, order = [], claimed = false, sent = false, hostTimer = 0, tick = 0, roundStart = 0, leaveHome = () => {};
const body = () => $('#roomBody');
const myId = () => online.me.user.id;
const say = m => { const e = $('#rmsg'); if (e) e.textContent = m; };

function players() {
  const st = ch ? ch.presenceState() : {};
  return Object.entries(st).map(([id, metas]) => ({ id, name: metas[0]?.name || 'Player', host: !!metas[0]?.host }))
    .sort((a, b) => (b.host - a.host) || a.name.localeCompare(b.name));
}
const nameOf = id => (players().find(p => p.id === id) || {}).name || 'Someone';
const newCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join('');

/* ---------- screens ---------- */
function lobby() {
  phase = 'lobby';
  const ps = players();
  body().innerHTML = `<div class="rgrid"><div class="panel"><h2>Room code</h2><div class="code">${esc(code)}</div>
      <p class="note">Friends join from the home page with this code. 2 to 8 players.</p><button id="rcopy">Copy code</button></div>
    <div class="panel"><h2>Players <small>${ps.length}</small></h2><ul class="plist">${ps.map(p => `<li><span></span>${p.host ? '<em>host</em>' : ''}</li>`).join('')}</ul>
      ${host ? `<button id="rstart" class="cta small" ${ps.length < 2 ? 'disabled' : ''}>${ps.length < 2 ? 'Waiting for a friend…' : 'Start — 10 flags'}</button>` : '<p class="note">Waiting for the host to start…</p>'}</div></div>
    <p class="note">How it works: everyone sees the same flag. The first to type the right country wins the point. ${ROUND_SECS} seconds per flag.</p><p id="rmsg" class="note"></p>`;
  body().querySelectorAll('.plist span').forEach((s, i) => { s.textContent = ps[i].name + (ps[i].id === myId() ? ' (you)' : ''); });
  $('#rcopy').onclick = async () => { try { await navigator.clipboard.writeText(code); $('#rcopy').textContent = 'Copied!'; } catch (e) { $('#rcopy').textContent = code; } };
  if (host && $('#rstart')) $('#rstart').onclick = hostStart;
}
function board() {
  const ps = players();
  return `<div class="rscores">${ps.map(p => `<div class="${p.id === myId() ? 'me' : ''}"><span></span><b>${scores[p.id] || 0}</b></div>`).join('')}</div>`;
}
function fillBoardNames() { const ps = players(); body().querySelectorAll('.rscores span').forEach((s, i) => { if (ps[i]) s.textContent = ps[i].name; }); }
function playView(c) {
  phase = 'play';
  const f = flag(c);
  body().innerHTML = `${board()}<div class="rflag"><small>Flag ${round + 1} of ${ROUNDS} · <span id="rclock">${ROUND_SECS}</span>s</small>${f ? `<img src="${f}" alt="Flag to name">` : '<p>(flag loading)</p>'}</div>
    <input id="rq" placeholder="Type the country…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer"><p id="rmsg" class="note" role="status"></p>`;
  fillBoardNames();
  const q = $('#rq'); q.focus();
  q.oninput = () => {
    if (sent || claimed) return;
    if (G.lookup[norm(q.value)] === cur) { sent = true; q.disabled = true; say('Answer sent…'); ch.send({ type: 'broadcast', event: 'claim', payload: { i: round, uid: myId() } }); }
  };
  clearInterval(tick); roundStart = Date.now();
  tick = setInterval(() => { const e = $('#rclock'); if (e) e.textContent = Math.max(0, ROUND_SECS - Math.floor((Date.now() - roundStart) / 1000)); }, 250);
}
function endView(final) {
  phase = 'end'; clearInterval(tick);
  const ps = players().map(p => ({ ...p, s: final[p.id] || 0 })).sort((a, b) => b.s - a.s);
  const top = ps[0]?.s ?? 0, winners = ps.filter(p => p.s === top);
  const iWon = winners.length === 1 && winners[0].id === myId();
  body().innerHTML = `<div class="panel rend"><h2>${winners.length > 1 ? 'It’s a draw!' : iWon ? 'You win!' : 'Game over'}</h2>
    <ol class="board">${ps.map((p, i) => `<li class="${p.id === myId() ? 'me' : ''}"><span class="pos">${i + 1}</span><span class="who"></span><b>${p.s}</b><small>points</small></li>`).join('')}</ol>
    <div class="row">${host ? '<button id="ragain" class="primary">Play again</button>' : '<p class="note">The host can start another game.</p>'}</div></div>`;
  body().querySelectorAll('.who').forEach((s, i) => { s.textContent = ps[i].name + (ps[i].id === myId() ? ' (you)' : ''); });
  if (iWon) confetti(180);
  if (ps.length >= 2) online.recordH2H(iWon).catch(() => {});
  if (host) $('#ragain').onclick = () => { scores = {}; lobby(); ch.send({ type: 'broadcast', event: 'lobby', payload: {} }); };
}

/* ---------- host ---------- */
function hostStart() {
  scores = {}; round = -1;
  order = shuffle(G.C.filter(c => G.flags && G.flags[c.c2])).slice(0, ROUNDS).map(c => c.id);
  hostNext();
}
function hostNext() {
  clearTimeout(hostTimer); round++;
  if (round >= ROUNDS) { ch.send({ type: 'broadcast', event: 'end', payload: { scores } }); return; }
  claimed = false;
  ch.send({ type: 'broadcast', event: 'round', payload: { i: round, cid: order[round], scores } });
  hostTimer = setTimeout(() => { if (!claimed) { claimed = true; ch.send({ type: 'broadcast', event: 'reveal', payload: { i: round, cid: order[round] } }); hostTimer = setTimeout(hostNext, 2500); } }, ROUND_SECS * 1000);
}
function hostClaim({ i, uid }) {
  if (!host || i !== round || claimed) return;
  claimed = true; clearTimeout(hostTimer);
  scores[uid] = (scores[uid] || 0) + 1;
  ch.send({ type: 'broadcast', event: 'point', payload: { i, uid, cid: order[i], scores } });
  hostTimer = setTimeout(hostNext, 2500);
}

/* ---------- everyone ---------- */
function onRound({ i, cid, scores: s }) { round = i; cur = G.byId[cid]; scores = s || {}; claimed = false; sent = false; playView(cur); }
function onPoint({ i, uid, cid, scores: s }) {
  if (i !== round) return; claimed = true; scores = s; clearInterval(tick);
  const c = G.byId[cid], q = $('#rq'); if (q) q.disabled = true;
  body().querySelector('.rscores').outerHTML = board(); fillBoardNames();
  say(uid === myId() ? `✓ You got it — ${name(c)}!` : `${nameOf(uid)} got it first: ${name(c)}.`);
}
function onReveal({ i, cid }) {
  if (i !== round) return; claimed = true; clearInterval(tick);
  const q = $('#rq'); if (q) q.disabled = true; say(`Time’s up — it was ${name(G.byId[cid])}.`);
}

async function join(c, asHost) {
  await leave();
  code = c; host = asHost; phase = 'lobby'; scores = {};
  $('#roomCode').textContent = code;
  body().innerHTML = '<p class="note">Connecting…</p>';
  ch = online.sb.channel('room-' + code, { config: { presence: { key: myId() }, broadcast: { self: true } } });
  ch.on('presence', { event: 'sync' }, () => {
    if (phase === 'lobby') lobby(); else if (phase === 'play') { const r = body().querySelector('.rscores'); if (r) { r.outerHTML = board(); fillBoardNames(); } }
    if (!host && phase !== 'lobby' && !players().some(p => p.host)) { phase = 'end'; clearInterval(tick); body().innerHTML = '<div class="panel"><h2>The host left</h2><p class="note">This room has closed. Make a new one from the home page.</p></div>'; }
  });
  ch.on('broadcast', { event: 'round' }, ({ payload }) => onRound(payload));
  ch.on('broadcast', { event: 'claim' }, ({ payload }) => hostClaim(payload));
  ch.on('broadcast', { event: 'point' }, ({ payload }) => onPoint(payload));
  ch.on('broadcast', { event: 'reveal' }, ({ payload }) => onReveal(payload));
  ch.on('broadcast', { event: 'end' }, ({ payload }) => endView(payload.scores || {}));
  ch.on('broadcast', { event: 'lobby' }, () => { scores = {}; lobby(); });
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
  $('#roomHome').onclick = async () => { await leave(); leaveHome(); };
}
export function createRoom(show) { show(); join(newCode(), true); }
export function joinRoom(c, show) { show(); join(c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5), false); }
