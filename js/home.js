// Home menu: game cards, region / timer chips, leaderboard, history and achievements.
import { G, $, CONTS, CLASSIC, EXTRA, TIMERS, esc, fmt, getBest, getResult, saveSettings, boardKey, history, usesRegion, usesTimer, LOC, name, dec } from './state.js';
import { showResult } from './globe.js';
import { ONCE_A_DAY, playedToday, selectMode } from './state.js';
import { pitchPremium, premiumBanner, PREMIUM_PRICE } from './account.js';
import { progressOf } from './progress.js';
import { renderAchievements } from './achievements.js';
import { dailyStreak } from './state.js';
import { store, today, seeded, num, flag } from './state.js';

const I = {
  type: '<rect x="3" y="7" width="34" height="22" rx="4"/><path d="M9 13h2M15 13h2M21 13h2M27 13h2M9 19h2M15 19h2M21 19h2M27 19h2M12 24h16"/>',
  click: '<path d="M12 6l16 9-7 2 5 9-4 2-5-9-5 5z"/><circle cx="31" cy="30" r="4"/>',
  cap: '<path d="M20 4l3.5 8 8.5.8-6.4 5.6 1.9 8.4L20 22.4l-7.5 4.4 1.9-8.4L8 12.8l8.5-.8z"/><path d="M20 30v6M14 36h12"/>',
  rcap: '<path d="M6 20h22M22 13l7 7-7 7"/><circle cx="33" cy="20" r="3"/><path d="M6 10l2 4 4 .4-3 2.6 1 4-4-2.2-4 2.2 1-4-3-2.6 4-.4z" transform="translate(2 -4) scale(.8)"/>',
  flag: '<path d="M8 36V5"/><path d="M8 6c6-3 10 3 16 0s9-1 9-1v16s-3-2-9 1-10-3-16 0"/>',
  daily: '<rect x="5" y="8" width="30" height="27" rx="4"/><path d="M5 15h30M13 4v7M27 4v7"/><path d="M17 22a3 3 0 1 1 4 3c-1 .6-1 1.2-1 2M20 31v.5"/>',
  borders: '<path d="M4 10l10-4 6 6v14l-8 6-8-4z"/><path d="M20 12l10-4 6 8-2 12-8 4-6-6z"/>',
  hl: '<path d="M12 32V8M5 15l7-7 7 7"/><path d="M28 8v24M21 25l7 7 7-7"/>',
  chain: '<rect x="3" y="14" width="18" height="12" rx="6"/><rect x="19" y="14" width="18" height="12" rx="6"/>',
  speed: '<circle cx="20" cy="22" r="14"/><path d="M20 22l6-6M16 4h8M20 4v4"/>',
  shapes: '<path d="M8 12l8-5 7 4 9-2 3 9-4 6 2 8-8 3-6-4-8 3-5-7 3-6z" stroke-dasharray="3 2"/>',
  sorter: '<rect x="4" y="6" width="14" height="12" rx="3"/><rect x="22" y="6" width="14" height="12" rx="3"/><rect x="4" y="22" width="14" height="12" rx="3"/><rect x="22" y="22" width="14" height="12" rx="3"/>',
  locate: '<path d="M20 36s-11-10-11-19a11 11 0 0 1 22 0c0 9-11 19-11 19z"/><circle cx="20" cy="17" r="4"/>',
  memory: '<rect x="4" y="8" width="14" height="24" rx="3"/><rect x="22" y="8" width="14" height="24" rx="3"/><path d="M8 14h6M8 18h6"/><path d="M29 17v6"/>',
  language: '<path d="M6 8h22a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H16l-7 6v-6H6a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z"/><path d="M10 15h14M10 20h9"/>',
  explore: '<circle cx="18" cy="18" r="11"/><path d="M26 26l9 9M13 18h10M18 13v10"/>',
  popguess: '<circle cx="13" cy="12" r="5"/><circle cx="27" cy="12" r="5"/><path d="M4 30c1-6 5-9 9-9s8 3 9 9M18 30c1-6 5-9 9-9s8 3 9 9"/>',
  draw: '<path d="M6 30c4-8 6-14 12-16s8 6 12 2 4-8 6-8"/><path d="M28 6l6 6-14 14-7 1 1-7z"/>',
  road: '<circle cx="8" cy="31" r="3"/><circle cx="32" cy="9" r="3"/><path d="M10 29c6-6 2-10 8-14s8-2 12-4" stroke-dasharray="3 3"/>',
};
export const INFO = {
  type: ['Type countries', 'Type every country you can think of and watch the map light up.'],
  click: ['Click on map', 'You get a name — find it on the map. Three tries each.'],
  cap: ['Capitals', 'A country lights up. Type its capital city.'],
  rcap: ['Reverse capitals', 'You see a capital. Type the country it belongs to.'],
  flag: ['Flags', 'A flag appears. Type the country it belongs to.'],
  daily: ['Daily mystery', 'One hidden country a day. Three guesses, with distance and direction hints.'],
  borders: ['Borders', 'Name every land neighbour of today’s country. No clock.'],
  hl: ['Higher or lower', 'Which has more people, or more land? Get 10 right in a row.'],
  chain: ['Country chain', 'Each country starts with the last letter of the one before. Link 10.'],
  speed: ['Speed run', 'Race the clock on flags, capitals or outlines — your choice of mix and time.'],
  shapes: ['Outline quiz', 'Name each country from its shape alone.'],
  locate: ['Pin it', 'Click where each country is. The closer you get, the more points.'],
  language: ['Language quiz', 'Name a country where each language is official. The more niche your answer, the better.'],
  explore: ['Explore the map', 'No score, no clock: every country labelled, with fact cards.'],
  popguess: ['Population guess', 'Slide to how many people live in each country. Closer scores more.'],
  draw: ['Draw the border', 'Draw a country’s outline from memory. Scored on how well the shape matches.'],
  road: ['Road trip', 'Connect two countries through the neighbours in between.'],
};
export const scoreText = (m, b) => {
  if (m === 'daily') { const max = b.n || 3; return b.v ? `${max + 1 - b.v}/${max}` : `X/${max}`; } // older records were out of 6
  if (m === 'hl') return `${b.v} in a row`;
  if (m === 'chain') return `${b.v} linked`;
  if (m === 'speed') return `${b.v} correct`;
  if (m === 'draw') return `${b.v} / 500`;
  if (m === 'road' || m === 'locate' || m === 'popguess') return `${b.v.toLocaleString(LOC())} pts`;
  return `${b.v}/${b.n}`;
};

