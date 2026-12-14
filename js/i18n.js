// Interface text in English and French.
import { G } from './state.js';

const T = {
  en: {
    kicker: 'Geography quiz', t_home: 'Name every country', lede: '197 countries. One planet. How many can you name?', play: 'Play',
    lastGame: 'Last game', missedLow: 'missed', noGame: 'No game played here yet',
    chooseMode: 'Choose a mode', region: 'Region', timer: 'Timer', language: 'Language', home: 'Home',
    foot: 'Type country names in English, French or 20+ other languages. Your best scores stay in this browser.',
    t_type: 'Name every country', t_click: 'Click the country', t_cap: 'Name the capitals', t_flag: 'Guess the flag',
    m_type: 'Type countries', m_click: 'Click on map', m_cap: 'Capitals', m_flag: 'Flags',
    d_type: 'Type every country you can think of and watch the map light up.', d_click: 'You get a name — find it on the map. Three tries each.',
    d_cap: 'A country lights up. Type its capital city.', d_flag: 'A flag appears. Type the country it belongs to.',
    ph_type: 'Type a country name…', ph_cap: 'Type the capital…', ph_flag: 'Type the country…', ph_click: '',
    start: 'Start', pause: 'Pause', resume: 'Resume', skip: 'Skip', give: 'Give up', reset: 'Reset', again: 'Play again', close: 'Close',
    stopwatch: 'Stopwatch', world: 'Whole world', map: 'Map', list: 'List', labels: 'Labels', hints: 'Hover hints',
    perMin: '/min', streak: 'Streak', best: 'Best', noBest: 'No record yet', capital: 'Capital', notyet: 'Not named yet',
    go_type: 'Start typing — the clock starts with your first letter.', go_q: 'Press Start when you’re ready.',
    q_click: 'Click on', q_cap: 'Capital of', q_flag: 'Which country has this flag?',
    already: '{} is already named.', nomatch: 'No match — keep trying.', tryagain: 'Not quite — {} tries left.', thatwas: 'That’s {} — {} tries left.',
    answer: 'The answer was {}.', paused: 'Paused.',
    timeup: 'Time’s up!', gaveup: 'You gave up.', done: 'All done!', newbest: 'New best!', time: 'Time', rate: 'per minute',
    longest: 'Longest streak', score: 'Score', missed: 'Missed', nomiss: 'Nothing missed — perfect!', hover: 'Hover the red ones on the map to learn them.',
    Africa: 'Africa', Asia: 'Asia', Europe: 'Europe', 'North America': 'North America', 'South America': 'South America', Oceania: 'Oceania',
  },
  fr: {
    kicker: 'Quiz de géographie', t_home: 'Nommez tous les pays', lede: '197 pays. Une planète. Combien pouvez-vous en nommer ?', play: 'Jouer',
    lastGame: 'Dernière partie', missedLow: 'manqués', noGame: 'Pas encore de partie ici',
    chooseMode: 'Choisissez un mode', region: 'Région', timer: 'Minuterie', language: 'Langue', home: 'Accueil',
    foot: 'Tapez les noms de pays en français, en anglais ou dans plus de 20 autres langues. Vos records restent dans ce navigateur.',
    t_type: 'Nommez tous les pays', t_click: 'Cliquez sur le pays', t_cap: 'Nommez les capitales', t_flag: 'Devinez le drapeau',
    m_type: 'Taper les pays', m_click: 'Cliquer sur la carte', m_cap: 'Capitales', m_flag: 'Drapeaux',
    d_type: 'Tapez tous les pays qui vous viennent et regardez la carte s’illuminer.', d_click: 'On vous donne un nom — trouvez-le sur la carte. Trois essais.',
    d_cap: 'Un pays s’allume. Tapez sa capitale.', d_flag: 'Un drapeau apparaît. Tapez le pays correspondant.',
    ph_type: 'Tapez le nom d’un pays…', ph_cap: 'Tapez la capitale…', ph_flag: 'Tapez le pays…', ph_click: '',
    start: 'Commencer', pause: 'Pause', resume: 'Reprendre', skip: 'Passer', give: 'Abandonner', reset: 'Recommencer', again: 'Rejouer', close: 'Fermer',
    stopwatch: 'Chronomètre', world: 'Monde entier', map: 'Carte', list: 'Liste', labels: 'Étiquettes', hints: 'Indices au survol',
    perMin: '/min', streak: 'Série', best: 'Record', noBest: 'Pas encore de record', capital: 'Capitale', notyet: 'Pas encore trouvé',
    go_type: 'Commencez à taper — le chrono démarre à la première lettre.', go_q: 'Appuyez sur Commencer quand vous êtes prêt.',
    q_click: 'Cliquez sur', q_cap: 'Capitale de', q_flag: 'Quel pays a ce drapeau ?',
    already: '{} est déjà trouvé.', nomatch: 'Aucune correspondance — continuez.', tryagain: 'Pas tout à fait — encore {} essais.', thatwas: 'Ça, c’est {} — encore {} essais.',
    answer: 'La réponse était {}.', paused: 'En pause.',
    timeup: 'Temps écoulé !', gaveup: 'Vous avez abandonné.', done: 'Terminé !', newbest: 'Nouveau record !', time: 'Temps', rate: 'par minute',
    longest: 'Plus longue série', score: 'Score', missed: 'Manqués', nomiss: 'Aucun oubli — parfait !', hover: 'Survolez les pays en rouge pour les apprendre.',
    Africa: 'Afrique', Asia: 'Asie', Europe: 'Europe', 'North America': 'Amérique du Nord', 'South America': 'Amérique du Sud', Oceania: 'Océanie',
  },
};

export function t(k, ...a) {
  let s = T[G.lang][k] ?? T.en[k] ?? k;
  for (const x of a) s = s.replace('{}', x);
  return s;
}

export function applyStatic() {
  document.documentElement.lang = G.lang;
  document.querySelectorAll('[data-i]').forEach(e => { e.textContent = t(e.dataset.i); });
}
