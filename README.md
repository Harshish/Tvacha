# Tvacha

Tvacha v1 is an offline skincare routine planner for English-speaking adults in the Netherlands. Create and follow routines, keep personal recipes and notes, set reminders, and manage a shopping list. The planner does not analyze skin or require an account or photo. Planning works offline; Tvacha recipes load from the knowledge base over the network.

## Run locally

This pnpm workspace contains `app` and `knowledge` and uses a single lockfile. With Node 24 or newer, pnpm 11.26.0, and Docker running, set up from the repo root:

```sh
pnpm install --frozen-lockfile
pnpm --filter tvacha-knowledge db:up
pnpm --filter tvacha-knowledge build # first time only; skip if your database already exists
```

Run `pnpm start` to start Postgres, the knowledge server, and Expo together, or `pnpm start --web` for the browser preview. Ctrl+C stops the server and Expo; Postgres stays up until `pnpm --filter tvacha-knowledge db:down`. No Dapr is needed: Expo uses the knowledge server over HTTP.

Run `pnpm -r typecheck` and `pnpm -r test` from the root to check both packages. The knowledge tests need Postgres running. In `app/`, `pnpm check` also runs ESLint and Prettier.

## App

The Expo app lives in [`app/`](app/README.md). Follow its README for setup, code structure, development, tests, and release checks.

## Knowledge base

The recipe knowledge base lives in [`knowledge/`](knowledge/README.md): ingredients, recipes and starter routines in a local Postgres (Docker), kept in git as a readable dump, and served to the app over HTTP.

## Product scope

- [V1 plan](docs/v1-plan.md) and [planner specification](docs/v1-planner-spec.md)
- [Routine-first ADR](docs/adr/0001-routine-first-v1.md), [recommendation ADR](docs/adr/0003-recommendations-select-published-entries.md), [no expert sign-off ADR](docs/adr/0004-no-expert-sign-off-for-beta.md)
- [Design references](refs/) and [Tvacha identity](refs/tvacha-identity.md)
- [Glossary](GLOSSARY.md)
