# Name every country

A browser geography quiz: type the name of every country (197 — UN members plus Vatican City, Palestine, Kosovo and Taiwan).

- Named countries turn green on a zoomable world map; tiny states show as dots.
- Hover a named country to see its flag, name and capital (optional hints mode shows flag + capital for unnamed ones).
- Countdown timer (5–30 min) or stopwatch; pause, give up, reset.
- Toggle the map off and play from the continent-by-continent list of hidden names.

## Run

The page fetches `world.json` and `flags.json`, so serve the folder rather than opening the file directly:

```
python3 -m http.server
```

then open http://localhost:8000.

## Data

- Map: [world-atlas](https://github.com/topojson/world-atlas) 50m (Natural Earth)
- Countries, capitals, regions: [world-countries](https://github.com/mledoze/countries)
- Flags: [flag-icons](https://github.com/lipis/flag-icons)

`tools/build.js` regenerates the data (`npm i world-atlas@2 world-countries flag-icons`, then run it from a folder with an `out/` sibling). The country list is inlined in `index.html`.
