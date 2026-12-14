// The five list games: type every country, click on the map, capitals,
// reverse capitals and flags. They share a continent list and a question queue.
import { G, $, CONTS, esc, name, flag, shuffle, inPool, norm } from '../state.js';

const conts = () => CONTS.filter(ct => G.pool.some(c => c.ct === ct));

function buildList(ctx) {
  ctx.list.innerHTML = conts().map(ct => {
    const cs = G.pool.filter(c => c.ct === ct).sort((a, b) => name(a).localeCompare(name(b)));
    return `<h2>${esc(ct)}<small id="cnt-${ct.replace(' ', '')}"></small></h2><div class="grid">${cs.map(c => `<div class="cell" id="cell-${c.id}"></div>`).join('')}</div>`;
  }).join('');
}
function counts() {
  for (const ct of CONTS) {
    const e = document.getElementById('cnt-' + ct.replace(' ', '')); if (!e) continue;
    const a = G.pool.filter(c => c.ct === ct), n = a.filter(c => G.found.has(c.id)).length;
    e.textContent = n + ' / ' + a.length; e.classList.toggle('done', n === a.length);
  }
}
function drawCell(c) {
  const el = document.getElementById('cell-' + c.id); if (!el) return;
  const ok = G.found.has(c.id), bad = G.missed.has(c.id) || (G.revealed && !ok);
  if (!ok && !bad) { el.className = 'cell'; el.innerHTML = ''; return; }
  el.className = 'cell ' + (ok ? 'ok' : 'miss');
  const f = flag(c), cap = G.mode === 'cap' || G.mode === 'rcap';
  el.innerHTML = (f ? `<img alt="" src="${f}">` : '') + `<span>${esc(name(c))}${cap ? `<small>${esc(c.cap)}</small>` : ''}</span>`;
  counts();
}
function summaryBars() {
  return `<div class="bars">${conts().map(ct => {
    const a = G.pool.filter(c => c.ct === ct), n = a.filter(c => G.found.has(c.id)).length;
    return `<div class="barr"><span>${esc(ct)}</span><i><s style="width:${100 * n / a.length}%"></s></i><em>${n}/${a.length}</em></div>`;
  }).join('')}</div>`;
}

function make(mode, o) {
  let queue = [], cur = null, tries = 0;
  const answerOf = c => mode === 'cap' ? c.cap : name(c);
  function show(ctx) {
    if (!cur) return ctx.prompt('');
    if (mode === 'flag') { const f = flag(cur); ctx.prompt(`${f ? `<img src="${f}" alt="Flag to guess">` : ''}<span>Which country has this flag?</span>`); }
    else if (mode === 'rcap') ctx.prompt(`<span>Which country has the capital <em>${esc(cur.cap)}</em>?</span>`);
    else if (mode === 'cap') ctx.prompt(`<span>What is the capital of <em>${esc(name(cur))}</em>?</span>`);
    else ctx.prompt(`<span>Click on <em>${esc(name(cur))}</em></span>`);
  }
  function next(ctx) {
    cur = queue.shift() || null; tries = 0; $('#q').value = '';
    show(ctx); ctx.map.paint();
    if (!cur) ctx.finish('done');
  }
  function wrong(ctx, msg) {
    tries++; G.streak = 0; ctx.shake(); ctx.stats();
    if (tries >= 3) { ctx.say(`The answer was ${answerOf(cur)}.`); ctx.miss(cur); next(ctx); }
    else ctx.say(`${msg} ${3 - tries} ${3 - tries === 1 ? 'try' : 'tries'} left.`);
  }
  const queued = mode !== 'type';
  return {
    title: o.title, quietTip: !!o.quiet, placeholder: o.ph, typing: mode !== 'click', input: mode !== 'click', skipBtn: queued, autoStart: !queued, rate: true, revealAll: true,
    limit: () => G.timer * 60,
    time: timePick,
    setup(ctx) { queue = []; cur = null; buildList(ctx); counts(); },
    start(ctx) { if (queued) { queue = shuffle(G.pool); next(ctx); } },
    drawCell,
    redraw() { G.pool.forEach(drawCell); cur = null; $('#prompt').className = ''; },
    end() { if (cur && !G.found.has(cur.id)) G.missed.add(cur.id); },
    cls: id => (mode === 'cap' && cur && cur.id === id && G.state === 'run') ? 'cur' : null,
    input(v, raw, el) {
      if (mode === 'type') {
        const c = G.lookup[v]; if (!c || !inPool(c.id)) return;
        if (G.found.has(c.id)) { o.ctx.say(`${name(c)} is already named.`); return; }
        el.value = ''; o.ctx.say(`✓ ${name(c)} — capital ${c.cap || '—'}`); o.ctx.hit(c);
        if (G.found.size === G.pool.length) o.ctx.finish('done');
        return;
      }
      if (!cur) return;
      const ok = mode === 'cap' ? cur.ca.some(x => norm(x) === v) : G.lookup[v] === cur;
      if (ok) { o.ctx.say('✓ ' + (mode === 'cap' ? `${cur.cap} — ${name(cur)}` : name(cur))); o.ctx.hit(cur); next(o.ctx); }
    },
    enter() {
      if (mode === 'type') { o.ctx.say('No match — keep trying.'); o.ctx.shake(); return; }
      if (cur) { $('#q').value = ''; wrong(o.ctx, 'Not quite —'); }
    },
    skip() { if (!cur) return; o.ctx.say(`The answer was ${answerOf(cur)}.`); o.ctx.miss(cur); next(o.ctx); },
    pick: mode === 'click' ? c => {
      if (!cur) return;
      if (c.id === cur.id) { o.ctx.say('✓ ' + name(c)); o.ctx.hit(c); next(o.ctx); return; }
      o.ctx.map.flash(c.id); wrong(o.ctx, `That’s ${name(c)} —`);
    } : null,
    result(why) {
      const n = G.pool.length, f = G.found.size, missed = G.pool.filter(c => !G.found.has(c.id)).map(name).sort();
      const titles = { timeup: 'Time’s up!', gaveup: 'You gave up.', done: 'All done!' };
      return { v: f, n, frac: f / n, headline: `${f}/${n}`, title: titles[why] || 'Game over',
        stats: [[`${f}/${n}`, 'Score'], [fmtTime(), 'Time'], [(G.elapsed > 0 ? f / (G.elapsed / 60) : 0).toFixed(1), 'Per minute'], [String(G.bestStreak), 'Longest streak']],
        html: summaryBars(), listTitle: `Missed (${missed.length})`, list: missed, missedCount: missed.length };
    },
  };
}
import { TIMERS, saveSettings } from '../state.js';
export const timePick = { label: 'Time', options: TIMERS.map(m => [m, m ? m + ' min' : 'No limit']), get: () => G.timer, set: v => { G.timer = +v; saveSettings(); } };
function fmtTime() { const s = Math.round(G.elapsed); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

// ctx is shared and set once; each game object reads it through `o.ctx`
import { ctxRef } from './ctx.js';
const defs = {
  type: { title: 'Name every country', ph: 'Type a country name…' },
  click: { title: 'Click the country', ph: '', quiet: true },
  cap: { title: 'Name the capitals', ph: 'Type the capital…' },
  rcap: { title: 'Reverse capitals', ph: 'Type the country…' },
  flag: { title: 'Guess the flag', ph: 'Type the country…' },
};
const out = {};
for (const [m, d] of Object.entries(defs)) out[m] = make(m, { ...d, get ctx() { return ctxRef.ctx; } });
export default out;
