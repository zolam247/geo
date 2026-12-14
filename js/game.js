// Game rules: modes, answers, timer, stats, list and end-of-game summary.
import { G, $, CONTS, esc, norm, fmt, shuffle, inPool, name, flag, store, saveSettings, bestKey, getBest, saveResult } from './state.js';
import { t, applyStatic } from './i18n.js';
import * as map from './map.js';

const list = $('#list');
const say = m => { $('#msg').textContent = m; };
const now = () => G.state === 'run' ? G.elapsed + (performance.now() - G.t0) / 1000 : G.elapsed;
const limit = () => G.timer * 60;
let goHome = () => {};

/* ---------- list ---------- */
function buildList() {
  const conts = CONTS.filter(ct => G.pool.some(c => c.ct === ct));
  list.innerHTML = conts.map(ct => {
    const cs = G.pool.filter(c => c.ct === ct).sort((a, b) => name(a).localeCompare(name(b), G.lang));
    return `<h2>${esc(t(ct))}<small id="cnt-${ct.replace(' ', '')}"></small></h2><div class="grid">${cs.map(c => `<div class="cell" id="cell-${c.id}"></div>`).join('')}</div>`;
  }).join('');
  G.pool.forEach(drawCell); counts();
}
export function drawCell(c) {
  const el = document.getElementById('cell-' + c.id); if (!el) return;
  const ok = G.found.has(c.id), bad = G.missed.has(c.id) || (G.revealed && !ok);
  if (!ok && !bad) { el.className = 'cell'; el.innerHTML = ''; return; }
  el.className = 'cell ' + (ok ? 'ok' : 'miss');
  const f = flag(c);
  el.innerHTML = (f ? `<img alt="" src="${f}">` : '') + `<span>${esc(name(c))}${G.mode === 'cap' ? `<small>${esc(c.cap)}</small>` : ''}</span>`;
}
function counts() {
  for (const ct of CONTS) {
    const e = document.getElementById('cnt-' + ct.replace(' ', '')); if (!e) continue;
    const a = G.pool.filter(c => c.ct === ct), n = a.filter(c => G.found.has(c.id)).length;
    e.textContent = n + ' / ' + a.length; e.classList.toggle('done', n === a.length);
  }
}

/* ---------- header ---------- */
function showBest() {
  const b = getBest();
  $('#best').innerHTML = b ? `<small>${esc(t('best'))}</small> <b>${b.f}</b> / ${b.n} · ${fmt(b.time)}` : '';
}
function stats() {
  const s = now();
  $('#score').innerHTML = `<b>${G.found.size}</b> / ${G.pool.length}`;
  $('#rate').textContent = s > 5 ? (G.found.size / (s / 60)).toFixed(1) : '0';
  $('#streak').textContent = G.streak;
  const b = $('#clock b');
  if (G.timer) {
    const left = limit() - s; b.textContent = fmt(Math.ceil(left)); b.classList.toggle('low', left <= 60);
    if (left <= 0 && G.state === 'run') finish('timeup');
  } else { b.textContent = fmt(s); b.classList.remove('low'); }
}
function setButtons() {
  const queued = G.mode !== 'type', st = G.state;
  $('#go').textContent = t(st === 'run' ? 'pause' : st === 'paused' ? 'resume' : 'start');
  $('#go').disabled = st === 'done';
  $('#skip').hidden = !queued; $('#skip').disabled = st !== 'run';
  $('#give').disabled = st === 'done';
  $('#q').hidden = G.mode === 'click';
  $('#q').disabled = st === 'done' || st === 'paused' || (queued && st !== 'run');
}
function showPrompt() {
  const p = $('#prompt'), img = $('#pflag');
  if (G.mode === 'type' || !G.cur) { p.classList.remove('on'); return; }
  p.classList.add('on');
  if (G.mode === 'flag') { const f = flag(G.cur); img.hidden = !f; img.src = f; $('#ptext').textContent = t('q_flag'); }
  else { img.hidden = true; $('#ptext').textContent = t(G.mode === 'cap' ? 'q_cap' : 'q_click') + ' ' + name(G.cur) + (G.mode === 'cap' ? ' ?' : ''); }
}
export function applyGameLang() {
  applyStatic();
  $('#title').textContent = t('t_' + G.mode);
  $('#q').placeholder = t('ph_' + G.mode);
  buildList(); setButtons(); showPrompt(); showBest(); map.drawLabels(); stats();
}

