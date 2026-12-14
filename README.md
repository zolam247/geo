# Terle

Terle is a browser geography game site covering 197 countries (UN members plus Vatican City, Palestine, Kosovo and Taiwan).

A home menu with a spinning globe lets you pick the mode, region, timer and language; the game itself uses a dark, space-style map.

## Games
**Map quizzes** (any region, any timer): type every country · click on the map · capitals · reverse capitals · flags.

**More games**
- **Daily mystery** – one hidden country a day (same for everyone); six guesses, each showing distance, direction and closeness.
- **Borders** – name every land neighbour of the highlighted country, 10 rounds.
- **Higher or lower** – which has more people (World Bank 2018) or more land? One mistake ends the run.
- **Country chain** – each country must start with the last letter of the previous one; 20 seconds per link.
- **Speed run** – 60 seconds of mixed flag and capital questions.
- **Road trip** – connect two countries by naming the neighbours in between, within a guess limit.
- **Outline quiz** – name countries from their shape.
- **Pin it** – click where a country is; points for how close you get.
- **Continent sorter** – 60 seconds to put countries on their continent.
- **Flag memory** – match flag cards to country names in as few moves as possible.
- **Language quiz** – name a country where each language is official.
- **Population guess** – slide to a country's population; closer scores more.
- **Explore the map** – no score: every country labelled, click for a fact card.

## Features
- Optional sound effects, a country of the day, and a stats strip on the home page.
- Fact cards on hover: flag, capital, population, area, languages, currency.
- Real flag proportions; territories (Greenland, Western Sahara, Puerto Rico…) light up with their country.
- Rank titles, confetti, 21 achievements, copyable share text for every result.
- History chart, best scores and the home globe's last result per game, all saved in the browser.
- Shared leaderboard when the game runs as a claude.ai artifact (uses its database); hidden elsewhere.
- Answers accepted in English, French and 20+ other languages.

## Run
The page fetches its data files, so serve the folder:

```
python3 -m http.server
```

then open http://localhost:8000. Deploys as a static site (no build step).

## Data
- Map: [world-atlas](https://github.com/topojson/world-atlas) 50m (Natural Earth)
- Countries, capitals, translations: [world-countries](https://github.com/mledoze/countries)
- Flags: [svg-country-flags](https://github.com/hjnilsson/country-flags) in their real proportions (flag-icons as fallback)

Regenerate with `npm i world-atlas@2 world-countries svg-country-flags flag-icons country-json` then `node tools/build.js` (writes to `data/`).

## Project layout
```
index.html          markup for the home menu and the game screen
css/style.css       all styles (dark space theme)
js/main.js          boot: loads data, switches between home and game
js/state.js         shared state, helpers, saved settings and best scores
js/home.js          home menu (mode cards, region/timer/language chips)
js/globe.js         spinning home-screen globe and starfield
js/map.js           game map: drawing, colours, labels, zoom, tooltip
js/game.js          game controller: clock, header, scoring, summary
js/games/*.js       one file per game (classic.js holds the five map quizzes)
js/achievements.js  achievement list and checks
js/leaderboard.js   shared leaderboard (claude.ai database)
js/fx.js            confetti and toasts
data/               countries.json, world.json (map), globe.json, flags.json
tools/build.js      regenerates the data files
```

## Online features (public site)
Accounts, world leaderboards, friends' daily board and head-to-head flag rooms use Supabase
(project `name-every-country`, settings in `js/config.js`). Tables: `profiles`, `scores`, `daily_results`,
`follows`, `h2h_stats` — all with row-level security so players can only change their own rows.
Rooms use Supabase Realtime broadcast and presence on a channel named after the room code; the room's host
picks the flags and decides who answered first. On claude.ai these features switch off and the artifact's own
database runs the leaderboard instead.
