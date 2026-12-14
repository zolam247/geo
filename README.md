# Name every country

A browser geography quiz covering 197 countries (UN members plus Vatican City, Palestine, Kosovo and Taiwan).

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
- Flags: [flag-icons](https://github.com/lipis/flag-icons)

Regenerate with `npm i world-atlas@2 world-countries flag-icons` then `node tools/build.js .`
