# Atlas — Personal World Explorer

Atlas is a personal world atlas for exploring places, recording visits and remembering where you want to go. The map is the home screen. You can follow a trail from Lisbon to Madeira and the Azores before entering a single trip.

**Status · M6 deployed to GitHub Pages.** Open **My Travels** to browse your visit history and country coverage. Open **Bucket List** to filter wishes and show them on the map. Search, trails, and the local journal also work without WebGL. [Open Atlas](https://michael-baker-us.github.io/atlas/) · [M6 verification](docs/ROADMAP.md#m6-verification)

## Run Atlas locally

Use Node.js 22.13 or later in the Node 22 release line, or Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open [the development map](http://localhost:5173/atlas/). To preview the production build, run `npm run build` and `npm run preview`, then open [the production preview](http://localhost:4173/atlas/).

Run `npm run lint` and `npm test` for code and snapshot checks. For production browser checks, run `npx playwright install chromium`, `npm run build` and `npm run test:e2e`. Run `npm run test:baseline` to repeat the desktop load, pan and warm search measurements against the built files.

## First release

- **Explore** a 2D world map, search countries and selected cities, and follow three curated trails.
- **My Travels** brings together dated and undated visits, private memories and geographic summaries.
- **Bucket List** keeps future wishes and reasons for visiting, even for places you've already been.

The client uses React, TypeScript, Vite and MapLibre GL JS. It serves the geographic snapshot and map assets from the same static site. The core experience requires no account or paid API key. The first design review follows M2, before journal features expand.

## Where your data lives

Visits, wishes, and notes stay in the current browser profile on this device. Clearing browser data or changing hosts can make them unavailable. Open Journal backups to download a private JSON file, especially before switching devices or domains. A restore previews which records it will replace. Keep backups private because they contain readable notes and memories. See [storage and recovery](docs/ARCHITECTURE.md#storage-privacy-and-recovery).

## Repository guide

These documents are the source of truth for the approved plan. Update the relevant document when a decision changes.

| Document | Use it to find |
| --- | --- |
| [Product](docs/PRODUCT.md) | User journeys, scope, travel statuses and counting rules |
| [Architecture](docs/ARCHITECTURE.md) | Components, data contracts, map rendering, persistence, tests and deployment |
| [Design](docs/DESIGN.md) | Visual tokens, interaction, responsive layout and accessibility |
| [Data sources](docs/DATA_SOURCES.md) | Source files, licensing, geographic conventions and data refreshes |
| [Roadmap](docs/ROADMAP.md) | Milestone dependencies, deliverables, acceptance criteria and test evidence |
| [Release](docs/RELEASE.md) | Artifact verification, publishing, rollback and moving a journal |
| [Agent guidance](AGENTS.md) | Persistent engineering and quality expectations |
