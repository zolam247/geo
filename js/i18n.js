// English / French. The site is written in English; in French mode this layer translates every
// piece of text as it appears on the page (exact phrases first, then patterns with numbers and names).
// Country names switch through name() in state.js, which returns the French name in French mode.
import { G, store } from './state.js';

export const LANGS = ['en', 'fr'];
export function setLang(l) { store.set('lang', l); location.reload(); }

const CT = { Africa: 'Afrique', Asia: 'Asie', Europe: 'Europe', 'North America': 'Amérique du Nord', 'South America': 'Amérique du Sud', Oceania: 'Océanie', World: 'Monde' };
const ct = s => CT[s] || s;

const FR = {
  // head bar, landing, games page
  'Games': 'Jeux', 'Daily': 'Quotidien', 'Leaderboard': 'Classement', 'Leaderboards': 'Classements', 'Profile': 'Profil', 'Sign in': 'Se connecter',
  'Geography games': 'Jeux de géographie', 'Explore games →': 'Explorer les jeux →', 'Today’s mystery': 'Mystère du jour', 'Today’s daily games': 'Jeux du jour', 'Friends’ daily games': 'Jeux du jour des amis', 'Sign in and follow friends to see who played today’s daily games.': 'Connectez-vous et suivez vos amis pour voir qui a joué aux jeux du jour.', 'Follow players by username to see who played today’s daily games.': 'Suivez des joueurs par leur nom pour voir qui a joué aux jeux du jour.', 'Play a daily game 7 days in a row': 'Jouez à un jeu quotidien 7 jours de suite', 'Perfect — 10 out of 10!': 'Parfait — 10 sur 10 !', 'Chain of 10 — complete!': 'Chaîne de 10 — terminée !', 'Link 10 countries in a chain': 'Reliez 10 pays dans une chaîne', 'Name all 10 outlines in an outline quiz': 'Trouvez les 10 contours d’un quiz des contours', 'Answer all 10 languages in a language quiz': 'Répondez aux 10 langues d’un quiz des langues', 'Terle home': 'Accueil Terle',
  'Globe showing your last results': 'Globe montrant vos derniers résultats', 'Main': 'Principal', 'Game categories': 'Catégories de jeux',
  'All games': 'Tous les jeux', 'Map': 'Carte', 'Flags and capitals': 'Drapeaux et capitales', 'Puzzles': 'Énigmes', 'Speed': 'Vitesse',
  'Search games…': 'Rechercher un jeu…', 'Search games': 'Rechercher un jeu', 'No games match your search.': 'Aucun jeu ne correspond à votre recherche.',
  'Play →': 'Jouer →', 'Not played yet': 'Pas encore joué', 'No record yet': 'Pas encore de record', 'Just for learning': 'Pour apprendre',
  'games played': 'parties jouées', 'countries you’ve found': 'pays trouvés', 'achievements': 'succès', 'daily streak': 'série quotidienne', 'time played': 'temps de jeu', 'countries found': 'pays trouvés',
  'Tourist': 'Touriste', 'Backpacker': 'Routard', 'Explorer': 'Explorateur', 'Navigator': 'Navigateur', 'Cartographer': 'Cartographe', 'Globetrotter': 'Globe-trotteur', 'World Master': 'Maître du monde',
  'Your history': 'Votre historique', 'Games': 'Jeux', 'Best': 'Record', 'Average': 'Moyenne', 'Finish a game here and your scores will show up as a chart.': 'Terminez une partie ici et vos scores apparaîtront en graphique.',
  'Country of the day': 'Pays du jour', 'Capital': 'Capitale', 'Population': 'Population', 'Area': 'Superficie', 'Languages': 'Langues', 'Currency': 'Monnaie', 'Neighbours': 'Voisins', 'Region': 'Région',
  'Achievements': 'Succès', 'Achievement unlocked': 'Succès débloqué', 'Achievements unlocked': 'Succès débloqués',
  'Type country names in English, French or 20+ other languages.': 'Tapez les noms de pays en français, en anglais ou dans plus de 20 autres langues.',
  'Play with friends': 'Jouer avec des amis', 'Head-to-head flags': 'Drapeaux en duel', 'Create a room': 'Créer une salle', 'Join': 'Rejoindre', 'Room code': 'Code de salle',
  'Sign in to play': 'Connectez-vous pour jouer', 'Friends’ daily mystery': 'Mystère du jour des amis', 'today': 'aujourd’hui', 'Add friends': 'Ajouter des amis', 'not played': 'pas joué',
  'Sign in and follow friends to compare today’s mystery results.': 'Connectez-vous et suivez vos amis pour comparer les résultats du mystère du jour.',
  'You aren’t following anyone yet.': 'Vous ne suivez encore personne.',
  'Make a private room, share its code, and race your friends to name 10 flags. First right answer wins each point.': 'Créez une salle privée, partagez son code et affrontez vos amis sur 10 drapeaux. La première bonne réponse gagne le point.',
  // game cards
  'Type countries': 'Taper les pays', 'Type every country you can think of and watch the map light up.': 'Tapez tous les pays qui vous viennent et regardez la carte s’illuminer.',
  'Click on map': 'Cliquer sur la carte', 'You get a name — find it on the map. Three tries each.': 'On vous donne un nom — trouvez-le sur la carte. Trois essais.',
  'Capitals': 'Capitales', 'A country lights up. Type its capital city.': 'Un pays s’allume. Tapez sa capitale.',
  'Reverse capitals': 'Capitales inversées', 'You see a capital. Type the country it belongs to.': 'Vous voyez une capitale. Tapez son pays.',
  'Flags': 'Drapeaux', 'A flag appears. Type the country it belongs to.': 'Un drapeau apparaît. Tapez son pays.',
  'Daily mystery': 'Mystère du jour', 'One hidden country a day. Three guesses, with distance and direction hints.': 'Un pays caché par jour. Trois essais, avec distance et direction.',
  'Borders': 'Frontières', 'Higher or lower': 'Plus ou moins', 'Which has more people, or more land? Keep the streak alive.': 'Lequel a le plus d’habitants, ou de territoire ? Gardez la série.',
  'Country chain': 'Chaîne de pays', 'Each country starts with the last letter of the one before.': 'Chaque pays commence par la dernière lettre du précédent.',
  'Speed run': 'Course contre la montre', 'Race the clock on flags, capitals or outlines — your choice of mix and time.': 'Drapeaux, capitales ou contours contre la montre — vous choisissez le mélange et la durée.',
  'Outline quiz': 'Quiz des contours', 'Name each country from its shape alone.': 'Nommez chaque pays d’après sa seule forme.',
  'Continent sorter': 'Tri des continents', 'Put as many countries as you can on the right continent before time runs out.': 'Placez un maximum de pays sur le bon continent avant la fin du temps.',
  'Pin it': 'Épinglez-le', 'Click where each country is. The closer you get, the more points.': 'Cliquez où se trouve chaque pays. Plus vous êtes près, plus vous marquez.',
  'Language quiz': 'Quiz des langues', 'Name a country where each language is official. The more niche your answer, the better.': 'Nommez un pays où chaque langue est officielle. Plus la réponse est rare, mieux c’est.',
  'Explore the map': 'Explorer la carte', 'No score, no clock: every country labelled, with fact cards.': 'Sans score ni chrono : tous les pays nommés, avec fiches.',
  'Population guess': 'Devinez la population', 'Slide to how many people live in each country. Closer scores more.': 'Indiquez combien de personnes vivent dans chaque pays. Plus c’est proche, plus ça rapporte.',
  'Draw the border': 'Dessinez la frontière', 'Draw a country’s outline from memory. Scored on how well the shape matches.': 'Dessinez le contour d’un pays de mémoire. Noté selon la ressemblance.',
  'Road trip': 'Road trip', 'Connect two countries through the neighbours in between.': 'Reliez deux pays par les voisins qui les séparent.',
  // game titles and bar
  'Name every country': 'Nommez tous les pays', 'Click the country': 'Cliquez sur le pays', 'Name the capitals': 'Nommez les capitales', 'Guess the flag': 'Devinez le drapeau',
  'Daily mystery country': 'Pays mystère du jour', 'Borders quiz': 'Quiz des frontières', 'Home': 'Accueil', '← Home': '← Accueil',
  'Pause': 'Pause', 'Resume': 'Reprendre', 'Start': 'Commencer', 'Skip': 'Passer', 'Give up': 'Abandonner', 'Reset': 'Recommencer', 'Next →': 'Suivant →',
  'Next country →': 'Pays suivant →', 'Next language →': 'Langue suivante →', 'See results →': 'Voir les résultats →', 'Next country': 'Pays suivant',
  'List': 'Liste', 'Labels': 'Étiquettes', 'Hover hints': 'Indices au survol', 'Sound': 'Son', 'Time': 'Temps', 'Per link': 'Par maillon', 'No limit': 'Sans limite',
  'Whole world': 'Monde entier', 'Streak': 'Série', '/min': '/min', 'Answer': 'Réponse', 'World map': 'Carte du monde', 'Zoom in': 'Zoom avant', 'Zoom out': 'Zoom arrière', 'Reset view': 'Réinitialiser la vue',
  'Loading…': 'Chargement…', 'Paused.': 'En pause.', 'Not named yet': 'Pas encore trouvé',
  'Start typing — the clock starts with your first letter.': 'Commencez à taper — le chrono démarre à la première lettre.',
  'The clock starts with your first answer.': 'Le chrono démarre à votre première réponse.',
  'Type a country name…': 'Tapez un nom de pays…', 'Type the capital…': 'Tapez la capitale…', 'Type the country…': 'Tapez le pays…', 'Type a country…': 'Tapez un pays…',
  'Guess a country…': 'Proposez un pays…', 'Type a neighbouring country…': 'Tapez un pays voisin…', 'Type a country in between…': 'Tapez un pays intermédiaire…', 'Search a country…': 'Cherchez un pays…',
  'Which country has this flag?': 'Quel pays a ce drapeau ?', 'Which country has this shape?': 'Quel pays a cette forme ?', 'Which country is this?': 'Quel est ce pays ?',
  'Click on': 'Cliquez sur', 'What is the capital of': 'Quelle est la capitale de', 'Which country has the capital': 'Quel pays a pour capitale', 'Name every neighbour of': 'Nommez tous les voisins de',
  'Name a country where': 'Nommez un pays où le', 'is an official language': 'est une langue officielle', 'It’s in': 'Il est en',
  'No match — check the spelling.': 'Aucune correspondance — vérifiez l’orthographe.', 'No match — keep trying.': 'Aucune correspondance — continuez.',
  'Not a country where it’s official — try another.': 'Elle n’y est pas officielle — essayez un autre pays.', 'That isn’t a country name I know — check the spelling.': 'Ce nom de pays est inconnu — vérifiez l’orthographe.',
  'Answer sent…': 'Réponse envoyée…', 'Outline of a country': 'Contour d’un pays', 'Outline of the mystery country': 'Contour du pays mystère',
  'Your guesses': 'Vos essais', 'Your chain': 'Votre chaîne', 'Your route': 'Votre itinéraire', 'Your shapes': 'Vos formes', 'Rounds': 'Manches', 'Answers': 'Réponses', 'Your answers appear here.': 'Vos réponses s’afficheront ici.',
  'Nothing yet.': 'Rien pour l’instant.', 'Name any country to start the chain': 'Nommez n’importe quel pays pour commencer la chaîne',
  'Type any country you think lies between them.': 'Tapez un pays qui se trouve selon vous entre les deux.', 'green': 'vert', 'amber': 'ambre', 'red': 'rouge',
  'on a shortest route ·': 'sur un plus court chemin ·', 'close to one ·': 'proche d’un chemin ·', 'off course': 'hors route', 'Shortest route:': 'Plus court chemin :',
  'Set up your speed run': 'Préparez votre course', 'Pick what to be asked and how long you have, then press Start.': 'Choisissez les questions et la durée, puis lancez la course.',
  'Questions': 'Questions', 'Outlines': 'Contours', 'Start speed run →': 'Lancer la course →', 'Lock in guess': 'Valider', 'Your population guess': 'Votre estimation',
  'Check my drawing': 'Vérifier mon dessin', 'Clear': 'Effacer', 'vs': 'contre', 'Which has more people?': 'Lequel a le plus d’habitants ?', 'Which is bigger by area?': 'Lequel est le plus grand ?',
  'Click any country on the map, or type a name above, to see its fact card.': 'Cliquez sur un pays, ou tapez un nom, pour voir sa fiche.',
  'Look around: every country is labelled. Click one, or search, for its fact card.': 'Promenez-vous : tous les pays sont nommés. Cliquez-en un, ou cherchez, pour sa fiche.',
  'Every shape you name or miss collects here with its flag. Hints: continent, then capital, then first letter.': 'Chaque forme trouvée ou manquée s’affiche ici avec son drapeau. Indices : continent, puis capitale, puis première lettre.',
  'The percentage is how close you are: 100% is the right country. Distances are between country centres.': 'Le pourcentage indique votre proximité : 100 % est le bon pays. Distances entre les centres des pays.',
  'The more niche the better: for each language, its least populous country scores 100 and the biggest scores the least. After each round you see every country that fits and its points.': 'Plus c’est rare, mieux c’est : pour chaque langue, son pays le moins peuplé vaut 100 et le plus peuplé le moins. Après chaque manche, vous voyez tous les pays possibles et leurs points.',
  '✗ skipped': '✗ passé', 'real border': 'vraie frontière', 'your drawing': 'votre dessin',
  // summary
  'Time’s up!': 'Temps écoulé !', 'You gave up.': 'Vous avez abandonné.', 'All done!': 'Terminé !', 'Game over': 'Partie terminée', 'Final score': 'Score final', 'Quiz over': 'Quiz terminé',
  'Unlucky!': 'Pas de chance !', 'Chain ended': 'Chaîne terminée', 'Out of time!': 'Temps écoulé !', 'Out of guesses': 'Plus d’essais', 'Perfect route!': 'Itinéraire parfait !', 'You made it!': 'Vous y êtes !',
  'Drawings done': 'Dessins terminés', 'All shapes done!': 'Toutes les formes faites !', 'All rounds done!': 'Toutes les manches faites !', 'Done exploring': 'Exploration terminée',
  'New best!': 'Nouveau record !', 'Share': 'Partager', 'Copy result': 'Copier le résultat', 'Copied!': 'Copié !', 'Close': 'Fermer', 'Play again': 'Rejouer', 'New trip': 'Nouveau trajet', 'See board': 'Voir le tableau',
  'Score': 'Score', 'Per minute': 'Par minute', 'Longest streak': 'Plus longue série', 'Missed': 'Manqués', 'Nothing missed — perfect!': 'Aucun oubli — parfait !',
  'Points': 'Points', 'Bullseyes': 'Dans le mille', 'Average miss': 'Écart moyen', 'Guesses': 'Essais', 'Daily streak': 'Série quotidienne', 'Next mystery': 'Prochain mystère',
  'Neighbours named': 'Voisins nommés', 'Perfect rounds': 'Manches parfaites', 'Right': 'Justes', 'Wrong': 'Fausses', 'Accuracy': 'Précision', 'Correct': 'Bonnes réponses', 'Skipped': 'Passées',
  'Chain length': 'Longueur de chaîne', 'Last country': 'Dernier pays', 'Par': 'Par', 'Near-perfect': 'Presque parfaits', 'Best match': 'Meilleure ressemblance', 'Hints used': 'Indices utilisés',
  'Shapes': 'Formes', 'Niche picks': 'Choix rares', 'Your matches': 'Vos ressemblances',
  'Mind reader': 'Devin', 'Sharp navigator': 'Fin navigateur', 'Lost at sea': 'Perdu en mer', 'Statistician': 'Statisticien', 'Analyst': 'Analyste', 'Good instincts': 'Bon instinct', 'Coin flipper': 'Pile ou face',
  'Chain master': 'Maître des chaînes', 'Linguist': 'Linguiste', 'Linker': 'Maillon', 'Beginner': 'Débutant', 'Lightning': 'Éclair', 'Speed demon': 'Bolide', 'Quick thinker': 'Esprit vif', 'Warming up': 'Échauffement',
  'Road tripper': 'Routard', 'Scenic route': 'Route touristique', 'Lost': 'Perdu', 'Globe sorter': 'Trieur de globe', 'Continental': 'Continental', 'Map reader': 'Lecteur de carte', 'Getting there': 'Ça vient',
  'Polyglot': 'Polyglotte', 'Phrasebook': 'Guide de conversation', 'Census taker': 'Recenseur', 'Demographer': 'Démographe', 'Good estimator': 'Bon estimateur', 'Wild guesser': 'Au hasard',
  'Master cartographer': 'Maître cartographe', 'Steady hand': 'Main sûre', 'Sketcher': 'Dessinateur', 'Abstract artist': 'Artiste abstrait',
  // achievements
  'Lift-off': 'Décollage', 'Finish your first game': 'Terminez votre première partie', 'Half the world': 'La moitié du monde', 'World master': 'Maître du monde', 'Name all 197 countries': 'Nommez les 197 pays',
  'Fast fifty': 'Cinquante express', 'Flag expert': 'Expert en drapeaux', 'Capital brain': 'Cerveau des capitales', 'Sharpshooter': 'Tireur d’élite', 'Find every country of a region in click mode': 'Trouvez tous les pays d’une région en mode clic',
  'Border patrol': 'Patrouille frontalière', 'Higher ground': 'Plus haut', 'Chain gang': 'À la chaîne', 'Road warrior': 'Guerrier de la route', 'Finish a road trip at par': 'Finissez un road trip au par',
  'Solve the daily mystery on the first guess': 'Trouvez le mystère du jour du premier coup', 'Daily devotee': 'Fidèle au quotidien', 'Play every game at least once': 'Jouez à chaque jeu au moins une fois',
  'Shape shifter': 'Métamorphe', 'Bullseye': 'Dans le mille', 'Level up!': 'Niveau supérieur !',
  // leaderboards
  'World records for every game — the fastest to name every country, flag and capital, and the best scores everywhere else.': 'Les records de chaque jeu — les plus rapides à nommer chaque pays, drapeau et capitale, et les meilleurs scores ailleurs.',
  'No records yet — be the first.': 'Aucun record — soyez le premier.', 'Sign in to put your records on these boards.': 'Connectez-vous pour inscrire vos records ici.', 'Loading records…': 'Chargement des records…',
  // profile & account
  'Your profile': 'Votre profil', 'Player profile': 'Profil du joueur', 'Guest player': 'Joueur invité', 'Best scores': 'Meilleurs scores', 'Countries found': 'Pays trouvés',
  'Every country you’ve named or found in any game.': 'Chaque pays nommé ou trouvé dans n’importe quel jeu.', 'No scores yet — play a game!': 'Pas encore de score — jouez une partie !',
  'Edit account': 'Modifier le compte', 'Sign in to save it to an account': 'Connectez-vous pour l’enregistrer', 'Account': 'Compte', 'Create account': 'Créer un compte', 'Create an account': 'Créer un compte',
  'An account puts your scores on the world leaderboards, lets you follow friends and play head-to-head.': 'Un compte inscrit vos scores aux classements mondiaux, vous permet de suivre des amis et de jouer en duel.',
  'Username': 'Nom d’utilisateur', 'Email': 'Courriel', 'Password': 'Mot de passe', 'or': 'ou', 'Continue with Google': 'Continuer avec Google', 'Choose a username': 'Choisissez un nom d’utilisateur',
  'Sign out': 'Se déconnecter', 'Done': 'Terminé', 'Save': 'Enregistrer', 'Friends': 'Amis', 'Remove': 'Retirer', 'Add': 'Ajouter', 'Rename': 'Renommer', 'Change': 'Changer', 'View my profile': 'Voir mon profil',
  'Delete account': 'Supprimer le compte', 'Delete forever': 'Supprimer définitivement', 'No friends yet.': 'Pas encore d’amis.', 'Friend’s username': 'Nom d’utilisateur de l’ami', 'New password': 'Nouveau mot de passe',
  'Follow players by username to compare daily mystery results.': 'Suivez des joueurs par leur nom pour comparer le mystère du jour.', 'None': 'Aucun',
  // rooms
  'Leave room': 'Quitter la salle', '← Leave room': '← Quitter la salle', 'Players': 'Joueurs', 'Copy code': 'Copier le code', 'host': 'hôte', 'Waiting for a friend…': 'En attente d’un ami…',
  'Start — 10 flags': 'Commencer — 10 drapeaux', 'Waiting for the host to start…': 'En attente de l’hôte…', 'It’s a draw!': 'Égalité !', 'You win!': 'Vous gagnez !', 'points': 'points', 'Connecting…': 'Connexion…',
  // units
  'people': 'habitants', 'correct': 'bonnes', 'right': 'justes', 'linked': 'reliés', 'in a row': 'd’affilée', 'pts': 'pts', 'countries': 'pays',
  // weekly challenges and leftovers
  'Flags of Africa': 'Drapeaux d’Afrique', 'Capitals of Europe': 'Capitales d’Europe', 'Outlines of Asia': 'Contours de l’Asie', 'Pin South America': 'Épinglez l’Amérique du Sud',
  'The whole world in 15 minutes': 'Le monde entier en 15 minutes', 'Find Oceania on the map': 'Trouvez l’Océanie sur la carte', 'European borders': 'Frontières européennes',
  'Reverse capitals of North America': 'Capitales inversées d’Amérique du Nord', 'Draw the world': 'Dessinez le monde', 'How many live in Asia?': 'Combien vivent en Asie ?',
  'World flags in 10 minutes': 'Drapeaux du monde en 10 minutes', 'Speed run: Europe': 'Course : Europe',
  'Type your first guess. Three tries — each one tells you how far and which way.': 'Proposez un premier pays. Trois essais — chacun indique la distance et la direction.',
  'None — no land borders': 'Aucun — pas de frontière terrestre', 'No land borders.': 'Pas de frontière terrestre.', 'Neighbours:': 'Voisins :',
  'Switch to English': 'Switch to English',
  '★ Play unlimited with Premium': '★ Jouez sans limite avec Premium', 'Premium is $5 USD a month: replay every daily game as often as you like.': 'Premium coûte 5 $ US par mois : rejouez à chaque jeu quotidien autant que vous voulez.',
  '★ Terle Premium': '★ Terle Premium', "Cancel any time — unused days refunded.": "Résiliable en tout temps — jours non utilisés remboursés.", "Two months free. Cancel any time — unused months refunded.": "Deux mois gratuits. Résiliable en tout temps — mois non utilisés remboursés.", "I understand my plan": "Je comprends que mon forfait", "renews automatically": "se renouvelle automatiquement", "until I cancel, and I agree to the": "jusqu’à ce que je l’annule, et j’accepte les", "Prices in US dollars, plus applicable taxes. Payment is handled by Stripe. Cancel any time from your account; a first payment cancelled within 14 days is refunded in full.": "Prix en dollars américains, plus les taxes applicables. Le paiement est géré par Stripe. Annulez en tout temps depuis votre compte; un premier paiement annulé dans les 14 jours est remboursé en entier.", "Which has more people, or more land? Get 10 right in a row.": "Lequel a le plus d’habitants, ou de territoire ? Faites-en 10 de suite.", "Each country starts with the last letter of the one before. Link 10.": "Chaque pays commence par la dernière lettre du précédent. Reliez-en 10.", "Yes. Every game is free to play. Nine of them are daily games you can play once a day; Terle Premium ($5 USD a month or $50 USD a year, with a 7-day free trial) lets you replay them as often as you like, play past days and see detailed stats.": "Oui. Tous les jeux sont gratuits. Neuf d’entre eux sont des jeux quotidiens qui se jouent une fois par jour ; Terle Premium (5 $ US par mois ou 50 $ US par année, avec 7 jours d’essai gratuit) permet de les rejouer autant que vous voulez, de jouer les jours passés et de voir des statistiques détaillées.", "Find Asia on the map": "Trouvez l’Asie sur la carte", "Name South America": "Nommez l’Amérique du Sud", "Flags of Europe": "Drapeaux d’Europe", "Capitals of Africa": "Capitales d’Afrique", "Reverse capitals of Asia": "Capitales inversées d’Asie", 'Try free': 'Essai gratuit', "Accuracy map": "Carte de précision", "Detailed stats": "Statistiques détaillées", "Every game": "Chaque jeu", "Games played per week, the last 12 weeks.": "Parties jouées par semaine, les 12 dernières semaines.", "Make a private room, share its code and race your friends at flags, capitals, outlines, Pin it or Higher or lower. Pick the game and settings together — rematch as often as you like.": "Créez une salle privée, partagez son code et affrontez vos amis aux drapeaux, capitales, contours, Épinglez-le ou Plus ou moins. Choisissez le jeu et les paramètres ensemble — revanches illimitées.", "Nothing to report yet — countries you miss twice or more show up here.": "Rien à signaler pour l’instant — les pays ratés deux fois ou plus apparaîtront ici.", "Played": "Jouées", "Progress": "Progrès", "Puzzle": "Défi", "Puzzles and speed": "Casse-têtes et vitesse", "See where you’re strong and where you slip.": "Voyez où vous excellez et où vous trébuchez.", "Show answers": "Voir les réponses", "This removes your account, scores, friends and saved progress from the server for good. Type": "Cela supprime définitivement votre compte, vos scores, vos amis et vos progrès du serveur. Tapez", "to confirm.": "pour confirmer.", "Trend": "Tendance", "Unlimited daily games, the daily archive, detailed stats and a ★ Premium badge — 7 days free, then from $5 USD / month.": "Jeux quotidiens illimités, archives, statistiques détaillées et badge ★ Premium — 7 jours gratuits, puis à partir de 5 $ US / mois.", "Your weakest countries": "Vos pays les plus faibles", "Your weakest countries, an accuracy map of the world, averages for every game and your progress week by week.": "Vos pays les plus faibles, une carte de précision du monde, les moyennes de chaque jeu et vos progrès semaine après semaine.", "and": "et", "★ Unlock with Premium": "★ Débloquer avec Premium", "Today": "Aujourd’hui", "Random puzzle": "Défi au hasard", "★ Past days — Premium": "★ Jours passés — Premium", "By continent": "Par continent", "Game": "Jeu", "Average": "Moyenne", "Pin it": "Épinglez-le", "Higher or lower": "Plus ou moins", "Which has more people?": "Lequel a le plus d’habitants ?", "Which is bigger?": "Lequel est le plus grand ?", "Wrong pick — you sit out this round.": "Mauvais choix — vous passez cette manche.", "How it works: everyone gets the same country. Click it on the map — the closest click wins the point.": "Comment ça marche : tout le monde reçoit le même pays. Cliquez-le sur la carte — le clic le plus proche gagne le point.", "How it works: two countries, one question. The first to pick the right one wins the point — a wrong pick sits you out for that round.": "Comment ça marche : deux pays, une question. Le premier à choisir le bon gagne le point — un mauvais choix vous fait passer la manche.", "Answer some flag, capital, outline or map questions and the map fills in.": "Répondez à quelques questions de drapeaux, capitales, contours ou carte et la carte se remplira.", "The map is still loading.": "La carte se charge encore.", "Play any of the last 30 days from the archive": "Jouez n’importe lequel des 30 derniers jours dans les archives", "Detailed stats: your weakest countries and progress": "Statistiques détaillées : vos pays les plus faibles et vos progrès", "7 days free, then from $5 USD / month — cancel any time": "7 jours gratuits, puis à partir de 5 $ US / mois — résiliable en tout temps", "not asked yet": "pas encore demandé", "under 40%": "moins de 40 %", "Terms": "Conditions", "Privacy": "Confidentialité", "Refunds": "Remboursements", "Manage subscription": "Gérer l’abonnement", "Open billing page": "Ouvrir la page de facturation", "Opening…": "Ouverture…", "Cancel, switch between monthly and yearly, change your card or download receipts on Stripe’s secure page.": "Annulez, passez du mensuel à l’annuel, changez de carte ou téléchargez vos reçus sur la page sécurisée de Stripe.", "Have a subscription?": "Vous avez un abonnement ?", "Cancel it first with “Manage subscription” below — deleting your account doesn’t stop the billing.": "Annulez-le d’abord avec « Gérer l’abonnement » ci-dessous — supprimer votre compte n’arrête pas la facturation.", "See plans": "Voir les forfaits", "Unlimited daily games, the daily archive and detailed stats. From $5 USD a month, cancel any time.": "Jeux quotidiens illimités, archives des jeux du jour et statistiques détaillées. À partir de 5 $ US par mois, résiliable en tout temps.", "Free trial": "Essai gratuit", "Yearly plan": "Forfait annuel", "Monthly plan": "Forfait mensuel", "Replay every daily game, unlimited": "Rejouez à chaque jeu quotidien, sans limite", "Play any past day from the daily archive": "Jouez n’importe quel jour passé dans les archives", "Detailed stats: your weakest countries, accuracy map and progress": "Statistiques détaillées : vos pays les plus faibles, carte de précision et progrès", "★ Premium badge on your profile": "Badge ★ Premium sur votre profil", "Free for 7 days": "Gratuit 7 jours", "then $50 USD / year": "puis 50 $ US / an", "Try it free — cancel before day 7 and you pay nothing.": "Essayez gratuitement — annulez avant le 7e jour et vous ne payez rien.", "$5 USD": "5 $ US", "per month": "par mois", "Cancel any time.": "Résiliable en tout temps.", "$50 USD": "50 $ US", "per year": "par année", "Two months free compared with monthly.": "Deux mois gratuits par rapport au mensuel.", "Best value": "Meilleur prix", "Plus applicable taxes. Payment is handled by Stripe. By subscribing you agree to the": "Plus les taxes applicables. Le paiement est géré par Stripe. En vous abonnant, vous acceptez les", "Refund policy": "Politique de remboursement", "Not now": "Pas maintenant", "Payment received — switching Premium on…": "Paiement reçu — activation de Premium…", "Welcome to Premium ★": "Bienvenue dans Premium ★", "Let’s play": "On joue", "free until": "gratuit jusqu’au", "active until": "actif jusqu’au", "Your payment went through, but Premium hasn’t switched on yet. Reload the page in a minute — if it still isn’t there, write to us from the Terms page.": "Votre paiement est passé, mais Premium n’est pas encore activé. Rechargez la page dans une minute — s’il n’apparaît toujours pas, écrivez-nous depuis la page Conditions.", "from $5 USD / month": "à partir de 5 $ US / mois", "left the game": "a quitté la partie", "Game ended": "Partie terminée", "Back to the room": "Retour à la salle", "Share the room code to play again with someone else.": "Partagez le code de la salle pour rejouer avec quelqu’un d’autre.", "This room has closed. Make a new one from the Games page.": "Cette salle est fermée. Créez-en une nouvelle depuis la page Jeux.", "The host left": "L’hôte est parti", '$5/mo': '5 $/mois', "Head-to-head": "Duel", "Game settings": "Paramètres de la partie", "Anyone in the room can change these. Play as many games as you like.": "Tout le monde dans la salle peut les modifier. Jouez autant de parties que vous voulez.", "Game": "Jeu", "Region": "Région", "Time per question": "Temps par question", "Start game": "Commencer la partie", "Endless": "Sans fin", "Rematch": "Revanche", "Change game": "Changer de jeu", "End game": "Terminer la partie", "Starting…": "Démarrage…", "Friends join from the Games page with this code. 2 to 8 players.": "Vos amis rejoignent depuis la page Jeux avec ce code. De 2 à 8 joueurs.", "How it works: everyone gets the same question. The first to type the right answer wins the point.": "Comment ça marche : tout le monde reçoit la même question. Le premier à taper la bonne réponse gagne le point.", "Make a private room, share its code and race your friends at flags, capitals or outlines. Pick the game and settings together — rematch as often as you like.": "Créez une salle privée, partagez son code et affrontez vos amis aux drapeaux, capitales ou contours. Choisissez le jeu et les paramètres ensemble — revanches illimitées.", "Daily games": "Jeux quotidiens", "Unlimited games": "Jeux illimités", "Once a day — a new puzzle for everyone each day.": "Une fois par jour — un nouveau défi pour tout le monde chaque jour.", "Play as often as you like.": "Jouez autant que vous voulez.", "DAILY": "QUOTIDIEN", "16 free geography games": "16 jeux de géographie gratuits", "Questions": "Questions", "Terle is a set of world geography games you play in the browser. Learn every country, flag, capital and border on a live map — from quick daily puzzles to naming all 197 countries against the clock.": "Terle est un ensemble de jeux de géographie mondiale qui se jouent dans le navigateur. Apprenez chaque pays, drapeau, capitale et frontière sur une carte interactive — des petits défis quotidiens jusqu’aux 197 pays à nommer contre la montre.", "Is Terle free?": "Terle est-il gratuit ?", "Yes. Every game is free to play. Nine of them are daily games you can play once a day; Terle Premium ($5 USD a month) lets you replay them as often as you like.": "Oui. Tous les jeux sont gratuits. Neuf d’entre eux sont des jeux quotidiens qui se jouent une fois par jour ; Terle Premium (5 $ US par mois) permet de les rejouer autant que vous voulez.", "How many countries are in Terle?": "Combien de pays y a-t-il dans Terle ?", "197 countries, from the largest to the smallest island nations. Territories such as Greenland or Western Sahara light up together with their country.": "197 pays, des plus grands aux plus petits États insulaires. Les territoires comme le Groenland ou le Sahara occidental s’allument avec leur pays.", "Do I need an account?": "Faut-il un compte ?", "No. Your scores, streaks and achievements are saved in your browser. A free account keeps them in sync across devices and puts you on the leaderboards.": "Non. Vos scores, séries et succès sont enregistrés dans votre navigateur. Un compte gratuit les synchronise entre vos appareils et vous inscrit aux classements.", "Can I play in French?": "Peut-on jouer en français ?", "Yes. Use the FR button at the top of the page to switch the whole site to French. Answers are accepted in English or French either way.": "Oui. Le bouton FR en haut de la page passe tout le site en français. Les réponses sont acceptées en anglais comme en français.", "Does Terle work on phones?": "Terle fonctionne-t-il sur téléphone ?", "Yes. Every game works on phones, tablets and computers, right in the browser — nothing to install.": "Oui. Tous les jeux fonctionnent sur téléphone, tablette et ordinateur, directement dans le navigateur — rien à installer.", "Terle needs JavaScript to run its map games. Please turn it on to play.": "Terle a besoin de JavaScript pour ses jeux de carte. Activez-le pour jouer.", '★ Go Premium': '★ Passer à Premium', '★ Premium': '★ Premium', 'Terle Premium': 'Terle Premium', 'Unlock unlimited': 'Débloquer l’illimité', 'Play again now': 'Rejouer maintenant',
  '★ Play again with Premium': '★ Rejouer avec Premium', '★ Play again now with Premium': '★ Rejouer maintenant avec Premium', '★ Replay with Premium': '★ Rejouer avec Premium',
  '★ Unlimited daily games with Premium — $5 USD / month': '★ Jeux quotidiens illimités avec Premium — 5 $ US / mois',
  'Practise the same puzzle until you ace it': 'Refaites le même casse-tête jusqu’à le maîtriser', '★ Premium badge on your profile': 'Badge ★ Premium sur votre profil',
  'Supports Terle — $5 USD / month, cancel any time': 'Soutient Terle — 5 $ US / mois, résiliable à tout moment',
  'Get unlimited replays of every daily game and a ★ Premium badge on your profile — $5 USD / month, cancel any time.': 'Rejouez sans limite à chaque jeu quotidien et obtenez le badge ★ Premium sur votre profil — 5 $ US / mois, résiliable à tout moment.',
  'Finish paying in the Stripe tab. Premium switches on by itself within a few seconds of payment — reload Terle if it doesn’t show right away.': 'Terminez le paiement dans l’onglet Stripe. Premium s’active tout seul quelques secondes après le paiement — rechargez Terle s’il n’apparaît pas tout de suite.', 'Go Premium': 'Passer à Premium', 'Replay every daily game as often as you like. $5 USD a month, cancel any time.': 'Rejouez à chaque jeu quotidien autant que vous voulez. 5 $ US par mois, résiliable à tout moment.',
  'Terle Premium': 'Terle Premium', 'OK': 'OK', 'Payments aren’t switched on yet — Premium will be available soon.': 'Les paiements ne sont pas encore activés — Premium arrive bientôt.',
  'Premium is available on the Terle website, where you can make an account.': 'Premium est disponible sur le site Terle, où vous pouvez créer un compte.',
  'Create an account first — Premium is linked to it.': 'Créez d’abord un compte — Premium y est lié.',
};
for (const [k, v] of Object.entries(CT)) FR[k] = v;
FR['Lv'] = 'Niv';

