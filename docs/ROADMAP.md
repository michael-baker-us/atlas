# Implementation roadmap

**Current status · Planning approved.** No implementation milestone has started. M1 is the next engineering task.

Each milestone ends in a working demonstration with its own acceptance test. **Stop after M2 for a map review.** Defer journal and editorial expansion until exploring the empty world feels satisfying on a phone and a laptop.

| Milestone | Objective | Depends on |
| --- | --- | --- |
| [M1](#m1-prove-the-map-can-ship) | Prove the self-hosted world map works within budget | Local test environment |
| [M2](#m2-finish-the-exploration-experience) | Make the map worth exploring before any personal data exists | M1 and city data |
| [M3](#m3-make-the-map-personal-and-recoverable) | Store and recover visits and wishes | M2 |
| [M4](#m4-give-people-a-reason-to-wander) | Connect places through curated trails | M2 and reviewed sources, with M3 for saves |
| [M5](#m5-make-the-personal-record-useful) | Make history, lists and summaries consistent | M3 and checklist |
| [M6](#m6-release-the-personal-edition) | Verify and deploy the personal edition | M1–M5 and release authorization |

Use the [performance targets](ARCHITECTURE.md#performance-targets-to-validate), [design system](DESIGN.md), [product rules](PRODUCT.md) and [data policy](DATA_SOURCES.md) as shared acceptance criteria.

## M1 Prove the map can ship

**Depends on** approval of the plan and a local test environment. No published site is required.

**Build and deliver** a minimal production build with local style, world boundaries, labels, pan, zoom, country selection, reset and an accessible directory. Create the source manifest and ID mapping. Capture transfer, frame rate and load timings.

**Accept when** a user can select France and Norway independently on a cold load under the project path with third-party requests blocked. With WebGL disabled, the user can still browse and select places in the directory. Record the first performance baseline and resolve budget misses before adding detail.

**Test** geometry validity, duplicate IDs, missing assets, WebGL failure and the production build on desktop and a physical phone.

## M2 Finish the exploration experience

**Depends on** M1 and the reviewed city subset.

**Build and deliver** the finished palette, hierarchy of labels and borders, country and city search, place panel, nearby links, map layers, responsive sheet and Back behavior. Include tiny-place targets and camera overrides.

**Accept when** a user can find São Paulo without accents, distinguish two Santiagos, tap Monaco, frame Fiji without crossing the entire world and return from a city to the previous country view. Selected places stay visible above the sheet. The device budgets hold.

**Test** pointer, touch, keyboard, reduced motion and screen reader journeys. Compare fixed views of dense Europe, the Pacific and an archipelago. Test a missing city file and interrupted camera movement. Review visual quality before proceeding.

**Map review.** Demonstrate a cold start, search, country and city selection, Back and recovery without WebGL on both devices. Record performance and unresolved usability issues before moving into M3–M5.

## M3 Make the map personal and recoverable

**Depends on** stable IDs and selection from M2.

**Build and deliver** status controls, return wishes, dated and undated visits, private notes, Undo, IndexedDB migrations, versioned export and transactional restore. Include clear failure and device-storage messages.

**Accept when** a saved place becomes visited without losing its note, survives refresh and can be saved again for a return. A fresh profile restores equivalent records. An invalid backup leaves the previous journal unchanged.

**Test** every status transition, date precision, reload, failed writes, quota errors, interrupted imports, older schemas and unresolved IDs. Verify no request carries notes or visit data.

## M4 Give people a reason to wander

**Depends on** M2 and reviewed sources. Editorial work can proceed alongside M3. The integrated demonstration needs M3.

**Build and deliver** three short trails, credited responsive photography, factual profiles, source links and a graceful geography-only layout for other places.

**Accept when** a new user can start a trail, leave midway to inspect a city, return, then save a stop. Every statement and image has a reviewed source. Missing photos cause neither broken layouts nor dead actions.

**Test** each trail link and attribution, missing media, mobile reading width, text zoom, Back behavior and initial network costs. Run the formative exploration sessions and address repeat failures.

## M5 Make the personal record useful

**Depends on** M3 and a reviewed checklist. No trail data is required.

**Build and deliver** My Travels, Bucket List, date grouping, filters, personal map overlays, distinct totals and an explanation of the country checklist.

**Accept when** two Lisbon visits, one Porto visit and a direct Portugal visit yield two cities and one country. Removing the direct visit still leaves Portugal counted. A saved city does not imply a country wish. A territory appears separately. Every summary links back to the relevant places.

**Test** these examples as unit fixtures, then verify empty lists, filters, revisits, return wishes, deleting the last visit, unknown dates and totals after restore in a browser.

## M6 Release the personal edition

**Depends on** M1–M5, an approved hosting destination and release authorization.

**Build and deliver** the reviewed static artifact, credits, privacy and backup guidance, deployment checks and a rollback rehearsal. Resolve any failures from the earlier map review and user sessions.

**Accept when** a fresh browser can explore, save, revisit and restore from the deployed subpath without keys or third-party dependencies. No personal files ship. The accessibility, data rights, recovery and device checks pass.

**Test** Chromium, Firefox and WebKit plus physical iOS Safari and Android Chrome. Check keyboard-only operation, VoiceOver, graphics context loss, slow loading, a stale asset, a direct hash link, a prior backup and a compatible rollback.

## Evidence and follow-up

When completing a milestone, record its build or commit, test results, device and browser details, relevant timings, unresolved issues and review outcome here. Distinguish measured results from targets.

Leave [future features](PRODUCT.md#beyond-the-first-release) outside these milestones. Revisit them after learning how people explore, save places and return to their journal.
