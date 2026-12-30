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

> [!NOTE]
> There are no cards yet, and no release to install. This repository is ready for the first one.

## What you need

- Home Assistant with [HACS](https://hacs.xyz).
- ZETA 0.28.0 or later with its [Home Assistant sensors](https://github.com/erwstout/zeta/blob/main/deploy/home-assistant/DOCS.md#sensors) turned on. The cards read those sensors and nothing else.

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

## Working on the cards

| | |
| --- | --- |
| [Development](docs/development.md) | Setup, commands, trying a build in Home Assistant |
| [Releasing](docs/releasing.md) | Versions, candidates, approvals, one-time GitHub settings |

## Help and license

Questions and bugs go in [Issues](https://github.com/erwstout/zeta-ha-cards/issues). The code is under the [MIT license](LICENSE).
