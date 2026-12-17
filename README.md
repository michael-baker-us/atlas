# Atlas — Personal World Explorer

Atlas is a personal world atlas for exploring places, recording visits and remembering where you want to go. The map is the home screen. You can follow a trail from Lisbon to Madeira and the Azores before entering a single trip.

**Status · Plan approved 16 December 2026.** This repository currently contains planning documents only. There is no application to install, run or deploy yet. [M1](docs/ROADMAP.md#m1-prove-the-map-can-ship) is the first implementation milestone.

## First release

- **Explore** a 2D world map, search countries and selected cities, and follow three curated trails.
- **My Travels** brings together dated and undated visits, private memories and geographic summaries.
- **Bucket List** keeps future wishes and reasons for visiting, even for places you've already been.

The planned client uses React, TypeScript, Vite and MapLibre GL JS. It will serve reviewed geographic snapshots and map assets from the same static site. The core experience requires no account or paid API key. The first design review follows M2, before journal features expand.

## Where your data will live

Visits and notes will stay in the current browser profile on this device. Clearing browser data or changing hosts can make them unavailable. Export a private JSON backup regularly and before changing devices or domains. Local storage does not guarantee offline startup or isolate data from other scripts on the same origin. See [storage and recovery](docs/ARCHITECTURE.md#storage-privacy-and-recovery).

## Repository guide

These documents are the source of truth for the approved plan. Update the relevant document when a decision changes.

| Document | Use it to find |
| --- | --- |
| [Product](docs/PRODUCT.md) | User journeys, scope, travel statuses and counting rules |
| [Architecture](docs/ARCHITECTURE.md) | Components, data contracts, map rendering, persistence, tests and deployment |
| [Design](docs/DESIGN.md) | Visual tokens, interaction, responsive layout and accessibility |
| [Data sources](docs/DATA_SOURCES.md) | Source files, licensing, geographic conventions and data refreshes |
| [Roadmap](docs/ROADMAP.md) | Milestone dependencies, deliverables, acceptance criteria and test evidence |
| [Agent guidance](AGENTS.md) | Persistent engineering and quality expectations |
