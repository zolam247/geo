// Shared leaderboard, kept in the artifact's database when the page runs on claude.ai.
// Each player has one document, scores/<their id>, holding their best result per board.
import { $, esc, fmt } from './state.js';

let db = null, user = null, me = null, docs = [], onChange = () => {}, status = 'loading';

export async function initLeaderboard(changed) {
  onChange = changed;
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

export async function renderBoard(el, key, label, fmtScore) {
  if (status === 'off') { el.innerHTML = `<h2>Leaderboard</h2><p class="note">The shared leaderboard works when the game is opened on claude.ai by people it’s shared with. Your own best scores are still saved in this browser.</p>`; return; }
  if (status !== 'on') { el.innerHTML = `<h2>Leaderboard</h2><p class="note">${status === 'slow' ? 'The leaderboard is taking a while to load…' : 'Loading leaderboard…'}</p>`; return; }
  const rows = docs.filter(d => d.b && d.b[key]).map(d => ({ id: d.id, ...d.b[key] }))
    .sort((a, b) => b.v - a.v || a.t - b.t).slice(0, 10);
  let names = {};
  try { names = rows.length ? await user.profiles(rows.map(r => r.id)) : {}; } catch (e) { names = {}; }
  el.innerHTML = `<h2>Leaderboard <small>${esc(label)}</small></h2>` + (rows.length
    ? `<ol class="board">${rows.map((r, i) => `<li class="${r.id === me ? 'me' : ''}"><span class="pos">${i + 1}</span><span class="who"></span><b>${esc(fmtScore(r))}</b><small>${r.t ? fmt(r.t) : ''}</small></li>`).join('')}</ol>`
    : '<p class="note">No scores yet on this board — finish a game to claim first place.</p>');
  el.querySelectorAll('.who').forEach((s, i) => { const r = rows[i]; s.textContent = (names[r.id] && names[r.id].name) || 'Someone'; if (r.id === me) s.textContent += ' (you)'; });
}
