# Terle

Terle is a browser geography game site covering 197 countries (UN members plus Vatican City, Palestine, Kosovo and Taiwan).

A home menu with a spinning globe lets you pick the mode, region, timer and language; the game itself uses a dark, space-style map.

## Games (16)
**Unlimited** (any region, any time limit): type every country · click on the map · capitals · reverse capitals · flags · speed run · explore the map.

**Daily** (once a day, the same puzzle for everyone; Premium can replay them, play past days or a random puzzle):
- **Outline quiz** – 10 country shapes.
- **Pin it** – click where each country is; closer scores more (10 rounds).
- **Borders** – name every land neighbour of today's country.
- **Higher or lower** – more people or more land? Get 10 in a row.
- **Draw the border** – draw a country from memory (5 rounds).
- **Language quiz** – the more niche your answer, the better (10 rounds).
- **Population guess** – slide to each country's population (10 rounds).
- **Country chain** – link 10 countries, each starting with the last letter of the one before.
- **Road trip** – connect two countries through their neighbours.

**Head-to-head rooms** – flags, capitals, reverse capitals, outlines, Pin it or Higher or lower; any player picks the game, region, number of questions and time; rematch as often as you like.

## Features
- English / French interface, answers accepted in 20+ languages.
- Accounts with profiles, XP and levels, 25 achievements, friends, sync between devices and world leaderboards (top 50).
- Terle Premium: 7-day free trial then $50 USD/year, or $5 USD/month, or $50 USD/year — unlimited daily games, the daily archive (last 30 days) and detailed stats (accuracy map, weakest countries, per-game averages, weekly progress).
- Terms, privacy and refund pages (`terms.html`, `privacy.html`, `refunds.html`).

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
js/leaderboard.js   leaderboards (Supabase on the site, the artifact database on claude.ai)
js/online.js        accounts, sync, friends, Premium status (Supabase)
js/account.js       account panel, Premium plans, billing portal
js/profile.js       profile page; js/stats.js detailed stats (Premium)
js/rooms.js         head-to-head rooms
js/i18n.js          French translation layer
js/fx.js            confetti and toasts
data/               countries.json, world.json (map), globe.json, flags/<code>.svg (one file per flag)
tools/build.js      regenerates the data files
```

## Online features (public site)
Accounts, leaderboards, friends, sync and rooms use Supabase (project `name-every-country`, settings in `js/config.js`).
Tables: `profiles`, `scores`, `daily_results`, `daily_plays`, `follows`, `h2h_stats`, `user_data` — all with row-level
security so players can only change their own rows; billing columns on `profiles` can only be set by the server.
Rooms use Supabase Realtime broadcast and presence; the room's host keeps the settings and decides who scored.

Payments: three Stripe Payment Links (in `js/config.js`) redirect back to `/?premium=welcome`. The `stripe-webhook`
edge function sets `premium_until`, `premium_plan` and `trial_used`; the `stripe-portal` edge function opens Stripe's
billing portal (cancel, switch plan, change card). When a player cancels, `stripe-webhook` refunds automatically
(first payment within 14 days in full; then unused whole months of a yearly plan or unused days of a monthly plan).
`renewal-notices` runs daily from pg_cron and emails yearly subscribers 60–90 days before renewal once the secrets
`RESEND_API_KEY` and `EMAIL_FROM` are set. The functions need the Supabase secrets `STRIPE_API_KEY` and
`STRIPE_WEBHOOK_SIGNING_SECRET`. On claude.ai these features switch off and the artifact's own database runs the leaderboard.
