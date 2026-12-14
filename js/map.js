// The game's world map: drawing, colouring, labels, zoom and tooltip.
import { G, $, esc, inPool, name, flag, owner } from './state.js';
import { t } from './i18n.js';

const W = 1000, H = 520;
const svg = d3.select('#map').attr('viewBox', `0 0 ${W} ${H}`);
const base = svg.append('g'), g = svg.append('g'), gl = svg.append('g');
const proj = d3.geoNaturalEarth1(), gp = d3.geoPath(proj);
const sphere = base.append('path').attr('class', 'sphere'), grat = base.append('path').attr('class', 'grat');
let zoom, paths, dots, feats, K = 1, info = {}, onPick = () => {};
const tip = $('#tip');

export const ready = () => !!paths;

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
  g.on('click', e => { const c = pickAt(e); if (!c) return; if (G.mode === 'click') onPick(c); else showTip(e, c); });
  $('#zi').onclick = () => svg.transition().call(zoom.scaleBy, 1.6);
  $('#zo').onclick = () => svg.transition().call(zoom.scaleBy, 1 / 1.6);
  $('#z0').onclick = fit;
  addEventListener('scroll', hideTip, { passive: true });
  project(); paint(); fit();
}

function pickAt(e) { const d = d3.select(e.target).datum(); return d && G.byId[owner(d.id)] || null; }

export function project() {
  if (!paths) return;
  proj.rotate([G.region === 'Oceania' ? -160 : 0, 0]).fitExtent([[4, 4], [W - 4, H - 4]], { type: 'Sphere' });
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

export function fit() {
  if (!zoom) return;
  let tr = d3.zoomIdentity;
  if (G.region !== 'World') {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const c of G.pool) {
      if (G.region === 'Europe' && c.id === '643') continue; // keep Russia from stretching the view
      const i = info[c.id]; if (!i) continue;
      x0 = Math.min(x0, i.b[0][0]); y0 = Math.min(y0, i.b[0][1]); x1 = Math.max(x1, i.b[1][0]); y1 = Math.max(y1, i.b[1][1]);
    }
    const k = Math.min(20, .92 / Math.max((x1 - x0) / W, (y1 - y0) / H));
    tr = d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  }
  svg.transition().duration(700).call(zoom.transform, tr);
}

function cls(id) {
  if (!G.byId[id] || !inPool(id)) return 'np';
  if (G.found.has(id)) return 'ok';
  if (G.missed.has(id) || G.revealed) return 'miss';
  if (G.cur && G.cur.id === id && G.mode === 'cap') return 'cur';
  return 'pl';
}

export function paint() {
  if (!paths) return;
  paths.attr('class', d => 'c ' + cls(owner(d.id)));
  dots.attr('class', c => cls(c.id)).attr('display', c => inPool(c.id) ? null : 'none');
  drawLabels();
}

export function drawLabels() {
  if (!paths) return;
  const ids = $('#labels').checked ? G.pool.filter(c => G.found.has(c.id) || G.missed.has(c.id) || G.revealed).map(c => c.id).filter(id => info[id]) : [];
  gl.attr('transform', d3.zoomTransform(svg.node()));
  gl.selectAll('text').data(ids, d => d).join('text')
    .text(id => name(G.byId[id]))
    .attr('x', id => info[id].pt[0]).attr('y', id => info[id].pt[1] + (info[id].dot ? -8 / K : 0))
    .style('font-size', 11 / K + 'px').style('stroke-width', 3 / K + 'px') // style, so the stylesheet's sizes don't win
    .attr('display', id => { const i = info[id]; return (i.dot ? K > 3 : i.a * K * K > 900) ? null : 'none'; });
}

function both(id) { return [paths.filter(d => owner(d.id) === id), dots.filter(d => d.id === id)]; }
export function pop(id) { if (paths) both(id).forEach(s => s.classed('pop', true)); }
export function flash(id) { if (paths) both(id).forEach(s => { s.classed('flash', true); setTimeout(() => s.classed('flash', false), 900); }); }

export function hideTip() { tip.style.display = 'none'; }
function showTip(e, c) {
  if (!inPool(c.id)) return hideTip();
  const known = G.found.has(c.id) || G.missed.has(c.id) || G.revealed;
  const hint = $('#hints').checked && G.mode === 'type';
  const f = flag(c), img = f ? `<img alt="" src="${f}">` : '';
  tip.innerHTML = known ? `${img}<b>${esc(name(c))}</b><span>${esc(t('capital'))}: ${esc(c.cap || '—')}</span>`
    : hint ? `${img}<b>???</b><span>${esc(t('capital'))}: ${esc(c.cap || '—')}</span>`
    : `<b>???</b><span>${esc(t('notyet'))}</span>`;
  tip.style.display = 'block';
  const r = tip.getBoundingClientRect();
  let x = e.clientX + 14, y = e.clientY + 14;
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
  if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
  tip.style.left = Math.max(4, x) + 'px'; tip.style.top = Math.max(4, y) + 'px';
}
