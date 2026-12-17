# Product

Atlas should be worth exploring with an empty travel history. Help someone discover a place, save why it mattered and revisit that thought after the trip.

Imagine opening Portugal, seeing Lisbon on the coast, then choosing “Follow the Atlantic” to move out to Funchal and Ponta Delgada. Save Funchal with a reason. Months later, mark it visited and keep the original note. The map now tells part of your story. That entire sequence should work without an account, a paid key or a live destination service.

## Why someone comes back

Two products compete for attention here. A travel log rewards people who have already entered their history. A broad encyclopedia demands continuous editorial work. Atlas can give a first-time visitor something memorable by combining **geographic relationships with personal context**. A place can suggest where to look next and remind you why you cared.

**Curated trails.** Offer short, optional trails of three to five related places. Each step has one verified sentence, a location and a next step. The reader controls the camera and can leave at any point. Start with three trails covering different regions, including the Atlantic example. Let the reader retrace the journey with Back. No autoplay or feed.

**Destination profiles.** Give every destination a useful geographical page. Invest in photography and original writing for the trail stops first. A well-composed page with a name, location, nearby places and personal actions is preferable to a row of missing facts. Use a source link when a reader wants more.

## One map, three ways in

- **Explore** opens to the world with search, a small “Take a trail” entry, zoom, reset, layers and credits. Show all places by default. The personal overlay and city labels can be switched off independently. No sign-in, location prompt or introductory form.
- **My Travels** shows distinct visited places and a compact summary above the list. Group dated visits by year and keep undated memories in their own section. Selecting a row reveals the same place on the map. Expand the summary for the regional breakdown.
- **Bucket List** shows Want to visit and Dream, with Dream first and filters for country or city. A saved place keeps the reason you wrote down. “Show on map” frames the filtered set. An empty list offers a trail, with no sample personal data.

Use the Atlas wordmark to return to the world. Put export, restore, storage help, geographic conventions and credits in a quiet menu. Keep search accessible from each view. Statistics live inside My Travels. Detail is a state of the map, never a fourth primary destination.

## Journeys and product rules

1. **Explore without a plan.** Select a polygon, label, search result or directory row. The panel leads with the name, parent geography and personal action. Follow a trail, a listed city or one of three geographically close destinations. Explain that proximity is straight-line distance. Back restores the previous place, camera and list position.
2. **Find a specific place.** “Sao Paulo” matches São Paulo. “Santiago” shows the country and region for each match. An empty result explains the limits of the city index and offers the country directory. Selecting a result and tapping its map symbol open identical details.
3. **Save a reason.** Choose Want to visit or Dream and optionally write a short private note. Show a bookmark or star on the map and offer Undo. Changing priority edits the same save. Removing a save retains the note.
4. **Remember a visit.** Mark a place Visited without inventing a date. Optionally enter a day, year or memory. If it was saved, clear the wish by default, retain the note and offer Undo. A later save means “Want to return.” Repeated visits add memories without increasing the distinct-place count.
5. **Recover the journal.** Export a backup, open Atlas in a fresh browser profile and preview a restore. Show record counts, unresolved places and the effect of replacing existing entries before confirmation. The original profile stays independent.

## Travel status

Offer four initial choices in one control — **Unexplored**, **Visited**, **Want to visit** and **Dream**. Unexplored means no visit and no active wish. Store visits and wishes separately so a return wish can coexist with a visit. A visit controls the fill and a wish controls the symbol. Clearing a wish never deletes a visit. Removing history is a separate, explicit action.

| Visit history | Active wish | Map and lists |
| --- | --- | --- |
| None | None | Neutral land. A private note can still exist. |
| None | Want to visit or Dream | Wish color and corresponding symbol. Appears in Bucket List. |
| One or more visits | None | Visited color and check. Appears in My Travels. |
| One or more visits | Want to visit or Dream | Visited color with return-wish symbol. Appears in both lists. |

Wishes apply only to their selected place. A wish for Lisbon never creates a wish for Portugal. Record a year, a day or no date. Never infer missing dates from when entries were created.

## Counting visits

Use the [versioned country checklist](DATA_SOURCES.md#what-counts-as-a-country). Count unique checklist entries with a direct visit or a qualifying city visit.

A city visit contributes to its one reviewed parent destination. A direct country visit and two visits to its cities still count as one country. A country visit never marks its cities. A territory visit stays with that territory. When the final contributing visit is removed, recompute the total and show what changed. A country with only city visits links to those records for correction.

Show the fraction and percentage together, for example “12 of 195 countries · 6.2%”, with the denominator explained. Count distinct cities without a completion percentage. Assign each checklist entry to one documented continent for consistent subtotals, with explicit decisions for transcontinental places. Keep Antarctica available as an explored region outside the country denominator. Put any checklist revision and its effect on prior totals in release notes.

For example, two visits to Lisbon, one to Porto and a direct visit to Portugal give **two cities and one country**. Removing the direct visit leaves the totals unchanged. Removing all four visits brings both counts back to zero.

## How to test the idea

In five short formative sessions, include someone with no travel history and someone using a phone. Ask people to find a place, save it, return to it and record a visit. Aim for four of five to finish unaided and at least three to explore another place voluntarily. Treat this as a design check. If people stop at the first panel, improve the onward links and composition before adding more content.

## Beyond the first release

**After the first release**, add named trips with ordered stops and date ranges, collections, ratings and a richer timeline if users return to journal. Add one reviewed regional or landmark collection at a time. Test a globe independently. For a quiet achievement, let people revisit their first dated memory in each region.

**Explicit non-goals for launch** include street navigation, routing, itinerary booking, live conditions, satellite imagery, terrain, exhaustive cities, regional completion, a worldwide heritage catalogue, photo uploads, accounts, sharing, leaderboards, streaks and guaranteed offline startup. Each adds a data, privacy or maintenance cost before the central experience is proven.

See the [delivery milestones](ROADMAP.md) for acceptance criteria and the [design system](DESIGN.md) for how these interactions work on each screen.
