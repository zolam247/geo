// Shared game state, constants and small helpers.
export const CONTS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'];
export const CLASSIC = ['type', 'click', 'cap', 'rcap', 'flag'];
export const EXTRA = ['shapes', 'locate', 'borders', 'hl', 'draw', 'language', 'popguess', 'chain', 'speed', 'road'];
export const MODES = [...CLASSIC, ...EXTRA];
export const ALL_MODES = [...MODES, 'explore'];
export const TIMERS = [0, 5, 10, 15, 20, 30];

export const G = {
  C: [], byId: {}, lookup: {}, flags: null, flagUrl: {},
  mode: 'type', region: 'World', timer: 15,
  lang: (() => { try { return localStorage.getItem('nec:lang') === '"fr"' ? 'fr' : 'en'; } catch (e) { return 'en'; } })(), // answers are accepted in any language either way
  impl: null,                                            // the active game module
  pool: [], found: new Set(), missed: new Set(), revealed: false,
  state: 'idle', t0: 0, elapsed: 0, tick: null,
  streak: 0, bestStreak: 0, lastHit: 0,
};

// Territories drawn on the map that light up with the country that governs them.
const US = '840', UK = '826', FR = '250', NL = '528', NZ = '554', AU = '036', DK = '208', CN = '156';
export const PARENT = {
  '304': DK, '234': DK, '732': '504', '248': '246', '344': CN, '446': CN,
  '580': US, '850': US, '316': US, '016': US, '630': US,
  '239': UK, '086': UK, '654': UK, '612': UK, '660': UK, '238': UK, '136': UK, '060': UK, '092': UK, '796': UK, '500': UK, '832': UK, '831': UK, '833': UK,
  '666': FR, '876': FR, '663': FR, '652': FR, '258': FR, '540': FR, '260': FR,
  '533': NL, '531': NL, '534': NL, '570': NZ, '184': NZ, '334': AU, '574': AU,
};
export const owner = id => PARENT[id] || id;

