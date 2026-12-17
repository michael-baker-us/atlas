# Technical architecture

Atlas runs as a static client. Reviewed public files supply the map and place catalogue. A local database holds personal records. Both the map and the accessible directory use the same place IDs and selection behavior.

## Stack and component ownership

Use React, strict TypeScript, Vite and a package lockfile. The application needs no server rendering. Use CSS custom properties for tokens, CSS Modules for layout and map controls, MapLibre style expressions for geographic layers, and individually imported Lucide icons. Skip Tailwind initially. Revisit utilities if repeated layout code becomes costly.

- **AppShell** owns the three views, navigation history and active place. A small reducer handles panel state, filters and selection. Use hash routes such as `#/place/pt-lisbon` based on stable public slugs with redirects. Store camera snapshots in history state. Keep personal content out of URLs.
- **MapView** creates one map, resizes it when the available area changes and removes listeners on cleanup. A narrow adapter receives selection, layer and status changes and emits place IDs. Keep pointer movement, hover and animation frames outside React state.
- **PlaceSearch, PlaceDirectory and PlacePanel** share the same catalogue and selection action. **TrailReader, VisitEditor, TravelList, BucketList, TravelSummary and BackupDialog** use domain functions and a local repository. Share the panel body between desktop and mobile. Use native controls and accessible primitives for dialogs and the search combobox.
- **Data flow** runs from a validated user action through a database transaction to subscribed views and derived map colors. Use component state for drafts. Avoid a second global copy of stored records, global state libraries and a remote query cache at launch.

## Planned repository layout

- `src/app/` holds the shell, routes and state. `src/features/` groups explore, place details, trails, travels, bucket list and backup by user task.
- `src/map/` owns the renderer, style, layers and camera rules. `src/domain/` owns types, counting and status behavior. `src/data/` owns catalogue access, IndexedDB and migrations. `src/ui/` holds shared controls and tokens.
- `data/` holds source manifests, ID mappings and reviewed editorial content. `scripts/` holds reproducible data preparation. `public/atlas/` contains deployable versioned assets. Keep raw archives and personal exports out of the published build.
- Colocate unit tests with modules. Put shared data fixtures in `tests/fixtures/`, browser journeys in `tests/e2e/` and the Pages workflow in `.github/workflows/`. Keep a single package until a second application exists.

## Renderer decision

