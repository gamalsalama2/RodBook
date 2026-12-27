# Rod Pump Field Handbook —  Project Handoff

Last updated: 2026-08-23

## What this is
A single-file, mobile-installable web app (PWA) for sucker-rod pumping
field/engineering reference data and calculators. Built for Gem
(petroleum engineer). Same architectural pattern as the existing
GearBox Torque Analyser tool: plain HTML/CSS/JS, no build step, no
framework, deployed as static files (intended for GitHub Pages).

## File structure (all files sit in the SAME folder when deployed)
- `index.html` — the entire app: layout, styling, navigation, all
  page logic, both calculators, PWA registration. Everything else is
  data or PWA support files it loads.
- `rods.json` — sucker rod reference data (Norris D78, N97 grades).
- `tubing.json` — tubing reference data (2-7/8", 3-1/2", N80, EUE 8RD).
- `_template.json` — schema example/documentation for the four
  "generic" reference pages (see below). Not loaded by the app itself
  — it's a copy-from-this-shape reference for the user.
- `manifest.json` — PWA manifest (name, icons, standalone display).
- `sw.js` — service worker for offline support + auto-update.
- `icon-192.png` / `icon-512.png` — placeholder app icons (simple
  pumpjack silhouette on steel blue, generated with Pillow — swap for
  real branded icons anytime, same filenames).
- **Not yet created**: `surface-unit.json`, `tac.json`,
  `seating-nipple.json`, `fishing-tools.json` — these four reference
  pages are wired up and waiting; they show a "content coming soon"
  placeholder until their JSON file is dropped in next to index.html.

## Navigation / structure
Single HTML file, hamburger menu (☰ top-left) opens a slide-in drawer
listing all pages by name. Pages toggle via `.page` / `.active` CSS
classes + JS — no page reloads. Deep-linking works via `#pageid` hash
(e.g. `index.html#rods`).

Pages: Home, Surface Unit, Rods, Tubing, TAC, Seating Nipple, Fishing
Tools, Unset DH Pump (calculator), Unset TAC (calculator).

## Data loading — fully automatic, no user action
All JSON is fetched on page load via `fetch(url, {cache:'no-store'})`
— explicitly bypasses browser HTTP cache so edits to the JSON files
show up on next load without the user needing to force-refresh.
`no-store` was added after the user hit a stale-cache issue.

## Field-driven rendering (IMPORTANT — read before touching data files)
Rods and Tubing pages do **not** have hardcoded field lists anymore.
They render whatever keys exist in each JSON entry automatically:
- **Rods table**: columns = keys of the first size entry in the
  selected grade, in the order they appear in the JSON, minus `size`
  (used as the row label) and minus anything listed in
  `_meta.hidden_fields`.
- **Tubing cards**: same idea — every key on each entry becomes a
  row, except `size`/`grade`/`weight_lb_ft` (used in the card
  heading) and anything in `_meta.hidden_fields`.
- **Field labels**: a `FIELD_LABELS` map in the JS gives friendly
  names to known keys (e.g. `tube_id_in` → "ID (in)"). Unknown keys
  fall back to auto-humanized labels (`min_yield_ksi` →
  "Min Yield Ksi") via `humanizeKey()`.
- **Value formatting**: `formatFieldValue(key, val)` — keys ending in
  `_in` get a `″` suffix and 3 decimals; `capacity_bbl_ft` gets 5
  decimals + " bbl/ft"; `weight_lb_ft` gets 2 decimals; `max_pull_lbf`
  gets thousands separators. Unknown numeric keys just print as-is —
  extend this function if a new field needs special formatting.

**To add/remove a rod size, grade, or tubing size**: just edit the
JSON array. **To hide a field from display** without deleting the
data (e.g. an internal-only constant like `stretch_coefficient`, used
only by the Unset TAC calculator): add its key name to
`_meta.hidden_fields` in that JSON file. Remove it from that array to
show it again. No code changes needed for either case.

## Generic reference-page engine (Surface Unit / TAC / Seating Nipple / Fishing Tools)
These four pages share one render engine (`renderContentPage()` +
`blockRenderers` in the JS) driven by a JSON schema documented in
`_template.json`. Supported block types per section: `text`, `kv`,
`table`, `list` — each optional `heading` and `note`. Each page
auto-fetches its own file (`tac.json` etc.) on load; if the file
doesn't exist yet (404), the page silently keeps showing its
"content coming soon" stub — no error is surfaced, since these are
optional until populated. Once you drop in e.g. `tac.json` matching
the template shape, it renders automatically, no code change.

**Tabs (added 2026-08-23):** any generic page can now also have a
top-level `"tabs"` array — same mechanism the Rods page uses for its
D78/N97 grade tabs, generalized. Each tab has a `label` and its own
`sections` array (same block types as above). Anything in the page's
top-level `sections` renders above the tabs on every tab (good for a
shared intro/overview). `surface-unit.json` was built as a working
example (Conventional / Mark II / Air Balanced tabs) — see that file
or `_template.json`'s `tabs` block for the exact shape. Implementation:
`renderSections()` (shared block-rendering loop, used both at the top
level and inside each tab) + `renderTabs()` (builds the `.tabs`/
`.tab-btn` UI, reuses the same CSS classes as the Rods page tabs).
Tested via jsdom: tabs render, click switches active tab and swaps
content correctly.

## Calculators
Both converted from the user's original Excel-derived pure-JS modules
(`unseatDHP.js`, `unseatTAC.js`, uploaded by the user) — same formulas,
same cell-reference comments preserved conceptually — but rewritten to:
1. Pull rod/tubing weight, tension, and dimensions live from
   `rodsData` / `tubingData` (already fetched) instead of separate
   hardcoded tables, so editing rods.json/tubing.json updates the
   calculators automatically too.
