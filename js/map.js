// The game's world map: drawing, colouring, labels, zoom and the country fact card.
import { G, $, esc, inPool, name, flag, owner, num, LOC } from './state.js';

const W = 1000, H = 520;
const svg = d3.select('#map').attr('viewBox', `0 0 ${W} ${H}`);
const base = svg.append('g'), g = svg.append('g'), gl = svg.append('g');
const proj = d3.geoNaturalEarth1(), gp = d3.geoPath(proj);
const sphere = base.append('path').attr('class', 'sphere'), grat = base.append('path').attr('class', 'grat');
let zoom, paths, dots, feats, K = 1, info = {}, onPick = () => false;
const tip = $('#tip');

export const ready = () => !!paths;
export const features = () => feats || [];

export async function initMap(pick) {
  onPick = pick;
  const r = await fetch('data/world.json');
  const rd = r.body.getReader(); let got = 0; const parts = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; $('#load').textContent = 'Loading map… ' + Math.round(got / 1024) + ' KB'; }
  const topo = JSON.parse(await new Blob(parts).text());
  feats = topojson.feature(topo, topo.objects.countries).features.filter(f => f.id !== '010');
  paths = g.selectAll('path').data(feats).join('path');
  dots = g.selectAll('circle').data(G.C.filter(c => c.dot)).join('circle');
  zoom = d3.zoom().scaleExtent([1, 40]).translateExtent([[-W * .1, -H * .1], [W * 1.1, H * 1.1]])
    .on('zoom', e => { base.attr('transform', e.transform); g.attr('transform', e.transform); K = e.transform.k; dots.attr('r', 3 / Math.sqrt(K)); drawLabels(); });
  svg.call(zoom);
  $('#load').remove();
  g.on('pointermove', e => { const c = pickAt(e); c ? showTip(e, c) : hideTip(); }).on('pointerleave', hideTip);
  g.on('click', e => { const c = pickAt(e); if (!c) return; if (!onPick(c)) showTip(e, c); });
  $('#zi').onclick = () => svg.transition().call(zoom.scaleBy, 1.6);
  $('#zo').onclick = () => svg.transition().call(zoom.scaleBy, 1 / 1.6);
  $('#z0').onclick = () => G.impl?.focus ? G.impl.focus() : fit();
  addEventListener('scroll', hideTip, { passive: true });
  project(); paint(); G.impl?.focus ? G.impl.focus() : fit();
}

function pickAt(e) { const d = d3.select(e.target).datum(); return d && G.byId[owner(d.id)] || null; }

export function project() {
  if (!paths) return;
  proj.rotate([G.region === 'Oceania' && G.mode !== 'daily' ? -160 : 0, 0]).fitExtent([[4, 4], [W - 4, H - 4]], { type: 'Sphere' });
  sphere.attr('d', gp({ type: 'Sphere' })); grat.attr('d', gp(d3.geoGraticule10()));
  paths.attr('d', gp); info = {};
  for (const f of feats) {
    if (!G.byId[f.id]) continue;
    const polys = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map(p => ({ type: 'Polygon', coordinates: p })) : [f.geometry];
    for (const p of polys) { const a = gp.area(p); if (!info[f.id] || a > info[f.id].a) info[f.id] = { a, b: gp.bounds(p), pt: gp.centroid(p) }; }
  }
  dots.each(function (c) {
    const p = proj([c.ll[1], c.ll[0]]); this.setAttribute('cx', p[0]); this.setAttribute('cy', p[1]);
    if (!info[c.id] || info[c.id].a < 4) info[c.id] = { a: 0, b: [p, p], pt: p, dot: 1 };
  });
}

// Zoom to a set of countries (default: the current region's pool).
export function fit(ids, maxK = 20) {
  if (!zoom) return;
  let tr = d3.zoomIdentity;
  const list = ids || (G.region === 'World' || G.mode === 'daily' ? null : G.pool.map(c => c.id));
  if (list && list.length) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const id of list) {
      if (!ids && G.region === 'Europe' && id === '643') continue; // keep Russia from stretching Europe
      const i = info[id]; if (!i) continue;
      x0 = Math.min(x0, i.b[0][0]); y0 = Math.min(y0, i.b[0][1]); x1 = Math.max(x1, i.b[1][0]); y1 = Math.max(y1, i.b[1][1]);
    }
    const pad = 20, w = Math.max(x1 - x0, 30) + pad, h = Math.max(y1 - y0, 20) + pad;
    const k = Math.min(maxK, .92 / Math.max(w / W, h / H));
    tr = d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  }
  svg.transition().duration(700).call(zoom.transform, tr);
}

