// Game controller: runs whichever game module is selected, owns the clock,
// the shared header, scoring helpers and the end-of-game summary.
import { G, $, CONTS, esc, norm, fmt, saveSettings, boardKey, getBest, setBest, saveResult, addHistory, usesRegion } from './state.js';
import * as map from './map.js';
import { confetti } from './fx.js';
import { checkAchievements } from './achievements.js';
import { submitScore } from './leaderboard.js';
import classic from './games/classic.js';
import borders from './games/borders.js';
import hl from './games/higherlower.js';
import chain from './games/chain.js';
import speed from './games/speed.js';
import road from './games/road.js';
import shapes from './games/shapes.js';
import locate from './games/locate.js';
import explore from './games/explore.js';
import language from './games/language.js';
import popguess from './games/popguess.js';
import draw from './games/draw.js';
import { blip, soundOn, setSound } from './sound.js';
import { awardXP } from './progress.js';
import { syncUp, isPremium, recordPlay } from './online.js';
import { trackCountry } from './stats.js';
import { tr } from './i18n.js';
import { ONCE_A_DAY, playedToday, markPlayed, untilTomorrow, seeded, today, history, LOC, ARCHIVE_DAYS, dec } from './state.js';
import { openPremium, pitchPremium, premiumBanner, PREMIUM_PRICE } from './account.js';
import { ctxRef } from './games/ctx.js';

export const GAMES = { ...classic, borders, hl, chain, speed, road, shapes, locate, explore, language, popguess, draw };

const list = $('#list');
let goHome = () => {};
export const RANKS = [[1, 'World Master'], [.9, 'Cartographer'], [.75, 'Navigator'], [.5, 'Explorer'], [.25, 'Backpacker'], [0, 'Tourist']];
export const rankFor = frac => RANKS.find(([min]) => frac >= min)[1];