function card(m) {
  const b = getBest(m), [title, desc] = INFO[m];
  let extra = b ? `Best: <em>${esc(scoreText(m, b))}</em>${b.t && m !== 'hl' && m !== 'daily' ? ' · ' + fmt(b.t) : ''}` : 'No record yet';
  if (m === 'explore') extra = 'Just for learning';
  if (ONCE_A_DAY.has(m)) extra = (playedToday(m) ? 'Played today ✓ · ' : 'Once a day · ') + extra;
  const d = ONCE_A_DAY.has(m);
  return `<button class="mode${d ? ' daily' : ''}" data-mode="${m}" aria-pressed="${G.mode === m}">${d ? '<i class="dtag">Daily</i>' : ''}<svg viewBox="0 0 40 40" aria-hidden="true">${I[m]}</svg>
    <b>${esc(title)}</b><span>${esc(desc)}</span><small>${extra}</small>${ONCE_A_DAY.has(m) && playedToday(m) && pitchPremium() ? '<small class="ptag">★ Replay with Premium</small>' : ''}</button>`;
}

function renderHistory() {
  const key = boardKey(), h = history().filter(r => r.k === key), last = h.slice(-20);
  const el = $('#history');
  if (!h.length) { el.innerHTML = `<h2>Your history <small>${esc(INFO[G.mode][0])}</small></h2><p class="note">Finish a game here and your scores will show up as a chart.</p>`; return; }
  const max = Math.max(...last.map(r => r.n || r.v), 1), best = Math.max(...h.map(r => r.v)), avg = h.reduce((s, r) => s + r.v, 0) / h.length;
  el.innerHTML = `<h2>Your history <small>${esc(INFO[G.mode][0])}</small></h2>
    <div class="hstats"><div><b>${h.length}</b><span>Games</span></div><div><b>${esc(scoreText(G.mode, { v: best, n: last[last.length - 1].n }))}</b><span>Best</span></div><div><b>${G.mode === 'daily' ? '—' : dec(avg)}</b><span>Average</span></div></div>
    <div class="hbars" role="img" aria-label="Scores of your last ${last.length} games">${last.map(r => {
      const d = new Date(r.d);
      return `<div title="${esc(d.toLocaleDateString(LOC(), { month: 'short', day: 'numeric' }) + ': ' + scoreText(G.mode, r))}"><i style="height:${Math.max(3, 100 * r.v / max)}%"></i></div>`;
    }).join('')}</div><p class="note">Last ${last.length} games, oldest on the left.</p>`;
}