/* ---------- scoring ---------- */
function hit(c) {
  G.found.add(c.id);
  const s = now();
  G.streak = (G.mode === 'type' && G.lastHit && s - G.lastHit > 20) ? 1 : G.streak + 1;
  G.lastHit = s; G.bestStreak = Math.max(G.bestStreak, G.streak);
  drawCell(c); counts(); map.paint(); map.pop(c.id);
  document.getElementById('cell-' + c.id)?.classList.add('pop');
  const q = $('#q'); q.classList.add('hit'); setTimeout(() => q.classList.remove('hit'), 400);
  stats(); saveResult();
}
function miss(c) { G.missed.add(c.id); G.streak = 0; drawCell(c); map.paint(); stats(); saveResult(); }
function shake() { const q = $('#q'); q.classList.remove('no'); void q.offsetWidth; q.classList.add('no'); }
function wrong(key, ...a) {
  G.tries++; G.streak = 0; stats(); shake();
  const left = 3 - G.tries;
  if (left <= 0) { say(t('answer', G.mode === 'cap' ? G.cur.cap : name(G.cur))); miss(G.cur); next(); }
  else say(t(key, ...a, left));
}

/* ---------- flow ---------- */
export function newGame() {
  clearInterval(G.tick);
  G.pool = G.region === 'World' ? G.C : G.C.filter(c => c.ct === G.region);
  Object.assign(G, { found: new Set(), missed: new Set(), revealed: false, cur: null, tries: 0, queue: [], state: 'idle', elapsed: 0, streak: 0, bestStreak: 0, lastHit: 0 });
  $('#q').value = ''; $('#sum').classList.remove('on');
  applyGameLang();
  map.project(); map.paint(); map.fit();
  say(t(G.mode === 'type' ? 'go_type' : 'go_q'));
  saveSettings();
}
function start() {
  if (G.state === 'done') return;
  if (G.state === 'idle' && G.mode !== 'type') { say(''); G.queue = shuffle(G.pool); next(); }
  G.state = 'run'; G.t0 = performance.now();
  clearInterval(G.tick); G.tick = setInterval(stats, 250);
  setButtons(); if (G.mode !== 'click') $('#q').focus();
}
function pause() {
  G.elapsed += (performance.now() - G.t0) / 1000; G.state = 'paused';
  clearInterval(G.tick); stats(); setButtons(); say(t('paused'));
}
function next() {
  G.cur = G.queue.shift() || null; G.tries = 0; $('#q').value = '';
  showPrompt(); map.paint();
  if (!G.cur && G.state === 'run') finish('done');
}
function finish(why) {
  if (G.state === 'done') return;
  if (G.state === 'run') G.elapsed += (performance.now() - G.t0) / 1000;
  G.state = 'done'; clearInterval(G.tick); G.revealed = true;
  if (G.cur && !G.found.has(G.cur.id)) G.missed.add(G.cur.id);
  G.cur = null; showPrompt();
  G.pool.forEach(drawCell); map.paint(); stats(); setButtons();
  const all = store.get('best', {}), k = bestKey(), b = all[k];
  const isBest = G.found.size > 0 && (!b || G.found.size > b.f || (G.found.size === b.f && G.elapsed < b.time));
  if (isBest) { all[k] = { f: G.found.size, n: G.pool.length, time: G.elapsed }; store.set('best', all); }
  saveResult(true);
  showBest(); say(t(why)); summary(why, isBest);
}
function summary(why, isBest) {
  const missed = G.pool.filter(c => !G.found.has(c.id)).sort((a, b) => name(a).localeCompare(name(b), G.lang));
  const rate = G.elapsed > 0 ? (G.found.size / (G.elapsed / 60)).toFixed(1) : '0';
  const bars = CONTS.filter(ct => G.pool.some(c => c.ct === ct)).map(ct => {
    const a = G.pool.filter(c => c.ct === ct), n = a.filter(c => G.found.has(c.id)).length;
    return `<div class="barr"><span>${esc(t(ct))}</span><i><s style="width:${100 * n / a.length}%"></s></i><em>${n}/${a.length}</em></div>`;
  }).join('');
  $('#sumbox').innerHTML = `<h2>${esc(t(why))}</h2>${isBest ? `<span class="nb">${esc(t('newbest'))}</span>` : ''}
    <div class="big"><div><b>${G.found.size}/${G.pool.length}</b><span>${esc(t('score'))}</span></div><div><b>${fmt(G.elapsed)}</b><span>${esc(t('time'))}</span></div>
    <div><b>${rate}</b><span>${esc(t('rate'))}</span></div><div><b>${G.bestStreak}</b><span>${esc(t('longest'))}</span></div></div>
    <div class="bars">${bars}</div>
    <h3>${esc(t('missed'))} (${missed.length})</h3>
    <p class="ms">${missed.length ? missed.map(c => esc(name(c))).join(' · ') : esc(t('nomiss'))}</p>
    ${missed.length ? `<p class="note">${esc(t('hover'))}</p>` : ''}
    <div class="row"><button id="sHome">${esc(t('home'))}</button><button id="sClose">${esc(t('close'))}</button><button id="sAgain" class="primary">${esc(t('again'))}</button></div>`;
  $('#sum').classList.add('on');
  $('#sAgain').onclick = newGame; $('#sClose').onclick = closeSum; $('#sHome').onclick = () => { closeSum(); goHome(); };
  $('#sAgain').focus();
}
const closeSum = () => $('#sum').classList.remove('on');

