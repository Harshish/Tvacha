---
name: tvacha-brand
description: Apply Tvacha's botanical care-journal identity when designing or reviewing screens, components, motion, illustrations, product copy, screenshots, and public-facing project materials.
---

# Tvacha brand

## Start with the local references

Read [DESIGN.md](../../../refs/DESIGN.md) for art direction and [tokens.json](../../../refs/tokens.json) for named values. For plain CSS use [variables.css](../../../refs/variables.css); for Tailwind v4 use [theme.css](../../../refs/theme.css). These are reference exports, not dependencies to add to the Expo app. Keep them together when replacing an export.

Local Pa’lais references own color, type roles, illustration and spacing. The [MindMarket reference](https://styles.refero.design/style/9130ad37-bf80-458f-b808-ac0ef6a8d1e9) informs the floating pill navigation, generous display scale and tactile controls, **not** a second palette. Adapt these influences; don't copy either company's name, art or marketing language.

For the Tvacha name, logo geometry, and type choices, use the [identity sheet](../../../refs/tvacha-identity.md). These project-specific decisions supersede the reference sites’ mastheads and display fonts. Use the master artwork; never substitute a flower glyph for the mark.

## Apply the identity

- Start on cream paper with indigo headlines and actions. Use white for cards, orange for small outlines, and honey, sage or sky for organic illustration accents. Never communicate state with accent color alone.
- Compose screens like a journal: one prominent title, short tracked section labels, readable sentence-case body text. Use the bundled Tiro Devanagari Sanskrit Regular for editorial display and headings, including actual Devanagari text. Use system sans for instructions and controls. Keep the logo still; give the lettering room instead of adding ornaments or synthetic italics. Do not depend on remote fonts.
- Use the [botanical plate](../../../planner/assets/botanical-study.svg) for dark editorial surfaces: a low-contrast mandala behind pen studies of Ayurvedic ingredients. Use midnight indigo, not brown. Keep tasks and notices on light paper, and line work clear of controls. The adjacent PNG is the Expo rendition. See the identity sheet for the two visual references.
- Lead with the actual task. Give primary actions a verb, visible text and a generous press target. Reuse [the UI primitives](../../../planner/ui.tsx), [native color tokens](../../../planner/brand.ts) and [motion helpers](../../../planner/motion.tsx) rather than styling each screen independently. For a new token, check the local exports first.
- Use a brief entrance to orient the reader and a small press response to confirm touch. Never make an action wait for motion. Keep the complete static state available under reduced motion; no decorative loops.
- Use [the project glossary](../../../GLOSSARY.md) for product copy. Describe what the planner records, not what a preparation promises. Keep personal and reviewed recipes distinct. Don't replace safety, storage or reminder notices with reassuring brand slogans. Technical docs should use the same vocabulary without adding decorative UI.

## Review before shipping

Check an empty and populated screen, narrow and wide layouts, keyboard focus, accessible names, selected/disabled states and reduced motion. Confirm long labels wrap and decorative art isn't a control. From `planner/`, run `npm run typecheck` and `npm test -- --runInBand`; preview UI changes with `npm run web`. Report which platforms you actually checked.
