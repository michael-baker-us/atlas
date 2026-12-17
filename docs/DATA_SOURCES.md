# Geographic data and sources

Ship reviewed snapshots with the application. Keep search local, preserve source credits and ensure a source outage cannot interrupt exploration. The following choices define the initial inputs. A release manifest and verified place mappings are still to be built.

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

Use a visible, versioned **195-entry country checklist** based on the [193 UN members and two observer states](https://www.un.org/en/model-united-nations/un-glance). Explain the Holy See and Vatican City mapping in the catalogue. Show other destinations, including separately mapped territories, in a distinct list. They remain searchable, saveable and visitable. The checklist is a travel convention and carries no position on sovereignty.

The number of polygons in a map file never defines the denominator. Document each checklist entry's parent relationships, continent assignment and any geographic exceptions. Review transcontinental cases, separately mapped territories and Antarctica explicitly. [Product counting rules](PRODUCT.md#counting-visits) govern how a visit affects totals.

## Refresh and release procedure

Keep a manifest for each release with source URL, upstream version, retrieval date, checksum, license, transformations, credit text and local output. Run refreshes deliberately, review changes to names, coverage, borders and IDs, then ship a versioned snapshot. Keep the last known good assets if a source disappears. Ordinary builds must work from reviewed inputs without contacting a geographic API.

1. Pin the proposed source snapshot, verify checksums and review redistribution terms. Keep original archives outside the published site.
2. Rebuild the normalized catalogue, search index and map layers. Check geometry validity, coordinate ranges, duplicate keys, references and the checklist size.
3. Compare against the previous release. Review changes in city coverage, disputed lines, tiny islands, primary extents, aliases and checklist membership. Record migration decisions and any effect on existing totals.
4. Verify story references, asset credits and visible attribution. Check that every destination still has useful content without a photograph.
5. Test existing backups against the new mapping. Version the catalogue and publish the reviewed outputs together. Retain the previous snapshot for recovery.

See [architecture](ARCHITECTURE.md#how-the-map-works) for preparation, rendering and performance constraints.
