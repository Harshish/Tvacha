# Tvacha

Tvacha v1 is an offline skincare routine planner for English-speaking adults in the Netherlands. Create and follow routines, keep personal recipes and notes, set reminders, and manage a shopping list. The planner does not analyze skin or require an account or photo. Planning works offline; Tvacha recipes load from the knowledge base over the network.

## App

The Expo app lives in [`planner/`](planner/README.md). Follow its README for setup, development, tests, and release checks.

## Knowledge base

The recipe knowledge base lives in [`knowledge/`](knowledge/README.md): ingredients, recipes and starter routines in a local Postgres (Docker), kept in git as a readable dump, and served to the app over HTTP.

## Product scope

- [V1 plan](docs/v1-plan.md) and [planner specification](docs/v1-planner-spec.md)
- [Routine-first ADR](docs/adr/0001-routine-first-v1.md), [recommendation ADR](docs/adr/0003-recommendations-select-published-entries.md), [no expert sign-off ADR](docs/adr/0004-no-expert-sign-off-for-beta.md)
- [Design references](refs/) and [Tvacha identity](refs/tvacha-identity.md)
- [Glossary](GLOSSARY.md)
