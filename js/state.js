// Shared game state and small helpers.
export const CONTS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'];
export const MODES = ['type', 'click', 'cap', 'flag'];
export const TIMERS = [0, 5, 10, 15, 20, 30];

export const G = {
  C: [], byId: {}, lookup: {}, flags: null, flagUrl: {},
  mode: 'type', region: 'World', timer: 15,
  // interface follows the browser language; answers are accepted in any language
  lang: /^fr\b/i.test(navigator.language || '') ? 'fr' : 'en',
  pool: [], found: new Set(), missed: new Set(), revealed: false,
  queue: [], cur: null, tries: 0,
  state: 'idle', t0: 0, elapsed: 0, tick: null,
  streak: 0, bestStreak: 0, lastHit: 0,
};

export const $ = s => document.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');
export const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/\bst\.?\s/g, 'saint ')
  .replace(/^(the|le|la|les|l'|el)\s*/, '').replace(/[^\p{L}\p{N}]/gu, '');
export const fmt = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const inPool = id => G.pool.some(c => c.id === id);
export const name = c => G.lang === 'fr' ? c.fr : c.n;

export function flag(c) {
  if (!G.flags || !G.flags[c.c2]) return '';
  return G.flagUrl[c.c2] || (G.flagUrl[c.c2] = URL.createObjectURL(new Blob([G.flags[c.c2]], { type: 'image/svg+xml' })));
}

export const store = {
  get(k, d) { try { const v = localStorage.getItem('nec:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('nec:' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
};

const TOGGLES = ['showMap', 'showList', 'labels', 'hints'];
export function loadSettings() {
  const s = store.get('settings', {});
  if (MODES.includes(s.mode)) G.mode = s.mode;
  if (s.region === 'World' || CONTS.includes(s.region)) G.region = s.region;
  if (TIMERS.includes(+s.tsel)) G.timer = +s.tsel;
  for (const id of TOGGLES) if (typeof s[id] === 'boolean') $('#' + id).checked = s[id];
}
export function saveSettings() {
  const o = { mode: G.mode, region: G.region, tsel: G.timer };
  for (const id of TOGGLES) o[id] = $('#' + id).checked;
  store.set('settings', o);
}

export const bestKey = (mode = G.mode, region = G.region, timer = G.timer) => [mode, region, timer].join('|');
export const getBest = (...a) => store.get('best', {})[bestKey(...a)];
// last result of each mode + region, shown on the home globe
export const getResult = (mode = G.mode, region = G.region) => store.get('results', {})[mode + '|' + region];
export function saveResult() {
  const all = store.get('results', {});
  all[G.mode + '|' + G.region] = { found: [...G.found], missed: G.pool.filter(c => !G.found.has(c.id)).map(c => c.id), n: G.pool.length, time: G.elapsed };
  store.set('results', all);
}