const P = [
  [/^Level (\d+) · (.+)$/, (m, l, t) => `Niveau ${l} · ${FR[t] || t}`],
  [/^Lv (\d+)$/, 'Niv $1'],
  [/^(.+) complete$/, (m, c) => `${ct(c)} complet`],
  [/^Name every country in (.+)$/, (m, c) => `Nommez tous les pays d’${ct(c).match(/^[AEIOUÉ]/) ? '' : 'e '}${ct(c)}`.replace('d’e ', 'de ')],
  [/^Name every country, flag, capital and border — (\d+) geography games\.$/, 'Nommez chaque pays, drapeau, capitale et frontière — $1 jeux de géographie.'],
  [/^Name every land neighbour of today’s country\. No clock\.$/, 'Nommez tous les voisins terrestres du pays du jour. Sans chrono.'], [/^Every neighbour found!$/, 'Tous les voisins trouvés !'], [/^Round done$/, 'Manche terminée'], [/^(\d+) \/ (\d+) found$/, '$1 / $2 trouvés'],
  [/^Weekly challenge · ends (.+)$/, 'Défi de la semaine · se termine $1'],
  [/^Your best: (.+)$/, 'Votre record : $1'],
  [/^Best: (.+)$/, 'Record : $1'],
  [/^New puzzle today · ✦ (\d+)$/, 'Nouvelle énigme · ✦ $1'], [/^Played today ✓ · ✦ (\d+)$/, 'Joué aujourd’hui ✓ · ✦ $1'],
  [/^(.+) · no game played here yet$/, (m, g) => `${FR[g] || g} · aucune partie ici`],
  [/^(.+) · last game: (.*)$/, (m, g, r) => `${FR[g] || g} · dernière partie : ${r}`],
  [/^Play (.+) →$/, (m, g) => `Jouer à ${FR[g] || g} →`],
  [/^(.+) · top (\d+)$/, (m, l, n) => `${tr(l)} · top ${n}`],
  [/^Fastest to name every country$/, 'Le plus rapide à nommer tous les pays'], [/^Fastest to find every country$/, 'Le plus rapide à trouver tous les pays'],
  [/^Fastest to name every capital$/, 'Le plus rapide à nommer toutes les capitales'], [/^Fastest through every reverse capital$/, 'Le plus rapide aux capitales inversées'],
  [/^Fastest to name every flag$/, 'Le plus rapide à nommer tous les drapeaux'], [/^Fastest to name every outline$/, 'Le plus rapide à nommer tous les contours'],
  [/^Best daily mystery solves$/, 'Meilleurs mystères du jour'], [/^Highest Pin it score$/, 'Meilleur score Épinglez-le'], [/^Most neighbours named$/, 'Le plus de voisins nommés'],
  [/^Most countries sorted$/, 'Le plus de pays triés'], [/^Longest higher-or-lower streak$/, 'Plus longue série plus ou moins'], [/^Best drawn borders$/, 'Meilleures frontières dessinées'],
  [/^Most niche language score$/, 'Meilleur score de langues rares'], [/^Best population guesses$/, 'Meilleures estimations de population'], [/^Longest country chain$/, 'Plus longue chaîne de pays'],
  [/^Most correct in a speed run$/, 'Le plus de bonnes réponses en course'], [/^Best road trip$/, 'Meilleur road trip'],
  [/^(\d[\d\s,.]*) XP · (\d[\d\s,.]*) XP to level (\d+)(.*)$/, (m, a, b, l, rest) => `${a} XP · ${b} XP avant le niveau ${l}${rest.replace(' · playing since ', ' · joue depuis ')}`],
  [/^\+(\d+) XP$/, '+$1 XP'], [/^You reached level (\d+)$/, 'Vous avez atteint le niveau $1'],
  [/^from (.+)$/, 'de $1'],
  [/^Round (\d+) of (\d+)$/, 'Manche $1 sur $2'], [/^1 country$/, '1 pays'], [/^(\d+)% right over ([\d,]+) answers about single countries \(flags, capitals, outlines, map clicks\)\.$/, '$1 % de bonnes réponses sur $2 questions sur un seul pays (drapeaux, capitales, contours, clics sur la carte).'],
  [/^(\d+) km away\. Waiting for the others…$/, 'À $1 km. En attente des autres…'], [/^◎ Right on it! Waiting for the others…$/, '◎ Pile dessus ! En attente des autres…'], [/^Nobody clicked — it was (.+)\.$/, 'Personne n’a cliqué — c’était $1.'],
  [/^Click on (.+)$/, (m, c) => `Cliquez sur ${tr(c)}`], [/^(.+) left the room\.$/, '$1 a quitté la salle.'], [/^(.+) left the game\.$/, '$1 a quitté la partie.'], [/^(.+) — left$/, '$1 — parti'],
  [/^Head-to-head · (.+)$/, (m, g) => `Duel · ${FR[g] || g}`], [/^(\d+) questions$/, '$1 questions'], [/^(\d+)s each$/, '$1 s chacune'], [/^Question (\d+) of (\d+)$/, 'Question $1 sur $2'], [/^Question (\d+)$/, 'Question $1'],
  [/^✓ You got it — (.+)!$/, '✓ Bien joué — $1 !'], [/^(.+) got it first: (.+)\.$/, '$1 a trouvé en premier : $2.'],
  [/^Replay all (\d+) daily games, unlimited$/, 'Rejouez aux $1 jeux quotidiens, sans limite'],
  [/^You’ve played all (\d+) daily games today\. Keep going — replay any of them as often as you like for \$5 USD \/ month\.$/, 'Vous avez joué aux $1 jeux quotidiens aujourd’hui. Continuez — rejouez-les autant que vous voulez pour 5 $ US / mois.'],
  [/^(\d+) \/ (\d+) daily games played today\. Each one is once a day — Premium lets you replay them all, unlimited, for \$5 USD \/ month\.$/, '$1 / $2 jeux quotidiens joués aujourd’hui. Chacun se joue une fois par jour — Premium vous permet de tous les rejouer sans limite pour 5 $ US / mois.'],
  [/^That was today’s only (.+)\. Want another go right now\? Premium unlocks unlimited replays of every daily game for \$5 USD \/ month\.$/, (m, t) => `C’était votre seule partie de ${FR[t] || t} aujourd’hui. Envie de rejouer tout de suite ? Premium débloque les parties illimitées de chaque jeu quotidien pour 5 $ US / mois.`], [/^(\d+) \/ (\d+) countries linked$/, '$1 / $2 pays reliés'],
  [/^Round (\d+) of (\d+) · (\d+) \/ (\d+) found$/, 'Manche $1 sur $2 · $3 / $4 trouvés'],
  [/^Round (\d+) of (\d+) · (\d+) (countries fit|country fits) — the more niche your answer, the better$/, 'Manche $1 sur $2 · $3 pays possibles — plus c’est rare, mieux c’est'],
  [/^Round (\d+) of (\d+) · up to (\d+) points — closer is better$/, 'Manche $1 sur $2 · jusqu’à $3 points — plus c’est près, mieux c’est'],
  [/^Round (\d+) of (\d+)\. Draw the border in one line — size and position don’t matter, only the shape\. Lift your finger or mouse to close it\.$/, 'Manche $1 sur $2. Dessinez la frontière d’un seul trait — la taille et la position ne comptent pas, seule la forme. Relâchez pour la fermer.'],
  [/^How many people live here\? · Round (\d+) of (\d+)$/, 'Combien d’habitants ? · Manche $1 sur $2'],
  [/^Shape (\d+) of (\d+)$/, 'Forme $1 sur $2'],
  [/^◐ Hint \((\d+) left\)$/, '◐ Indice ($1 restants)'],
  [/^Its capital is$/, 'Sa capitale est'], [/^It starts with$/, 'Il commence par'], [/^and has (\d+) letters\.$/, 'et a $1 lettres.'],
  [/^Type a guess — (\d+) left$/, 'Proposez un pays — $1 restants'],
  [/^(\d+) left$/, '$1 restants'],
  [/^(\d+) \/ (\d+) guesses$/, '$1 / $2 essais'], [/^\/ (\d+) guesses$/, '/ $1 essais'],
  [/^(\d+) \/ (\d+) neighbours$/, '$1 / $2 voisins'],
  [/^(\d+) right · (\d+) missed · (\d+) hints used$/, '$1 justes · $2 manqués · $3 indices'],
  [/^(\d+) right · (\d+) (skipped|wrong)$/, (m, a, b, w) => `${a} justes · ${b} ${w === 'skipped' ? 'passées' : 'fausses'}`],
  [/^(\d+) (correct|right|linked|in a row|pts|points|countries)$/, (m, n, w) => `${n} ${FR[w] || w}`],
  [/^(.+) (billion|million|thousand)$/, (m, n, u) => `${n} ${{ billion: 'milliard', million: 'million', thousand: 'mille' }[u]}${+n.replace(',', '.') >= 2 && u !== 'thousand' ? 's' : ''}`],
  [/^(\d+) (min|minute|minutes|seconds|s)$/, (m, n, u) => `${n} ${u.startsWith('min') ? 'min' : 's'}`],
  [/^Missed \((\d+)\)$/, 'Manqués ($1)'], [/^Missed \((\d+)\) — show all$/, 'Manqués ($1) — tout afficher'], [/^Skipped \((\d+)\)$/, 'Passées ($1)'],
  [/^Missed: (.*)$/, 'Manqués : $1'],
  [/^It was (.+?)\.?$/, 'C’était $1.'], [/^The answer was (.+)\.$/, 'La réponse était $1.'],
  [/^Time’s up — it was (.+)\.$/, 'Temps écoulé — c’était $1.'],
  [/^Not quite — (\d+) (try|tries) left\.( Stuck\? Use a hint\.)?$/, (m, n, t, h) => `Pas tout à fait — encore ${n} essai${n > 1 ? 's' : ''}.${h ? ' Bloqué ? Prenez un indice.' : ''}`],
  [/^That’s (.+) — (\d+) (try|tries) left\.$/, (m, c, n) => `Ça, c’est ${c} — encore ${n} essai${n > 1 ? 's' : ''}.`],
  [/^(.+) is already named\.$/, '$1 est déjà trouvé.'], [/^(.+) is already found\.$/, '$1 est déjà trouvé.'], [/^(.+) is already in your chain\.$/, '$1 est déjà dans votre chaîne.'],
  [/^You already guessed (.+)\.$/, 'Vous avez déjà proposé $1.'], [/^You already named (.+)\.$/, 'Vous avez déjà nommé $1.'], [/^(.+) is where you start or finish\.$/, '$1 est votre départ ou votre arrivée.'],
  [/^(.+) doesn’t start with (.)\.$/, '$1 ne commence pas par $2.'],
  [/^✓ (.+) — capital (.+)$/, '✓ $1 — capitale $2'], [/^✓ (.+) — now (.)$/, '✓ $1 — maintenant $2'], [/^✓ (.+) is in (.+)$/, (m, c, k) => `✓ ${c} est en ${ct(k)}`],
  [/^✗ (.+) is in (.+)$/, (m, c, k) => `✗ ${c} est en ${ct(k)}`], [/^✓ (.+) is on a shortest route\.$/, '✓ $1 est sur un plus court chemin.'], [/^▣ (.+) joins your route\.$/, '▣ $1 rejoint votre itinéraire.'],
  [/^(.+) is close, but not on a shortest route\.$/, '$1 est proche, mais pas sur un plus court chemin.'], [/^(.+) is off course\.$/, '$1 est hors route.'],
  [/^All (\d+) neighbours of (.+)!$/, 'Les $1 voisins de $2 !'],
  [/^✓ (.+) \((.+) people\) — \+(\d+) points$/, '✓ $1 ($2 habitants) — +$3 points'],
  [/^(.+): (.+) people — you said (.+)\. \+(\d+)$/, '$1 : $2 habitants — vous avez dit $3. +$4'],
  [/^(.+): ([\d,\s]+) km away, go (.+)\.$/, (m, c, d, dir) => `${c} : à ${d} km, allez vers ${{ north: 'le nord', 'north-east': 'le nord-est', east: 'l’est', 'south-east': 'le sud-est', south: 'le sud', 'south-west': 'le sud-ouest', west: 'l’ouest', 'north-west': 'le nord-ouest' }[dir] || dir}.`],
  [/^You’ve played today’s mystery\. A new one arrives in (.+)\.$/, 'Vous avez joué le mystère du jour. Le prochain arrive dans $1.'],
  [/^New mystery in (.+)$/, 'Prochain mystère dans $1'], [/^It was$/, 'C’était'],
  [/^Skipped (.+) — its countries are listed below\.$/, '$1 passé — ses pays sont listés ci-dessous.'],
  [/^Daily streak: (\d+) ✦$/, 'Série quotidienne : $1 ✦'], [/^Last (\d+) days$/, '$1 derniers jours'],
  [/^Shortest route has (\d+) (countries|country) in between · (\d+) guesses left$/, 'Le plus court chemin compte $1 pays intermédiaire(s) · $3 essais restants'],
  [/^Then each country must start with the last letter of the one before — (\d+) seconds per link\.$/, 'Ensuite, chaque pays commence par la dernière lettre du précédent — $1 secondes par maillon.'],
  [/^Name a country starting with$/, 'Nommez un pays commençant par'], [/^(\d+) unused countries start with this letter$/, '$1 pays inutilisés commencent par cette lettre'],
  [/^Draw (.+)$/, 'Dessinez : $1'], [/^Drawing area: draw the outline of (.+)$/, 'Zone de dessin : dessinez le contour de $1'],
  [/^(\d+)% match — (.+)$/, (m, p, w) => `${p} % de ressemblance — ${{ 'superb!': 'superbe !', 'nice shape.': 'jolie forme.', 'not bad.': 'pas mal.', 'keep practising.': 'continuez à vous entraîner.' }[w] || w}`],
  [/^match — (.+)$/, (m, w) => `de ressemblance — ${{ 'superb!': 'superbe !', 'nice shape.': 'jolie forme.', 'not bad.': 'pas mal.', 'keep practising.': 'continuez à vous entraîner.' }[w] || w}`],
  [/^Populations are World Bank figures for (\d+)\.(.*)$/, (m, y, rest) => `Populations : chiffres de la Banque mondiale (${y}).${rest ? ' Une estimation 10 fois trop haute ou trop basse ne rapporte rien.' : ''}`],
  [/^(Left|Right) · (←|→) or (\d)$/, (m, s, a, k) => `${s === 'Left' ? 'Gauche' : 'Droite'} · ${a} ou ${k}`],
  [/^Answer all (\d+) languages in a language quiz$/, 'Trouvez les $1 langues d’un quiz des langues'],
  [/^Get (\d+) flags right in one world game$/, 'Réussissez $1 drapeaux en une partie mondiale'], [/^Get (\d+) capitals right in one world game$/, 'Réussissez $1 capitales en une partie mondiale'],
  [/^Get (\d+) in a row at higher or lower$/, '$1 d’affilée à Plus ou moins'], [/^Get (\d+) right in a speed run$/, '$1 bonnes réponses en course'],
  [/^Link (\d+) countries in a chain$/, 'Reliez $1 pays en chaîne'], [/^Name (\d+) countries from their outline in one game$/, 'Nommez $1 pays d’après leur contour en une partie'],
  [/^Name (\d+) countries in one world game$/, 'Nommez $1 pays en une partie mondiale'], [/^Name (\d+) countries in under (\d+) minutes$/, 'Nommez $1 pays en moins de $2 minutes'],
  [/^Name every neighbour of a country with (\d+) or more$/, 'Nommez tous les voisins d’un pays qui en a $1 ou plus'], [/^Play the daily mystery (\d+) days in a row$/, 'Jouez au mystère du jour $1 jours de suite'],
  [/^Score (\d[\d,]*) or more at Draw the border$/, 'Faites $1 ou plus à Dessinez la frontière'], [/^Score ([\d,]+) points at Pin it$/, 'Faites $1 points à Épinglez-le'],
  [/^Score ([\d,]+) points at population guess$/, 'Faites $1 points à Devinez la population'], [/^Sort (\d+) countries in one continent sorter game$/, 'Triez $1 pays en une partie de tri des continents'],
  [/^Scores of your last (\d+) games$/, 'Scores de vos $1 dernières parties'], [/^Last (\d+) games, oldest on the left\.$/, '$1 dernières parties, la plus ancienne à gauche.'],
  [/^(\d+) of (\d+) XP to the next level$/, '$1 sur $2 XP avant le niveau suivant'],
  [/^Usernames are 3–20 letters, numbers or _\.$/, 'Les noms font 3 à 20 lettres, chiffres ou _.'], [/^3–20 letters, numbers or _$/, '3 à 20 lettres, chiffres ou _'],
  [/^Home country — its flag is your avatar$/, 'Pays d’origine — son drapeau devient votre avatar'],
  [/^Head-to-head: (\d+) wins from (\d+) games$/, 'Duels : $1 victoires sur $2 parties'],
  [/^(.+) · your progress is saved to this account and syncs between devices\.$/, '$1 · votre progression est enregistrée sur ce compte et synchronisée entre vos appareils.'],
  [/^Shortest route$/, 'Plus court chemin'],
  [/^You’ve played today’s (.+)$/, (m, g) => `Vous avez joué ${FR[g] || g} aujourd’hui`],
  [/^It’s a once-a-day game, the same puzzle for everyone\. A new one unlocks in (.+)\.$/, 'C’est un jeu quotidien, le même pour tous. Le prochain se débloque dans $1.'],
  [/^Today: (.*)$/, 'Aujourd’hui : $1'],
  [/^Once a day · (.*)$/, (m, r) => `Une fois par jour · ${tr(r)}`], [/^Played today ✓ · (.*)$/, (m, r) => `Joué aujourd’hui ✓ · ${tr(r)}`],
  [/^Active until (.+) — every daily game is unlimited\.$/, 'Actif jusqu’au $1 — tous les jeux quotidiens sont illimités.'],
  [/^(.+) and (\d+) more$/, '$1 et $2 autres'],
  [/^(.+): (\d+) in a row$/, '$1 : $2 d’affilée'],
  [/^[^·]+( · [^·]+)+$/, m => m.split(' · ').map(x => tr(x)).join(' · ')], // e.g. “Country chain · World · 15 min”
];

