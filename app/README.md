# Tvacha app

An Expo app with three tabs: Today, Routines and Recipes.

```
src/
  App.tsx           splash, theme, motion, stack navigation, route → screen
  navigation/       routes.ts (tabs, routes, navigator context); masthead, tab bar, appearance menu
  theme/            colours, spacing, fonts, light/dark (remembered on the device)
  motion/           easing and animation hooks (Reveal, press motion)
  ui/               the design system: Button, Card, Field, ChapterTitle, Notice, Page, decor…
  brand/            logo, live logo, splash
  home/             Today: hero with today's energy, routines to tick off, notebook band
  play/             the game: progress.ts (energy, day count), done log, energy card, celebration
  routines/         list + editor; store.ts keeps routines in AsyncStorage
  recipes/          library (goal tiles, mix of the day, cards, swatches) + detail; api.ts fetches GET /recipes
test/               App.test.tsx drives the app through the UI; progress.test.ts covers the game rules
```

To add a screen, add its route to `Route` in `navigation/routes.ts` and a case in `renderScreen` in `App.tsx`.

## Energy

Ticking off a routine on Today earns 5 energy per step and fills the day's energy bar. Ticking off the last routine of the day opens a celebration. The day count ("3rd day of your ritual") counts every day with a routine done, plus today. Which routines were done on which day is kept on the device (`tvacha.done.v1`).

## Recipe server

Development builds look for the server on the machine running Metro, port 8787. To use another address, set `EXPO_PUBLIC_KNOWLEDGE_URL` in `.env.local` (see `.env.example`) and restart Metro. The web preview always asks the page's own host. Release builds need `EXPO_PUBLIC_KNOWLEDGE_URL` set at build time.

## Commands

```sh
pnpm start            # Expo only; `pnpm start` at the repo root also starts the DB and server
pnpm check            # typecheck, lint, format check, tests
pnpm android | pnpm ios
```
