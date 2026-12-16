// Profile page: yours (from this browser, plus your account when signed in) or a friend's (from the server).
import { G, $, CONTS, esc, fmt, store, history, flag, name, LOC } from './state.js';
import { progressOf } from './progress.js';
import { ACHIEVEMENTS, unlocked } from './achievements.js';
import { dailyStreak } from './state.js';
import { INFO, scoreText } from './home.js';
import * as online from './online.js';
import { openAccount, pitchPremium, premiumBanner, PREMIUM_PRICE } from './account.js';
import { detailedStats } from './stats.js';

const el = () => $('#profileBody');
const hours = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min` : `${Math.round(s / 60)} min`;
const modeOf = board => board.split('|')[0];
const boardLabel = board => { const [m, r, t] = board.split('|'); return [INFO[m]?.[0] || m, r && r !== 'World' ? r : r ? 'World' : '', t != null ? (+t ? t + ' min' : 'no limit') : ''].filter(Boolean).join(' · '); };

function avatarHtml(home, nameText) {
  const c = home && G.byId[home];
  const f = c && flag(c);
  return f ? `<div class="avatar"><img src="${f}" alt="${esc(name(c))}"></div>` : `<div class="avatar letter">${esc((nameText || '?')[0].toUpperCase())}</div>`;
}

function view({ nameText, home, joined, xp, games, playtime, found, foundIds, achIds, bests, isMe, streak }) {
  const p = progressOf(xp);
  const byCont = foundIds ? CONTS.map(ct => { const all = G.C.filter(c => c.ct === ct), n = all.filter(c => foundIds.has(c.id)).length; return [ct, n, all.length]; }) : null;
  const homeC = home && G.byId[home];
  el().innerHTML = `
  <section class="pcard panel">
    ${avatarHtml(home, nameText)}
    <div class="pmain"><h2></h2><p class="ptitle">${isMe && online.isPremium() ? '<span class="pbadge">★ Premium</span> ' : ''}Level ${p.level} · ${esc(p.title)}${homeC ? ` · from ${esc(name(homeC))}` : ''}</p>
      <div class="xpbar" role="img" aria-label="${p.into} of ${p.span} XP to the next level"><i style="width:${p.pct}%"></i></div>
      <p class="note">${p.xp.toLocaleString(LOC())} XP · ${p.span - p.into} XP to level ${p.level + 1}${joined ? ` · playing since ${esc(joined)}` : ''}</p></div>
    <div class="pact">${isMe ? (online.available() ? (online.me.profile ? '<button id="editProfile">Edit account</button>' : '<button id="signToSave" class="primary">Sign in to save it to an account</button>') : '') : ''}</div>
  </section>
  ${isMe && pitchPremium() ? premiumBanner(`Unlimited daily games, the daily archive, detailed stats and a ★ Premium badge — 7 days free, then from ${PREMIUM_PRICE}.`) : ''}
  <section class="pstats">${[[games, 'games played'], [hours(playtime), 'time played'], [`${found} / ${G.C.length}`, 'countries found'], [`${achIds.length} / ${ACHIEVEMENTS.length}`, 'achievements'], ...(streak != null ? [[streak + ' ✦', 'daily streak']] : [])].map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</section>
  <div class="pgrid">
    <section class="panel"><h2>Best scores</h2>${bests.length ? `<ol class="board">${bests.map(b => `<li><span class="pos">${esc(INFO[modeOf(b.k)] ? '★' : '·')}</span><span>${esc(boardLabel(b.k))}</span><b>${esc(scoreText(modeOf(b.k), b))}</b><small>${b.t ? fmt(b.t) : ''}</small></li>`).join('')}</ol>` : '<p class="note">No scores yet — play a game!</p>'}</section>
    <section class="panel"><h2>Countries found</h2>${byCont ? `<div class="bars">${byCont.map(([ct, n, a]) => `<div class="barr"><span>${esc(ct)}</span><i><s style="width:${100 * n / a}%"></s></i><em>${n}/${a}</em></div>`).join('')}</div><p class="note">Every country you’ve named or found in any game.</p>` : `<p class="big1">${found}<small> / ${G.C.length}</small></p>`}</section>
  </div>
  ${isMe && (online.isPremium() || pitchPremium()) ? detailedStats(online.isPremium()) : ''}
  <section class="panel"><h2>Achievements <small>${achIds.length} / ${ACHIEVEMENTS.length}</small></h2><div class="badges">${ACHIEVEMENTS.map(a => `<div class="badge ${achIds.includes(a.id) ? 'on' : ''}"><i>${a.icon}</i><b>${esc(a.name)}</b><span>${esc(a.desc)}</span></div>`).join('')}</div></section>`;
  el().querySelector('.pmain h2').textContent = nameText;
  $('#editProfile') && ($('#editProfile').onclick = () => openAccount());
  $('#signToSave') && ($('#signToSave').onclick = () => openAccount('up'));
}

export function localStats() {
  const h = history(), ever = new Set(store.get('ever', []));
  return { games: h.length, playtime: h.reduce((s, r) => s + (r.t || 0), 0), found: ever.size, foundIds: ever, achIds: Object.keys(unlocked()), xp: store.get('xp', 0),
    first: h.length ? new Date(h[0].d) : null };
}

export async function renderProfile(friendId) {
  $('#profileTitle').textContent = friendId ? 'Player profile' : 'Your profile';
  if (!friendId) {
    const s = localStats(), prof = online.me.profile;
    const bests = Object.entries(store.get('best', {})).map(([k, b]) => ({ k, ...b })).sort((a, b) => (INFO[modeOf(a.k)]?.[0] || '').localeCompare(INFO[modeOf(b.k)]?.[0] || ''));
    view({ nameText: prof?.username || 'Guest player', home: prof?.home || store.get('home', ''), joined: s.first ? s.first.toLocaleDateString(LOC(), { month: 'long', year: 'numeric' }) : '',
      xp: s.xp, games: s.games, playtime: s.playtime, found: s.found, foundIds: s.foundIds, achIds: s.achIds, bests, isMe: true, streak: dailyStreak() });
    return;
  }
  el().innerHTML = '<p class="note">Loading profile…</p>';
  try {
    const { profile: p, scores } = await online.playerProfile(friendId);
    if (!p) { el().innerHTML = '<p class="note">This player no longer exists.</p>'; return; }
    view({ nameText: p.username, home: p.home, joined: new Date(p.created_at).toLocaleDateString(LOC(), { month: 'long', year: 'numeric' }), xp: p.xp, games: p.games, playtime: p.playtime,
      found: p.found, foundIds: null, achIds: p.achievements || [], bests: scores.map(r => ({ k: r.board, v: r.value, n: r.total, t: r.seconds })), isMe: false, streak: null });
  } catch (e) { el().innerHTML = '<p class="note">Couldn’t load this profile right now.</p>'; }
}
