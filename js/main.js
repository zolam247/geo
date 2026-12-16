// Boot: load data, wire the home menu, the games, accounts and rooms, and switch between screens.
import { G, $, norm, loadSettings, fixBests } from './state.js';
import { initHome, renderHome, renderOnline, showView, homeView, setRecordsOpener } from './home.js';
import { renderRecords, initRecords } from './records.js';
import { initI18n } from './i18n.js';
import { initGame, newGame, pauseIfRunning, onPick } from './game.js';
import { initMap } from './map.js';
import { initGlobe, startSpin, stopSpin, drawStars } from './globe.js';
import { initLeaderboard } from './leaderboard.js';
import { initOnline, onAuth } from './online.js';
import { initAccount, setProfileOpener, welcomeBack } from './account.js';
import { renderProfile } from './profile.js';
import { initRooms, createRoom, joinRoom } from './rooms.js';

drawStars();
addEventListener('resize', () => { clearTimeout(drawStars.t); drawStars.t = setTimeout(drawStars, 200); });

let mapStarted = false;
function show(screen) {
  for (const s of ['home', 'game', 'room', 'profile', 'records']) $('#' + s).hidden = screen !== s;
  if (screen !== 'home') document.querySelectorAll('.navlinks [data-nav]').forEach(b => b.setAttribute('aria-current', screen === 'records' && b.dataset.nav === 'board' ? 'page' : 'false'));
  $('.topnav').hidden = screen === 'game' || screen === 'room'; // the head bar shows on the home and profile screens
  try { location.hash = screen === 'game' ? 'play' : ''; } catch (e) { /* not allowed here */ }
  scrollTo(0, 0);
}
const onlineHandlers = {
  create: () => createRoom(() => { stopSpin(); show('room'); startMap(); }),
  join: code => joinRoom(code, () => { stopSpin(); show('room'); startMap(); }),
};
function refreshHome() { renderHome(); renderOnline(onlineHandlers); }
function goHome() { pauseIfRunning(); show('home'); if (homeView() === 'landing') showView('games'); refreshHome(); startSpin(); }
function toHomeScreen() { if ($('#home').hidden) { pauseIfRunning(); show('home'); refreshHome(); startSpin(); } }
function startMap() {
  if (mapStarted) return; mapStarted = true;
  initMap(onPick).then(() => { if (G.impl?.focus) G.impl.focus(); })
      .catch(() => { const l = $('#load'); if (l) l.textContent = 'Map could not load — the list still works.'; });
}
function play() { stopSpin(); show('game'); newGame(); startMap(); }

async function boot() {
  loadSettings(); fixBests();
  initI18n();
  const C = await (await fetch('data/countries.json')).json();
  G.C = C;
  for (const c of C) {
    G.byId[c.id] = c;
    for (const a of c.al) { const k = norm(a); if (k.length > 1 && !G.lookup[k]) G.lookup[k] = c; }
  }
  for (const c of C) for (const a of [c.n, c.fr]) G.lookup[norm(a)] = c; // own names always win
  initHome(play, toHomeScreen);
  const openRecords = () => { pauseIfRunning(); stopSpin(); show('records'); renderRecords(play); };
  setRecordsOpener(openRecords); initRecords(play);
  initGame(goHome);
  initRooms(goHome);
  const openProfile = id => { stopSpin(); show('profile'); renderProfile(id || null); };
  setProfileOpener(openProfile);
  $('#profileBtn').onclick = () => openProfile(null);
  $('#profileHome').onclick = goHome;
  $('#homeBtn').onclick = goHome;
  renderHome();
  initGlobe().then(renderHome).catch(() => {});
  fetch('data/flags.json').then(r => r.json()).then(j => { G.flags = j; if (!$('#home').hidden) renderHome(); }).catch(() => {});
  if (location.hash === '#play') play(); else { show('home'); showView('landing'); }
  // accounts and the shared leaderboard (Supabase on the public site, the artifact database on claude.ai)
  try { await initOnline(); } catch (e) { console.warn('Online features unavailable', e); }
  initAccount();
  onAuth(() => { if (!$('#home').hidden) refreshHome(); });
  initLeaderboard(() => { if (!$('#records').hidden) renderRecords(play); });
  renderOnline(onlineHandlers);
  welcomeBack();
}
boot().catch(e => { console.error(e); document.body.insertAdjacentHTML('beforeend', '<p style="padding:24px">Could not load the game data.</p>'); });
