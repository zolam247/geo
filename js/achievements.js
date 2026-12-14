// Achievements: checked when a game ends, kept in this browser.
import { CONTS, MODES, esc, store, history } from './state.js';
import { toast } from './fx.js';
import { dailyStreak } from './games/daily.js';

const cont = ct => ({ id: 'all-' + ct.replace(' ', ''), icon: { Africa: '🦁', Asia: '🐉', Europe: '🏰', 'North America': '🦅', 'South America': '🦜', Oceania: '🐨' }[ct],
  name: ct + ' complete', desc: `Name every country in ${ct}`, test: (m, r, res) => m === 'type' && r === ct && res.v === res.n });

export const ACHIEVEMENTS = [
  { id: 'first', icon: '🚀', name: 'Lift-off', desc: 'Finish your first game', test: () => true },
  { id: 'half', icon: '🌓', name: 'Half the world', desc: 'Name 99 countries in one world game', test: (m, r, res) => m === 'type' && r === 'World' && res.v >= 99 },
  { id: 'world', icon: '🌍', name: 'World master', desc: 'Name all 197 countries', test: (m, r, res) => m === 'type' && r === 'World' && res.v >= 197 },
  { id: 'fast50', icon: '⚡', name: 'Fast fifty', desc: 'Name 50 countries in under 5 minutes', test: (m, r, res, t) => m === 'type' && res.v >= 50 && t <= 300 },
  ...CONTS.map(cont),
  { id: 'flags', icon: '🏳️', name: 'Flag expert', desc: 'Get 150 flags right in one world game', test: (m, r, res) => m === 'flag' && r === 'World' && res.v >= 150 },
  { id: 'caps', icon: '🏛️', name: 'Capital brain', desc: 'Get 100 capitals right in one world game', test: (m, r, res) => (m === 'cap' || m === 'rcap') && r === 'World' && res.v >= 100 },
  { id: 'sharp', icon: '🎯', name: 'Sharpshooter', desc: 'Find every country of a region in click mode', test: (m, r, res) => m === 'click' && res.v === res.n },
  { id: 'border', icon: '🛂', name: 'Border patrol', desc: 'Name every neighbour of a country with 6 or more', test: (m, r, res) => m === 'borders' && res.perfectBig },
  { id: 'speed', icon: '⏱️', name: 'Speed demon', desc: 'Get 20 right in a speed run', test: (m, r, res) => m === 'speed' && res.v >= 20 },
  { id: 'hl', icon: '📈', name: 'Higher ground', desc: 'Get 10 in a row at higher or lower', test: (m, r, res) => m === 'hl' && res.v >= 10 },
  { id: 'chain', icon: '🔗', name: 'Chain gang', desc: 'Link 15 countries in a chain', test: (m, r, res) => m === 'chain' && res.v >= 15 },
  { id: 'road', icon: '🧭', name: 'Road warrior', desc: 'Finish a road trip at par', test: (m, r, res) => m === 'road' && res.atPar },
  { id: 'shape', icon: '🧩', name: 'Shape shifter', desc: 'Name 50 countries from their outline in one game', test: (m, r, res) => m === 'shapes' && res.v >= 50 },
  { id: 'sorter', icon: '🗂️', name: 'Continental', desc: 'Sort 30 countries in one continent sorter game', test: (m, r, res) => m === 'sorter' && res.v >= 30 },
  { id: 'pin', icon: '📍', name: 'Bullseye', desc: 'Score 8,000 points at Pin it', test: (m, r, res) => m === 'locate' && res.v >= 8000 },
  { id: 'memory', icon: '🧠', name: 'Photographic memory', desc: 'Match all 8 flag pairs in 12 moves or fewer', test: (m, r, res) => m === 'memory' && res.win && res.v >= 88 },
  { id: 'poly', icon: '🗣️', name: 'Polyglot', desc: 'Get all 10 in a language quiz', test: (m, r, res) => m === 'language' && res.n && res.v === res.n },
  { id: 'census', icon: '👥', name: 'Census taker', desc: 'Score 8,000 points at population guess', test: (m, r, res) => m === 'popguess' && res.v >= 8000 },
  { id: 'mind', icon: '🔮', name: 'Mind reader', desc: 'Solve the daily mystery on the first guess', test: (m, r, res) => m === 'daily' && res.win && res.v === 6 },
  { id: 'devotee', icon: '📅', name: 'Daily devotee', desc: 'Play the daily mystery 7 days in a row', test: m => m === 'daily' && dailyStreak() >= 7 },
  { id: 'trotter', icon: '🗺️', name: 'Globetrotter', desc: 'Play every game at least once', test: () => MODES.every(x => history().some(h => h.m === x)) },
];

export const unlocked = () => store.get('ach', {});

export function checkAchievements(mode, region, res) {
  const got = unlocked(), t = store.get('lastElapsed', 0), fresh = [];
  for (const a of ACHIEVEMENTS) {
    if (got[a.id]) continue;
    let ok = false; try { ok = a.test(mode, region, res, res.elapsed ?? t); } catch (e) { ok = false; }
    if (ok) { got[a.id] = Date.now(); fresh.push(a); }
  }
  if (fresh.length) { store.set('ach', got); fresh.forEach((a, i) => setTimeout(() => toast(`<i>${a.icon}</i><span><small>Achievement unlocked</small><b>${esc(a.name)}</b></span>`, 'ach'), 400 + i * 700)); }
  return fresh;
}

export function renderAchievements(el) {
  const got = unlocked(), n = ACHIEVEMENTS.filter(a => got[a.id]).length;
  el.innerHTML = `<h2>Achievements <small>${n} / ${ACHIEVEMENTS.length}</small></h2><div class="badges">${ACHIEVEMENTS.map(a =>
    `<div class="badge ${got[a.id] ? 'on' : ''}"><i>${a.icon}</i><b>${esc(a.name)}</b><span>${esc(a.desc)}</span></div>`).join('')}</div>`;
}