export const $ = s => document.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');
export const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/\bst\.?\s/g, 'saint ')
  .replace(/^(the|le|la|les|l'|el)\s*/, '').replace(/[^\p{L}\p{N}]/gu, '');
export const fmt = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// Decimals in the reader's language (1.5 / 1,5)
export const dec = (x, d = 1) => (+x || 0).toLocaleString(G.lang === 'fr' ? 'fr-CA' : 'en', { minimumFractionDigits: d, maximumFractionDigits: d });
export const num = n => {
  if (n == null) return '—';
  const fr = G.lang === 'fr';
  if (n >= 1e9) { const v = n / 1e9; return dec(v, 2) + (fr ? (v >= 2 ? ' milliards' : ' milliard') : ' billion'); }
  if (n >= 1e6) { const v = n / 1e6; return dec(v, 1) + (fr ? (v >= 2 ? ' millions' : ' million') : ' million'); }
  return Math.round(n).toLocaleString(fr ? 'fr-CA' : 'en');
};
export const shuffle = (a, rnd = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = (a, rnd = Math.random) => a[rnd() * a.length | 0];
export const inPool = id => G.pool.some(c => c.id === id);
export const name = c => G.lang === 'fr' ? (c.fr || c.n) : c.n;
export const LOC = () => G.lang === 'fr' ? 'fr-CA' : 'en';
export const ARCHIVE_DAYS = 30; // Premium: how far back the daily archive goes
export const firstLetter = c => norm(name(c))[0];
export const lastLetter = c => { const k = norm(name(c)); return k[k.length - 1]; };

// seeded random numbers (for the daily game)
export function seeded(seed) {
  let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
export function today(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

// distance (km) and compass direction between two [lat, lng] points
export function distance(a, b) {
  const R = 6371, r = x => x * Math.PI / 180, dLat = r(b[0] - a[0]), dLng = r(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export function bearing(a, b) {
  const r = x => x * Math.PI / 180, y = Math.sin(r(b[1] - a[1])) * Math.cos(r(b[0]));
  const x = Math.cos(r(a[0])) * Math.sin(r(b[0])) - Math.sin(r(a[0])) * Math.cos(r(b[0])) * Math.cos(r(b[1] - a[1]));
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
export const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
export const arrow = deg => ARROWS[Math.round(deg / 45) % 8];

// One small SVG file per flag: the browser loads (and caches) only the flags it actually shows.
export function flag(c) {
  if (!G.flags || !G.flags[c.c2]) return '';
  return 'data/flags/' + c.c2 + '.svg';
}

export const store = {
  get(k, d) { try { const v = localStorage.getItem('nec:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('nec:' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
};

const TOGGLES = ['showMap', 'showList', 'labels', 'hints'];
export function loadSettings() {
  const s = store.get('settings', {});
  if (ALL_MODES.includes(s.mode)) G.mode = s.mode;
  if (s.region === 'World' || CONTS.includes(s.region)) G.region = s.region;
  if (TIMERS.includes(+s.tsel)) G.timer = +s.tsel;
  for (const id of TOGGLES) if (typeof s[id] === 'boolean') $('#' + id).checked = s[id];
}
export function saveSettings() {
  const old = store.get('settings', {});
  const per = { ...(old.per || {}), [G.mode]: { region: G.region, tsel: G.timer } }; // each game keeps its own region and time
  const o = { mode: G.mode, region: G.region, tsel: G.timer, per };
  for (const id of TOGGLES) o[id] = $('#' + id).checked;
  store.set('settings', o);
}
// Switch game: settings changed in one game don't carry over to another.
export function selectMode(m) {
  G.day = null; // back to today's puzzle
  const per = store.get('settings', {}).per || {}, s = per[m] || {};
  G.mode = m;
  G.region = s.region === 'World' || CONTS.includes(s.region) ? s.region : 'World';
  G.timer = TIMERS.includes(+s.tsel) ? +s.tsel : 15;
}

// Which settings each mode uses (the home menu greys out the rest).
export const usesRegion = () => true;

// Games you can play once a day (the same puzzle for everyone that day). Premium players can replay them.
export const ONCE_A_DAY = new Set(['shapes', 'draw', 'hl', 'popguess', 'chain', 'locate', 'borders', 'road', 'language']);
export const playedToday = mode => !!store.get('plays:' + today(), {})[mode];
export function markPlayed(mode) {
  const k = 'plays:' + today(), p = store.get(k, {}); p[mode] = Date.now(); store.set(k, p);
  const log = store.get('dailyLog', {}); log[today()] = true; store.set('dailyLog', log); // for the daily streak
}
// Days in a row with at least one daily game played.
export function dailyStreak() {
  const log = store.get('dailyLog', {}); let n = 0; const d = new Date();
  if (!log[today(d)]) d.setDate(d.getDate() - 1); // today not played yet: count up to yesterday
  while (log[today(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function untilTomorrow() { const n = new Date(), t = new Date(n); t.setHours(24, 0, 0, 0); const m = Math.round((t - n) / 60000); return `${Math.floor(m / 60)}h ${m % 60}m`; }
export const usesTimer = m => CLASSIC.includes(m);

// Scores are kept per "board": the mode plus whichever settings it uses.
export function boardKey(mode = G.mode, region = G.region, timer = G.timer) {
  if (!usesRegion(mode)) return mode;
  if (!usesTimer(mode)) return mode + '|' + region;
  return [mode, region, timer].join('|');
}
export const getBest = (...a) => fixBest(store.get('best', {})[boardKey(...a)]);
// Very old saves stored {f: found, n, time}; turn them into {v, n, t}.
export const fixBest = b => !b || b.v !== undefined ? b : { v: b.f ?? 0, n: b.n, t: Math.round(b.time ?? b.t ?? 0) };
export function fixBests() {
  const all = store.get('best', {}); let changed = false;
  for (const k in all) if (all[k] && all[k].v === undefined) { all[k] = fixBest(all[k]); changed = true; }
  if (changed) store.set('best', all);
}
export function setBest(key, rec) {
  const all = store.get('best', {}), b = all[key];
  const better = !b || rec.v > b.v || (rec.v === b.v && rec.t < b.t);
  if (better) { all[key] = rec; store.set('best', all); }
  return better;
}

// Last result of each mode + region, shown on the home globe. Saved after every answer.
const resultKey = (mode, region) => mode + '|' + (usesRegion(mode) ? region : 'World');
export const getResult = (mode = G.mode, region = G.region) => store.get('results', {})[resultKey(mode, region)];
export function saveResult(done = false) {
  if (!G.found.size && !G.missed.size) return;
  const all = store.get('results', {});
  const missed = done && G.impl?.revealAll ? G.pool.filter(c => !G.found.has(c.id)).map(c => c.id) : [...G.missed];
  all[resultKey(G.mode, G.region)] = { found: [...G.found], missed, n: G.impl?.globeTotal?.() ?? G.pool.length };
  store.set('results', all);
  // every country the player has ever named or found, in any game
  const ever = new Set(store.get('ever', []));
  const before = ever.size; G.found.forEach(id => ever.add(id));
  if (ever.size !== before) store.set('ever', [...ever]);
}

// finished games, newest last
export const history = () => store.get('history', []);
export function addHistory(rec) { const h = history(); h.push(rec); store.set('history', h.slice(-400)); }
