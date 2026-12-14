// Experience points and levels. Every finished game earns XP; levels come with titles.
import { store } from './state.js';
import { toast, confetti } from './fx.js';

export const need = l => 25 * (l - 1) * l;               // total XP needed to reach level l (L2 = 50, L3 = 150, …)
export const levelOf = xp => { let l = 1; while (xp >= need(l + 1)) l++; return l; };
const TITLES = [[30, 'World Master'], [22, 'Globetrotter'], [15, 'Cartographer'], [10, 'Navigator'], [6, 'Explorer'], [3, 'Backpacker'], [1, 'Tourist']];
export const titleOf = l => TITLES.find(([min]) => l >= min)[1];
export const xpNow = () => store.get('xp', 0);
export function progressOf(xp = xpNow()) {
  const l = levelOf(xp), lo = need(l), hi = need(l + 1);
  return { level: l, title: titleOf(l), xp, into: xp - lo, span: hi - lo, pct: Math.round(100 * (xp - lo) / (hi - lo)) };
}
// XP for one game: 5 just for playing, up to 50 for a great result, +10 for a new best
export function awardXP(res, isBest) {
  const gain = Math.max(5, Math.round(10 + 40 * Math.min(1, Math.max(0, res.frac || 0)))) + (isBest ? 10 : 0);
  const before = levelOf(xpNow()), xp = xpNow() + gain;
  store.set('xp', xp);
  const after = levelOf(xp);
  setTimeout(() => toast(`<i>⭐</i><span><small>+${gain} XP</small><b>Level ${after} · ${titleOf(after)}</b></span>`, 'xp'), 200);
  if (after > before) setTimeout(() => { confetti(160); toast(`<i>🎖️</i><span><small>Level up!</small><b>You reached level ${after}</b></span>`, 'ach'); }, 900);
  return gain;
}
