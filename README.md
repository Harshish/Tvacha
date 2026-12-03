# Tvacha

A skincare routine planner. It's intentionally small for now: Today, Routines (stored on the device) and Recipes (served from Postgres).

| Folder       | What                                                                        |
| ------------ | --------------------------------------------------------------------------- |
| `app/`       | Expo app ([README](app/README.md))                                          |
| `knowledge/` | Postgres in Docker (`schema.sql`, `seed.sql`) and `server.ts` (`GET /recipes`) |
| `archive/`   | Harvested source data (CSV) from the earlier knowledge base, kept for reference |

## Run

Needs Node 24+, pnpm 11.26.0 and Docker.

```sh
pnpm install
pnpm start          # Postgres + recipe server + Expo; add --web for the browser
```

Ctrl+C stops the server and Expo. Postgres keeps running until `pnpm --filter tvacha-knowledge db:down`.

## Database

`knowledge/schema.sql` and `knowledge/seed.sql` load into a fresh database. To change the schema or data, edit those files, then wipe the database and load it again:

```sh
pnpm --filter tvacha-knowledge db:reset
pnpm --filter tvacha-knowledge db:psql    # or postgres://tvacha:tvacha@127.0.0.1:5433/tvacha
```

### Neon

The repo is linked to a Neon project (`neon.ts`, `.neon`). `neon deploy` writes `DATABASE_URL` and the Neon Auth URLs to `.env.local` (git-ignored). When `DATABASE_URL` is set, `pnpm start` skips Docker and the recipe server uses Neon. Load the schema and seed into an empty Neon database once:

```sh
pnpm --filter tvacha-knowledge db:neon:load   # refuses if tables already exist
```

## Check

```sh
pnpm -r typecheck
pnpm --filter tvacha-app check   # typecheck, lint, format, tests
```

## Background

[Docs](docs/), [design references](refs/), [Tvacha identity](refs/tvacha-identity.md) and the [glossary](GLOSSARY.md) describe the earlier, larger v1 scope.
