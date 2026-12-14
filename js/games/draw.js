// Draw the border: draw a country's outline from memory. Your shape is resized onto the real one
// and scored by how much they overlap. 5 rounds, no clock.
import { G, $, esc, name, flag, shuffle } from '../state.js';
import { ctxRef } from './ctx.js';

const ROUNDS = 5, W = 600, H = 420;
const ctx = () => ctxRef.ctx;
let list = [], i = -1, cur = null, pts = [], drawing = false, done = false, total = 0, log = [], canvas = null;

function mainland(c) {
  const f = ctx().map.features().find(f => f.id === c.id); if (!f) return null;
  if (f.geometry.type !== 'MultiPolygon') return f;
  return f.geometry.coordinates.map(p => ({ type: 'Polygon', coordinates: p })).reduce((a, b) => d3.geoArea(b) > d3.geoArea(a) ? b : a);
}
function targetPath(c, w, h, pad) {
  const shape = mainland(c); if (!shape) return null;
  const proj = d3.geoMercator().fitExtent([[pad, pad], [w - pad, h - pad]], shape), gp = d3.geoPath(proj);
  return { d: gp(shape), b: gp.bounds(shape) };
}
// fit the player's drawing onto the real shape's box (same area, same centre)
function fitted(points, b) {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const uw = Math.max(1, x1 - x0), uh = Math.max(1, y1 - y0), tw = b[1][0] - b[0][0], th = b[1][1] - b[0][1];
  const s = Math.sqrt((tw * th) / (uw * uh)), cx = (b[0][0] + b[1][0]) / 2, cy = (b[0][1] + b[1][1]) / 2;
  return points.map(([x, y]) => [cx + (x - (x0 + x1) / 2) * s, cy + (y - (y0 + y1) / 2) * s]);
}
const toD = p => 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
function overlap(dA, dB) {
  const S = 200, k = S / W, c = document.createElement('canvas'); c.width = S; c.height = Math.round(H * k);
  const g = c.getContext('2d', { willReadFrequently: true });
  const mask = d => { g.clearRect(0, 0, c.width, c.height); g.save(); g.scale(k, k); g.fill(new Path2D(d)); g.restore(); return g.getImageData(0, 0, c.width, c.height).data; };
  const a = mask(dA), b = mask(dB); let inter = 0, uni = 0;
  for (let j = 3; j < a.length; j += 4) { const x = a[j] > 127, y = b[j] > 127; if (x && y) inter++; if (x || y) uni++; }
  return uni ? inter / uni : 0;
}

function paint(result) {
  const g = canvas.getContext('2d'), dpr = canvas.width / W;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  g.strokeStyle = 'rgba(140,180,255,.08)'; g.lineWidth = 1;
  for (let x = 0; x <= W; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y <= H; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  if (result) {
    g.fillStyle = 'rgba(255,200,87,.35)'; g.strokeStyle = '#ffc857'; g.lineWidth = 2;
    const t = new Path2D(result.target); g.fill(t); g.stroke(t);
    const u = new Path2D(result.user); g.fillStyle = 'rgba(94,231,255,.25)'; g.strokeStyle = '#5ee7ff'; g.fill(u); g.stroke(u);
    return;
  }
  if (pts.length > 1) {
    g.strokeStyle = '#5ee7ff'; g.lineWidth = 3; g.lineJoin = g.lineCap = 'round'; g.shadowColor = '#5ee7ff'; g.shadowBlur = 8;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); if (!drawing) g.closePath(); g.stroke(); g.shadowBlur = 0;
  }
}
function board() {
  const f = flag(cur);
  ctx().list.innerHTML = `<div class="drawwrap"><canvas id="drawpad" width="${W * 2}" height="${H * 2}" aria-label="Drawing area: draw the outline of ${esc(name(cur))}"></canvas>
    <div class="drawside">${f ? `<img src="${f}" alt="">` : ''}<h2>Draw ${esc(name(cur))}</h2><p class="note">Round ${i + 1} of ${ROUNDS}. Draw the border in one line — size and position don’t matter, only the shape. Lift your finger or mouse to close it.</p>
      <div class="row left"><button id="drClear">Clear</button><button id="drDone" class="primary" disabled>Check my drawing</button></div>
      <p id="drScore" class="drscore"></p>
      <div class="drlog">${log.map(r => `<div class="grow"><span class="gn">${esc(name(G.byId[r.id]))}</span><span></span><span></span><span class="pc"><i style="width:${r.p}%"></i><b>${r.p}%</b></span></div>`).join('')}</div></div></div>`;
  canvas = $('#drawpad');
  const pos = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  canvas.onpointerdown = e => { if (done || G.state !== 'run') return; canvas.setPointerCapture(e.pointerId); drawing = true; pts = [pos(e)]; paint(); };
  canvas.onpointermove = e => { if (!drawing) return; const p = pos(e), l = pts[pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2) { pts.push(p); paint(); } };
  canvas.onpointerup = canvas.onpointercancel = () => { if (!drawing) return; drawing = false; paint(); $('#drDone').disabled = pts.length < 8; };
  $('#drClear').onclick = () => { if (done) return; pts = []; paint(); $('#drDone').disabled = true; };
  $('#drDone').onclick = check;
  paint();
}
function check() {
  if (done || pts.length < 8) return;
  const t = targetPath(cur, W, H, 40); if (!t) return;
  const user = toD(fitted(pts, t.b)), p = Math.round(100 * overlap(t.d, user));
  done = true; total += p; log.push({ id: cur.id, p });
  if (p >= 60) { G.found.add(cur.id); ctx().good(); } else { G.missed.add(cur.id); ctx().shake(); }
  paint({ target: t.d, user });
  $('#drScore').innerHTML = `<b>${p}%</b> match — ${p >= 80 ? 'superb!' : p >= 60 ? 'nice shape.' : p >= 40 ? 'not bad.' : 'keep practising.'} <small><span class="sw y"></span>real border <span class="sw c"></span>your drawing</small>`;
  $('#drDone').disabled = true; $('#drClear').disabled = true; ctx().stats();
  ctx().waitNext(next, i + 1 >= list.length ? 'See results →' : 'Next country →');
}
function next() {
  i++; cur = list[i] || null; pts = []; done = false; drawing = false;
  if (!cur) { ctx().finish('done'); return; }
  ctx().prompt(''); board();
}

const game = {
  map: false, noClock: true, title: 'Draw the border', input: false, autoStart: false, pausable: false, streak: false,
  score: () => `<b>${total}</b> / ${ROUNDS * 100}`,
  bestText: b => `${b.v} / ${ROUNDS * 100}`,
  globeTotal: () => ROUNDS,
  setup() { list = shuffle(G.pool.filter(c => !c.dot && c.area >= 20000), G.rng).slice(0, ROUNDS); i = -1; cur = null; total = 0; log = []; ctx().list.innerHTML = '<p class="note">Loading shapes…</p>'; },
  start() { next(); },
  result() {
    return { v: total, n: ROUNDS * 100, frac: total / (ROUNDS * 100), headline: `${total} / ${ROUNDS * 100} — average ${Math.round(total / Math.max(1, log.length))}% match`,
      title: 'Drawings done', rank: total >= 350 ? 'Master cartographer' : total >= 250 ? 'Steady hand' : total >= 150 ? 'Sketcher' : 'Abstract artist',
      stats: [[`${total}`, 'Points'], [`${log.length ? Math.max(...log.map(r => r.p)) : 0}%`, 'Best match']],
      listTitle: 'Your matches', list: log.map(r => `${name(G.byId[r.id])} ${r.p}%`) };
  },
};
export default game;