/* ---------- answers ---------- */
function clickAnswer(c) {
  if (G.state !== 'run' || !G.cur) return;
  if (c.id === G.cur.id) { say('✓ ' + name(c)); hit(c); next(); return; }
  map.flash(c.id); wrong('thatwas', name(c));
}
function onInput(e) {
  if (G.state === 'done') return;
  const v = norm(e.target.value);
  if (G.mode === 'type') {
    if (G.state !== 'run') start();
    const c = G.lookup[v]; if (!c || !inPool(c.id)) return;
    if (G.found.has(c.id)) { say(t('already', name(c))); return; }
    e.target.value = ''; say('✓ ' + name(c) + ' — ' + t('capital') + ' ' + (c.cap || '—')); hit(c);
    if (G.found.size === G.pool.length) finish('done');
    return;
  }
  if (G.state !== 'run' || !G.cur) return;
  const ok = G.mode === 'cap' ? G.cur.ca.some(x => norm(x) === v) : G.lookup[v] === G.cur;
  if (ok) { say('✓ ' + (G.mode === 'cap' ? G.cur.cap + ' — ' + name(G.cur) : name(G.cur))); hit(G.cur); next(); }
}
function onEnter(e) {
  if (e.key !== 'Enter' || G.state === 'done' || !$('#q').value.trim()) return;
  if (G.mode === 'type') { say(t('nomatch')); shake(); return; }
  if (G.state === 'run' && G.cur) { $('#q').value = ''; wrong('tryagain'); }
}

export function isPlaying() { return G.state === 'run'; }
export function pauseIfRunning() { if (G.state === 'run') pause(); }

export function initGame(home) {
  goHome = home;
  $('#q').addEventListener('input', onInput);
  $('#q').addEventListener('keydown', onEnter);
  $('#go').onclick = () => G.state === 'run' ? pause() : start();
  $('#skip').onclick = () => { if (G.state !== 'run' || !G.cur) return; say(t('answer', G.mode === 'cap' ? G.cur.cap : name(G.cur))); miss(G.cur); next(); $('#q').focus(); };
  $('#give').onclick = () => finish('gaveup');
  $('#reset').onclick = newGame;
  $('#sum').onclick = e => { if (e.target.id === 'sum') closeSum(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') closeSum(); });
  const toggles = { showMap: () => $('#mapwrap').hidden = !$('#showMap').checked, showList: () => list.hidden = !$('#showList').checked, labels: () => map.drawLabels(), hints: () => map.hideTip() };
  for (const [id, fn] of Object.entries(toggles)) { $('#' + id).onchange = () => { fn(); saveSettings(); }; fn(); }
  return clickAnswer;
}
