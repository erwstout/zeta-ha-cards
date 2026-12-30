# Development

## Set up

You need Node 26 LTS (see [`.nvmrc`](../.nvmrc)) and pnpm 12.

```sh
pnpm install
pnpm dev    # builds dist/zeta-ha-cards.js again on every change
```

## Commands

| Command | What it does |
| --- | --- |
| `pnpm build` | Builds `dist/zeta-ha-cards.js`, the one file people install |
| `pnpm lint` | Checks code rules and formatting (Biome) |
| `pnpm format` | Fixes the formatting |
| `pnpm typecheck` | Checks types |
| `pnpm test` | Runs all tests |

CI runs the same checks.

## Try a build in Home Assistant

Copy `dist/zeta-ha-cards.js` to `/config/www` and add it as a resource ([steps](../README.md#by-hand)). After each new build, change the resource's address (`/local/zeta-ha-cards.js?2`), or the browser keeps the old file. The browser's console shows which version is loaded.

Without a computer at hand, use a [release candidate](releasing.md#installing-a-candidate) instead.

## Code

TypeScript 7 and [Lit](https://lit.dev), bundled into one file by Vite.

| File | What |
| --- | --- |
| [`src/index.ts`](../src/index.ts) | The entry: imports every card |
| [`src/home-assistant.ts`](../src/home-assistant.ts) | The parts of Home Assistant's card API that the cards use, and `registerCard` |
| [`src/sensors.ts`](../src/sensors.ts) | ZETA's sensors: their entity ids, and reading them |
| [`src/zeta-card.ts`](../src/zeta-card.ts) | What the cards share: finding sensors, "Can't reach ZETA", the look |
| [`src/now-playing-card.ts`](../src/now-playing-card.ts), [`src/stats-card.ts`](../src/stats-card.ts) | The cards |
| [`src/font.ts`](../src/font.ts) | The title font, inside the built file |

A card is a Lit element that calls `registerCard` with a type starting with `zeta-`. Never rename a type once it is released: people's dashboards name it. The same goes for the options in its config.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org): `type(scope): summary`. They decide the next version: see [Releasing](releasing.md#which-version-comes-next).

PRs are squash-merged under the PR title (or, for a PR with one commit, that commit's message). CI checks the title and every commit. `pnpm install` adds a git hook that checks your commits locally.