2. Generalize the DHP calculator from a fixed 3-taper-row layout to
   an arbitrary number of add/remove taper rows.

### Unset DH Pump (`page-calc-unset-pump`)
- Dynamic taper rows: pick size + grade (from rods.json) + count per
  row, add/remove freely.
- K-Bar rows: pick K-Bar size from a dropdown (7/8", 1", 1-1/2" —
  sourced from `rods.json`'s new top-level `kbars` array) + count.
  Weight/ft is auto-resolved via `findKbarWeight(size)`, same pattern
  as regular rod tapers — no manual weight entry anymore (this was
  changed from the original free-text weight/ft field per user
  request on 2026-08-23). `rods.json`'s `kbars` array values (2.224,
  2.904, 6.1 lb/ft for 7/8"/1"/1-1/2") came from the example K-bar
  weights in the user's original `unseatDHP.js` comments.
- Inputs: fluid SP.GR, seating nipple depth, tubing size (from
  tubing.json).
- Function: `calculatePumpLoads(inputs)` — returns per-taper
  breakdown, K-Bar breakdown (size/weight-per-ft/count/weight),
  total rod weight, governing allowable tension, buoyancy
  effect, max allowed tensile at Cond A / 90% / 80%, tubing capacity
  to S.N.
- Output headline: **Max Allowable Overpull (Cond. A)**. Results now
  show two breakdown tables: Per-Taper Breakdown, and (if any K-Bars
  entered) K-Bar Breakdown.

### Unset TAC (`page-calc-unset-tac`)
- Inputs: tubing size, TBG test result (Hold/Leak), fluid @ TBG
  (column height + SG), NLAP @ CSG (depth + SG), TAC depth, overpull,
  and a dynamic "remaining rods in well" list (size dropdown includes
  a K-BAR option defaulting to 6.1 lb/ft; regular sizes pull weight
  from rods.json, grade-independent since weight/ft doesn't vary by
  grade).
- Function: `calculateUnseatTAC(inputs)` — returns force breakdown
  (Wt Fluid, B Tub, Wt Rod, B Rod, Overpull, Net Force), net force
  direction (Stretch/Compress), resulting tubing movement in inches,
  buoyed tubing weight, tubing capacity to TAC depth.
- Needed a new tubing.json field for this: `stretch_coefficient`
  (0.22 for 2-7/8", 0.16 for 3-1/2") — the sheet's "cof" constant used
  in the movement-in-inches formula. Hidden from the Tubing page
  display by default via `_meta.hidden_fields` (calculator still
  reads it directly, unaffected by hidden_fields).
- Output headline: **Stretch TBG With: / Compress TBG With: X lbf**.

### Known caveat fixed during build
Tubing size values are fraction strings (`"2-7/8"`, `"3-1/2"`), NOT
numbers. An early version ran the `<select>` value through
`parseFloat()` before passing it to the tubing lookup — this silently
mangled `"3-1/2"` into `3`. Fixed: both calculators now pass the raw
string straight through. If a future edit touches the tbgSize
handling in either calculator, watch for this — don't reintroduce
`parseFloat()` on a tubing size field.

### Both calculators were sanity-tested
Extracted the calc functions from the built HTML and ran them in
isolation (Node) against the example values from the user's original
`unseatDHP.js` / `unseatTAC.js` comments. Results were consistent
(minor differences only where rods.json's numbers differ slightly
from the old hardcoded tables by a few tens of lbf — expected, since
they're now sourced from one edited data file instead of two).

## Offline + auto-update (PWA)
Added `manifest.json` + `sw.js` + icon files + a `<link rel="manifest">`
and service worker registration script at the end of `index.html`.

Strategy in `sw.js`: **network-first, cache-fallback, cache-as-you-go**.
- Online: every same-origin GET request goes to the network first
  (`{cache:'no-store'}`); a successful response overwrites the cached
  copy. This is the "auto-update whenever online" behavior.
- Offline: if the network request throws, serve the last cached
  response for that exact URL; if nothing cached for it, fall back to
  the cached `index.html`.
- `CORE_ASSETS` precached on install: index.html, rods.json,
  tubing.json, manifest.json, both icons. The four optional generic
  JSON files (tac.json etc.) aren't precached since they may not
  exist yet — they get cached opportunistically the first time
  they're successfully fetched online.
- Cache name is versioned (`rph-cache-v1`) — bump this string in
  `sw.js` if a future change needs to force-clear all old cached
  files for every user (not needed for normal JSON data edits, those
  propagate automatically next time the user is online).

## Deployment notes
- Must be hosted (e.g. GitHub Pages, same as the gearbox tool) for
  `fetch()` calls to work — opening `index.html` directly via
  `file://` blocks fetch due to browser CORS/security rules. For
  local testing before deploy, run a local server (e.g.
  `python -m http.server`) in the folder.
- After pushing changes to GitHub Pages, a brief propagation delay
  (CDN edge cache, usually clears within a few minutes) can make it
  look like an update didn't take — check the raw JSON URL directly
  (e.g. `yoursite.github.io/tubing.json`) to confirm whether the
  deployed file actually has the new content before assuming it's a
  bug.

## Design system (for consistency in future additions)
- Colors: `--bg` warm off-white (#F6F4EF), `--steel` deep blue header
  (#1E3A5F), `--accent` safety amber (#D9822B) — oilfield-appropriate,
  high-contrast for outdoor/sunlight field use. System font stack
  only (no external font loading — keeps it offline-reliable).
- Components already styled and reusable: `.card`, `.kv` (label/value
  row), `.table-wrap` + `table` (responsive scroll), `.tabs` /
  `.tab-btn`, `.stub` (placeholder state), `.status` (load status
  line), `.field` / `.field-row` (form inputs), `.row-item` (dynamic
  add/remove row), `.btn-add` / `.btn-primary`, `.result-card` /
  `.result-hero` (calculator output headline), `.calc-error`.

## Open items / natural next steps
1. Content for Surface Unit, TAC, Seating Nipple, Fishing Tools pages
   — user hasn't provided this yet. Just needs a JSON file per page
   matching `_template.json`'s shape.
2. Real branded icons could replace the placeholder pumpjack PNGs.
3. No "update available" banner yet — the service worker updates
   silently in the background; a future nice-to-have could be a small
   toast notifying the user when a new version has been cached, so
   they know to reload.
4. If rod/tubing datasets grow much larger (many more grades/sizes),
   the field-driven rods table could get wide on mobile — worth
   revisiting horizontal scroll UX at that point.
5. Image paths in rods.json/tubing.json (`images/rod-d78.png`,
   `images/tubing-2-7-8.png`, etc.) are placeholders — no actual image
   files exist yet. An `images/` folder needs to be created next to
   index.html with real photos for these to appear; until then they
   silently stay hidden (by design, via the img onerror handler).

## Working style notes from this project
- User is a petroleum engineer, deep domain knowledge (beam pump
  units, sucker-rod systems, gearbox torque analysis) — no need to
  over-explain engineering concepts, but do explain web/app mechanics
  (caching, PWA, service workers) since that's outside their domain.
- Prefers: discuss/confirm approach before big builds, terse
  "go ahead" style once aligned, wants data externalized to editable
  JSON rather than hardcoded, values things working offline in the
  field.
- Always validate JS syntax + HTML tag balance before delivering
  (`node -e "new Function(...)"` + tag-count regex check) — matches
  the working expectation already established on the gearbox tool.

## Images (added 2026-08-23)
Every page can now show images, sourced from a path in JSON — no
hardcoded image logic per page.
- **Generic pages** (Surface Unit/TAC/Seating Nipple/Fishing Tools):
  new `image` block type in `_template.json`'s schema —
  `{ "type": "image", "src": "images/x.png", "alt": "...", "caption": "..." }`.
  Works inside `sections` or inside any `tabs[].sections`.
- **Rods**: each grade object in rods.json can have an `"image"`
  field (e.g. `images/rod-d78.png`) — shown above that grade's table
  when its tab is active. Excluded from the dynamic column list.
- **Tubing**: each size entry in tubing.json can have an `"image"`
  field — shown at the top of that size's card. Excluded from the
  dynamic kv-field list (won't double up as a spec row).
- **Broken/missing image handling**: `buildImage(src, alt)` (shared
  helper) sets `img.onerror` to hide the element entirely — no
  browser broken-image icon. This matters because none of the actual
  image files exist yet (see Open Items) — the placeholder paths in
  rods.json/tubing.json currently render as nothing, by design, not
  as broken-image icons.
- Paths are relative to `index.html` — e.g. an `images/` folder
  sitting next to it, referenced as `images/filename.png`.

## Footer (added 2026-08-23)
A persistent footer (`.app-footer`) renders at the bottom of every
page — it's the last element in `<main>`, outside the `.page` divs
that get toggled, so it never disappears when switching pages.
Contains: "Developed by: Gamal Salama", a `mailto:` link to
gamal.salama86@gmail.com, and a `https://wa.me/201289630938` link
labeled "WhatsApp: +20 128 963 0938". Edit directly in `index.html`
(search for `app-footer`) if contact info changes — this is static
markup, not JSON-driven, since it's app-identity info rather than
domain reference data.

## rods.json / tubing.json vs. the generic template — kept separate on purpose
The user asked (2026-08-23) whether rods.json should be converted to
the same `sections`/`tabs`/block-type schema as `_template.json`, for
consistency. Decision: **kept them as their own dedicated schemas**,
not converted. Reasoning to preserve if this comes up again:
- rods.json/tubing.json already have the same editability the
  template provides — add/remove entries freely, hide any field via
  `_meta.hidden_fields`, fields render automatically — just using
  field names with real semantic meaning (`weight_lb_ft`,
  `max_pull_lbf`, `tube_id_in`, etc.) instead of generic
  `columns`/`rows` string arrays.
- Both calculators (`calculatePumpLoads`, `calculateUnseatTAC`) read
  those exact keys directly (`sizeEntry.weight_lb_ft`,
  `sizeEntry.max_pull_lbf`, `tbg.stretch_coefficient`, etc.). The
  generic template's `table` block only holds display strings in
  `rows` with no reliable per-cell semantics — converting rods.json
  to that shape would force the calculators to parse numbers back out
  of table cell text matched by column header name, which is far more
  fragile for zero real benefit.
- The generic engine is meant for free-form reference content with no
  calculator hookup (Surface Unit, TAC info, Seating Nipple, Fishing
  Tools). rods.json/tubing.json are structured data feeding live
  calculations — different job, appropriately different shape.
If a future request wants Rods to gain arbitrary tabs (not just
grade) or richer free-form content alongside its data table, that's
still possible without a full schema conversion — e.g. add an
optional `extra_sections` array to rods.json that gets run through
the same `renderSections()` used by the generic engine, appended
after the table. Worth considering if that need comes up.

## Rods page: mixed grade tabs + free-form tabs (added 2026-08-23)
The user asked for a Rods page tab that isn't a grade — e.g. "General
Dimensions" and "Coupling" — general reference content, not another
size/weight/tension table. Solution: `rods.json` can now have a
top-level `extra_tabs` array, same shape as the generic engine's
tabs (`{label, sections}}`, sections using the same text/kv/table/
list/image blocks as `_template.json`). These render as additional
tab buttons in the SAME tab bar as the grade tabs (D78, N97, General
Dimensions, Coupling, in that order — grades first, then extra_tabs
in array order).

Implementation: two sibling containers in the Rods page markup —
`#rodsGradeContent` (holds the existing image + dynamic table + note,
used for grade tabs) and `#rodsExtraContent` (used for extra tabs,
rendered via the shared `renderSections()` from the generic engine).
`initRodTabs()` now builds both tab types into one bar and toggles
which container is visible on click — `showGradeTab()` calls the
existing `renderRods(id)`; `showExtraTab()` clears and
`renderSections()`s that tab's blocks into `#rodsExtraContent`.

This does NOT change how the calculators read rod data — they still
read `rodsData.grades[].sizes[]` directly, untouched by `extra_tabs`.

Current `rods.json` has two example extra tabs already filled in:
"General Dimensions" (text + kv) and "Coupling" (text + a table with
**placeholder/illustrative numbers, not verified specs** — flagged in
the response to the user, needs real data before relying on it).

Tested via jsdom: 4 tabs render (2 grades + 2 extra) in the right
order/labels, clicking an extra tab hides the grade table and shows
its sections, clicking back to a grade tab restores the table
correctly with the right row count.

## Third calculator: TAC Overpull (added 2026-08-24)
Converted from the user's uploaded `tacOverpull.js` — Baker Oil Tools
"BAKER .Calc" worksheet. Determines the pickup (overpull) tension to
apply before setting the TAC, combining three tubing-movement effects:
ballooning (F1 at working fluid level X2, F2 at anchor-set fluid level
X1), gas pressure (F3), and thermal contraction/expansion (F4).
`Pickup = F1 − F2 − F3 + F4`.

- New page: `page-calc-tac-overpull`, nav label "TAC Overpull", added
  to both the drawer (under Calculators, after Unset TAC) and the
  home grid.
- Function: `calculateTACOverpull(inputs)` — same formulas as the
  source module, preserving its two workbook-specific quirks
  deliberately: the literal `PI_APPROX = 3.14` (not full-precision
  pi) and the fixed `THERMAL_COEFFICIENT_PSI_PER_F = 207`, both kept
  exactly so results match the original spreadsheet.
- Tubing OD/ID sourced from `tubingData` (tubing.json) via
  `findTubingBySize()`, same pattern as the other two calculators —
  replaces the source module's separate 2-row OD→ID lookup table
  with the exact per-size ID already in tubing.json (more accurate,
  one less table to maintain).
- Inputs: tubing size (dropdown from tubing.json), fluid gradient
  (psi/ft), pump depth L, fluid level at anchor set X1, working fluid
  level X2, gas pressure in CSG (PO, defaults 0), surface fluid temp
  T1, yearly mean temp T2.
- Output headline: **Pickup (Overpull)**, lbf. Breakdown card shows
  F1/F2/F3/F4 and Δt, plus tubing OD/ID/areaOD/areaWall.
- Only depends on `tubingData` (not `rodsData`), but initialization
  is still gated inside the shared `maybeInitCalculators()` alongside
  the other two, since both JSON files load together anyway.

### Verified against the exact source workbook example
Ran the calculator with the exact sample inputs from `tacOverpull.js`'s
comments (tbgOD 2.875, gradient 0.4, X1 7600, X2 2200, L 8000, PO 0,
T1 134, T2 60) and confirmed the result matches the documented
expected value **exactly**: `pickupLb === 12854.848830239003`. Also
ran a full jsdom UI test — nav entries present, form fields fill,
Calculate button produces the correct rendered result (12,855 lbf).

## PWA install button (added 2026-08-24)
Added a visible "Install" button (top-right of the topbar, amber pill,
download-arrow icon) instead of relying solely on the browser's own
install UI (Chrome's address-bar icon / mini-infobar).

How it works:
- Hidden by default (`display:none` in CSS).
- On load, checks `isAlreadyInstalled()` — `matchMedia('(display-mode:
  standalone)').matches` or `navigator.standalone` (iOS flag) — and
  skips wiring entirely if already running as an installed app.
- Listens for the browser's `beforeinstallprompt` event (fires when
  Chrome/Edge/Android decide the app meets install criteria: served
  over https, valid manifest, registered service worker, not already
  installed). Calls `e.preventDefault()` to suppress the browser's own
  install UI, stores the event (`deferredInstallPrompt`), and reveals
  our button.
- Clicking the button calls `deferredInstallPrompt.prompt()` (the
  native install dialog) and hides the button immediately after.
- Listens for `appinstalled` as a backstop to hide the button if
  installation completes through another path.

**Important platform limitation (not a bug)**: iOS Safari never fires
`beforeinstallprompt` — there is no programmatic install API on iOS.
The button will simply never appear there; iOS users still install
via Share → Add to Home Screen manually. This is a WebKit platform
restriction, nothing on our end can trigger it.

Code lives in the second `<script>` block (same one as the service
worker registration), independent of the main app IIFE.

Tested via jsdom: button starts hidden, appears when a simulated
`beforeinstallprompt` fires, clicking calls `prompt()` and hides the
button afterward. `isAlreadyInstalled()` guard logic reviewed and
confirmed correct.

## Reference pages refactor: single registry (added 2026-08-24)
The user asked for an easy way to add more reference pages beyond
Surface Unit/TAC/Seating Nipple/Fishing Tools without touching four
separate spots in the code each time. Solution: a single
`REFERENCE_PAGES` array, defined at the very top of the main script
(right after `"use strict"`, before Navigation setup):

```js
var REFERENCE_PAGES = [
  { id: 'surface-unit',   label: 'Surface Unit',          icon: '&#9881;',   sub: 'Geometry & types', json: 'surface-unit.json' },
  { id: 'tac',            label: 'Tubing Anchor Catcher', icon: '&#9875;',   sub: 'Anchor catcher',   json: 'tac.json' },
  { id: 'seating-nipple', label: 'Seating Nipple',        icon: '&#9679;',   sub: 'Profiles',         json: 'seating-nipple.json' },
  { id: 'fishing-tools',  label: 'Fishing Tools',         icon: '&#127907;', sub: 'Types & use',      json: 'fishing-tools.json' }
];
```

**To add a new reference page, add one entry to this array — nothing
else.** A `buildReferencePages()` IIFE (runs immediately, synchronously,
right after the array) generates for every entry: the drawer link
(appended into `#referenceDrawerLinks`, a placeholder `<div>` sitting
between the Tubing link and the Calculators group label), and the
full page `<section>` (with `content-{id}`/`stub-{id}` containers,
same placeholder markup as before). This runs BEFORE the Navigation
section captures `.drawer-link`/`.page` elements, so generated pages
are automatically included in nav wiring, home-grid click handling,
and deep-linking (`#surface-unit` etc.) with no special-casing needed.

The home grid (`homeItems`) now builds its reference-page cards via
`REFERENCE_PAGES.map(...)` instead of separate hardcoded entries —
fixed items (Rods, Tubing, the 3 calculators) stay hardcoded around
it. The fetch/render loop (previously a separate `genericPages` array
that duplicated the same 4 entries) now just iterates
`REFERENCE_PAGES` directly — one array, three consumers (drawer,
home grid, fetch loop).

**What this does NOT cover** (by design, explained to the user before
building): Rods and Tubing have dedicated rendering (dynamic field
tables, grade tabs, images) wired directly into the calculators, and
the 3 calculators have their own forms + calculation logic. Adding
one of those is still real development work, not a registry entry.
`_template.json`'s schema (text/kv/table/list/image/tabs blocks) is
what every `REFERENCE_PAGES` entry's JSON file uses — unchanged by
this refactor.

Tested end-to-end via jsdom with a real fetch stub: all 10 drawer
links generate in the right order, all 9 home cards generate, an
existing `surface-unit.json` loads and its stub hides correctly,
a page with no JSON file (`tac.json` absent) correctly keeps
showing its stub, Rods/Tubing (untouched dedicated pages) still work,
and click-to-navigate still works correctly after the refactor.

## TAC Overpull rebuilt as 3-method comparison + new Capacity Helpers calculator (added 2026-08-24)

### TAC Overpull: Baker + Don-Nan + WFD side by side
Replaced the single-method (Baker-only) TAC Overpull calculator with
all three methods from the user's uploaded `tacOverpull2.js`, run off
one shared form and shown side by side for comparison — the three
methods estimate the same physical quantity differently and will NOT
agree exactly; that's expected, not a bug to reconcile.

- **Baker** (`calculateBakerOverpull`) — same as before, just renamed
  params to the shared naming (`installFluidLevelFt`/
  `operatingFluidLevelFt` instead of the old
  `fluidLevelAtAnchorSetFt`/`workingFluidLevelFt`).
- **Don-Nan** (`calculateDonNanOverpull`) — new. Buoyancy force, piston
  effect, ballooning effect, temp effect, stretch constant → final
  force. Tubing OD/ID sourced from tubingData, same as Baker.
- **WFD** (`calculateWfdOverpull`) — new, and structurally different
  from the other two: it's a **chart/table lookup**, not a closed-form
  equation. Three embedded charts (A/B/C) per tubing size, each keyed
  by a rounded input (temp diff → nearest 10, fluid levels → nearest
  500). `mround()` + `lookupChart()` ported directly. This chart data
  (`WFD_CHART_A_X`, `WFD_CHART_BC_X`, `DEFAULT_WFD_CHART_TABLE`) has no
  tubing.json equivalent — it's fixed empirical reference data specific
  to this one method, so it stays embedded in the JS (same treatment
  as Baker's `PI_APPROX`/thermal coefficient constants).
- **`calculateAllTACOverpulls(inputs)`** runs all three, each wrapped
  in its own try/catch — if WFD's chart range is exceeded (fluid
  levels outside 500–10,000 ft, or temp difference outside 10–200°F),
  that method alone shows an inline "out of range" message while Baker
  and Don-Nan still compute normally. Verified this resilience
  explicitly: forced WFD out of range and confirmed Baker/Don-Nan
  still returned valid numbers.
- Form now has 3 cards: shared inputs (tubing size, X1/X2, T1/T2),
  Baker-specific inputs (fluid gradient, pump depth, gas pressure),
  Don-Nan-specific inputs (specific gravity, TAC depth, net liquid
  above install, operating fluid above pump, PSN depth, thermal
  expansion coefficient). WFD needs no extra inputs — noted in a
  `.note` under the form.
- Results: one comparison card (3 rows: Baker Pickup / Don-Nan Final
  Force / WFD Total Tension, each showing either a value or that
  method's error inline), followed by 3 breakdown cards (one per
  method, shown only if that method succeeded).

**Verified against exact source workbook examples** — all three
methods matched their documented expected values exactly (Baker:
12854.848830239003; WFD: 13100 exact; Don-Nan: 21943.46305488922,
matching to 9 significant figures — the ~2e-10 difference is
floating-point summation-order noise, not a formula discrepancy).

### New calculator: Capacity Helpers
Converted from the user's uploaded `capacityHelpers.js` — four small,
unrelated field calcs bundled on one sheet, implemented here as one
new page (`page-calc-capacity`) with a 4-tab layout (reuses the same
`.tabs`/`.tab-btn` pattern as the Rods page grade tabs): **TBG
Capacity**, **Annulus**, **Pump Displacement**, **PIP**.

- **TBG Capacity** (`calculateTbgCapacityHelper`) — sourced directly
  from `tubingData`'s existing `capacity_bbl_ft` field (no separate
  table needed — tubing.json already had this data).
- **Annulus Capacity** (`calculateAnnulusCapacity`) — casing size x
  tubing size x casing weight → capacity/ft. This table
  (`DEFAULT_ANNULUS_CAPACITY_TABLE`) has no tubing.json equivalent
  (it's casing-specific data with no existing JSON file) — kept
  embedded as fixed JS data, same treatment as the WFD charts. The UI
  has three interdependent selects: casing size and tubing size
  filter which casing weights are actually available for that combo
  (not every combo has every weight) — `capAnnUniqueValues()` +
  `refreshCapAnnWeightOptions()` handle the filtering, re-running on
  `change` of either size select.
- **Pump Displacement** (`calculatePumpDisplacement`) — standard API
  formula, stroke length × SPM × plunger size² × efficiency × 0.1166.
  No lookup table needed.
- **PIP** (`calculatePIP`) — blended fluid gradient from water cut +
  oil/water gradients, then × NLAP. Water gradient defaults to 0.433
  psi/ft but is editable per the source module's design (override for
  brine).

**Bug caught and fixed during testing**: casing/tubing size labels in
the annulus table contain a literal `"` character (e.g. `7"`, `3.5"`).
Building `<option value="7"">` directly breaks the HTML attribute —
the quote prematurely closes it, silently truncating the value to just
`7`. Fixed with a small `escAttr()` helper (`"` → `&quot;`) applied
when building those two option lists; confirmed via jsdom that
`option.value` now correctly round-trips to the real `7"` string (the
browser auto-decodes the entity) and the dependent weight filter +
final calculation both work correctly end-to-end.

**Verified against exact source workbook examples**: TBG capacity
(5.79 bbl @ 2-7/8"/1000ft), annulus capacity (25.24 bbl @ 7"CSGx3.5"TBG
@29#/1000ft), pump displacement (188.892 bbl/day), PIP (2191.725 psi)
— all matched exactly. Full jsdom regression pass afterward confirmed
Rods, Tubing, DHP, Unset TAC, TAC Overpull, and Capacity Helpers all
still render/calculate correctly together (drawer now has 11 links,
home grid has 10 cards).

## Header title as Home button (added 2026-08-24)
The topbar title/logo ("Rod Pump Handbook / Field Reference", visible
on every page) is now tappable — clicking it calls `goToPage('home')`,
same as tapping Home in the drawer menu.

Implementation: changed `.topbar-title` from a plain `<div>` to a real
`<button id="homeLink">` for proper semantics/accessibility (better
than a div with a click handler and no keyboard/screen-reader support).
Two things had to be explicitly reset because browsers apply default
button styling that would otherwise break the look:
- `background:none; border:none; padding:0;` — otherwise buttons get
  a visible chrome/border.
- `color:inherit; font:inherit;` — **this one actually matters**:
  buttons don't inherit text color/font from ancestors by default in
  most browsers, so without this override the title text would have
  silently rendered in the browser's default dark button-text color
  instead of white, even though nothing else about the layout looked
  wrong. Caught this via a computed-style check in testing before
  shipping (confirmed `rgb(255,255,255)`, not a dark default).

Tested via jsdom: navigated to Tubing, clicked the header title,
confirmed it returns to Home and updates the URL hash to `#home`.

## TAC Overpull: Don-Nan inputs auto-derived from Baker inputs (added 2026-08-24)
Per the user's request, the Don-Nan method's form no longer asks for
Specific Gravity, Net Liquid Above Install, Operating Fluid Above
Pump, PSN Depth, or Thermal Expansion Coefficient separately —
Don-Nan's card now has exactly ONE field, TAC Depth. Everything else
is derived in `runTacOverpullCalculation()` from the already-entered
Baker/shared inputs:
- `specificGravity` = `fluidGradientPsiPerFt` (Baker's fluid gradient
  value, reused as-is)
- `netLiquidAboveInstallFt` = `pumpDepthFt - installFluidLevelFt`
- `operatingFluidAbovePumpFt` = `pumpDepthFt - operatingFluidLevelFt`
- `psnDepthFt` = `pumpDepthFt`
- `thermalExpansionCoeff` — no field at all now; `calculateDonNanOverpull`
  already defaulted this to `0.0000069` when not supplied, so simply
  omitting it from the passed inputs achieves the same result with no
  function change needed.

Verified before making this change that `netLiquidAboveInstallFt` and
`operatingFluidAbovePumpFt` aren't actually used in the Don-Nan formula
math itself (only `specificGravity`, `tacDepthFt`, `psnDepthFt`, and
the shared fluid levels/temps are) — so `calculateDonNanOverpull()`
itself needed zero changes; only the UI/input-gathering layer changed.

Tested end-to-end: confirmed the five removed form fields are gone
from the DOM, filled in only the remaining fields (Tubing Size, X1,
X2, T1, T2, Fluid Gradient, Pump Depth, Gas Pressure, TAC Depth),
and confirmed the calculation still produces the exact known-correct
result set (Baker 12,855 / Don-Nan 21,943 / WFD 13,100 lbf) — since
the derived values (SG=0.4, NLAI=400, OFAP=5800, PSN=8000) match the
original verified test case exactly.

## Renamed "Capacity Helpers" → "Field Calculators" (2026-08-24)
Renamed everywhere: drawer link, page `<h1>` and `data-title`, home
grid card label, and internal code comments (function-block comment,
section divider comment, `maybeInitCalculators()` inline comment).
Page id (`page-calc-capacity`) and all internal function/variable
names (`calculateTbgCapacityHelper`, `calculateAnnulusCapacity`, etc.)
were left unchanged — only user-facing text and comments changed, so
this was a pure rename with no functional risk. Confirmed via jsdom
that the drawer link, page `<h1>`, and home grid card all show the
new name.

## Fixed currentAllowTensions physics in calculatePumpLoads (2026-08-24)
The per-taper "allowable tension" check in the Unset DH Pump
calculator was answering the wrong question. Old formula:
`currentAllowTension[i] = weightAbove(taper i, dry) + gradeRating[i]`
— this solves for max total surface hookload, ignoring buoyancy
entirely. But this calculator's actual purpose is max allowable
**overpull**, which needs a different quantity: how much extra
tension can be added at surface before taper i's own rated
connection is exceeded, given the (buoyed) weight already hanging
below it.

**Corrected formula**:
`currentAllowTension[i] = gradeRating[i] - buoyedWeightBelow(taper i)`,
where `buoyedWeightBelow(taper i)` = (taper i's own weight + every
taper below it + ALL K-Bar weight) × buoyancy factor
`(1 - 0.128 × spGravity)`. K-Bars are always included in every
taper's "below" sum since they sit at the very bottom of the string,
below every rod taper, regardless of which taper is being checked.
Buoyancy factor falls back to 1 (no correction) if `spGravity` isn't
supplied — same fallback behavior as the existing `buoyancyEffect`
output field, which uses the same `0.128 × SG` approximation
elsewhere in this function (unchanged).

Verified with three hand-calculated cases before shipping (dry/no
K-Bar, dry/with K-Bar, buoyed/with K-Bar) — all three matched
independently hand-computed expected values exactly, confirming both
the K-Bar inclusion and the buoyancy factor are applied correctly.
Also ran the fix through the actual DHP calculator UI end-to-end to
confirm no regressions elsewhere in the form/results flow.

## Annulus table expanded with 5-1/2" casing + short name change (2026-08-24)
User edited their own copy of `index.html` and pasted the diff back
for me to sync. Two changes applied:

1. **`DEFAULT_ANNULUS_CAPACITY_TABLE` expanded** — added 12 new rows
   for 5-1/2" casing (x 2-7/8", 2-3/8", and 3.5" tubing, 4 casing
   weights each: 14, 15.5, 17, 20 lb/ft). Existing 7"/9-5/8" rows kept
   unchanged. Note: 2-3/8" tubing isn't in `tubing.json` (which only
   has 2-7/8" and 3-1/2") — that's fine, the Annulus tab's size
   dropdowns are generated from this embedded table directly via
   `capAnnUniqueValues()`, not from tubingData, so a new tubing size
   here just works without needing a matching tubing.json entry.
   **Caveat for the user's attention**: their pasted message was cut
   off mid-value right after the 7" section's `capPerFt: .....` — I
   kept the existing 7"/9-5/8" rows as they already were rather than
   guessing at a truncated edit; flagged this to the user in case they
   changed something in that cut-off part that didn't make it across.

2. **Short name → "RodBook"** — updated `manifest.json`'s
   `short_name` (was "RPH") and the `apple-mobile-web-app-title` meta
   tag in `index.html` (was "Rod Pump Handbook") to match. These two
   are what show under the home-screen icon (Android/Chrome and iOS
   respectively) once installed. Left the header topbar text ("Rod
   Pump Handbook" / "Field Reference"), the manifest's full `name`
   field, and the browser tab `<title>` unchanged — "short name" is a
   specific PWA term for the space-constrained home-screen label, so
   only those two spots were touched. Flag if the visible in-app
   header text should change too.

Verified via jsdom: "5 1/2\"" now appears as a casing size option, the
dependent weight dropdown correctly shows all 4 weights for a
5-1/2"×2-3/8" combo, and the calculation returns the exact expected
capacity (17.77 bbl @ 17#/1000ft).

## "Unset" → "Unseat" rename + Unseat TAC equation update (2026-09-11)
User confirmed "Unseat" is the correct oilfield term (releasing a tool
from where it's seated/anchored) — both calculator names were renamed
throughout the UI: drawer links, page `<h1>`s, `data-title` attributes,
and home grid card labels. **Unset DH Pump → Unseat DH Pump** and
**Unset TAC → Unseat TAC**. This was user-confirmed for TAC specifically;
I proactively applied the same fix to DH Pump for consistency, since it
has the identical terminology issue (also sourced from a file originally
named `unseatDHP.js`). Internal ids/function names (`page-calc-unset-tac`,
`calculateUnseatTAC`, etc.) were left unchanged — only user-facing text.

**This was not just a rename — the user uploaded a revised `unseatTAC.js`
with real physics changes**, which `calculateUnseatTAC()` was rebuilt to
match exactly:

1. **Single fluid gravity, not two.** Previously took separate specific
   gravities for the tubing-internal fluid and the annulus/NLAP fluid.
   The revised model is explicit that this is a **slip-type TAC with
   open bore communication** — tubing and annulus fluid are
   hydraulically connected, so it's physically one fluid. Now takes one
   `fluidSpGravity` used everywhere (`wtFluid`, `bTub`, `bRod`).

2. **Tubing buoyancy (`bTub`) is now always wall-area-only**
   (`OD² − ID²`), regardless of hold/leak. Previously hold/leak switched
   between a full-OD² term and a wall-area term — the revised comments
   explain why that was wrong for this TAC type: with an open bore,
   annulus fluid always contacts the tubing ID right at the TAC
   regardless of what the pump/plug is doing below, so buoyancy is a
   purely geometric effect independent of the test result.

3. **Internal fluid column height is now optional/derived.** Previously
   a required direct input. Now: if omitted, derived from
   `tbgTestResult` — `hold` → full column down to TAC depth; `leak` →
   column runs from NLAP depth down to TAC depth only
   (`max(0, tacDepth − nlapDepth)`), reflecting that a non-sealing
   plug lets the internal level equalize down to the annulus level via
   U-tube effect. An explicit value can still be passed to override
   with a fresher field-measured level.

**UI changes to match**: the "Fluid @ TBG" and "NLAP @ CSG" cards
merged into "Tubing & Fluid" (one shared Sp. Gravity field) plus a new
"Internal Fluid Column (optional override)" card with a blank-by-default
input (`placeholder="auto"`) and explanatory note. Left blank, the
column height field is omitted from the inputs object entirely (not
defaulted to 0) so the calculator's own derivation logic runs — this
required care in `runTacCalculation()`: check `value !== ''` before
adding `columnHeightFt` to the inputs, rather than the usual
`parseFloat(...) || 0` pattern used elsewhere, since `0` is a
physically valid override value that must stay distinguishable from
"not provided". Results now also show which one happened
("8,000 ft (auto)" vs "4,500 ft (override)").

**Verified against the actual uploaded module directly** (not just
re-deriving formulas by eye): ran `require()` on the user's real
`unseatTAC.js` file with three cases (hold/auto, leak/auto, explicit
override) and compared against our adapted version. `columnHeightFt`,
`columnHeightWasOverridden`, and `bTub` matched exactly in every case.
`netForce`/`tubingMovementIn` showed a small constant offset
(~13 lbf) — traced this to a real, expected, and already-documented
data-source difference: our `rods.json` has 1" D78 rod weight as
2.89 lb/ft vs. the module's own hardcoded default table's 2.92 lb/ft.
Confirmed the exact offset arithmetically (`20 rods × 25 ft ×
(2.92−2.89) lb/ft` run through the buoyancy term) matched the observed
delta to 10+ decimal places — not a formula bug, just the established
"source from rods.json instead of each module's own table" design
choice already in effect for the other calculators.

## Reverted currentAllowTensions back to original formula (2026-09-11)
User asked to confirm/revert: "Max Allowable Overpull (Cond. A)" should
be `Min of (Allow. Tension + Wt above)` per taper — i.e., back to each
taper's own rated tension PLUS the dry weight of rod above it, matching
the source workbook's original I4:I6 convention exactly.

This **undoes** the 2026-08-24 buoyancy-based change (which computed
`rating - buoyedWeightBelow` instead). Current (and now final) formula:

```js
var currentAllowTensions = tapers.map(function(t, i){
  if(gradeTensions[i] === null) return null;
  var weightAbove = rodWeights.slice(0, i).reduce(function(a,b){return a+b;}, 0);
  return gradeTensions[i] + weightAbove;
});
```

No buoyancy factor, no K-Bar-below consideration in this specific
calculation anymore — plain dry weight above, plus the taper's own
rating. Verified against hand-calculated values before shipping
(2 tapers, no K-Bars, no buoyancy: taper 0 = 63,625 + 0 = 63,625;
taper 1 = 48,700 + 144.5 = 48,844.5 — matched exactly).

**Note for future sessions**: this value has now flipped conventions
twice (original → buoyancy-adjusted → back to original). If asked to
revisit this again, confirm with the user which physical question they
want answered before changing it — see the physics discussion in the
2026-08-24 entry above for the tradeoff between "max total surface
hookload" (this formula) vs. "max overpull margin accounting for
buoyancy" (the alternate formula), since both are legitimate answers
to different questions and the right one depends on how the user
wants to use the number.

## calculatePumpLoads: confirmed two-stage tension formula + always-wet weight (2026-09-11)
Discussed and confirmed the correct physics with the user before
implementing (see conversation) — this is now the final, agreed
formula, replacing the single-stage version from the previous entry:

**Stage 1 — Own Tension per taper** (rating minus everything at/below):
```
OwnTension[i] = Rating[i] - wet(weight of taper i + every taper below it + ALL K-Bars)
```

**Stage 2 — Max Allowable Tension per taper** (own tension plus everything above):
```
MaxAllow[i] = OwnTension[i] + wet(weight of every taper strictly above i)
```

**Headline** = `min(MaxAllow[i])` across all tapers, same as before.

**Rod weight is now ALWAYS wet (buoyed), never dry** — both the
"below" sum (stage 1) and the "above" sum (stage 2) are multiplied by
the buoyancy factor `1 - 0.128*SG`. If `spGravity` isn't supplied, it
defaults to 0, which naturally makes the buoyancy factor 1 (no
reduction) — same numeric effect as "dry" in that specific case, but
the formula itself always applies the wet-weight treatment rather than
conditionally skipping it.

K-Bars are included in every taper's "below" sum (stage 1) regardless
of which taper is being checked, since they always sit at the very
bottom of the string — confirmed via test that adding a K-Bar reduces
Own Tension for every taper by the same wet K-Bar weight.

Added a new `ownTension` field to each taper's result object
(previously only `gradeAllowTension`/rating and `currentAllowTension`/
final value existed). Per-Taper Breakdown table now shows all three:
Rating, Own Tension, Allow. Tension, plus a note line spelling out the
relationship for anyone reading the table cold.

**This is a confirmed final formula** (as of this session) — see the
worked 2-taper example in the conversation (with SG=1, no K-Bars:
Own Tension = [63403.512, 48604.516], Allow. Tension =
[63403.512, 48730.52], governing = 48730.52) which the actual
implementation matched exactly before shipping. Also verified the
K-Bar-affects-every-taper behavior separately.

## App version number added (2026-09-11)
Added `APP_VERSION` constant (currently `'1.1.0'`) near the top of the
main script, displayed in the footer on every page as "RodBook v1.1.0".
**Bump this string whenever a meaningful update ships** (new
calculator, formula fix, new page, etc.) — it's the only place this
needs to change; the footer reads it automatically via
`document.getElementById('appVersionLine').textContent = 'RodBook v' + APP_VERSION`.
No semantic versioning enforcement — just increment sensibly (patch
for fixes, minor for new features, matching this update which bumped
1.0.0 → 1.1.0 for the tension-formula fix + version feature itself).