const frNum = t => t.replace(/(\d),(\d{3})(?!\d)/g, '$1\u00a0$2').replace(/(\d)\u00a0(\d{3}),(\d{3})/g, '$1\u00a0$2\u00a0$3'); // 8,000 → 8 000
export function tr(s) {
  if (G.lang !== 'fr' || !s) return s;
  if (FR[s] != null) return FR[s];
  for (const [re, rep] of P) if (re.test(s)) { const r = s.replace(re, rep); return r === s ? s : frNum(r); }
  return s;
}
function trText(n) {
  const v = n.nodeValue, t = v.trim(); if (!t) return;
  const r = tr(t); if (r !== t) n.nodeValue = v.replace(t, r);
}
const ATTRS = ['placeholder', 'aria-label', 'title'];
function trTree(root) {
  if (root.nodeType === 3) { trText(root); return; }
  if (root.nodeType !== 1 || root.closest?.('script,style')) return;
  for (const a of ATTRS) if (root.hasAttribute?.(a)) { const v = root.getAttribute(a), r = tr(v); if (r !== v) root.setAttribute(a, r); }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n; while ((n = w.nextNode())) {
    if (n.nodeType === 3) { if (!n.parentElement?.closest('script,style,#shareText')) trText(n); }
    else for (const a of ATTRS) if (n.hasAttribute(a)) { const v = n.getAttribute(a), r = tr(v); if (r !== v) n.setAttribute(a, r); }
  }
}

export function initI18n() {
  const btn = document.getElementById('langBtn');
  if (btn) { btn.textContent = G.lang === 'fr' ? 'EN' : 'FR'; btn.setAttribute('aria-label', G.lang === 'fr' ? 'Switch to English' : 'Passer en français'); btn.onclick = () => setLang(G.lang === 'fr' ? 'en' : 'fr'); }
  document.documentElement.lang = G.lang;
  if (G.lang === 'fr') document.title = 'Terle — Jeux de géographie gratuits : pays, drapeaux, capitales et cartes';
  if (G.lang !== 'fr') return;
  trTree(document.body);
  new MutationObserver(muts => {
    for (const m of muts) {
      if (m.type === 'characterData') trText(m.target);
      else if (m.type === 'attributes') { const v = m.target.getAttribute(m.attributeName), r = tr(v); if (r !== v) m.target.setAttribute(m.attributeName, r); }
      else m.addedNodes.forEach(trTree);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
