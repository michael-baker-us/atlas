# Design system

## A dark atlas with room to read

Let the coastline, type and selected place carry the composition. Use solid surfaces, hairline dividers, restrained shadows and 8–12 px corners on floating controls. Keep the map visible beside a single reading surface. Use one editorial photograph at the top of a featured story, with a clear caption and credit. Keep text off busy images. Avoid dashboard tiles, gradient washes, decorative counters and permanent legends for inactive layers.

## Palette and status symbols

| Role | Palette and treatment |
| --- | --- |
| Ocean, land, panel | `#0A1624`, `#24394A`, `#111E2B` |
| Primary and secondary text | `#F0F5F9` and `#A9BDCC` |
| Visited | Emerald fill `#10483F` and check `#49D6A6` |
| Want to visit | Blue fill `#133F66` and bookmark `#78B7FF` |
| Dream | Violet fill `#3C345D` and star `#C4B2FF` |
| Selected and focused | Teal outline `#54DADB` for selection and a separate light focus ring |

Keep violet confined to Dream so the three meanings remain distinct. Unexplored uses neutral land. Use linked text labels, shapes and filters alongside color. Add a contrasting outline for important boundaries. On the solid panel, the proposed text colors calculate to about 15.4:1 and 8.7:1 contrast. Check actual composites, including map labels and selected symbols, in the rendered interface.

A place can be both visited and saved for a return. Keep the emerald fill and use the new wish symbol. Selection and keyboard focus must remain visible in either state. See [travel status](PRODUCT.md#travel-status).

## Typography

Start with a system sans for controls and prose, and Georgia with a serif fallback for destination titles. Use 32–40 px desktop titles, 26–32 px mobile titles, 16 px body at 1.5 line height and 13–14 px supporting text. Keep prose near 55–65 characters per line. Use tabular figures for counts. Let map labels follow geographic rank, with a thin dark halo and collision handling.

## Layout and navigation

**Desktop.** Float a compact wordmark and navigation at the upper left, search alongside, and group zoom, reset and layers near the right edge. Use a 360–420 px reading panel on the right, moving controls clear of it. Keep credits accessible. Use an 8 px spacing rhythm and 24 px panel padding.

**Mobile and narrow windows.** Switch to a full-width search entry, three bottom navigation items and a sheet with peek, half and expanded states. Preserve a visible map area at half height. Provide explicit expand and collapse buttons alongside dragging. Respect safe areas and the software keyboard. At constrained widths let content become a full-screen reading view with an obvious return to map.

Keep Explore, My Travels and Bucket List in the same order across screen sizes. Use one shared place panel. Its first visible area should answer “Where am I?” and offer the primary action. Put history, notes, nearby places and credits lower in the reading order.

In M2 the map is the only application view. Desktop places the search beside the wordmark and keeps map controls opposite the place panel. On narrow screens, search spans the header and the panel becomes a bottom sheet. Users can drag its handle or use the expand and collapse buttons. Place selection preserves space above the sheet for the map.

M3 adds a travel journal button to the place panel. It spells out the current status and opens a focused editor with visit, wish and note controls. A confirmed write surfaces Undo, and an error leaves the draft visible. Journal backups open from the header and show current and incoming record counts before a restore.

M4 adds a trail picker to the header. The place panel shows the current step and lets the reader move, pause, or return to a trail. A featured profile starts with a credited photograph when available, followed by a concise fact and its source. On narrow screens the trail starts in the half-height sheet. Expanding it opens a full reading view, with a collapse control to see the map again.

M5 places Explore, My Travels and Bucket List below the desktop header and along the bottom edge on mobile. My Travels leads with the geographic totals, then groups history by year. The country total opens a continent breakdown with an option to show the full checklist. Bucket List shows Dream first and marks return wishes inline. Show on map frames the filtered places and collapses the mobile list so the map controls stay reachable. Expanding the list preserves the filters.

## Map interactions

- **Point or tap.** Hover can preview a name. Every action must also work without hover. Prioritize visible point symbols over polygons and offer a chooser for overlapping targets.
- **Select.** Highlight immediately. Avoid moving a visible place unnecessarily. If needed, frame the destination in the available map space with the panel or sheet open. Keep zoom within the useful detail of the source.
- **Explore.** Start north-up with pitch and rotation disabled. Let users toggle city labels and the personal overlay independently. Zoom and reset must be available without dragging or pinching.
- **Return.** Back restores the previous place, camera and list position. Closing a panel returns focus to its trigger. Keep an obvious route back to the world view.
- **Recover.** When graphics fail, offer the searchable directory. For a failed layer, retain the selected place and offer Retry. Never indicate a successful save before storage confirms it.

## Motion

Use 120–180 ms state changes, 200–260 ms panels and 350–650 ms camera moves. Cancel motion immediately on input. Under reduced motion, jump to the target and retain a conspicuous outline. Never animate a journey solely because the pointer moved.

## Accessibility

Target [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). Provide a skip link, labeled buttons, 44 px touch targets, clear keyboard focus, Escape to dismiss and focus return. Announce selected places, save failures and changes in result count. Meet 4.5:1 for ordinary text and 3:1 for essential graphical controls. Support 200% zoom and 320 CSS px reflow for the reading interface. The searchable directory, trail steps, visits, saves and backup tools must work with a keyboard, a screen reader and no WebGL.

Check the [M2 map review](ROADMAP.md) on a physical phone and laptop. Include dense labels, tiny islands, long names, a visible mobile keyboard and a place with no photograph.
