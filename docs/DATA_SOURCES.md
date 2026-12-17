# Geographic data and sources

Ship reviewed snapshots with the application. Keep search local, preserve source credits and ensure a source outage cannot interrupt exploration.

## M1 snapshot

The checked-in files under `public/atlas/v1/` supply the country polygons, labels, tiny-place points, borders, selected lakes and catalogue. The [source manifest](../data/natural-earth.json) records pinned URLs, input checksums, licensing and output transformations. The [ID mapping](../data/place-ids.json) binds Natural Earth feature keys to Atlas place IDs. Keep those Atlas IDs stable when replacing a source.

The directory has 243 entries drawn from 242 country and territory polygons and the Gibraltar point. Other tiny-country points reuse their corresponding catalogue place. This is the exploration catalogue. The travel checklist and its counting rules are tracked separately.

Run `npm run data:build` to regenerate the files from the pinned inputs. For an offline rebuild, pass a directory containing the original files named for the keys in the manifest's `sources` object, with a `.json` extension. The script verifies checksums in either mode. Normal development and production builds use the checked-in snapshot.

## M2 city snapshot

The 1:10 million Natural Earth populated-places file supplies 5,483 search entries. Atlas keeps populated places and administrative capitals with a scale rank of 7 or better. This includes Porto and Akureyri and leaves out scientific stations, historic sites and lower-ranked settlements. Each city result displays its mapped country or territory and its subdivision when available. City labels appear at progressively closer zooms.

The checked-in [city review rules](../data/city-review.json) reconcile South Sudan's source code and map Svalbard and Jan Mayen city entries to Norway. They also hold reviewed search aliases. The initial city IDs use the pinned Natural Earth feature key with a `city-` prefix in Atlas. On refresh, preserve those Atlas IDs with an explicit mapping if an upstream key changes. Validate new parent mappings before publishing.

The compact city snapshot is separate from the first map load. A missing or malformed file leaves country search available. Nearby distances refer to published label or city points and use great-circle distance. They provide geographic context for exploration.

## M4 trails and photography

The [trail index](../data/trails.json) references nine existing city IDs. The [featured profiles](../data/profiles.json) contain one original factual sentence per stop with its primary source. The first profiles cite the UNESCO World Heritage Centre, Visit Madeira, Visit Azores, Japan National Tourism Organization and National Parks of Japan. Reviewed on 16 December 2026.

The [photograph manifest](../data/photographs.json) records the creator, per-file Commons page and revision, Creative Commons license, reviewed image URL, checksum and WebP variants. Atlas credits each creator and links to the source and license beside the photograph. Resized ShareAlike photographs keep their source license. The photographic licenses apply to the images.

Photography is versioned and served locally in 480 px and 960 px variants. The ordinary map load and trail picker do not fetch photos. The profile retains its fact, source and map when a photograph fails or is unavailable.

To reproduce the variants, use Pillow 13.0.0 with libwebp 1.6.0 and run `python3 scripts/build-photos.py`. For an offline build, pass `--input DIRECTORY` with the exact reviewed input JPEGs named for the manifest keys. The task verifies the input and output checksums before writing assets. The Vite build uses the checked-in WebP files.

## Source selection

