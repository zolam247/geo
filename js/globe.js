// Spinning globe on the home screen, plus the starfield behind every screen.
import { $, owner } from './state.js';

let land = null, timer = null, rot = [20, -18], dragging = false, target = null;
let found = new Set(), missed = new Set();
// rotation that faces each region
const FACE = { Africa: [-18, -2], Asia: [-90, -32], Europe: [-15, -50], 'North America': [95, -40], 'South America': [60, 18], Oceania: [-150, 18] };

// Colour the globe with a saved result and turn it toward the region.
export const landFeatures = () => land || [];
export function showResult(r, region) {
  found = new Set(r ? r.found : []); missed = new Set(r ? r.missed : []);
  target = FACE[region] || null;
  startSpin();
}
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function initGlobe() {
  const topo = await (await fetch('data/globe.json')).json();
  land = topojson.feature(topo, topo.objects.countries).features;
  const canvas = $('#globe');
  d3.select(canvas).call(d3.drag()
    .on('start', () => { dragging = true; target = null; canvas.style.cursor = 'grabbing'; })
    .on('drag', e => { rot = [rot[0] + e.dx * .35, Math.max(-60, Math.min(60, rot[1] - e.dy * .35))]; draw(); })
    .on('end', () => { dragging = false; canvas.style.cursor = ''; }));
  new ResizeObserver(draw).observe(canvas);
  startSpin();
}

export function startSpin() {
  if (!land) return;
  if (timer) { draw(); return; }
  let last = 0;
  timer = d3.timer(el => {
    const dt = el - last;
    if (!dragging && target) {
      // ease toward the region, taking the short way round
      let dx = ((target[0] - rot[0]) % 360 + 540) % 360 - 180;
      const f = still ? 1 : Math.min(1, dt * .004);
      rot = [rot[0] + dx * f, rot[1] + (target[1] - rot[1]) * f];
    } else if (!still && !dragging) rot[0] += dt * .008;
    last = el; if ($('#home').hidden) return stopSpin(); draw();
    if (still && (!target || Math.abs(rot[0] - target[0]) < .5)) stopSpin();
  });
}
export function stopSpin() { if (timer) { timer.stop(); timer = null; } }

function draw() {
  const canvas = $('#globe'); if (!land || !canvas.clientWidth) return;
  const dpr = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  const r = Math.min(w, h) / 2 - 46, cx = w / 2, cy = h / 2; // room for the glow inside the canvas
  const proj = d3.geoOrthographic().rotate(rot).translate([cx, cy]).scale(r).clipAngle(90);
  const path = d3.geoPath(proj, ctx);
  // ocean
  const sea = ctx.createRadialGradient(cx - r * .35, cy - r * .4, r * .1, cx, cy, r);
  sea.addColorStop(0, '#1b3a86'); sea.addColorStop(.7, '#0b1846'); sea.addColorStop(1, '#050b26');
  ctx.save(); ctx.shadowColor = 'rgba(94,231,255,.55)'; ctx.shadowBlur = 40;
  ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = sea; ctx.fill(); ctx.restore();
  // graticule
  ctx.beginPath(); path(d3.geoGraticule10()); ctx.strokeStyle = 'rgba(140,180,255,.12)'; ctx.lineWidth = .6; ctx.stroke();
  // land
  const id = f => owner(f.id);
  ctx.beginPath(); for (const f of land) if (!found.has(id(f)) && !missed.has(id(f))) path(f);
  ctx.fillStyle = '#2a4c9a'; ctx.fill(); ctx.strokeStyle = 'rgba(150,200,255,.45)'; ctx.lineWidth = .5; ctx.stroke();
  for (const [set, col, glow] of [[missed, '#ff5f6d', 'rgba(255,95,109,.8)'], [found, '#3ddc84', 'rgba(61,220,132,.9)']]) {
    if (!set.size) continue;
    ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 8;
    ctx.beginPath(); for (const f of land) if (set.has(id(f))) path(f);
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = 'rgba(4,8,24,.5)'; ctx.lineWidth = .5; ctx.stroke(); ctx.restore();
  }
  // rim light
  const rim = ctx.createRadialGradient(cx, cy, r * .82, cx, cy, r);
  rim.addColorStop(0, 'rgba(94,231,255,0)'); rim.addColorStop(1, 'rgba(94,231,255,.35)');
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = rim; ctx.fill();
}

export function drawStars() {
  const c = $('#stars'), dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = Math.round(innerWidth * innerHeight / 4500);
  for (let i = 0; i < n; i++) {
    const x = rnd() * innerWidth, y = rnd() * innerHeight, s = rnd();
    ctx.fillStyle = `rgba(${200 + s * 55},${210 + s * 45},255,${.25 + s * .6})`;
    ctx.beginPath(); ctx.arc(x, y, s > .97 ? 1.6 : s * .9 + .2, 0, 7); ctx.fill();
  }
}
