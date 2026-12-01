# Tvacha app

An Expo app with three tabs: Home, Routines and Recipes.

```
src/
  App.tsx           theme, fonts, stack navigation, tab bar, route → screen
  navigation.ts     routes and the navigator context
  theme.ts          colours, spacing, fonts
  ui.tsx            Heading, Copy, Button, Card, ListRow, Field, Row
  brand/            the logo
  home/             HomeScreen
  routines/         list + editor; store.ts keeps routines in AsyncStorage
  recipes/          list + detail; api.ts fetches GET /recipes
test/App.test.tsx   drives the app through the UI
```

To add a screen, add its route to `Route` in `navigation.ts` and a case in `renderScreen` in `App.tsx`.

## Recipe server

Development builds look for the server on the machine running Metro, port 8787. To use another address, set `EXPO_PUBLIC_KNOWLEDGE_URL` in `.env.local` (see `.env.example`) and restart Metro. The web preview always asks the page's own host. Release builds need `EXPO_PUBLIC_KNOWLEDGE_URL` set at build time.

## Commands

```sh
pnpm start            # Expo only; `pnpm start` at the repo root also starts the DB and server
pnpm check            # typecheck, lint, format check, tests
pnpm android | pnpm ios
```
