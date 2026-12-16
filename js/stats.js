// Detailed stats (a Premium feature): how well you know each country, per-game averages and progress over time.
// Right and wrong answers per country are counted on every device; free players see a locked preview.
import { G, $, esc, store, history, flag, name, LOC, CONTS } from './state.js';
import { INFO } from './home.js';
import { landFeatures } from './globe.js';

// [right, wrong] per country id, from every game that asks about one country at a time
export function trackCountry(id, ok) {
  const s = store.get('cstats', {}), r = s[id] || [0, 0];
  r[ok ? 0 : 1]++; s[id] = r; store.set('cstats', s);
}
const acc = ([r, w]) => r / (r + w);
const colour = a => a == null ? 'rgba(120,150,255,.10)' : a >= .85 ? '#3ddc84' : a >= .6 ? '#a3e05f' : a >= .4 ? '#ffc857' : '#ff5f6d';

function weakest(cs) {
  return Object.entries(cs).filter(([id, v]) => G.byId[id] && v[1] > 0 && v[0] + v[1] >= 2)
    .sort((a, b) => acc(a[1]) - acc(b[1]) || (b[1][1] - a[1][1])).slice(0, 10);
}
function accuracyMap(cs) {
  const feats = landFeatures(); if (!feats.length || !window.d3) return '<p class="note">The map is still loading.</p>';
  const W = 640, H = 330, proj = d3.geoNaturalEarth1().fitSize([W, H], { type: 'Sphere' }), path = d3.geoPath(proj);
  return `<svg class="accmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="World map coloured by how often you answer each country correctly">
    <path class="sph" d="${path({ type: 'Sphere' })}"/>${feats.map(f => { const v = cs[f.id]; const a = v ? acc(v) : null; const c = G.byId[f.id];
      return `<path d="${path(f)}" fill="${colour(a)}"><title>${esc(c ? name(c) : '')}${v ? ` — ${Math.round(a * 100)}% (${v[0]} / ${v[0] + v[1]})` : ''}</title></path>`; }).join('')}</svg>
    <div class="acclegend"><span><i style="background:#3ddc84"></i>85%+</span><span><i style="background:#a3e05f"></i>60–85%</span><span><i style="background:#ffc857"></i>40–60%</span><span><i style="background:#ff5f6d"></i>under 40%</span><span><i style="background:rgba(120,150,255,.25)"></i>not asked yet</span></div>`;
}
function perGame(h) {
  const by = {};
  for (const r of h) { const m = r.m; if (!INFO[m]) continue; (by[m] ||= []).push(r); }
  const rows = Object.entries(by).map(([m, rs]) => {
    const fr = rs.filter(r => r.n > 0).map(r => r.v / r.n);
    const avg = fr.length ? Math.round(100 * fr.reduce((a, b) => a + b, 0) / fr.length) + '%' : '—';
    const last5 = rs.slice(-5).filter(r => r.n > 0).map(r => r.v / r.n), prev5 = rs.slice(-10, -5).filter(r => r.n > 0).map(r => r.v / r.n);
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    const trend = last5.length && prev5.length ? (mean(last5) - mean(prev5) > .03 ? '↑' : mean(last5) - mean(prev5) < -.03 ? '↓' : '→') : '';
    return [INFO[m][0], rs.length, avg, trend];
  }).sort((a, b) => b[1] - a[1]);
  return rows.length ? `<table class="stable"><thead><tr><th>Game</th><th>Played</th><th>Average</th><th>Trend</th></tr></thead><tbody>${rows.map(([t, n, a, tr]) => `<tr><td>${esc(t)}</td><td>${n}</td><td>${a}</td><td>${tr}</td></tr>`).join('')}</tbody></table>` : '<p class="note">Play a few games to see averages here.</p>';
}
function weeks(h) {
  const W = 12, now = Date.now(), wk = 7 * 864e5, counts = Array(W).fill(0);
  for (const r of h) { const i = W - 1 - Math.floor((now - r.d) / wk); if (i >= 0 && i < W) counts[i]++; }
  const max = Math.max(1, ...counts);
  return `<div class="wkchart" role="img" aria-label="Games played per week, last ${W} weeks">${counts.map((c, i) => `<div title="${c}"><i style="height:${Math.max(2, 100 * c / max)}%"></i><small>${i === W - 1 ? 'now' : ''}</small></div>`).join('')}</div><p class="note">Games played per week, the last ${W} weeks.</p>`;
}
function byContinent(cs) {
  return `<div class="bars">${CONTS.map(ct => { let r = 0, w = 0; for (const c of G.C) if (c.ct === ct && cs[c.id]) { r += cs[c.id][0]; w += cs[c.id][1]; }
    const a = r + w ? r / (r + w) : null;
    return `<div class="barr"><span>${esc(ct)}</span><i><s style="width:${a == null ? 0 : 100 * a}%;background:${colour(a)}"></s></i><em>${a == null ? '—' : Math.round(100 * a) + '%'}</em></div>`; }).join('')}</div>`;
}

// The section on your own profile. Free players get a blurred sample and the Premium button.
export function detailedStats(premium) {
  if (!premium) {
    return `<section class="panel dstats locked"><h2>Detailed stats <span class="pbadge">★ Premium</span></h2>
      <div class="dsample" aria-hidden="true"><div class="wkchart">${[3, 5, 2, 7, 6, 9, 4, 8, 10, 6, 9, 12].map(v => `<div><i style="height:${v * 8}%"></i></div>`).join('')}</div>
        <div class="bars">${CONTS.map((ct, i) => `<div class="barr"><span>${esc(ct)}</span><i><s style="width:${[82, 64, 91, 58, 73, 40][i]}%"></s></i><em>••</em></div>`).join('')}</div></div>
      <div class="dlock"><p><b>See where you’re strong and where you slip.</b> Your weakest countries, an accuracy map of the world, averages for every game and your progress week by week.</p>
        <button class="gold" data-premium>★ Unlock with Premium</button></div></section>`;
  }
  const cs = store.get('cstats', {}), h = history(), weak = weakest(cs);
  const total = Object.values(cs).reduce((s, [r, w]) => s + r + w, 0), right = Object.values(cs).reduce((s, [r]) => s + r, 0);
  return `<section class="panel dstats"><h2>Detailed stats <span class="pbadge">★ Premium</span></h2>
    <div class="dgrid">
      <div><h3>Accuracy map</h3>${accuracyMap(cs)}<p class="note">${total ? `${Math.round(100 * right / total)}% right over ${total.toLocaleString(LOC())} answers about single countries (flags, capitals, outlines, map clicks).` : 'Answer some flag, capital, outline or map questions and the map fills in.'}</p></div>
      <div><h3>Your weakest countries</h3>${weak.length ? `<ol class="weak">${weak.map(([id, v]) => { const c = G.byId[id], f = flag(c); return `<li>${f ? `<img src="${f}" alt="">` : ''}<span>${esc(name(c))}</span><b>${Math.round(100 * acc(v))}%</b><small>${v[0]} / ${v[0] + v[1]}</small></li>`; }).join('')}</ol>` : '<p class="note">Nothing to report yet — countries you miss twice or more show up here.</p>'}
        <h3>By continent</h3>${byContinent(cs)}</div>
    </div>
    <div class="dgrid"><div><h3>Every game</h3>${perGame(h)}</div><div><h3>Progress</h3>${weeks(h)}</div></div></section>`;
}
