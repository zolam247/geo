// Confetti bursts and small pop-up notices.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let canvas, ctx, parts = [], running = false;

export function confetti(amount = 140) {
  if (still) return;
  if (!canvas) {
    canvas = document.createElement('canvas'); canvas.id = 'confetti'; canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas); ctx = canvas.getContext('2d');
  }
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cols = ['#3ddc84', '#5ee7ff', '#ffc857', '#ff5f6d', '#b58cff', '#ffffff'];
  for (let i = 0; i < amount; i++) {
    const side = i % 2 ? 1 : -1;
    parts.push({ x: innerWidth / 2 + side * innerWidth * .25, y: innerHeight * .65, vx: -side * (2 + Math.random() * 6) + (Math.random() - .5) * 4, vy: -(9 + Math.random() * 9),
      r: Math.random() * 6.28, vr: (Math.random() - .5) * .3, w: 6 + Math.random() * 6, h: 3 + Math.random() * 4, c: cols[i % cols.length], life: 0 });
  }
  if (!running) { running = true; requestAnimationFrame(step); }
}
function step() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life < 260 && p.y < innerHeight + 40);
  for (const p of parts) {
    p.life++; p.vy += .28; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.life / 8))); ctx.restore();
  }
  if (parts.length) requestAnimationFrame(step); else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
}

let toasts;
export function toast(html, cls = '') {
  if (!toasts) { toasts = document.createElement('div'); toasts.id = 'toasts'; toasts.setAttribute('role', 'status'); document.body.append(toasts); }
  const el = document.createElement('div'); el.className = 'toast ' + cls; el.innerHTML = html; toasts.append(el);
  setTimeout(() => el.classList.add('out'), 3800); setTimeout(() => el.remove(), 4300);
}
