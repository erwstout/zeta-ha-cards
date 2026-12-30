<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/wordmark.svg">
    <img src="docs/images/wordmark-on-dark.svg" alt="ZETA" width="240">
  </picture>
  <br>
  Cards for Home Assistant
</h1>

**Dashboard cards for [ZETA](https://github.com/erwstout/zeta), the self-hosted video game backlog tracker.**

[![CI](https://github.com/erwstout/zeta-ha-cards/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/erwstout/zeta-ha-cards/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

<img src="docs/images/cards.webp" alt="The Now playing and Backlog stats cards on a dark and a light dashboard, in their large and small sizes" width="800">

<sub>Cover: [0 A.D.](https://play0ad.com) by Wildfire Games, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).</sub>

## What you need

- Home Assistant with [HACS](https://hacs.xyz).
- ZETA 0.28.0 or later with its [Home Assistant sensors](https://github.com/erwstout/zeta/blob/main/deploy/home-assistant/DOCS.md#sensors) turned on. The cards read those sensors and nothing else, and load nothing from the internet. From ZETA 0.31, covers are sharper.

## Install

These steps work from the first release on.

### HACS (recommended)

1. [Add this repository to HACS](https://my.home-assistant.io/redirect/hacs_repository/?owner=erwstout&repository=zeta-ha-cards&category=plugin). Or do it by hand: HACS → ⋮ → Custom repositories, add `https://github.com/erwstout/zeta-ha-cards` and pick the type **Dashboard**.
2. Press **Download**, then reload your browser.

HACS shows new versions as updates.

### By hand

1. Download `zeta-ha-cards.js` from the [latest release](https://github.com/erwstout/zeta-ha-cards/releases/latest) into `/config/www`. If you had to create the `www` folder, restart Home Assistant.
2. In Settings → Dashboards → ⋮ → Resources, add `/local/zeta-ha-cards.js` as a **JavaScript module**.

To update, replace the file and change the resource to `/local/zeta-ha-cards.js?2` (then `?3`, and so on), or the browser keeps the old one.

## The cards

Add them from **Add card** on a dashboard. They find ZETA's sensors on their own, follow Home Assistant's light or dark mode, and open a sensor's history when you tap them.

### Now playing

The game you're playing, with its cover, hours played and how far you are toward its time to beat. With nothing playing, it shows what's up next.

In a sections dashboard you can resize it: when it's low, the cover moves beside the text. For a small one from the start, turn on **Compact**.

```yaml
type: custom:zeta-now-playing-card
compact: true # optional
```

### Backlog stats

Games in your backlog, games finished this year and hours played this week. Pick only some of them if you like: the first is shown large, and a single one takes half the width.

```yaml
type: custom:zeta-stats-card
stats: # optional: backlog, finished, week
  - backlog
```

### Renamed sensors

If you renamed one of ZETA's sensors, pick it under **Renamed sensors** in the card's settings, or in YAML:

```yaml
type: custom:zeta-now-playing-card
entities:
  playing: sensor.my_game # also: cover, up_next, backlog, finished, week
```

## Working on the cards

| | |
| --- | --- |
| [Development](docs/development.md) | Setup, commands, trying a build in Home Assistant |
| [Releasing](docs/releasing.md) | Versions, candidates, approvals, one-time GitHub settings |

## Help and license

Questions and bugs go in [Issues](https://github.com/erwstout/zeta-ha-cards/issues). The code is under the [MIT license](LICENSE). The built file also holds [Lit](https://lit.dev) (BSD) and the font [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) (OFL), with their licenses.
