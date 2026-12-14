# Name every country

A browser geography quiz covering 197 countries (UN members plus Vatican City, Palestine, Kosovo and Taiwan).

A home menu with a spinning globe lets you pick the mode, region, timer and language; the game itself uses a dark, space-style map.

## Modes
- **Type countries** – name them all; each one turns green on the map.
- **Click on map** – you're given a name, click the country (3 tries).
- **Capitals** – the country is highlighted, type its capital.
- **Flags** – a flag is shown, type the country.

Any mode can be played on the whole world or one continent; the map zooms to it.

## Features
- Zoomable map, tiny states as dots, optional name labels and a night map style.
- Hover a named country for its flag, name and capital (optional hints for unnamed ones in Type mode).
- Countdown timer (5–30 min) or stopwatch; pause, skip, give up, reset.
- Live score, countries per minute and streak; best scores saved per mode/region/timer in the browser.
- End-of-game summary with per-continent bars and the list of missed countries.
- English or French interface; country names are accepted in 20+ languages.
- Map/list toggles and a phone-friendly layout.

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

Regenerate with `npm i world-atlas@2 world-countries svg-country-flags flag-icons` then `node tools/build.js` (writes to `data/`).

## Project layout
```
index.html          markup for the home menu and the game screen
css/style.css       all styles (dark space theme)
js/main.js          boot: loads data, switches between home and game
js/state.js         shared state, helpers, saved settings and best scores
js/i18n.js          English / French interface text
js/home.js          home menu (mode cards, region/timer/language chips)
js/globe.js         spinning home-screen globe and starfield
js/map.js           game map: drawing, colours, labels, zoom, tooltip
js/game.js          rules for every mode, timer, stats, list, summary
data/               countries.json, world.json (map), globe.json, flags.json
tools/build.js      regenerates the data files
```