**Choose [MapLibre GL JS](https://maplibre.org/projects/gl-js/) directly inside a React component.** It provides styled vector layers, collision-aware labels, [feature state](https://maplibre.org/maplibre-style-spec/expressions/) for personal colors and a [globe projection](https://maplibre.org/maplibre-gl-js/docs/examples/display-a-globe-with-a-vector-map/) for a later experiment. Budget for the graphics dependency, worker loading and [WebGL2 requirement in v6](https://maplibre.org/maplibre-gl-js/docs/guides/v5-to-v6-migration-guide/). Pin a tested stable version at implementation and preserve [distribution notices](https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt).

[Leaflet](https://leafletjs.com/reference.html) is a credible fallback for a simpler 2D map with SVG or Canvas if device testing rules out WebGL. It would shift more label placement and globe work into Atlas. [CesiumJS](https://cesium.com/platform/cesiumjs/) is a stronger fit if terrain and streamed 3D become central. A second rendering engine now would double interaction and visual testing. Keep 2D until an optional globe passes the same selection, labels, motion and device tests.

### M1 implementation details

- Vite builds the MapLibre worker as a local asset. The map component passes its resolved URL to MapLibre so the worker loads below the repository subpath.
- Map labels use system fonts through MapLibre. There is no remote glyph service. The MapLibre distribution notice ships with the build.
- M1 selection uses style filters against each feature's Atlas ID. This highlights all parts of a country with one filter change. Personal colors can use feature state when the personal overlay is introduced.
- The directory filters the local country and territory catalogue by name or alias. Geographic search across countries and cities, camera history, and the full detail panel belong to M2.
- The browser suite serves the built files under the project subpath with gzip enabled. The Vite preview command is for functional checks and serves the assets uncompressed in this environment.

### M2 implementation details

- The country directory and combobox share a validated country catalogue. The compact city snapshot loads on search focus, selection, or a sufficiently close map zoom. A failed city load leaves the world map and country results available. Atlas expands the city snapshot once for both search and the local MapLibre point source.
- The search index folds case and accents and ranks exact names and aliases before prefix and qualified matches. Place details show country or subdivision context, coordinates and nearby destinations. Distances are calculated between the display points using great-circle distance.
- The shell stores the previous map camera, panel scroll position and sheet size on the outgoing browser history entry. The map adapter owns camera movement. It picks the nearest wrapped view for Fiji and frames places within the space left by the panel. The portrait camera permits ocean above and below the world so a narrow viewport can show the full world width.
- One panel serves desktop and mobile. The mobile version uses three sizes with touch dragging and button controls. Layer controls cover city labels, political borders and the coordinate grid. The personal overlay remains part of the journal milestones.

## How the map works

1. **Prepare assets before deployment.** Use a small TypeScript data task to validate longitude and latitude, filter attributes, join canonical IDs, compute label anchors, nearby links and camera bounds, then emit compact GeoJSON and a plain search index. Use shared-edge simplification only if measurements require it. Check geometry after every transformation.
2. **Draw from local files.** Start with a dark ocean, neutral land, lakes, borders, disputed lines, personal fills below linework, selected outline, city points and labels. Ship the style, worker, icons and licensed fonts with the site. Test [local font rendering or self-hosted glyph ranges](https://maplibre.org/maplibre-style-spec/glyphs/) against accented and non-Latin names. No demo tile URLs.
3. **Make places easy to hit.** Give every rendered feature a stable unique numeric ID mapped to its Atlas place. Update only changed feature states and reapply after style reload. Use a separate symbol source for saved markers. Prioritize visible point symbols over underlying polygons. Provide enlarged targets for tiny places and a short chooser for overlaps. Keep a highlighted selection distinct from travel status.
4. **Protect orientation.** At world scale, use north-up Mercator with rotation and pitch off. Explain high-latitude distortion and polar limits. Select in place if visible. Otherwise fit the primary extent with panel padding and capped zoom. Use wrapped bounds for Fiji and reviewed primary extents for France and overseas areas. Offer “Show all parts.” Keep off-screen and polar destinations accessible from the directory.
5. **Search locally.** Normalize case and accents while retaining original display names. Rank exact names, aliases and prefixes before qualified matches. Include the parent in each row. Load city data on search intent, destination selection or map zoom. A failed city load can retry without losing selection. Revisit fuzzy matching and a search worker if the catalogue or latency warrants it.
6. **Scale on evidence.** Follow [MapLibre’s GeoJSON guidance](https://maplibre.org/maplibre-gl-js/docs/guides/large-data/) first. If detailed boundaries exceed budgets, load selected regions separately or test static vector tiles. Consider PMTiles only after verifying [HTTP byte ranges](https://docs.protomaps.com/pmtiles/cloud-storage) return 206 and the correct content on the production host. Keep a simple file-based fallback.

See [data sources](DATA_SOURCES.md) for input files and attribution, and [map interactions](DESIGN.md#map-interactions) for visual feedback and camera behavior.

## Data model

| Record | Essential fields and rules |
| --- | --- |
| Place | Immutable ID, kind, names, aliases, parent, coordinates, region, checklist key and external references. Geometry lives separately. |
| Story and trail | Ordered place IDs, short original text, fact references and optional credited media. Many trails can reuse a place. |
| Visit | UUID, place ID, optional local date with day or year precision, memory, created and updated timestamps. Multiple visits allowed. |
| Place preference | One per place, with optional wish level, saved date and private note. No wish is a valid value. |
| Backup | Schema version, catalogue version, export time and personal records. Exclude public geometry and derived totals. |

Keep calendar dates independent of time zones and use UTC for edit timestamps. Derive counts from visits and reviewed parent relationships. A retired ID gets an explicit redirect or stays unresolved with the original note intact. Never remap by spelling alone. Later, add Trip and ordered Visit links, Collection membership and separate Media records. A trip groups visits without duplicating them.

Use Atlas place IDs as the join between public records and private data. A place may have several rendered features. Keep source IDs, feature IDs and route slugs out of foreign keys for personal records. Use the [product rules](PRODUCT.md#counting-visits) to derive country and city totals.

## Storage, privacy and recovery

Use [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) through [Dexie](https://dexie.org/docs/Tutorial/Design) for versioned upgrades and atomic edits. Validate imports and catalogue data with runtime schemas. Keep notes as plain text. Show “Saved on this device” only after commit. If storage is unavailable, keep exploring usable, warn clearly and let people copy unsaved work.

Browser data can be cleared or [evicted](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). Request persistent storage where supported after meaningful use and show the last export date. Provide readable versioned JSON from the first saved record. Backups contain private text. Warn users before download. For restore, validate size, schema, keys and references, preview changes, offer a backup of current data, then replace in one transaction after confirmation. Reject unsupported versions and roll back on failure. Defer merging.

Pages projects under the same host can [share an origin](https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy). A database name prevents accidental collisions but offers no isolation from scripts on that origin. Use a dedicated trusted host or hosting account before recording sensitive material. No third-party scripts, analytics, public journal files or automatic uploads. Hosting still exposes ordinary asset requests to the host. A domain move requires an export and restore.

### M3 implementation details

- The shell opens the Dexie repository after the map has loaded or the journal is opened. Dexie live queries publish transactional snapshots. Each visit has its own ID and an optional day or year, and each preference belongs to one Atlas place. The public geographic assets stay independent of the private journal.
- Database schema v2 adds journal metadata to the v1 visit and preference tables. Each mutation changes the journal revision in the same transaction as the records. Undo carries the previous records for the affected place. Undo and a confirmed restore both check the revision so a newer edit from another tab survives.
- The version 1 JSON backup has its own schema version and includes the catalogue version and export time. Runtime validation checks file size, structure, dates and duplicate keys. Restore retains unknown place IDs, previews the effect of replacement and applies it with one IndexedDB transaction. The export date records when Atlas prepared a download.
- Country fill uses MapLibre feature state. A separate point source contains only public coordinates, place IDs and travel symbols. A city mark does not color its parent country. The map hides personal fills and symbols together through the layer toggle.
- IndexedDB may fail or be blocked, so map exploration stays independent of journal writes. A failed write keeps the current draft visible. Distribution notices for Dexie and Zod ship with the static assets.

## M4 discovery implementation

- The trail index stores three ordered sequences of existing Atlas place IDs. The shell represents an active stop with a one-based trail URL such as `#/trail/atlantic/2`. A detour uses the existing place URL and retains a return pointer in browser history. Back restores the previous step, camera and panel scroll position. Resume opens the saved step and frames its destination.
- The trail picker uses the index alone. Featured profiles and photo credit metadata load separately when a featured place opens. The browser requests one local WebP size for the current story. A failed photo leaves the sourced text and trail controls available.
- The trail navigator remains inside the existing place panel. It advances only when the reader acts. The same place ID addresses the destination, its journal records and its map feature. Saving a trail stop uses the M3 transaction path without introducing trail-specific journal records.

## M5 personal collections implementation

- My Travels and Bucket List derive their lists and summaries from the live journal snapshot and public catalogue. The versioned checklist is a separate Atlas ID crosswalk. A visit to a city in a checklist country contributes to that country's total, while the map colors only places with their own visits. Unknown place IDs stay visible in the relevant list and preserve their records for export. Collections use the existing journal and backup schemas.
- Country coverage uses the full journal. History filters act on recorded place types and visit dates, with explicit groups for unknown dates and expandable revisits. Bucket List groups saved wishes by priority, with a separate symbol for wishes to return. Its filters act on the exact place saved.
- The `#/travels` and `#/bucket-list` routes keep the map mounted. History entries carry filters, checklist disclosure, map scope, compact sheet state, scroll position and camera. Both panels are in the initial application bundle so the shell can restore focus and scroll when a collection opens. The performance measurements include this cost.
- Show on map projects the filtered records into the personal overlay and frames their resolved coordinates using the space outside the panel. It uses the shortest enclosing longitude span across the antimeridian. Returning to Explore restores the ordinary overlay, and collection lists remain usable through the directory fallback.

## Future accounts and publishing

Later, keep anonymous use intact. Introduce opt-in accounts behind the repository interface, with explicit local import, per-user authorization, record revisions, deletion markers and conflict review for competing notes. Publish only a separate allowlisted snapshot with preview and revocation. Never expose raw backups. Review photo storage, metadata removal, access controls and bandwidth costs before uploads.

## Performance targets to validate

Record the models of a midrange Android phone and a reference laptop. For cold loads, run five trials at 10 Mbps and 100 ms round-trip latency with empty caches. Target a median selectable map in 3 seconds, at most 2 MB transferred through first map interaction and no story photography on that path. Measure the worker, fonts, style and geometry as well as JavaScript. Defer lakes or reduce vertex counts first if over budget.

Target at least 30 fps through a repeatable ten-second pan on the phone, near 60 on desktop, and a 95th-percentile search response below 100 ms over 50 warm queries. Record device, browser, build and transfer sizes. Compare every map change against the baseline. These are proposed budgets pending a working build.

## Testing strategy

| Layer | What to verify |
| --- | --- |
| Data preparation | Valid geometry, coordinates, IDs, parent links, provenance and reviewed catalogue changes |
| Domain and persistence | Counting, return wishes, date precision, migrations, recovery and rollback on invalid imports |
| Components | Accessible search, panel focus, status changes, unsaved edits and storage errors |
| Browser | Selection, history, responsive sheets, subpath assets, blocked third-party traffic and the directory fallback |
| Physical devices | Frame rate, touch targets, real GPU rendering, screen reader behavior and reduced motion |

Use [milestone acceptance tests](ROADMAP.md) as the release checklist. Preserve public test fixtures separately from any personal exports.

## Build, release and rollback

Use [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) for public application assets. GitHub Free supports Pages from public repositories. Confirm repository visibility and host isolation before deployment. Configure the [Vite base path](https://vite.dev/guide/static-deploy.html) for the actual repository, typically `/atlas/`, and resolve nested style, font and worker URLs against it. Hash navigation avoids server rewrites. Static hosting provides no private server storage or safe place for secrets.

The verification workflow runs a locked install, lint, TypeScript, Vitest, the static artifact audit and Playwright against the project subpath. It runs the release smoke path in Chromium, Firefox and WebKit and saves the verified site files after a successful push to `main`. The manually dispatched release workflow deploys that exact artifact and smoke-tests the published site. Keep a copy of the previous approved artifact and test journal compatibility before any rollback. Follow the [release runbook](RELEASE.md), including the physical-device and accessibility checks.

The shell protects the map, editorial and dialog bundles with error boundaries. A failed map bundle exposes the directory and a page reload, so the browser fetches the current asset URLs. Graphics context loss and geometry errors keep the selected place and allow an in-page map retry. The restore dialog moves focus once the preview has rendered in the browser.

[Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) include a 1 GB published site and soft 100 GB monthly bandwidth limit. Set a project warning at 100 MB of published assets. At 2 MB per cold map load, 50,000 loads alone would consume roughly 100 GB before further browsing. Review hosting well before that level. The personal-scale design requires no paid map service. Full offline startup would need a separate cache update and recovery plan.