function heroStats() {
  const h = history(), named = store.get('ever', []).length;
  const ach = Object.keys(store.get('ach', {})).length;
  const pr = progressOf();
  const items = [[`Lv ${pr.level}`, pr.title], [named + ' / ' + G.C.length, 'countries you’ve found'], [ach, 'achievements'], [dailyStreak() + ' ✦', 'daily streak']];
  $('#heroStats').innerHTML = items.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
}
// Country of the day: the same pick for everyone on a given date
function countryOfDay() {
  const list = G.C.filter(c => c.pop && c.area > 1000); if (!list.length) return;
  const c = list[Math.floor(seeded('cotd-' + today())() * list.length)];
  const f = flag(c), nb = c.nb.map(id => G.byId[id] && name(G.byId[id])).filter(Boolean);
  const rows = [['Capital', c.cap], ['Population', num(c.pop) + ' (2018)'], ['Area', Math.round(c.area).toLocaleString(LOC()) + ' km²'], ['Languages', c.lang.slice(0, 3).join(', ')], ['Currency', c.cur.slice(0, 2).join(', ')], ['Neighbours', nb.length ? nb.slice(0, 6).join(', ') + (nb.length > 6 ? ` and ${nb.length - 6} more` : '') : 'None — no land borders']];
  $('#cotd').innerHTML = `<h2>Country of the day <small>${esc(c.ct)}</small></h2><div class="cotd">${f ? `<img src="${f}" alt="${esc(name(c))}">` : ''}<b>${esc(name(c))}</b></div>
    <dl class="facts">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v || '—')}</dd>`).join('')}</dl>`;
}

export function renderHome() {
  heroStats(); countryOfDay();
  renderGames(); renderWeekly();
  const pr = progressOf();
  $('#heroLine').textContent = `Name every country, flag, capital and border — ${[...CLASSIC, 'explore', ...EXTRA].length} geography games.`;
  const reg = usesRegion(G.mode), tim = usesTimer(G.mode);
  const r = getResult();
  $('#globeCap').innerHTML = r ? `${esc(INFO[G.mode][0])} · last game: <b>${r.found.length}</b>${r.n ? ' / ' + r.n : ''}${r.missed.length ? ` · <i>${r.missed.length} missed</i>` : ''}` : `${esc(INFO[G.mode][0])} · no game played here yet`;
  showResult(r, reg ? G.region : 'World');
  renderHistory();
  renderAchievements($('#achievements'));
}

// The home screen has two views: the landing page (globe, Explore games) and the games page.
let view = 'landing', toHome = () => {}, openRecords = () => {};
export const setRecordsOpener = fn => { openRecords = fn; };
export const homeView = () => view;
export function showView(v, anchor) {
  view = v;
  $('#landing').hidden = v !== 'landing'; $('#about').hidden = v !== 'landing'; $('#gamesPage').hidden = v !== 'games' && v !== 'daily';
  document.querySelectorAll('.navlinks [data-nav]').forEach(b => b.setAttribute('aria-current', b.dataset.nav === v ? 'page' : 'false'));
  if (anchor) setTimeout(() => $(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); else scrollTo(0, 0);
}
export function initHome(onPlay, goHomeScreen) {
  toHome = goHomeScreen;
  $('.topnav').addEventListener('click', e => {
    const b = e.target.closest('[data-nav]'); if (!b) return;
    const n = b.dataset.nav;
    toHome();
    if (n === 'daily') { cat = 'daily'; store.set('homeCat', cat); $('#gsearch').value = ''; renderGames(); showView('daily'); return; }
    if (n === 'board') { openRecords(); return; }
    if (n === 'top') showView('landing'); else if (n === 'games') { if (cat === 'daily') { cat = 'all'; store.set('homeCat', cat); renderGames(); } showView('games'); }
  });
  $('#gsearch').addEventListener('input', renderGames);
  $('#home').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.cat) { cat = b.dataset.cat; store.set('homeCat', cat); renderGames(); return; }
    if (b.id === 'exploreGames') { showView('games'); return; }
    if (b.id === 'weekly') {
      const w = weekly(), s = store.get('settings', {}), keep = (s.per || {})[w.mode];
      selectMode(w.mode); G.region = w.region; if (w.timer != null) G.timer = w.timer; saveSettings(); onPlay();
      const s2 = store.get('settings', {}); s2.per = { ...(s2.per || {}) }; if (keep) s2.per[w.mode] = keep; else delete s2.per[w.mode]; store.set('settings', s2); // the weekly setup doesn't become this game's usual settings
      return;
    }
    if (b.id === 'play') { onPlay(); return; }
    if (b.id === 'playDaily') { cat = 'daily'; store.set('homeCat', cat); $('#gsearch').value = ''; renderGames(); showView('daily'); return; }
    let sel;
    if (b.dataset.mode) { selectMode(b.dataset.mode); saveSettings(); onPlay(); return; }
    else if (b.dataset.region) { G.region = b.dataset.region; sel = `[data-region="${G.region}"]`; }
    else if (b.dataset.timer) { G.timer = +b.dataset.timer; sel = `[data-timer="${G.timer}"]`; }
    else return;
    saveSettings(); renderHome();
    $('#home ' + sel)?.focus();
  });
}

/* ---------- online panels (public site only) ---------- */
import * as online from './online.js';
import { openAccount } from './account.js';
export async function renderOnline(handlers) {
  const wrap = $('#onlinePanels');
  wrap.hidden = !online.available();
  if (wrap.hidden) return;
  const signed = !!online.me.profile;
  $('#mp').innerHTML = `<h2>Play with friends <small>Head-to-head</small></h2>
    <p class="note">Make a private room, share its code and race your friends at flags, capitals, outlines, Pin it or Higher or lower. Pick the game and settings together — rematch as often as you like.</p>
    ${signed ? `<div class="row left"><button id="mkRoom" class="primary">Create a room</button></div>
      <form id="joinForm" class="form inline"><input name="code" maxlength="5" placeholder="Room code" aria-label="Room code" autocomplete="off" required><button type="submit">Join</button></form>`
      : '<div class="row left"><button id="mpSign" class="primary">Sign in to play</button></div>'}`;
  const fd = $('#friendsDaily');
  const nDaily = ONCE_A_DAY.size;
  if (!signed) { fd.innerHTML = `<h2>Friends’ daily games</h2><p class="note">Sign in and follow friends to see who played today’s daily games.</p>`; }
  else {
    fd.innerHTML = `<h2>Friends’ daily games <small>today</small></h2><p class="note">Loading…</p>`;
    online.friendsDaily(today()).then(rows => {
      rows.sort((a, b) => b.played - a.played || (b.me ? 1 : 0) - (a.me ? 1 : 0));
      fd.innerHTML = `<h2>Friends’ daily games <small>today</small></h2><ol class="board">${rows.map(r => `<li class="${r.me ? 'me' : ''}"><span class="pos">${r.played >= nDaily ? '✓' : r.played ? '◐' : '·'}</span><span class="who"></span><b>${r.played} / ${nDaily}</b><small></small></li>`).join('')}</ol>
        ${rows.length < 2 ? '<p class="note">You aren’t following anyone yet.</p>' : ''}<div class="row left"><button id="addFriends">Add friends</button></div>`;
      fd.querySelectorAll('.who').forEach((s, i) => { s.textContent = rows[i].name + (rows[i].me ? ' (you)' : ''); });
      $('#addFriends').onclick = () => openAccount();
    }).catch(() => { fd.innerHTML = '<h2>Friends’ daily games</h2><p class="note">Couldn’t load results right now.</p>'; });
  }
  if ($('#mpSign')) $('#mpSign').onclick = () => openAccount('in');
  if ($('#mkRoom')) $('#mkRoom').onclick = handlers.create;
  if ($('#joinForm')) $('#joinForm').onsubmit = e => { e.preventDefault(); const c = new FormData(e.target).get('code').trim(); if (c.length >= 4) handlers.join(c); };
}

/* ---------- game tabs, search and the weekly challenge ---------- */
const CATS = [
  ['all', 'All games', null],
  ['map', 'Map', ['type', 'click', 'explore', 'locate', 'borders', 'road']],
  ['flags', 'Flags and capitals', ['flag', 'cap', 'rcap', 'language']],
  ['daily', 'Daily', [...ONCE_A_DAY]],
  ['puzzles', 'Puzzles and speed', ['shapes', 'draw', 'hl', 'popguess', 'chain', 'speed']],
];
let cat = store.get('homeCat', 'all');
function renderGames() {
  if (!CATS.some(([k]) => k === cat)) cat = 'all';
  $('#cats').innerHTML = CATS.map(([k, l]) => `<button role="tab" data-cat="${k}" aria-selected="${k === cat}">${esc(l)}</button>`).join('');
  const all = [...CLASSIC, 'explore', ...EXTRA];
  const inCat = CATS.find(([k]) => k === cat)[2];
  const q = ($('#gsearch').value || '').trim().toLowerCase();
  const shown = all.filter(m => (!inCat || inCat.includes(m)) && (!q || (INFO[m][0] + ' ' + INFO[m][1]).toLowerCase().includes(q)));
  const daily = shown.filter(m => ONCE_A_DAY.has(m)), free = shown.filter(m => !ONCE_A_DAY.has(m));
  const head = (t, sub) => `<h3 class="ghead">${t} <small>${sub}</small></h3>`;
  $('#games').innerHTML = daily.length && free.length
    ? head('Unlimited games', 'Play as often as you like.') + free.map(card).join('') + head('Daily games', 'Once a day — a new puzzle for everyone each day.') + daily.map(card).join('')
    : shown.map(card).join('');
  const done = [...ONCE_A_DAY].filter(playedToday).length, total = ONCE_A_DAY.size;
  $('#dailyPitch').innerHTML = cat === 'daily' && pitchPremium()
    ? premiumBanner(done >= total ? `You’ve played all ${total} daily games today. Keep going — replay any of them as often as you like for ${PREMIUM_PRICE}.`
      : `${done} / ${total} daily games played today. Each one is once a day — Premium lets you replay them all, unlimited, for ${PREMIUM_PRICE}.`, done ? 'Unlock unlimited' : 'Go Premium')
    : '';
  const hp = $('#heroPremium');
  if (hp) hp.innerHTML = pitchPremium() ? `<button class="linkbtn gold" data-premium>★ Unlimited daily games with Premium — ${PREMIUM_PRICE}</button>` : '';
  $('#noGames').hidden = shown.length > 0;
}
// One featured game a week, the same for everyone; it changes every Monday.
const WEEKLY = [ // only unlimited games, so the weekly challenge never runs into a once-a-day lock
  { mode: 'flag', region: 'Africa', timer: 0, title: 'Flags of Africa' },
  { mode: 'cap', region: 'Europe', timer: 0, title: 'Capitals of Europe' },
  { mode: 'click', region: 'Asia', timer: 0, title: 'Find Asia on the map' },
  { mode: 'type', region: 'South America', timer: 0, title: 'Name South America' },
  { mode: 'type', region: 'World', timer: 15, title: 'The whole world in 15 minutes' },
  { mode: 'click', region: 'Oceania', timer: 0, title: 'Find Oceania on the map' },
  { mode: 'flag', region: 'Europe', timer: 0, title: 'Flags of Europe' },
  { mode: 'rcap', region: 'North America', timer: 0, title: 'Reverse capitals of North America' },
  { mode: 'cap', region: 'Africa', timer: 0, title: 'Capitals of Africa' },
  { mode: 'rcap', region: 'Asia', timer: 0, title: 'Reverse capitals of Asia' },
  { mode: 'flag', region: 'World', timer: 10, title: 'World flags in 10 minutes' },
  { mode: 'speed', region: 'Europe', title: 'Speed run: Europe' },
];
function weekStart(d = new Date()) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
export function weekly() { const w = Math.floor(weekStart().getTime() / 6048e5); return WEEKLY[((w % WEEKLY.length) + WEEKLY.length) % WEEKLY.length]; }
function renderWeekly() {
  const w = weekly(), ends = new Date(weekStart().getTime() + 6 * 864e5);
  const b = store.get('best', {})[boardKey(w.mode, w.region, w.timer ?? G.timer)];
  $('#weekly').innerHTML = `<span class="wkicon" aria-hidden="true">★</span><span class="wktext"><small>Weekly challenge · ends ${ends.toLocaleDateString(LOC(), { weekday: 'long', month: 'short', day: 'numeric' })}</small><b>${esc(w.title)}</b></span>
    <span class="wkbest">${b ? 'Your best: ' + esc(scoreText(w.mode, b)) : 'Not played yet'}</span><span class="wkgo">Play →</span>`;
}