- **Boundaries and labels.** [Natural Earth](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/) is [public domain](https://www.naturalearthdata.com/about/terms-of-use/). Credit it voluntarily. It generalizes borders and defaults to de facto control. Use its disputed line classifications where available, explain the viewpoint in Map information and review ambiguous cases. Never use these polygons for legal or navigational precision.
- **More cities.** Start with [Natural Earth populated places](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/). If missing searches become a repeated problem, evaluate regional [GeoNames downloads](https://www.geonames.org/export/) under CC BY. Credit and link the source, document modifications and reconcile duplicates. Keep the public search service out of the typing path.
- **Facts and landmarks.** Take a small, reviewed snapshot of [Wikidata structured data](https://www.wikidata.org/wiki/Wikidata:Licensing) under CC0. Store identifiers, references and effective dates. Start with geography, capitals where verified and selected city links. Add languages and currencies where scope is clear. Show population only with its reference year and geographic definition. Verify each trail claim with a reliable source. For heritage sites, link to the official listing and review reuse rights separately before importing descriptions or images.
- **Photography and flags.** Start with original, public-domain or CC0 photographs, then vetted CC BY files if needed. Check [Wikimedia Commons rights per file](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia), including author, source, license link and modifications. Host resized images and credits locally. Use an intentional map crop where photography is absent. Flags are optional after asset and usage review.
- **External services.** Public [OpenStreetMap tiles](https://operations.osmfoundation.org/policies/tiles/) have no availability guarantee. Public [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) prohibits client-side autocomplete and sets a maximum of one request per second. Neither is needed. An open renderer alone supplies no cartography.

## Planning measurements

The figures below come from compressing the original [Natural Earth v5.1.2 GeoJSON files](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson) with gzip. Measure actual browser transfers and rendering speed in M1.

| Source layer | Records | Gzip size |
| --- | ---: | ---: |
| Countries, 1:50 million | 242 | 1,022 kB |
| Tiny country points, 1:50 million | 76 | 49 kB |
| Populated places, 1:50 million, simple | 1,251 | 107 kB |
| Populated places, 1:10 million, simple | 7,342 | 528 kB |
| Lakes, 1:50 million | 412 | 255 kB |

**Use different scales for different jobs.** The smaller place file omitted Porto and Akureyri in the planning check. Both appear in the larger one, along with scientific stations and historic places. Start with the larger point file, filter by feature class, check important omissions and publish the coverage. Use 1:50 million polygons, tiny-country points and selected major lakes for the world. Limit zoom to the level at which coastlines still look intentional. City exploration initially means finding a point and reading its context.

## Identity and boundaries

**Never key a journal by country code.** Eight of the 242 polygon records had the same `ISO_A3` value of `-99`, including France and Norway. Assign permanent Atlas IDs, maintain a reviewed source-to-place mapping and treat ISO codes, source IDs and names as attributes. Check for accidental ID reuse whenever geography changes.

Keep three identities separate.

| Identity | Purpose |
| --- | --- |
| Atlas place ID | Permanent key for a destination, its visits, preferences and editorial references |
| Upstream dataset and feature key | Versioned mapping from a particular source record to an Atlas place |
| Numeric map feature ID | Stable handle for styling a rendered feature, including multiple parts of the same place |

Treat disputed boundaries and name changes as review items. Preserve destinations when records split or merge. Redirect an old ID only when the successor is unambiguous. Keep ambiguous personal records recoverable until resolved.

## What counts as a country

Atlas ships a visible, versioned [195-entry country checklist](../data/country-checklist.json), reviewed on 16 December 2026. It maps 193 UN members and two observer states to existing Atlas IDs. The Holy See maps to `vat`, displayed as Vatican City. The State of Palestine maps to `psx`. The current UN member code `SSD` maps to the existing South Sudan ID `sds`. The checklist is a travel convention and carries no position on sovereignty. [UN member-state dataset](https://digitallibrary.un.org/record/4082085) · [UN observer states](https://research.un.org/en/unmembers/observers)

Membership was checked against the UN Dag Hammarskjöld Library's 17 August 2026 version 6 release. The reference CSV had SHA-256 `cc835100433a415a7c70b4a5d6f456fd22745bd6735eeb7fac577712a77c3c4d`. The Library credits the United Nations and lists non-commercial reuse with attribution. Atlas keeps its reviewed Atlas ID crosswalk in the repository. [UN digital library catalogue and rights](https://digitallibrary.un.org/record/4082085)

Atlas follows UN M49 geographic assignments and splits the Americas into South America and North America. North America includes Northern America, Central America and the Caribbean. Russia is in Europe. Cyprus, Türkiye, Armenia, Azerbaijan, Georgia and Kazakhstan are in Asia. Egypt, Mauritius and Seychelles are in Africa, and the Maldives is in Asia. The checklist covers 54 in Africa, 48 in Asia, 44 in Europe, 23 in North America, 12 in South America and 14 in Oceania. [UN M49 geographic regions](https://unstats.un.org/unsd/methodology/m49/#geo-regions)

The map catalogue also includes destinations outside the checklist, such as Greenland, Antarctica, Taiwan, Kosovo, Cook Islands and Niue. Visits to those destinations appear under Other places. City visits use the existing catalogue parent, so a visit to a city whose parent is Greenland counts toward Greenland. [Product counting rules](PRODUCT.md#counting-visits)

## Refresh and release procedure

Keep a manifest for each release with source URL, upstream version, retrieval date, checksum, license, transformations, credit text and local output. Run refreshes deliberately, review changes to names, coverage, borders and IDs, then ship a versioned snapshot. Keep the last known good assets if a source disappears. Ordinary builds must work from reviewed inputs without contacting a geographic API.

1. Pin the proposed source snapshot, verify checksums and review redistribution terms. Keep original archives outside the published site.
2. Rebuild the normalized catalogue, search index and map layers. Check geometry validity, coordinate ranges, duplicate keys, references and the checklist size.
3. Compare against the previous release. Review changes in city coverage, disputed lines, tiny islands, primary extents, aliases and checklist membership. Record migration decisions and any effect on existing totals.
4. Verify story references, asset credits and visible attribution. Check that every destination still has useful content without a photograph.
5. Test existing backups against the new mapping. Version the catalogue and publish the reviewed outputs together. Retain the previous snapshot for recovery.

See [architecture](ARCHITECTURE.md#how-the-map-works) for preparation, rendering and performance constraints.

## Release credits and notices

The local credits page links to Natural Earth and the UN references. Each featured photograph keeps its creator and license beside the story. Release builds include the direct and bundled software notices from the locked npm install. The list covers the packages in the application and MapLibre's renderer and worker. The npm archive for `murmurhash-js` declares MIT but omits the license text, so Atlas retains the upstream notice. [MurmurHash.js license](https://github.com/garycourt/murmurhash-js#license-mit)
