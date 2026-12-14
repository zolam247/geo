// Boot: load data, wire the home menu and the game, switch between screens.
import { G, $, norm, loadSettings } from './state.js';
import { initHome, renderHome, renderLeaderboard } from './home.js';
import { initGame, newGame, pauseIfRunning, onPick } from './game.js';
import { initMap } from './map.js';
import { initGlobe, startSpin, stopSpin, drawStars } from './globe.js';
import { initLeaderboard } from './leaderboard.js';

drawStars();
addEventListener('resize', () => { clearTimeout(drawStars.t); drawStars.t = setTimeout(drawStars, 200); });

let mapStarted = false;
function show(screen) {
  $('#home').hidden = screen !== 'home';
  $('#game').hidden = screen !== 'game';
  try { location.hash = screen === 'game' ? 'play' : ''; } catch (e) { /* not allowed here */ }
  scrollTo(0, 0);
}
function goHome() { pauseIfRunning(); show('home'); renderHome(); startSpin(); }
function play() {
  stopSpin(); show('game'); newGame();
  if (!mapStarted) {
    mapStarted = true;
    initMap(onPick).then(() => { if (G.impl?.focus) G.impl.focus(); })
      .catch(() => { const l = $('#load'); if (l) l.textContent = 'Map could not load — the list still works.'; });
  }
}

async function boot() {
  loadSettings();
  const C = await (await fetch('data/countries.json')).json();
  G.C = C;
  for (const c of C) {
    G.byId[c.id] = c;
    for (const a of c.al) { const k = norm(a); if (k.length > 1 && !G.lookup[k]) G.lookup[k] = c; }
  }
  for (const c of C) for (const a of [c.n, c.fr]) G.lookup[norm(a)] = c; // own names always win
  initHome(play);
  initGame(goHome);
  $('#homeBtn').onclick = goHome;
  renderHome();
  initGlobe().then(renderHome).catch(() => {});
  initLeaderboard(() => { if (!$('#home').hidden) renderLeaderboard(); });
  fetch('data/flags.json').then(r => r.json()).then(j => { G.flags = j; if (!$('#home').hidden) renderHome(); }).catch(() => {});
  if (location.hash === '#play') play(); else show('home');
}
boot().catch(e => { console.error(e); document.body.insertAdjacentHTML('beforeend', '<p style="padding:24px">Could not load the game data.</p>'); });
