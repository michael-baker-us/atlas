# Implementation roadmap

**Current status · M6 deployed to GitHub Pages.** The static artifact and local rollback have been verified. Formative sessions, physical-phone testing and manual screen-reader checks remain open. [Open Atlas](https://michael-baker-us.github.io/atlas/)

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

### M1 verification

Verified on 16 December 2026 from a local production build. Lint, the TypeScript and Vite build, five data tests, five Chromium browser tests and the desktop baseline passed.

| Check | Result |
| --- | --- |
| Local map and independent selection | France selected directly on the map. Norway selected from the directory and restored by its URL. The browser blocked requests outside the project path. |
| Data integrity | 243 stable catalogue IDs, unique rendered IDs, valid coordinate ranges and structurally valid rings and lines. |
| Recovery | Directory selection works with WebGL disabled. Retrying a missing geometry file restores the map and retains the selected place. |
| Narrow layout | Zoom, reset and directory selection work at 320 CSS px with touch emulation. Keyboard focus recovery and automated axe checks passed. |
| Desktop load | Five cold loads on an Apple M3 MacBook Air with Chromium 160 and Metal graphics. At 10 Mbps and 100 ms configured latency, median selectable-map time was 1.104 seconds. The local gzip server transferred 1,518,549 response-body bytes through readiness. |
| Desktop pan | The repeatable ten-second pan averaged 60 browser animation frames per second with Metal. The earlier software-rendered run averaged 44.3. |

**Open verification.** Run the same load and pan checks on a physical phone. No physical phone was connected during this milestone. Check compression on the deployed host during release verification.

**Implementation choices.** Vite emits a same-origin MapLibre worker, labels use system fonts, and the country outline uses style filters. The directory offers a local name filter so the WebGL fallback remains usable. See [M1 implementation details](ARCHITECTURE.md#m1-implementation-details).

## M2 Finish the exploration experience

**Depends on** M1 and the reviewed city subset.

**Build and deliver** the finished palette, hierarchy of labels and borders, country and city search, place panel, nearby links, map layers, responsive sheet and Back behavior. Include tiny-place targets and camera overrides.

**Accept when** a user can find São Paulo without accents, distinguish two Santiagos, tap Monaco, frame Fiji without crossing the entire world and return from a city to the previous country view. Selected places stay visible above the sheet. The device budgets hold.

**Test** pointer, touch, keyboard, reduced motion and screen reader journeys. Compare fixed views of dense Europe, the Pacific and an archipelago. Test a missing city file and interrupted camera movement. Review visual quality before proceeding.

**Map review.** Demonstrate a cold start, search, country and city selection, Back and recovery without WebGL on both devices. Record performance and unresolved usability issues before moving into M3–M5.

### M2 verification

Verified on 16 December 2026 from a local production build. Lint, the TypeScript and Vite build, eight data and search tests, twelve Chromium browser tests, and the desktop performance run passed. All five geography and catalogue assets regenerated byte-for-byte.

| Check | Result |
| --- | --- |
| Search and geography | São Paulo matched an unaccented query. Chilean and Dominican Santiagos showed distinct subtitles. Monaco opened from its touch target. Fiji framed locally across the antimeridian. |
| Navigation | The country-to-city journey restored the outgoing camera and list position on Back. A second selection interrupted the previous camera move. |
| Visual and accessibility | Reviewed the world view, dense European labels, enlarged Monaco target, Fiji's island groups, and the mobile place sheet. Keyboard selection and automated axe checks passed. WebKit 27.2 also loaded city search and expanded the sheet in an iPhone 15 touch profile. |
| Recovery | A missing or malformed city snapshot preserved country results and allowed a retry. The directory stayed usable with WebGL disabled. |
| Desktop load | Five cold loads on the Apple M3 MacBook Air using Chromium 160 and Metal graphics at 10 Mbps and 100 ms configured latency. Median readiness was 1.109 seconds, with 1,525,250 compressed response-body bytes. The city data loaded after the first map interaction when needed. |
| Desktop pan and warm search | The ten-second pan averaged 60.1 browser animation frames per second. The 95th-percentile warm search response was 4.8 ms across 50 queries. |

**Open verification.** Confirm the map, touch interaction and device budget on a physical phone, and run a manual screen-reader journey. These checks carry forward from the map review.

**Implementation choices.** The city file is a compact local snapshot. The portrait map allows space above and below the world to fit its full width. The three available overlays cover city labels, political borders and the coordinate grid. See [M2 implementation details](ARCHITECTURE.md#m2-implementation-details) and the [city snapshot](DATA_SOURCES.md#m2-city-snapshot).

## M3 Make the map personal and recoverable

**Depends on** stable IDs and selection from M2.

**Build and deliver** status controls, return wishes, dated and undated visits, private notes, Undo, IndexedDB migrations, versioned export and transactional restore. Include clear failure and device-storage messages.

**Accept when** a saved place becomes visited without losing its note, survives refresh and can be saved again for a return. A fresh profile restores equivalent records. An invalid backup leaves the previous journal unchanged.

**Test** every status transition, date precision, reload, failed writes, quota errors, interrupted imports, older schemas and unresolved IDs. Verify no request carries notes or visit data.

### M3 verification

Verified on 16 December 2026 from a local production build. Lint, TypeScript and Vite, 15 unit and data tests, 17 Chromium browser tests and the desktop performance run passed.

| Check | Result |
| --- | --- |
| Journal and map | Saved wishes became visits while retaining the place note. Undo restored the previous records. Return wishes coexisted with visits. Date precision, reload, explicit removal and map layer visibility passed. |
| Backup and recovery | A downloaded JSON file restored equivalent records in a fresh browser profile after confirmation. Invalid and unsupported backups were rejected. Unknown place IDs survived restore and export. A v1 database upgraded with its records intact. |
| Failure and privacy | A quota failure preserved the draft and rolled back the write. An interrupted import preserved the earlier journal. Stale Undo and restore operations rejected newer edits. Browser requests contained none of the test notes or memories. |
| Mobile and accessibility | Reviewed the journal editor and backup dialog in a narrow viewport. Automated axe and keyboard focus checks passed. A WebKit 27.2 iPhone 15 profile saved and reloaded a wish and note with WebGL enabled and disabled. |
| Desktop performance | On the same Apple M3 and Chromium setup as M2, five cold loads had a median readiness of 1.116 seconds and transferred 1.53–1.56 MB under gzip. The sampling window sometimes included the asynchronously loaded journal repository. The pan averaged 60 browser animation frames per second, and warm search p95 was 4.6 ms. |

The repository uses a separate database revision and backup schema version. Confirmed imports replace the local journal atomically, and map styling reads derived travel marks. See [M3 implementation details](ARCHITECTURE.md#m3-implementation-details).

## M4 Give people a reason to wander

**Depends on** M2 and reviewed sources. Editorial work can proceed alongside M3. The integrated demonstration needs M3.

**Build and deliver** three short trails, credited responsive photography, factual profiles, source links and a graceful geography-only layout for other places.

**Accept when** a new user can start a trail, leave midway to inspect a city, return, then save a stop. Every statement and image has a reviewed source. Missing photos cause neither broken layouts nor dead actions.

**Test** each trail link and attribution, missing media, mobile reading width, text zoom, Back behavior and initial network costs. Run the formative exploration sessions and address repeat failures.

### M4 verification

Verified on 16 December 2026 from a local production build. Lint, the TypeScript and Vite build, 18 unit and data tests, 21 Chromium browser tests and the desktop performance run passed.

| Check | Result |
| --- | --- |
| Trails and profiles | Follow the Atlantic, From Kyoto to Osaka Bay, and Three cities in the Andes each visit three existing destinations. All nine facts link to primary sources. Each photograph has visible attribution and a per-file license. |
| Reading and saving | The Atlantic journey advanced to Funchal, detoured to Porto, and returned through Back and Resume. Back restored the camera and panel scroll. The reader paused, resumed and saved Funchal through the journal. |
| Recovery and accessibility | A missing Lisbon photo preserved the fact, source link and next stop. The Kansai trail advanced with WebGL disabled. The Andes reader reflowed at 320 CSS px with 200% text size. Keyboard and automated axe checks passed. A WebKit 27.2 iPhone 15 profile verified photo loading, advancing, pausing and resuming. |
| Asset verification | All 18 WebP variants regenerated byte-for-byte from reviewed inputs. The map and trail picker made no photo requests. |
| Desktop performance | Five cold loads on the Apple M3 MacBook Air with Chromium 160 and Metal graphics used the same 10 Mbps and 100 ms test profile as M3. Median selectable-map time was 1.130 seconds with 1,565,117 compressed response-body bytes. The ten-second pan averaged 60 browser animation frames per second and warm search p95 was 5.3 ms. |

**Open verification.** The five [formative sessions](PRODUCT.md#how-to-test-the-idea) require participants. Automated journey checks do not establish the completion or voluntary exploration targets. Carry forward physical-phone and manual screen-reader checks.

**Implementation choices.** Trails reuse the place panel and existing journal actions. History entries retain camera state and resume points. Featured photographs are locally served and loaded on demand. See [M4 architecture](ARCHITECTURE.md#m4-discovery-implementation) and the [photography review](DATA_SOURCES.md#m4-trails-and-photography).

## M5 Make the personal record useful

**Depends on** M3 and a reviewed checklist. No trail data is required.

**Build and deliver** My Travels, Bucket List, date grouping, filters, personal map overlays, distinct totals and an explanation of the country checklist.

**Accept when** two Lisbon visits, one Porto visit and a direct Portugal visit yield two cities and one country. Removing the direct visit still leaves Portugal counted. A saved city does not imply a country wish. A territory appears separately. Every summary links back to the relevant places.

**Test** these examples as unit fixtures, then verify empty lists, filters, revisits, return wishes, deleting the last visit, unknown dates and totals after restore in a browser.

### M5 verification

Verified on 17 December 2026 from a local production build. Lint, the TypeScript and Vite build, 24 unit and data tests, 26 Chromium browser tests and the desktop performance run passed.

| Check | Result |
| --- | --- |
| Country coverage | A restored journal with two Lisbon visits, a Porto visit, a direct Portugal visit and a Greenland visit yielded one checklist country, two cities and one other place. Removing the direct Portugal visit preserved the country total and its links to Lisbon and Porto. A separate last-visit test returned the total to zero. |
| History and wishes | History filters retain dated and undated visits and show distinct places in each year with individual memories. Bucket List keeps Dream first, shows return wishes and applies place type and priority filters. A Lisbon wish stays attached to Lisbon. |
| Navigation and fallback | Browser Back restored filters, camera and map scope after opening a place. The mobile map scope kept layer controls reachable and reopened the list with its filters. Empty collections, local search and automated axe checks passed at 320 CSS px with WebGL disabled. Desktop and touch-emulated layouts were reviewed at 1440, 390 and 320 CSS px. A WebKit 27.2 iPhone 15 profile also verified restore, coverage, return wishes, scoped map controls and list expansion. |
| Desktop performance | Five cold loads on the Apple M3 MacBook Air used Chromium 160 with Metal at 10 Mbps and 100 ms configured latency. Median selectable-map time was 1.125 seconds and each transferred 1,571,586 compressed response-body bytes. M4 measured 1.130 seconds and 1,565,117 bytes. The ten-second pan averaged 60 browser animation frames per second and warm search p95 was 4.5 ms. |

**Implementation choices.** Country coverage uses all visits and stays visible as history filters change. The collection panels ship with the shell for focus and scroll restoration. The static checklist and map catalogue use the same place IDs. See the [M5 architecture](ARCHITECTURE.md#m5-personal-collections-implementation) and the [checklist review](DATA_SOURCES.md#what-counts-as-a-country).

**Open verification.** The physical-phone, manual screen-reader and formative session checks carry forward to release verification.

## M6 Release the personal edition

**Depends on** M1–M5, an approved hosting destination and release authorization.

**Build and deliver** the reviewed static artifact, credits, privacy and backup guidance, deployment checks and a rollback rehearsal. Resolve any failures from the earlier map review and user sessions.

**Accept when** a fresh browser can explore, save, revisit and restore from the deployed subpath without keys or third-party dependencies. No personal files ship. The accessibility, data rights, recovery and device checks pass.

**Test** Chromium, Firefox and WebKit plus physical iOS Safari and Android Chrome. Check keyboard-only operation, VoiceOver, graphics context loss, slow loading, a stale asset, a direct hash link, a prior backup and a compatible rollback.

### M6 verification

Candidate verified on 17 December 2026 from the local production build on an Apple M3 MacBook Air, based on M5 commit `7a28f9e`. Locked install, lint, TypeScript and Vite, 24 unit and data tests, 30 Chromium browser tests, Firefox and WebKit release smoke tests, and the separate rollback and baseline tests passed. See the [release runbook](RELEASE.md) for artifact, publishing and rollback commands.

| Check | Result |
| --- | --- |
| Cross-browser release journey | Chromium 160, Firefox 162 and WebKit 27.2 opened a direct hash link, saved and revisited Portugal, restored a downloaded backup in a fresh browser profile and opened the credits with only same-site requests. Keyboard focus returned from the journal and moved to the restore preview. Axe passed on the credits. Safari on the iOS 26.5 iPhone 17 simulator also rendered the Portugal deep link and map. |
| Slow loading and recovery | Chromium retained France during delayed map loading and graphics context loss. Retry restored the map. A missing map bundle left the directory available. Reload recovered the current map and kept the selected destination. |
| Backup and rollback | Exported from the M5 build, restored and added a visit on the candidate, then switched assets back to M5 on the same origin. The older build exported the same visits, wishes and notes. The journal database and backup formats are compatible with M5. |
| Static artifact | The 43-file, 6,502,862-byte site passed the manifest, entrypoint and photo checksum checks. The archived files matched the checked build byte for byte. The audit rejected an injected example journal file. Both workflows passed local `actionlint` validation. |
| Desktop performance | Five cold Chromium 160 loads with Metal at 10 Mbps and 100 ms configured latency had a median selectable-map time of 1.132 seconds. Median compressed transfer was 1,571,788 bytes through readiness. The ten-second pan averaged 60 frames per second and warm search p95 was 4.7 ms. M5 measured 1.125 seconds, 1,571,586 bytes, 60 frames per second and 4.5 ms. |

**Implementation choices.** The deploy workflow is manually dispatched with a verified build run ID so release and rollback use tested files without rebuilding. Missing lazy bundles are isolated to the affected part of the app. The map credits now link to a local page with geographic references and bundled software notices. See [release architecture](ARCHITECTURE.md#build-release-and-rollback) and [release credits](DATA_SOURCES.md#release-credits-and-notices).

**Hosted verification.** On 17 December 2026, GitHub Pages deployed the verified artifact from `2cd3f96`. The live document loads the compiled assets under `/atlas/assets/`, and the JavaScript entry and MapLibre worker return gzip over HTTPS. Chromium, Firefox and WebKit passed the live deep-link, map, save, restore and credits checks. Linux verification used a virtual display for Firefox and WebKit to check WebGL rendering. [Verification run](https://github.com/michael-baker-us/atlas/actions/runs/50133977189) · [Deployment run](https://github.com/michael-baker-us/atlas/actions/runs/50134778214)

**Open verification.** Physical iOS Safari and Android Chrome performance, manual VoiceOver and TalkBack checks, and the five formative sessions need devices or participants.

## Evidence and follow-up

When completing a milestone, record its build or commit, test results, device and browser details, relevant timings, unresolved issues and review outcome here. Distinguish measured results from targets.

Leave [future features](PRODUCT.md#beyond-the-first-release) outside these milestones. Revisit them after learning how people explore, save places and return to their journal.