/* ---------- helpers handed to every game ---------- */
// The clock only runs once the player has started answering (G.clockOn); opening a game doesn't start it.
const now = () => G.state === 'run' && G.clockOn ? G.elapsed + (performance.now() - G.t0) / 1000 : G.elapsed;
function armClock() { if (G.state === 'run' && !G.clockOn) { G.clockOn = true; G.t0 = performance.now(); say(''); stats(); } }
const say = m => { $('#msg').textContent = m; };
function shake() { blip('bad'); const q = $('#q'); q.classList.remove('no'); void q.offsetWidth; q.classList.add('no'); }
function good() { blip('good'); const q = $('#q'); q.classList.add('hit'); setTimeout(() => q.classList.remove('hit'), 400); }
// Games set impl.map: true (always), false (never) or 'reveal' (hidden until the game calls showMap).
let mapOn = true;
function showMap(on) { mapOn = on; $('#mapwrap').hidden = !mapOn || !$('#showMap').checked; if (on) { ctx.map.paint(); G.impl.focus ? G.impl.focus() : ctx.map.fit(); } }
// "Next" step chosen by the player instead of an automatic jump.
let pendingNext = null;
function waitNext(fn, label = 'Next →') { pendingNext = fn; const b = $('#next'); b.hidden = false; b.textContent = label; setTimeout(() => b.focus(), 0); }
function goNext() { const fn = pendingNext; if (!fn) return; pendingNext = null; $('#next').hidden = true; fn(); if ((G.impl?.typing ?? G.impl?.input) && G.state === 'run') $('#q').focus(); }
// Per-game settings shown in the game bar: a time picker and any extra options the game offers.
function drawOptions() {
  const impl = G.impl, el = $('#gopts');
  let html = '';
  if (usesRegion(G.mode)) html += `<label class="tsel">Region <select id="gregion">${['World', ...CONTS].map(r => `<option value="${r}" ${r === G.region ? 'selected' : ''}>${r === 'World' ? 'Whole world' : r}</option>`).join('')}</select></label>`;
  if (impl.time) html += `<label class="tsel">${esc(impl.time.label || 'Time')} <select id="gtime">${impl.time.options.map(([v, l]) => `<option value="${v}" ${String(v) === String(impl.time.get()) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  if (ONCE_A_DAY.has(G.mode) && !impl.isLock) { // the daily archive: Premium players can pick any of the last 30 days, or a random puzzle
    const prem = isPremium(), days = [];
    for (let i = 1; i <= ARCHIVE_DAYS; i++) { const d = new Date(); d.setDate(d.getDate() - i); days.push(today(d)); }
    const lbl = d => new Date(d + 'T12:00').toLocaleDateString(LOC(), { weekday: 'short', month: 'short', day: 'numeric' });
    html += `<label class="tsel">Puzzle <select id="gday">${prem
      ? `<option value="">Today</option><option value="random" ${G.day === 'random' ? 'selected' : ''}>Random puzzle</option>${days.map(d => `<option value="${d}" ${G.day === d ? 'selected' : ''}>${esc(lbl(d))}</option>`).join('')}`
      : `<option value="">Today</option><option value="premium">★ Past days — Premium</option>`}</select></label>`;
  }
  if (impl.options) html += impl.options();
  el.innerHTML = html;
  if ($('#gday')) $('#gday').onchange = e => { const v = e.target.value; if (v === 'premium') { e.target.value = ''; openPremium(); return; } G.day = v || null; newGame(); };
  if ($('#gregion')) $('#gregion').onchange = e => { G.region = e.target.value; saveSettings(); newGame(); };
  if ($('#gtime')) $('#gtime').onchange = e => { impl.time.set(e.target.value); newGame(); };
  impl.wireOptions?.(el, newGame);
}
function prompt(html, cls = '') { const p = $('#prompt'); p.className = cls + (html ? ' on' : ''); p.innerHTML = html || ''; }
function hit(c, { streak = true } = {}) {
  if (!G.found.has(c.id)) trackCountry(c.id, true);
  G.found.add(c.id);
  if (streak) {
    const s = now();
    G.streak = (G.mode === 'type' && G.lastHit && s - G.lastHit > 20) ? 1 : G.streak + 1;
    G.lastHit = s; G.bestStreak = Math.max(G.bestStreak, G.streak);
  }
  G.impl.drawCell?.(c); map.paint(); map.pop(c.id);
  document.getElementById('cell-' + c.id)?.classList.add('pop');
  good(); stats(); saveResult();
}
function miss(c) { trackCountry(c.id, false); G.missed.add(c.id); G.streak = 0; G.impl.drawCell?.(c); map.paint(); stats(); saveResult(); }
export const ctx = { now, say, shake, good, prompt, hit, miss, list, showMap: on => showMap(on), waitNext, begin: () => startWhenReady(G.impl), stats: () => stats(), finish: why => finish(why), map, setButtons: () => setButtons() };
ctxRef.ctx = ctx;

/* ---------- header ---------- */
function showBest() {
  const b = getBest(), f = G.impl.bestText;
  $('#best').innerHTML = b ? `<small>Best</small> <b>${esc(f ? f(b) : b.v + (b.n ? ' / ' + b.n : ''))}</b>${b.t && G.impl.timed !== false ? ' · ' + fmt(b.t) : ''}` : '';
}
function stats() {
  const s = now(), impl = G.impl;
  $('#score').innerHTML = impl.score ? impl.score() : `<b>${G.found.size}</b> / ${G.pool.length}`;
  $('#rateBox').hidden = !impl.rate; $('#streakBox').hidden = impl.streak === false;
  $('#rate').textContent = s > 5 ? dec(G.found.size / (s / 60)) : '0';
  $('#streak').textContent = G.streak;
  const b = $('#clock b'), limit = impl.limit ? impl.limit() : 0;
  if (impl.clock) { const c = impl.clock(s); b.textContent = c.text; b.classList.toggle('low', !!c.low); }
  else if (limit) {
    const left = limit - s; b.textContent = fmt(Math.ceil(left)); b.classList.toggle('low', left <= Math.min(60, limit / 4));
    if (left <= 0 && G.state === 'run') finish('timeup');
  } else { b.textContent = fmt(s); b.classList.remove('low'); }
  if (G.state === 'run') impl.tick?.(s);
}
function setButtons() {
  const impl = G.impl, st = G.state;
  $('#go').textContent = st === 'run' ? 'Pause' : st === 'paused' ? 'Resume' : 'Start';
  $('#go').hidden = st === 'idle' || st === 'done' || impl.pausable === false;
  $('#go').disabled = st === 'done';
  $('#skip').hidden = !(impl.skipBtn ?? !!impl.skip); $('#skip').disabled = st !== 'run';
  $('#skip').textContent = impl.skipLabel || 'Skip';
  $('#give').disabled = st === 'done'; $('#give').hidden = !!impl.noGive;
  $('#reset').hidden = !!impl.isLock; document.querySelector('.toggles').hidden = !!impl.isLock;
  if (st !== 'run') { $('#next').hidden = true; }
  $('#clock').hidden = !!impl.noClock;
  const setupScreen = impl.manualStart && st === 'idle'; // e.g. speed run settings: nothing to type yet
  $('#q').hidden = setupScreen || !(impl.typing ?? !!impl.input); // games you play by clicking get no typing bar
  if (setupScreen) $('#skip').hidden = true;
  $('#q').disabled = st === 'done' || st === 'paused' || (!impl.autoStart && st !== 'run');
}

/* ---------- flow ---------- */
// Shown instead of a once-a-day game that was already played today.
const locked = {
  isLock: true, title: '', map: false, input: false, noClock: true, noGive: true, noScore: true, pausable: false, streak: false,
  score: () => '', setup(ctx) {
    const t = GAMES[G.mode].title, last = history().filter(h => h.m === G.mode && today(new Date(h.d)) === today()).pop();
    $('#title').textContent = t;
    ctx.prompt(`<div class="lockbox"><div class="lockicon" aria-hidden="true"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor"/></svg></div><div><h3>You’ve played today’s ${esc(t)}</h3>
      <p class="note">It’s a once-a-day game, the same puzzle for everyone. A new one unlocks in ${untilTomorrow()}.</p>
      ${last ? `<p class="lockres">Today: <b>${esc(String(last.v))}${last.n ? ' / ' + last.n : ''}</b></p>` : ''}
      <div class="row left"><button id="goPremium" class="gold">★ Play again now with Premium</button></div>
      <ul class="perks"><li>Replay all ${ONCE_A_DAY.size} daily games, unlimited</li><li>Play any of the last ${ARCHIVE_DAYS} days from the archive</li><li>Detailed stats: your weakest countries and progress</li><li>7 days free, then from ${PREMIUM_PRICE} — cancel any time</li></ul></div></div>`, 'locked');
    $('#goPremium').onclick = openPremium;
    G.state = 'done';
  },
  result: () => ({}),
};
export function newGame() {
  clearInterval(G.tick);
  if (G.day && (!isPremium() || !ONCE_A_DAY.has(G.mode))) G.day = null; // the archive is for Premium daily games only
  const isLocked = ONCE_A_DAY.has(G.mode) && playedToday(G.mode) && !isPremium();
  const impl = G.impl = isLocked ? locked : GAMES[G.mode];
  // once-a-day games use the day's shared puzzle (Premium can replay it, pick a past day from the archive, or a random one)
  G.rng = ONCE_A_DAY.has(G.mode) && G.day !== 'random' ? seeded(`${G.day || today()}|${G.mode}|${G.region}`) : Math.random;
  G.pool = !usesRegion(G.mode) || G.region === 'World' ? G.C : G.C.filter(c => c.ct === G.region);
  Object.assign(G, { found: new Set(), missed: new Set(), revealed: false, state: 'idle', elapsed: 0, streak: 0, bestStreak: 0, lastHit: 0 });
  $('#q').value = ''; $('#q').placeholder = impl.placeholder || '';
  $('#sum').classList.remove('on'); prompt('');
  if (impl.title) $('#title').textContent = impl.title;
  mapOn = impl.map !== false && impl.map !== 'reveal';
  $('#mapwrap').hidden = !mapOn || !$('#showMap').checked;
  $('#mapToggle').hidden = $('#labelsToggle').hidden = impl.map === false;
  $('#hintsToggle').hidden = G.mode !== 'type';
  list.innerHTML = '';
  say(''); pendingNext = null; $('#next').hidden = true;
  drawOptions();
  impl.setup(ctx);
  map.project(); map.paint(); impl.focus ? impl.focus() : map.fit();
  setButtons(); stats(); showBest();
  if (G.state === 'idle' && !$('#msg').textContent && impl.autoStart) say(impl.intro && !/Press Start/.test(impl.intro) ? impl.intro : 'Start typing — the clock starts with your first letter.');
  saveSettings();
  if (G.state === 'idle' && !impl.autoStart && !impl.manualStart) startWhenReady(impl);
}
// Games start as soon as they open; flags (and the map, for map games) load first.
let waitTimer = 0;
function startWhenReady(impl, tries = 0) {
  clearTimeout(waitTimer);
  const ready = G.flags && (impl.map === false || map.ready());
  if ((ready || tries > 60) && G.impl === impl && G.state === 'idle') { start(); return; }
  if (G.impl === impl && G.state === 'idle') { say('Loading…'); waitTimer = setTimeout(() => startWhenReady(impl, tries + 1), 100); }
}
export function start() {
  if (G.state === 'done' || G.state === 'run') return;
  const first = G.state === 'idle';
  G.state = 'run'; G.t0 = performance.now(); G.clockOn = !first || !!G.impl.manualStart; // a new game waits for the first answer (a speed run starts on its Start button)
  clearInterval(G.tick); G.tick = setInterval(stats, 200);
  if (first && ONCE_A_DAY.has(G.mode) && !G.day && !playedToday(G.mode)) { markPlayed(G.mode); recordPlay(G.mode, today()).catch(() => {}); }
  if (first) { say(G.impl.noClock || G.impl.timed === false ? '' : 'The clock starts with your first answer.'); G.impl.start?.(ctx); }
  if (G.state !== 'run') return; // the game may end straight away
  setButtons(); stats();
  if (G.impl.typing ?? G.impl.input) $('#q').focus();
}
function pause() {
  if (G.clockOn) G.elapsed += (performance.now() - G.t0) / 1000; G.state = 'paused';
  clearInterval(G.tick); stats(); setButtons(); say('Paused.');
}
export function finish(why) {
  if (G.state === 'done' || G.state === 'idle' && why !== 'gaveup') return;
  if (G.state === 'run' && G.clockOn) G.elapsed += (performance.now() - G.t0) / 1000;
  G.state = 'done'; clearInterval(G.tick);
  const impl = G.impl;
  impl.end?.(why);
  if (impl.revealAll) G.revealed = true;
  impl.redraw?.(); map.paint(); stats(); setButtons();
  if (impl.noScore) { G.state = 'done'; return; }
  const res = impl.result(why);
  res.elapsed = G.elapsed;
  const key = boardKey(), rec = { v: res.v, n: res.n, t: Math.round(G.elapsed) };
  const isBest = res.v > 0 && setBest(key, rec);
  saveResult(true);
  addHistory({ d: Date.now(), k: key, m: G.mode, r: G.region, ...rec });
  if (res.v > 0) submitScore(key, rec);
  showBest();
  say(res.title);
  const unlocked = checkAchievements(G.mode, G.region, res);
  res.xp = awardXP(res, isBest);
  syncUp();
  if (isBest || res.frac >= .5 || res.win) { confetti(isBest ? 200 : 120); blip('win'); }
  summary(res, isBest, unlocked);
}

/* ---------- summary ---------- */
function summary(res, isBest, unlocked) {
  const daily = ONCE_A_DAY.has(G.mode);
  const rank = res.rank ?? rankFor(res.frac ?? 0);
  const shareText = res.share || `◎ Terle · ${tr(G.impl.title)}${usesRegion(G.mode) && G.region !== 'World' ? ' — ' + tr(G.region) : ''}\n${tr(res.headline)}${G.impl.timed !== false ? (G.lang === 'fr' ? ' en ' : ' in ') + fmt(G.elapsed) : ''} · ${tr(rank)}\n${location.origin.startsWith('http') && !location.hostname.endsWith('claude.ai') ? location.origin + '/' : ''}`.trim();
  $('#sumbox').innerHTML = `<p class="rank">${esc(rank)}</p><h2>${esc(res.title)}</h2>${isBest ? '<span class="nb">New best!</span>' : ''}
    <p class="xpline">+${res.xp} XP</p>
    <div class="big">${(res.stats || []).map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>
    ${res.html || ''}
    ${unlocked.length ? `<h3>Achievements unlocked</h3><div class="badges small">${unlocked.map(a => `<div class="badge on"><i>${a.icon}</i><b>${esc(a.name)}</b><span>${esc(a.desc)}</span></div>`).join('')}</div>` : ''}
    ${res.listTitle ? (res.list.length > 25 ? `<details class="mlist"><summary>${esc(res.listTitle)} — show all</summary><p class="ms">${res.list.map(esc).join(' · ')}</p></details>` : `<h3>${esc(res.listTitle)}</h3><p class="ms">${res.list.length ? res.list.map(esc).join(' · ') : 'Nothing missed — perfect!'}</p>`) : ''}
    ${daily && pitchPremium() ? premiumBanner(`That was today’s only ${G.impl.title}. Want another go right now? Premium unlocks unlimited replays of every daily game for ${PREMIUM_PRICE}.`, 'Play again now') : ''}
    <h3>Share</h3><pre class="share" id="shareText">${esc(shareText)}</pre>
    <div class="row"><button id="sHome">Home</button><button id="sCopy">Copy result</button><button id="sClose">Close</button>${daily && pitchPremium() ? '<button id="sAgainP" class="gold" data-premium>★ Play again with Premium</button>' : `<button id="sAgain" class="primary">${esc(res.againLabel || 'Play again')}</button>`}</div>`;
  $('#sum').classList.add('on');
  if ($('#sAgain')) $('#sAgain').onclick = newGame; $('#sClose').onclick = closeSum; $('#sHome').onclick = () => { closeSum(); goHome(); };
  $('#sCopy').onclick = async () => {
    try { await navigator.clipboard.writeText(shareText); $('#sCopy').textContent = 'Copied!'; }
    catch (e) { const r = document.createRange(); r.selectNodeContents($('#shareText')); getSelection().removeAllRanges(); getSelection().addRange(r); $('#sCopy').textContent = 'Selected — press Ctrl+C'; }
  };
  ($('#sAgain') || $('#sAgainP')).focus();
}
const closeSum = () => $('#sum').classList.remove('on');

/* ---------- input ---------- */
function onInput(e) {
  const impl = G.impl; if (!impl.input || G.state === 'done') return;
  if (G.state === 'idle' && impl.autoStart) start();
  if (G.state !== 'run') return;
  if (e.target.value.trim()) armClock();
  impl.input(norm(e.target.value), e.target.value, e.target);
}
function onKey(e) {
  if (e.key === 'Enter' && pendingNext && !$('#q').value.trim()) { e.preventDefault(); goNext(); return; }
  if (e.key !== 'Enter' || G.state !== 'run' || !$('#q').value.trim()) return;
  G.impl.enter?.($('#q').value);
}

export const pauseIfRunning = () => { if (G.state === 'run' && G.impl.pausable !== false) pause(); };
// map clicks: a game that uses them gets the country; otherwise the map shows its tooltip
export function onPick(c) { if (G.impl?.pick) { if (G.state === 'run') { armClock(); G.impl.pick(c); } return true; } return false; }

export function initGame(home) {
  goHome = home;
  $('#q').addEventListener('input', onInput);
  $('#q').addEventListener('keydown', onKey);
  $('#go').onclick = () => G.state === 'run' ? pause() : start();
  $('#skip').onclick = () => { if (G.state === 'run' && G.impl.skip) { G.impl.skip(); if (G.impl.typing ?? G.impl.input) $('#q').focus(); } };
  $('#give').onclick = () => finish('gaveup');
  // clicking an answer (cards, sliders, drawing pad, continent buttons…) also starts the clock
  for (const id of ['#prompt', '#list']) $(id).addEventListener('pointerdown', e => { if (e.target.closest('button, input, canvas, .mc')) armClock(); });
  $('#next').onclick = goNext;
  $('#reset').onclick = newGame;
  $('#sum').onclick = e => { if (e.target.id === 'sum') closeSum(); };
  addEventListener('keydown', e => {
    if (e.key === 'Escape') closeSum();
    else if (G.state === 'run' && !$('#game').hidden && !$('#sum').classList.contains('on') && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT' && e.target.tagName !== 'BUTTON') {
      if (e.key === 'Enter' && pendingNext) { e.preventDefault(); goNext(); } else { if (G.impl.key) armClock(); G.impl.key?.(e); }
    }
  });
  const toggles = {
    showMap: () => { $('#mapwrap').hidden = !$('#showMap').checked || !mapOn; },
    showList: () => { list.hidden = !$('#showList').checked; },
    labels: () => map.drawLabels(), hints: () => map.hideTip(),
    sound: () => setSound($('#sound').checked),
  };
  $('#sound').checked = soundOn();
  for (const [id, fn] of Object.entries(toggles)) { $('#' + id).onchange = () => { fn(); saveSettings(); }; if (id !== 'sound') fn(); }
}
