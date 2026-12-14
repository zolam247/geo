// Leaderboard page: the record holders of every game, for the whole world or one continent.
import { G, $, CONTS, CLASSIC, EXTRA, esc, fmt, store, usesRegion } from './state.js';
import { INFO, scoreText } from './home.js';
import { allRecords, boardStatus } from './leaderboard.js';
import * as online from './online.js';

// What each game's record means. "complete" boards rank players who finished everything by speed.
const RECORD = {
  type: { label: 'Fastest to name every country', complete: true },
  click: { label: 'Fastest to find every country', complete: true },
  cap: { label: 'Fastest to name every capital', complete: true },
  rcap: { label: 'Fastest through every reverse capital', complete: true },
  flag: { label: 'Fastest to name every flag', complete: true },
  shapes: { label: 'Fastest to name every outline', complete: true },
  daily: { label: 'Best daily mystery solves' },
  locate: { label: 'Highest Pin it score' },
  borders: { label: 'Most neighbours named' },
  sorter: { label: 'Most countries sorted' },
  hl: { label: 'Longest higher-or-lower streak' },
  draw: { label: 'Best drawn borders' },
  language: { label: 'Most niche language score' },
  popguess: { label: 'Best population guesses' },
  chain: { label: 'Longest country chain' },
  speed: { label: 'Most correct in a speed run' },
  road: { label: 'Best road trip' },
};
let region = 'World';
const modeOf = b => b.split('|')[0], regionOf = b => b.split('|')[1] || 'World';

// best entry per player for one game in one region (any time limit), ranked
function rank(rows, mode) {
  const rec = RECORD[mode], mine = rows.filter(r => modeOf(r.board) === mode && (!usesRegion(mode) || regionOf(r.board) === region));
  const per = new Map();
  for (const r of mine) {
    const done = rec.complete && r.n && r.v >= r.n;
    const k = r.id, o = per.get(k);
    const score = { ...r, done };
    const better = !o || (rec.complete ? (done && !o.done) || (done === o.done && (done ? r.t < o.t : r.v > o.v || (r.v === o.v && r.t < o.t))) : r.v > o.v || (r.v === o.v && r.t < o.t));
    if (better) per.set(k, score);
  }
  return [...per.values()].sort((a, b) => rec.complete
    ? (b.done - a.done) || (a.done ? a.t - b.t : b.v - a.v || a.t - b.t)
    : b.v - a.v || a.t - b.t);
}

function card(mode, rows) {
  const rec = RECORD[mode], top = rows.slice(0, 50);
  const fmtRow = r => rec.complete && r.done ? `${fmt(r.t)}` : scoreText(mode, r);
  return `<section class="panel rcard"><h2><span>${esc(INFO[mode][0])}</span><small>${esc(rec.label)} · top ${Math.min(50, rows.length) || 50}</small></h2>
    ${top.length ? `<ol class="board top50">${top.map((r, i) => `<li class="${r.me ? 'me' : ''}"><span class="pos">${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</span><span class="who" data-name="${esc(r.name)}${r.me ? ' (you)' : ''}"></span><b>${esc(fmtRow(r))}</b><small>${rec.complete && r.done ? 'all ' + r.n : r.t ? fmt(r.t) : ''}</small></li>`).join('')}</ol>`
      : '<p class="note">No records yet — be the first.</p>'}
    <button class="ghost small" data-play="${mode}">Play ${esc(INFO[mode][0])} →</button></section>`;
}

export async function renderRecords(onPlay) {
  const el = $('#recordsBody');
  $('#recRegions').innerHTML = ['World', ...CONTS].map(r => `<button data-rreg="${r}" aria-pressed="${r === region}">${r === 'World' ? 'Whole world' : r}</button>`).join('');
  el.innerHTML = '<p class="note">Loading records…</p>';
  let rows = null;
  try { rows = await allRecords(); } catch (e) { rows = null; }
  let note = '';
  if (!rows) {
    // no shared leaderboard here: show this browser's own records
    rows = Object.entries(store.get('best', {})).map(([board, b]) => ({ id: 'me', name: online.me.profile?.username || 'You', board, v: b.v, n: b.n, t: b.t, me: true }));
    note = boardStatus() === 'loading' ? 'The shared leaderboard is still loading — showing your own records for now.' : 'The shared leaderboard isn’t available here, so these are your own records.';
  } else if (online.available() && !online.me.profile) note = 'Sign in to put your records on these boards.';
  const modes = [...CLASSIC, 'shapes', 'daily', ...EXTRA.filter(m => m !== 'daily' && m !== 'shapes')].filter(m => RECORD[m] && (usesRegion(m) || region === 'World'));
  el.innerHTML = (note ? `<p class="note recnote">${esc(note)}</p>` : '') + `<div class="rgrid2">${modes.map(m => card(m, rank(rows, m))).join('')}</div>`;
  el.querySelectorAll('.who').forEach(s => { s.textContent = s.dataset.name; });
  el.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { G.mode = b.dataset.play; if (usesRegion(G.mode)) G.region = region; onPlay(); });
}

export function initRecords(onPlay) {
  $('#recRegions').addEventListener('click', e => { const b = e.target.closest('[data-rreg]'); if (!b) return; region = b.dataset.rreg; renderRecords(onPlay); });
}