function cls(id) {
  const c = G.byId[id];
  if (!c) return 'np';
  const own = G.impl?.cls?.(id);
  if (own != null) return own;
  if (!inPool(id)) return 'np';
  if (G.found.has(id)) return 'ok';
  if (G.missed.has(id) || G.revealed) return 'miss';
  return 'pl';
}

export function paint() {
  if (!paths) return;
  paths.attr('class', d => 'c ' + cls(owner(d.id)));
  dots.attr('class', c => cls(c.id)).attr('display', c => cls(c.id) === 'np' && !G.impl?.allDots ? 'none' : null);
  drawLabels();
}

export function drawLabels() {
  if (!paths) return;
  const extra = G.impl?.labels?.() || [];
  const base = $('#labels').checked ? G.pool.filter(c => G.found.has(c.id) || G.missed.has(c.id) || G.revealed).map(c => c.id) : [];
  const ids = [...new Set([...base, ...extra])].filter(id => info[id]);
  gl.attr('transform', d3.zoomTransform(svg.node()));
  gl.selectAll('text').data(ids, d => d).join('text')
    .text(id => name(G.byId[id]))
    .attr('x', id => info[id].pt[0]).attr('y', id => info[id].pt[1] + (info[id].dot ? -8 / K : 0))
    .style('font-size', 11 / K + 'px').style('stroke-width', 3 / K + 'px') // style, so the stylesheet's sizes don't win
    .attr('display', id => { const i = info[id]; return (extra.includes(id) && !G.impl?.denseLabels) || (i.dot ? K > 3 : i.a * K * K > 900) ? null : 'none'; });
}

function both(id) { return [paths.filter(d => owner(d.id) === id), dots.filter(d => d.id === id)]; }
export function pop(id) { if (paths) both(id).forEach(s => { s.classed('pop', false); void document.body.offsetWidth; s.classed('pop', true); }); }
export function flash(id) { if (paths) both(id).forEach(s => { s.classed('flash', true); setTimeout(() => s.classed('flash', false), 900); }); }

/* ---------- outline of one country (mainland only) ---------- */
export function silhouette(c, w = 160, h = 120, cls = 'sil') {
  const f = (feats || []).find(f => f.id === c.id);
  if (!f) return '';
  let shape = f;
  if (f.geometry.type === 'MultiPolygon') {
    const polys = f.geometry.coordinates.map(p => ({ type: 'Polygon', coordinates: p }));
    shape = polys.reduce((a, b) => d3.geoArea(b) > d3.geoArea(a) ? b : a);
  }
  const p = d3.geoPath(d3.geoMercator().fitExtent([[6, 6], [w - 6, h - 6]], shape));
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Outline of a country"><path d="${p(shape)}"/></svg>`;
}

/* ---------- fact card ---------- */
export function hideTip() { tip.style.display = 'none'; }
export function factCard(c, { hideName = false } = {}) {
  const f = flag(c), img = f ? `<img alt="" src="${f}">` : '';
  const rows = [['Capital', c.cap || '—'], ['Population', num(c.pop) + (c.pop ? ' (2018)' : '')], ['Area', (c.area < 10 ? c.area : Math.round(c.area).toLocaleString(LOC())) + ' km²'],
    ['Languages', c.lang.slice(0, 3).join(', ') || '—'], ['Currency', c.cur.slice(0, 2).join(', ') || '—'], ['Region', c.ct]];
  return `${img}<b>${hideName ? '???' : esc(name(c))}</b><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}
function showTip(e, c) {
  const known = G.impl?.known ? G.impl.known(c.id) : inPool(c.id) && (G.found.has(c.id) || G.missed.has(c.id) || G.revealed);
  const hint = $('#hints').checked && G.mode === 'type' && inPool(c.id);
  if (!known && !hint && (!inPool(c.id) || G.impl?.quietTip)) return hideTip();
  tip.innerHTML = known ? factCard(c) : hint ? factCard(c, { hideName: true }) : `<b>???</b><span>Not named yet</span>`;
  tip.style.display = 'block';
  const r = tip.getBoundingClientRect();
  let x = e.clientX + 14, y = e.clientY + 14;
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
  if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
  tip.style.left = Math.max(4, x) + 'px'; tip.style.top = Math.max(4, y) + 'px';
}
