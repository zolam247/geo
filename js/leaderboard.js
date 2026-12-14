// Shared leaderboard. Two back ends:
//  - on the public site: Supabase accounts (see online.js)
//  - on claude.ai: the artifact's own database, one document per player (scores/<their id>)
import { $, esc, fmt } from './state.js';
import * as online from './online.js';

let db = null, user = null, me = null, docs = [], onChange = () => {}, status = 'loading';

export async function initLeaderboard(changed) {
  onChange = changed;
  if (online.available()) { status = 'online'; onChange(); return; }
  const cl = window.claude;
  if (!cl || !cl.use) { status = 'off'; onChange(); return; }
  try {
    [db, user] = await Promise.all([cl.use('db'), cl.use('user')]);
    if (!db || !user) { status = 'off'; onChange(); return; }
    me = await user.id();
    const timer = setTimeout(() => { if (status === 'loading') { status = 'slow'; onChange(); } }, 10000);
    db.collection('scores').onSnapshot(snap => {
      clearTimeout(timer); status = 'on';
      docs = snap.docs.map(d => ({ id: d.id, ...(d.data() || {}) }));
      onChange();
    }, () => { clearTimeout(timer); status = 'off'; onChange(); });
  } catch (e) { status = 'off'; onChange(); }
}

let writing = Promise.resolve();
export function submitScore(key, rec) {
  if (status === 'online') { online.submitOnline(key, rec).catch(() => {}); return; }
  if (!db || !me) return;
  writing = writing.then(async () => {
    try {
      const ref = db.doc('scores/' + me), snap = await ref.get();
      const data = snap.exists ? { ...snap.data() } : {};
      const b = { ...(data.b || {}) }, old = b[key];
      if (old && (old.v > rec.v || (old.v === rec.v && old.t <= rec.t))) return;
      b[key] = { v: rec.v, t: rec.t, n: rec.n || 0, d: Date.now() };
      await ref.set({ b });
    } catch (e) { /* not allowed to write here (viewer access) — keep the local best */ }
  });
}

function list(el, label, rows, fmtScore, myId) {
  el.innerHTML = `<h2>Leaderboard <small>${esc(label)}</small></h2>` + (rows.length
    ? `<ol class="board">${rows.map((r, i) => `<li class="${r.id === myId ? 'me' : ''}"><span class="pos">${i + 1}</span><span class="who"></span><b>${esc(fmtScore(r))}</b><small>${r.t ? fmt(r.t) : ''}</small></li>`).join('')}</ol>`
    : '<p class="note">No scores yet on this board — finish a game to claim first place.</p>');
  el.querySelectorAll('.who').forEach((s, i) => { s.textContent = rows[i].name + (rows[i].id === myId ? ' (you)' : ''); });
}

let seq = 0;
export async function renderBoard(el, key, label, fmtScore) {
  const mine = ++seq;
  if (status === 'online') {
    el.innerHTML = `<h2>Leaderboard <small>${esc(label)}</small></h2><p class="note">Loading…</p>`;
    try {
      const rows = await online.topScores(key);
      if (mine !== seq) return;
      list(el, label, rows, fmtScore, online.me.user?.id);
      if (!online.me.profile) el.insertAdjacentHTML('beforeend', '<p class="note">Sign in to put your scores on the board.</p>');
    } catch (e) { el.innerHTML = `<h2>Leaderboard</h2><p class="note">Couldn’t load the leaderboard right now.</p>`; }
    return;
  }
  if (status === 'off') { el.innerHTML = `<h2>Leaderboard</h2><p class="note">The shared leaderboard isn’t available here. Your own best scores are still saved in this browser.</p>`; return; }
  if (status !== 'on') { el.innerHTML = `<h2>Leaderboard</h2><p class="note">${status === 'slow' ? 'The leaderboard is taking a while to load…' : 'Loading leaderboard…'}</p>`; return; }
  const rows = docs.filter(d => d.b && d.b[key]).map(d => ({ id: d.id, ...d.b[key] })).sort((a, b) => b.v - a.v || a.t - b.t).slice(0, 10);
  let names = {};
  try { names = rows.length ? await user.profiles(rows.map(r => r.id)) : {}; } catch (e) { names = {}; }
  if (mine !== seq) return;
  rows.forEach(r => { r.name = (names[r.id] && names[r.id].name) || 'Someone'; });
  list(el, label, rows, fmtScore, me);
}

// Every player's best on every board, for the Leaderboard page: [{ id, name, board, v, n, t, me }]
export async function allRecords() {
  if (status === 'online') {
    const rows = await online.allScores();
    const myId = online.me.user?.id;
    return rows.map(r => ({ ...r, me: r.id === myId }));
  }
  if (status === 'on') {
    const out = [];
    for (const d of docs) for (const [board, r] of Object.entries(d.b || {})) out.push({ id: d.id, board, v: r.v, n: r.n, t: r.t, me: d.id === me });
    let names = {};
    try { const ids = [...new Set(out.map(r => r.id))]; names = ids.length ? await user.profiles(ids) : {}; } catch (e) { names = {}; }
    out.forEach(r => { r.name = (names[r.id] && names[r.id].name) || 'Someone'; });
    return out;
  }
  return null; // no shared board here
}
export const boardStatus = () => status;
