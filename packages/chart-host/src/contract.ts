// @bicharts/chart-host — the HOST CONTRACT the generated D3 code targets.
import type { ExportFormat, ExportNote, ExportTableService, SaveFileService } from "./exportTable";
//
// Single source of truth for: the render options surface, the interaction grammar
// (mark classes, the cross-filter event, container lifecycle slots), and the
// option defaults/clamps. Shared by the Power BI visual (which assembles
// options through resolveOptions) and any other host (MCP preview/contract, SDK),
// so a knob's default lives in ONE place instead of drifting across the visual, the
// archetype `||` fallbacks, and the MCP prose.
//
// Types and defaults only; the runtime (createChartHost) and the selection extraction
// live alongside them.
// The generated code is unchanged — this describes what it already expects.

/**
 * One place-role decision of a point map as data: shape-core's PointRoleFact, restated here because shape-core is a
 * build-time dependency a consumer never installs. A host words it with pointRoleFactText (hostText keys geo.role.*).
 */
export interface GeoPointRoleFact {
    kind: "refused" | "backfilled";
    role: "city" | "state" | "zip" | "country" | "lat/lon";
    column: string;
    reason: "low-match" | "short-digits" | "ambiguous-ca" | "country-values" | "replaced"
        | "no-coordinate-pair" | "one-country" | "not-country" | "matched";
    pct?: number;
    replacement?: string;
    /** On a flow map's top-level list, which end the decision was made at. */
    endpoint?: "origin" | "destination";
}

// Bump when the contract changes in a way a host must adapt to (semver). Stamped
// into the MCP integration contract so a caller can pin behavior.
// 1.2.0 (2026-08-02): gazetteer v2. GeoPointBinding gained mapKind; geoPoint gained
// ambiguousExamples; and ambiguousRows CHANGED MEANING — it now counts rows REFUSED
// (multiple possible matches, not plotted, null coordinates) where it used to count rows
// placed by a largest-city tie-break. Old generated code stays honest without changes:
// refused rows carry null coordinates, so its own off-map counting covers them.
// 1.1.0 (2026-08-02): GeoPointPrecision gained "country" for the World point map. Additive,
// but a host that switches exhaustively on the tier or holds its own Record<Precision, …>
// has a new case to handle — which is exactly what this version exists to announce.
export const HOST_CONTRACT_VERSION = "1.32.0";
// 1.32.0 (2026-12-23): A STYLE'S BACKGROUND AND TEXT COLOR. A chart's code can carry them on a header line (STYLE_PAGE_STAMP);
// createChartHost paints its container with the background and passes both as backgroundColor / themeBg and themeFg. High contrast
// turns the line off, and a host whose reader set this chart's background says so with backgroundPinned (new, optional), which
// keeps that background. A host that draws without createChartHost uses readStylePage, stylePageInForce and stylePagePainter.
// Additive: code without the line, and a host that ignores it, draw as before.
// Also in 1.32.0: A LOGO ON A DARK PAGE. createChartHost draws a white plate behind a picture the chart carries when too much of
// it would be lost on its background; the picture is never changed. On by default; logoPlate: false turns it off, onLogoPlate
// reports what it did, and a host that draws on its own calls applyLogoPlates from "@bicharts/chart-host/logo-plate".
// chartPageColor (new export) is the one color a chart's text and marks are judged on. Additive: a chart without a picture loads
// and draws exactly what it did.
// Also in 1.32.0: HOW DID THE DRAWING COME OUT? onLayoutCensus (new, optional) reports, after a render, how much text is cut or
// overlaps, how much of the frame the marks use, and whether a few extreme marks squeeze the rest: numbers only, never a label or
// a value. A host that draws on its own calls it from "@bicharts/chart-host/layout-census". Additive: a host that doesn't ask pays
// nothing.
// 1.31.0 (2026-12-18): NO AXIS PIN, DECLARED. NO_AXIS_PIN_ATTR on an element the chart draws says the chart needs no copy of
// its x axis pinned to the frame's edge while the page scrolls: a chart that stacks several panels and lets the page scroll
// (a one-column phone layout) has that axis in one panel only, and the copy lands over another. The host's pin pass then
// pins nothing and reports the reason "declared". Additive: a chart without the attribute is pinned exactly as before.
// 1.30.0 (2026-12-09): DECORATIVE ICONS. RenderOptions gains showDecorations (the reader's "Decorative Icons" setting, a boolean,
// default true) and countryFlags (column -> cell text -> a flag picture as an image from a data address), which a table helper
// draws beside a country's name. The HOST fills countryFlags: only while showDecorations is on and high contrast is off, and only
// for a column whose every non-blank value is a country (shape-core countryFlagColumns). Additive: absent, a table is as before.
// 1.29.0 (2026-11-26): A HOST CAN SIGN ITS EXPORTED WORKBOOKS. RenderOptions gains exportNote ({ text, url? }): one note cell the
// .xlsx carries in column A, under the table with one empty row between, so the table's range (its filter buttons, an Excel table
// or a pivot made over it) never takes it in. With a url the cell is a link. A CSV carries nothing: it has no place for a line
// that would not change the data a reader imports. Additive: absent or blank, a workbook is exactly as before.
// 1.28.0 (2026-11-18): A HOST CAN SAY WHAT ITS FILE SERVICE DOES. RenderOptions gains exportLabels ({ "<format>": "<catalog key>" }),
// for a host whose saveFile does something other than hand over a file: a spreadsheet add-in whose "xlsx" adds a sheet to the open
// workbook passes { xlsx: "d3.grid.export.new_sheet" }, and a chart draws the words that key names, in the reader's language. Only
// formats the host offers keep a label, and only a string; a chart ignores a key it does not know. Additive: absent, a chart names
// each format as before.
// 1.27.0 (2026-11-15): A SEGMENT'S TAGS REACH ITS CARD. RenderOptions gains segmentTags ({ "<segment name>": [{ tag, owner?,
// at? }] }), sent by a page that keeps campaign tags on customer segments, keyed by the segment's name. resolveOptions is a
// whitelist, and without the field the chart's read always took its empty fallback: no tag ever reached a card. Additive;
// absent means the page sends no tags.
// 1.26.0 (2026-11-14): A CHART CAN MODEL ON EVERY ROW AND SHOW ONLY THE ONES THE PAGE KEEPS. RenderOptions gains viewRows (the
// positions in data.rows the page's filters keep) and viewScope (what they keep, as filterScope says it), sent by a host whose
// page hands a chart EVERY row and the reader's picks beside them (BicChart's viewedBy). A churn risk rated only from the rows a
// joining-quarter pick left had too little follow-up to rate anyone; rated from every customer, the list shows the picked ones.
// Absent means no filter is active: every row is in view, as before.
// 1.25.0 (2026-11-12): A READER CAN KEEP A VIEW OF THEIR OWN. ViewStateService gains an optional `personal` store: the
// reader's own copy (a browser store on their machine, an app's per-user record). resolveViewState reads it before the
// durable store on a fresh viewing, so a person sees their own view and anyone without one sees the shared one;
// commitViewState writes it with exactly what the durable store gets, so "Reset view" clears both. viewStateIsPersonal
// derives the capability from the store. ResolvedViewState.source gains "personal", CommitViewStateResult gains
// `personalSaved`, and an error's `store` can read "personal": additive, but a host switching exhaustively on either
// union has a new case. A host that supplies no personal store behaves exactly as before.
// 1.24.0 (2026-11-05): A SELECTION THE DIM ALONE CAN'T SHOW IS OUTLINED. A diverging ramp's centre is a neutral just off
// the canvas and the dim pulls every other mark toward the canvas, so a selected region near the centre read the same as
// the dimmed ones. options.selectionGlyph gains "outline" (a stroke in the text colour around each selected area mark,
// drawn by the host over the chart) and "auto", now its default: an outline on a chart that declares a neutral-centre
// ramp, nothing elsewhere. options.mapSelectionGlyph ("outline" by default, or "none", "dot", "check") is the marker on a
// REGION MAP, a chart whose rows carry the region join column. onSelectionGlyphs can report mode "outline". A chart that
// is neither a region map nor on a neutral-centre ramp draws exactly as before under the defaults.
// 1.23.0 (2026-11-02): THE HOST SAYS WHAT FILTER NARROWED THE ROWS. A page filter is often applied to a chart's QUERY
// (a KPI deck whose query takes the picked country), so the rows arrive already narrowed and the chart cannot tell: it
// kept its region's title over one country's totals and ranked what the filter left. RenderOptions gains
// filterScope {field, values, label?}: the field the filter is on, the values it keeps as the reader reads them, and
// optionally the host's own phrase. A chart words it in its titles and comparisons ("North America · United States
// only", "rank 2 of 3 (United States only)"). React's BicChart sets it from its scopedBy filters while they are active.
// Additive: absent means the host says nothing narrowed the rows, and a chart that never reads it is unchanged.
// 1.22.0 (2026-11-02): A CHART CAN BE WORKED FROM THE KEYBOARD. Code whose header carries the keyboard stamp
// ("// bic:keyboard-marks", written by the server while its keyboard switch is on) gets its selectable marks made
// focusable by the host - one tab stop per chart, arrows to move, Enter or Space to select as a click does, Escape to
// clear - and RenderOptions gains keyboardMarks: true, so a chart or a helper drawing its own controls makes them
// focusable too. Additive: unstamped code is untouched and an older host simply ignores the stamp.
// 1.21.0 (2026-10-27): THE HOST SAYS WHAT IT HOLDS OF THE SELECTION. A filter that hides selected rows does not always drop
// them: Power BI keeps their identities, and the report goes on filtering by them while no mark can show them. RenderOptions
// gains hostSelection {rows, hidden, narrowed?}: the rows of THIS draw the host's selection holds, and how many held identities
// match no row of it. Between draws the host calls the container slot CONTAINER_SLOT_HOST_SELECTION with the same fact (after a
// selection settles). The row-set form of the refresh event gains keepHidden: a chart whose set means "what the reader holds
// among the rows in view" (a checkbox column) asks the host to carry the hidden held rows along instead of replacing them.
// Additive: a host that sends no fact leaves a chart mirroring the paint as before; a host that ignores keepHidden replaces.
// 1.20.0 (2026-10-23): A CHART CAN ASK FOR ITS NOTES AS DOTS. NOTE_STYLE_ATTR="dot" on the element holding a chart's
// marks (or on a mark) draws each host note there as one small dot at a fixed spot inside the mark's top-right corner,
// its label in the tooltip, instead of a badge moved clear of text - which, where marks sit edge to edge, landed on a
// neighbouring mark. Additive: a chart that declares nothing gets exactly the 1.19.0 badge.
// 1.19.0 (2026-10-23): A CHART CAN HAND ITS ROWS OUT AS A FILE. RenderOptions gains saveFile(file), the host's own way
// to keep a finished file (a page downloads it, a sandboxed visual hands it to its host's download service, a
// spreadsheet add-in writes it into the open workbook), and exportFormats, the formats that service takes. From them
// resolveOptions derives exportTable(table, format): a chart describes the columns and rows it shows, and chart-host
// writes the CSV or the .xlsx and gives it to saveFile. A host with no saveFile gets no exportTable and no
// exportFormats, so a chart offers no export. Additive: a host that sends neither gets exactly the 1.18.0 behaviour.
// 1.18.0 (2026-10-22): TWO HOST SERVICES A CHART MAY CALL. RenderOptions gains openUrl(url), which opens an address the
// host's own way (a sandboxed visual through its launchUrl, a spreadsheet add-in through its browser window), and
// copyText(text), which writes text to the reader's clipboard the host's own way and says whether it did. A chart
// draws a link, or offers copy, only where the service exists, and never logs an address. Additive: a host that
// sends neither gets exactly the 1.17.0 behaviour (links print as text, copy is not offered).
// 1.17.0 (2026-10-20): WHAT A LASSO DOES TO THE PAGE. RenderOptions.lasso gains effect: "filter" (the default)
// publishes the circled marks through the selection a click makes, so a page filter bound to the chart (React's
// `selects`) or a chart group follows with every circled key; "highlight" lights them inside the chart and
// publishes nothing, its clear included, so the rest of the page stays as it was. A filtering lasso on a chart
// whose selection reaches nothing outside it still highlights, and the host says so once in the console.
// Additive: a host that sends no effect gets exactly the 1.16.0 behaviour, and an older host ignores the field
// (it filters).
// 1.16.0 (2026-10-09): THE HOST LASSO, A ROW-SET SELECTION, AND A DRAG IS NOT A CLICK. RenderOptions gains
// lasso { capable, enabled, rowCap, actions }: the host draws one lasso/rectangle gesture over a chart whose
// server-sent capability says it may (capable) and whose reader has not switched it off (enabled, default on),
// below LASSO_ROW_CAP rows in view, and tells the chart with a DOM event on its container (llm-lasso). The
// cross-filter event llm-xfilter-refresh gains a third detail form, { rows, source }: a selection the chart
// computed, as row indices with no element to point at (XfilterRefreshDetail). And the host now ignores the
// click that ends a press which moved 5px or more, so a drag released over a mark no longer selects it and
// one released on empty canvas no longer clears the selection. Additive: a chart that sends neither form
// and a host that sends no lasso option behave exactly as before, and a host that predates the rows form
// does nothing with it, so the chart's own drawing still works and only the cross-filter is missing.
// 1.15.0 (2026-10-09): WHETHER EVERY ROW ARRIVED. RenderOptions gains dataComplete, rowsWithheld and
// rowsFilteredOut, host facts about the rows it handed over. dataComplete is false when rows the reader did
// not choose to remove never reached the chart (a row cap, a stalled load, a host memory ceiling, a query
// limit), true when none were cut, and ABSENT when the host does not know: absent is never true.
// rowsWithheld is how many rows such a cut left out, present only when exact; rowsFilteredOut is how many
// rows the reader's own filter hides inside the bound range, kept apart so it never reads as a cut. A chart
// that draws "only in this set" or a total can say its figures describe the rows that arrived. Additive:
// resolveOptions passes all three through untouched, and a chart that never reads them is unaffected.
// 1.14.0 (2026-10-07): A DECLARED SELECTION RULE. SELECTION_RULE_ATTR on an element the chart draws,
// with the value SELECTION_RULE_CLICKED_MARKS, says a selection lights exactly the marks the reader
// clicked (named by MARK_KEY_ATTR, else by their data-row-idx) and dims every other mark, even one
// whose rows all lie inside the selection. For a chart whose marks share rows, like a word cloud
// where every word shares a comment with many others, the default any-row rule lights most of the
// chart on one click. The cross-filter is unchanged; only the chart's own highlight follows the
// rule. Additive: a chart without the attribute is painted exactly as before.
// 1.13.0 (2026-09-29): NO ROW MARKS, DECLARED. NO_ROW_MARKS_ATTR on an element the chart draws says
// the chart, by design, draws no per-row data marks (a what-if predictor draws one model, not one mark
// per row), so a render with rows and no `.d3-mark` is not blank. Placed in the chart's WORKING path,
// never its no-data branch, so a chart that bails still reads as blank. Additive: a chart without the
// attribute is judged exactly as before.
// 1.12.0 (2026-09-24): CONTROLS. CONTROL_CLASS names an element a chart draws for the reader to
// WORK - a number box in the knob strip, a slider's hit area - rather than a mark. It carries no mark
// class and no row index, and a click inside one is neither a selection nor a click on empty
// canvas: the host's click delegation ignores it, so focusing a box to type does not drop the
// reader's filter. Additive: a chart without the class behaves exactly as before.
// 1.11.0 (2026-09-23): VIEW-ONLY KEYS. VIEW_ONLY_UI_STATE_KEYS names the view-state keys that record
// how the READER is looking at a chart (a 3D camera, a diagram's zoom and scroll) rather than a setting
// of the chart itself. A host whose durable store sits behind a "remember my view" switch drops these
// keys from that store when the switch is off, and keeps them for the session. One list, so a new
// view key is a one-word change every host reads. Additive: a host that ignores it persists them all.
// 1.10.0 (2026-09-17): CONTROL GESTURES ARE REPORTABLE. RenderOptions gains onControlChange, which a
// chart's own controls call when a READER works them (the segmented row today), so a host can log the
// gesture instead of inferring it from the view-state write that follows. Until then the visual logged
// that write and the add-in did not, so "the buttons do nothing" left no record in one host and an
// indirect one in the other. Additive and optional in both directions — a host that ignores it is
// unchanged, and a control whose host supplies nothing behaves exactly as before.
// 1.9.0 (2026-09-14): DATE CELLS AS THE DAY THEY NAME. RenderOptions gains dateCellsAreUtcDays: true when the
// host has re-anchored every date column that arrived at the reader's LOCAL midnight to the UTC midnight of
// its day (buildRenderPayload opts.utcDays), so a UTC read prints the cell's own day in every zone. A chart,
// or a date shim shipped inside one, must not re-anchor again when it is set. Additive: a host that does not
// set it leaves every chart exactly as it was, and a chart that never reads it is unaffected.
// 1.8.0 (2026-09-13): AUTOMATIC COLOUR SCALE + VALUE PLACEMENT. RenderOptions gains
// colorScaleAutoLow / colorScaleAutoHigh, which resolveOptions always fills (resolveAutoColorScale),
// so a chart reads `options.colorScaleLow || options.colorScaleAutoLow` and every host draws the
// same automatic ramp. Additive: a host assembling options WITHOUT resolveOptions must add the two
// fields for new charts to use them, and old charts never read them. createChartHost also gains
// onValuePlacementCensus, the audit of whether single-row dots sit at their values.
// 1.7.0 (2026-09-02): LIFT_SELECTED_CLASS. A chart whose marks REST below full opacity by design
// (a parallel-coordinates plot drawing every line at 0.38 so overplotting reads) may stamp
// `d3-lift-selected` on the group holding those marks; the shared stylesheet then paints a
// SELECTED mark in that group at full opacity instead of merely exempting it from the dim.
// Without the declaration nothing changes: the affordance has always been dim-only, and on a
// pale-by-design chart that left the selected marks at 38% - indistinguishable from dimmed.
// Declared by the CHART, per group, rather than switched on per chart type by the host, so
// alpha that is an ENCODING (a depth cue, a hierarchy level) is never flattened by accident and
// a second chart type opts in with one class on its own archetype. Additive.
// 1.6.0 (2026-09-02): VIEW-STATE PROVIDERS. `createChartHost({ viewState })` takes a
// ViewStateProvider — load()/save() — and binds it to the options.uiState / options.setUiState
// pair generated code already speaks. Additive and invisible to generated code, which is the
// point: WHERE a chart's resting view-state lives is a property of the HOST (a report file, a
// workbook, a browser session, nowhere at all), and it was previously either hard-coded here as
// a session store or handed in as a raw function pair by the one host that happened to persist.
// Naming the seam means each host implements its own instead of it being reinvented per feature —
// the 3D scatter's camera is the second thing to want this after a Tabular chart's sort, and will
// not be the last. A caller supplying its own uiState/setUiState pair still wins outright; a
// caller supplying neither still gets the 1.5.0 session store, now spelled
// sessionViewStateProvider(container).
// 1.5.0 (2026-08-29): SESSION VIEW-STATE. A host that supplies no setUiState now gets one,
// backed by a store parked on the CONTAINER (CONTAINER_SLOT_UI_STATE). Additive, and invisible
// to generated code, which already reads options.uiState / options.setUiState - but it is what
// lets a chart's resting knob, base date or focus path survive a host that destroys and
// re-creates itself on the same element every draw. The Excel add-in does exactly that, on
// every resize and every cell edit, so until now any such state reset whenever the pane moved.
// A caller supplying its own pair (the Power BI visual, which persists into the report) wins
// outright and is untouched.
// 1.4.0 (2026-08-04): __geoPrecision__. Point-map payloads gain a per-row column naming
// the tier that placed each row ("latlon" | "city" | "zip3" | "state" | "country", null
// when unplaced). Additive - the aggregate geoPoint counts are unchanged - but it is what
// lets a MARK disclose that it is not where its own row names: a country-tier row sits on
// the country largest city, so Inverness drew on London, stacked under the real London row
// with a tooltip reading as exact. A host on 1.3.0 simply ignores the extra column.
// 1.3.0 (2026-08-03): planTrivialChart. Additive - a host can now ask whether a dataset
// has exactly one defensible chart (a single value, a single categorical column, a single
// numeric column) and render it locally instead of paying for a generation. Nothing
// existing changes; the version moves so a caller pinning the contract can tell whether
// the API is present.

// The coarsest geocoding tier a point map used. Declared HERE, not imported from
// @bicharts/shape-core, because this type is part of chart-host's PUBLIC surface: shape-core
// is a build-time devDependency (its code is bundled in), so a consumer never installs it and
// a `.d.ts` importing from it would dangle. That bug shipped in the first packed build and
// went unnoticed because the test app had `skipLibCheck: true`, which skips .d.ts checking
// entirely. The two declarations are kept identical by a test in this package.
export type GeoPointPrecision = "latlon" | "city" | "zip3" | "state" | "country";
/** Every valid tier, ordered most precise → coarsest. Runtime form of GeoPointPrecision. */
export const GEO_POINT_PRECISIONS: readonly GeoPointPrecision[] =
    ["latlon", "city", "zip3", "state", "country"] as const;

/** Which point-map's gazetteer rows a lookup runs against (v2 unified table, 2026-08-02:
 *  one list, per-row map-kind flags). Duplicated from shape-core for the same reason as
 *  GeoPointPrecision above — public surface must not dangle on a bundled devDependency —
 *  and held identical by the same anti-drift test. */
export type GeoMapKind = "north-america" | "world";

// ---- Interaction grammar (what generated code emits; the host binds to these) ----

// CSS classes the generated code stamps on marks.
export const MARK_CLASS = "d3-mark";                 // a data mark
export const LEGEND_MARK_CLASS = "d3-legend-mark";   // a legend swatch (also filterable)
export const AXIS_FILTER_CLASS = "d3-axis-filter";   // an axis/scrubber tick (union of row idxs)
// A DECLARATION, not a mark: stamped by the chart on a GROUP (or a mark) whose members rest
// below full opacity by design. The selection affordance is dim-only - a selected mark is
// merely exempt from the dim - which leaves a pale-by-design mark looking dimmed when it is
// the one thing selected. Inside a declared group a selected mark is lifted to full paint.
// Per group, so a chart can protect an alpha ENCODING elsewhere on the same canvas.
export const LIFT_SELECTED_CLASS = "d3-lift-selected";
// A reader-operated control inside the chart (a number box, a slider). Never a mark: a click inside
// one selects nothing and clears nothing. See isInsideControl.
export const CONTROL_CLASS = "lch-control";

// The attribute each filterable mark carries: comma-joined __rowIdx__ values,
// frame-scoped for animated charts.
export const ROW_IDX_ATTR = "data-row-idx";

// HOW A NOTE ON A MARK LOOKS. By default a host's note (ChartHostConfig.annotations) is a badge carrying its label,
// moved clear of the chart's text. A chart whose marks sit edge to edge (a tile grid) stamps NOTE_STYLE_ATTR="dot" on
// the element holding them, or on a mark: each note there is one small dot at a fixed spot inside the mark's top-right
// corner, never moved onto a neighbour, its label read in the tooltip. A note whose label is a count (1 or more) draws
// that number in the same corner where the mark holds it clear of the mark's text, and stays a dot elsewhere.
// The nearest declaring element decides.
export const NOTE_STYLE_ATTR = "data-bic-note-style";

// HOW A SELECTION LIGHTS THE CHART'S OWN MARKS. By default a mark is drawn selected when ANY of the
// rows in its data-row-idx list is selected: a legend swatch and its series light together, and a
// bar lights when a click elsewhere selects any of its rows. A chart whose marks SHARE rows declares
// the other rule by stamping SELECTION_RULE_ATTR="clicked-marks" on an element it creates (its own
// <svg> is the natural place; any element inside the container counts):
//   - while a selection exists, exactly the marks the reader clicked are drawn selected, and every
//     other mark is dimmed, even one whose rows all lie inside the selection;
//   - a mark's identity is its MARK_KEY_ATTR (a stable per-mark name, such as the word itself), or
//     its data-row-idx list when it carries none;
//   - Ctrl/Cmd/Shift-click adds that mark to the clicked set or takes it off; a clear empties it;
//   - a selection the reader did not click here (restored, or handed in by the host) lights the
//     marks whose rows EQUAL the selection exactly, and when no mark does, falls back to any-row.
// The cross-filter sent out is the same under both rules: only this chart's highlight differs.
// See planSelectionPaint in selection.ts, which every host paints through.
export const SELECTION_RULE_ATTR = "data-lch-sel-rule";
export const SELECTION_RULE_CLICKED_MARKS = "clicked-marks";
export const MARK_KEY_ATTR = "data-mark-key";
/** "1" on a mark that is CALCULATED (a fitted curve, a forecast, a simulated value): it has no rows of its own, whatever its
 *  data-row-idx says, which may stay for selecting. A host that lists the rows behind a mark says so instead of listing. */
export const CALCULATED_MARK_ATTR = "data-lch-calculated";

// A DECLARATION, not a mark: present on any element the chart drew, it says this chart draws no
// per-row data marks by design, so zero marks against a full table is its normal picture rather than
// a blank render. The chart stamps it in its working path (after its has-rows check), never in its
// no-data branch - so the declaration itself is evidence the chart got past its own guards. It lives
// on an element the chart CREATES, not on the host's container, so it can never outlive the render
// that drew it.
export const NO_ROW_MARKS_ATTR = "data-lch-no-row-marks";

// THE CHART NEEDS NO AXIS PIN: stamped on an element the chart draws when its scrolling page is not one plot with one axis
// (several stacked panels, each with its own scale). The pin that keeps an x axis on screen while rows scroll then stays off.
// Absent, the pin runs as it always has.
export const NO_AXIS_PIN_ATTR = "data-lch-no-axis-pin";

// THE CHART'S OWN <svg>, when it draws more than one: stamped on the svg that IS the picture. A chart
// that mounts several - a carousel's front face beside the faces peeking at each side - is otherwise
// read by its FIRST svg in document order, and the thumbnail and the frame grow then act on a peek.
// Absent, everything that looks for the chart's svg takes the first one, as it always has.
export const SNAPSHOT_SVG_ATTR = "data-lch-snapshot";

// Bubbling CustomEvent a chart dispatches on its container when its own selection
// changes (e.g. a scrubber period). detail = { clear:true, source } | { mark, source } | { rows, source }.
//   clear - the chart's selection was cleared.
//   mark  - an element the chart drew (an axis or scrubber tick) carrying data-row-idx: the host reads
//           the rows off it, and treats it as the tick that anchors the selection's affordance.
//   rows  - a selection the chart COMPUTED (a region the reader drew, a range they brushed), carried as
//           row indices with no element to point at. Untrusted: the host keeps whole non-negative
//           numbers, each once, up to a cap (validRowSet in selection.ts), and an empty array is a
//           clear. Like `mark`, it is the chart's own selection, so an empty click on the canvas calls
//           the container's __llmXfClear slot first. dispatchRowSet in selection.ts fires it.
// A host that predates the rows form sees neither clear nor mark and does nothing: the chart's own
// drawing still works and only the cross-filter is missing, which is a capability difference and not
// something a version number can tell.
export const XFILTER_REFRESH_EVENT = "llm-xfilter-refresh";
/** What the event carries. `source` names who selected ("user" when a reader's gesture did); the host
 *  passes it on to its subscribers, and "chart" stands in when it is absent. */
export type XfilterRefreshDetail =
    | { clear: true; source?: string }
    | { mark: Element; source?: string }
    | { rows: readonly number[]; source?: string; keepHidden?: boolean };

/**
 * WHAT THE HOST HOLDS OF THE SELECTION (1.21.0), as RenderOptions.hostSelection on a draw and as the argument of the
 * CONTAINER_SLOT_HOST_SELECTION slot between draws. Untrusted on the chart side like every option: rows are this draw's
 * row indices (whole, non-negative), hidden a count.
 */
export interface HostSelectionFact {
    /** Row indices of this draw's data the host's selection holds, ascending. */
    rows: readonly number[];
    /** Held identities that match no row of this draw: a filter hid them, and the host still filters by them. */
    hidden: number;
    /** Set when the host kept fewer identities than a publish gave it. */
    narrowed?: { published: number; kept: number };
}
export const CONTAINER_SLOT_HOST_SELECTION = "__lchHostSelection";   // the chart sets it; the host calls it with a HostSelectionFact

/**
 * THE PAGE FILTER THAT NARROWED THIS CHART'S ROWS BEFORE THEY ARRIVED (1.23.0), as RenderOptions.filterScope. Untrusted
 * on the chart side like every option: resolveOptions keeps values to non-blank text, each once.
 */
export interface FilterScopeFact {
    /** The field the filter is on, as the reader knows it ("Country"); "" when the host can't name it. */
    field: string;
    /** The values it keeps, as the reader reads them ("United States"); never empty. */
    values: string[];
    /** The host's own phrase for the whole filter ("the two neighbours"), used instead of one made from the values. */
    label?: string;
}

// Lifecycle slots the generated code sets on the container; the host calls/reads them.
export const CONTAINER_SLOT_ANIM_STOP = "__llmAnimStop";           // call before unmount/re-render
export const CONTAINER_SLOT_XF_CLEAR = "__llmXfClear";             // call to clear the chart's selection
export const CONTAINER_SLOT_INITIAL_XF_MARK = "__llmInitialXfMark"; // a mark to apply as the initial filter

// Session view-state, parked on the container by the HOST (not by generated code) when the
// caller supplies no setUiState. The element outlives the host object in every re-creating
// host, so the element is where a session's resting state belongs. See HOST_CONTRACT_VERSION
// 1.5.0 and the store install in createChartHost.
export const CONTAINER_SLOT_UI_STATE = "__lchUiState";

// Where the reader had the container scrolled, parked on the CONTAINER by the HOST for the same
// reason: taken just before the container is cleared, consumed by the next render's fit, and
// restored only when the same chart is back (a ScrollMemory, see fit.ts).
export const CONTAINER_SLOT_SCROLL = "__lchScroll";

// The element a table frame scrolls its rows in. A table keeps its header in view by scrolling an
// element of its OWN, so the container never scrolls and the memory above has nothing to keep: the
// host also remembers the offsets of every element carrying this class, in document order, and puts
// them back on the same chart's next draw. It is the class the table frame helper has always given
// that element, so every table drawn by code written before this existed is covered as it is.
export const TABLE_SCROLLER_CLASS = "lch-table-body";

// The marks lit under a declared "clicked-marks" rule and the selection they were lit for (a
// ClickedMarks), parked on the container by the HOST for the same reason as the view-state above:
// a host that re-creates itself on the same element keeps which word the reader clicked.
export const CONTAINER_SLOT_CLICKED_MARKS = "__lchClickedMarks";

// The geometry this draw was given (options.geo), or null: parked by the HOST, so that what stands beside the chart knows which
// places the map can show at all.
export const CONTAINER_SLOT_GEO = "__lchGeo";

// Rows the drawing holds and no mark can name, on any element of the chart: their __rowIdx__ numbers ("3,17"), as for points that
// fall outside a map of one continent; or "paged", when they are on a table's other pages. Anything else says nothing.
export const ROWS_UNMARKED_ATTR = "data-lch-rows-unmarked";
export const ROWS_UNMARKED_PAGED = "paged";

// VIEW-ONLY view-state keys (contract 1.11.0): how the reader is LOOKING at the chart, not a
// setting of it. `camera` is the D3 3D chart's orbit; `llmZoom` is a Mermaid diagram's zoom and
// scroll, written by d3.llmMermaid's zoom pad. A host with a "remember my view" switch leaves
// these out of its durable store when the switch is off (the Power BI visual's report file).
export const VIEW_ONLY_UI_STATE_KEYS: readonly string[] = Object.freeze(["camera", "llmZoom"]);

/** The bag with every view-only key removed: what a host persists when the reader has not asked
 *  for their view to be remembered. Returns the SAME object when there was nothing to remove. */
export function withoutViewOnlyKeys<T extends Record<string, unknown>>(bag: T): T {
    if (!bag || typeof bag !== "object") return bag;
    if (!VIEW_ONLY_UI_STATE_KEYS.some(k => Object.prototype.hasOwnProperty.call(bag, k))) return bag;
    const out: Record<string, unknown> = { ...bag };
    for (const k of VIEW_ONLY_UI_STATE_KEYS) delete out[k];
    return out as T;
}

/**
 * WHERE A CHART'S RESTING VIEW-STATE LIVES between draws (contract 1.6.0).
 *
 * Generated code never sees this. It keeps reading `options.uiState` and calling
 * `options.setUiState(bag)`; `createChartHost` is what binds that pair to a provider. The seam
 * exists because the answer genuinely differs per host: a Power BI visual persists into the
 * report file so every viewer lands on the author's view, an Excel add-in persists into the
 * workbook that travels with the sheet, a React page has only the session, and a static preview
 * has nowhere at all. Before this, the first of those was a raw function pair passed by one
 * caller and every other host got a session store hard-coded in the host runtime.
 *
 * IMPLEMENTORS: `load()` must never throw and returns `{}` when nothing is stored — a chart must
 * never be blocked from drawing by a storage failure. `save()` takes the WHOLE new bag (REPLACE
 * semantics, matching setUiState) and MAY DEBOUNCE; a drag emits hundreds of repaints and no
 * host's persistence layer is a frame buffer.
 *
 * READERS: whatever comes back is UNTRUSTED. It may have been written by a previous generation of
 * the chart, by a different chart on the same element, or by a person editing a file. Validate and
 * clamp every value you read; a key you do not recognise is not an error, it is someone else's.
 */
export interface ViewStateProvider {
    /** The stored bag, or {} when there is none. Never throws. */
    load(): Record<string, unknown>;
    /** Replace the stored bag. May debounce internally. */
    save(next: Record<string, unknown>): void;
}

// ---- Selection AFFORDANCE (what a selection LOOKS like) ----
//
// Generated code emits marks; it never styles the selected state — that is the host's
// job, because only the host knows what is selected. The Power BI visual has always
// done this by toggling two classes and dimming the rest through a CSS custom property
// (the visual injects the rules and sets the property). These
// constants name that SAME grammar so any other host produces the same affordance
// instead of inventing one — a chart should not look different because of where it runs.
// A drift test on the visual's side asserts these literals still match its CSS.
export const HOST_CONTAINER_CLASS = "bic-chart-host";        // stamped on every hosted container
export const SELECTION_ACTIVE_CLASS = "lch-has-selection";   // on the container while a selection exists
export const MARK_SELECTED_CLASS = "lch-mark-selected";      // on each mark in the selection
export const MARKS_INERT_CLASS = "lch-marks-inert";          // on the container while a click on a mark selects nothing
export const ACTIVE_TICK_CLASS = "lch-tick-active";          // on the axis tick / group header driving the selection
export const DIM_OPACITY_VAR = "--lch-dim-opacity";          // unselected-mark opacity (visual default 0.25)
export const DIM_OPACITY_DEFAULT = 0.25;
export const DIM_OPACITY_MIN = 0.01;                          // the least a host may dim to (options.dimOpacity)

// How far apart (CIEDE2000) two category colours must be, measured on the colour as PAINTED: each blended at its own
// opacity over the page. Set by eye on small points, thin lines and narrow bars. Marks a selection dims are exempt: the
// dim encodes the selection, not the category. The category-colour census reports the pairs under it as a finding; it
// never repaints, since where a chart places its categories on a palette is the chart's own choice.
export const CATEGORY_DELTA_E_FLOOR = 25;

// ---- PERIOD vs CATEGORY: the two things `.d3-axis-filter` means ----
//
// The class is worn by BOTH a scrubber's period tick and a plain row / column / group
// header, and the two want OPPOSITE feedback. A category tick is the reader nominating
// marks, so the marks dim as they would for any selection. A PERIOD tick narrows TIME,
// and the chart already shows that period by being on the frame — dimming by time paints
// shades that exist in no legend (on an animated choropleth a no-data region at 25% over
// white rendered LIGHTER than plain land and read as a bogus bottom-of-scale value).
//
// The trait that separates them is whether the chart owns a TIMELINE, and the container
// slots above already carry that signal: the shared scrubber helper stamps
// __llmXfClear / __llmAnimStop on the container it is handed, and a static chart stamps
// neither. So "is this tick a period?" is answered by the chart, not by where the click
// landed — a question any host can ask, in any environment.
//
// Both pure, and exported so a host painting its own affordance reaches the same verdict
// instead of re-deriving one. A host that gets this wrong is not cosmetically off: it
// either dims a timeline (the ruling above) or leaves a category click with no visible
// effect at all, which reads to the user as "the axis labels are not clickable".
export function chartOwnsTimeline(container: any): boolean {
    return !!container
        && (!!container[CONTAINER_SLOT_XF_CLEAR] || !!container[CONTAINER_SLOT_ANIM_STOP]);
}

export function periodTickSuppressesFeedback(isAxisTick: boolean, ownsTimeline: boolean): boolean {
    return isAxisTick && ownsTimeline;
}

// ---- Option defaults / clamps (mirrored by the archetype `||` fallbacks) ----
export const ANIM_PLAY_SPEED_DEFAULT = 1000;
export const ANIM_PLAY_SPEED_MIN = 250;
export const ANIM_PLAY_SPEED_MAX = 5000;
// Loop-restart delay: seconds resting on the overview between auto-play passes.
// 0 is a meaningful value ("restart immediately") and a very large value means
// "play once per viewing" — both documented behaviors, hence a floor but no cap.
export const ANIM_LOOP_DELAY_DEFAULT = 3;
export const ANIM_LOOP_DELAY_MIN = 0;
export const ANIM_MAX_IDEAL_FRAMES_DEFAULT = 60;
export const ANIM_MAX_IDEAL_FRAMES_MIN = 3;
export const ANIM_MAX_IDEAL_FRAMES_MAX = 500;
// The animation options by NAME, as one list, in the order a settings surface shows them. A host
// that exposes or documents these knobs iterates this instead of typing its own copy: a hand-kept
// list of seven names is exactly how an integration guide came to describe six of them, and how a
// host can add a knob to its pane and forget to clear it when the reader puts it back to default.
// `satisfies` keeps every entry a real RenderOptions field, so a rename breaks the build here.
export const ANIMATION_OPTION_KEYS = [
    "animAutoPlay", "animPlaySpeedMs", "animLoopDelaySec", "animStopAtEnd",
    "animMaxIdealFrames", "animTimelineStyle", "animRowMotion", "filtersDuringPlay",
] as const satisfies readonly (keyof RenderOptions)[];
// Outlier clamp for colorScaleScope="self": the diverging domain's half-width is the
// Nth percentile of |relative change| across all region-frame pairs (not the raw max),
// so one runaway region can't flatten everyone else's contrast to nothing. Deliberately a
// SETTING rather than a hardcoded 95 (2026-07-25): a percentile is a judgement about the
// data, and the person looking at the data is better placed to make it than we are.
// Floored at a minimum spread in resolveOptions so a near-flat dataset doesn't amplify
// noise to full saturation.
export const COLOR_SCALE_SELF_CLAMP_PCT_DEFAULT = 95;
export const COLOR_SCALE_SELF_CLAMP_PCT_MIN = 50;
export const COLOR_SCALE_SELF_CLAMP_PCT_MAX = 100;

export type TimelineStyle = "" | "line" | "boxes";
export type RowMotion = "arc" | "straight";
// Card-deck flip controls. "" means "not specified", which is what a client too old to send
// the option looks like — resolveOptions derives it from the legacy flipSync boolean so a
// cached chart keeps behaving exactly as it did. See RenderOptions.flipMode.
export type FlipMode = "" | "single" | "all" | "both";
export const FLIP_MODE_DEFAULT: FlipMode = "both";
// The dwell a chart that pages through faces clamps a non-zero flipIntervalMs to, so a stray small
// number cannot strobe. Stated here for panes and validators; the CLAMP itself stays chart-side
// (resolveOptions passes the value through intact), and 0 - manual only - sits outside it.
export const FLIP_INTERVAL_MIN_MS = 500;
export const FLIP_INTERVAL_MAX_MS = 120_000;
// WHICH WAY A FACE TURNS, for ANY chart that turns between faces - a card deck, a carousel, whatever
// turns next. It names the direction the face MOVES, never an axis: "horizontal" turns side to side (a
// deck's card narrows to a line and opens again; a carousel's neighbours peek left and right),
// "vertical" turns top to bottom (the card flattens; the neighbours peek above and below). Every chart
// that predates the option turns side to side, which is why that is the default.
export type FlipDirection = "horizontal" | "vertical";
export const FLIP_DIRECTION_DEFAULT: FlipDirection = "horizontal";

// HOW ONE FACE OF A CARD GIVES WAY TO THE NEXT, on a deck of cards. The old face stays in sight until
// the new one has replaced it. "flip" is the default and what every deck did before the option existed.
// slide and flip follow flipDirection; wipe and drop always run top to bottom.
export const CARD_TRANSITIONS = ["fade", "slide", "wipe", "flip", "zoom", "drop", "door", "rise", "scatter", "decode", "board", "marquee"] as const;
export type CardTransition = typeof CARD_TRANSITIONS[number];
export const CARD_TRANSITION_DEFAULT: CardTransition = "flip";

// What to do with rows a gazetteer could not place exactly: draw the mark at the coarse
// position anyway (the default), roll them into the coarser area they DID resolve to, or draw
// no mark for them. "skip" is skip DRAWING only - every total, average, legend entry and
// cross-filter selection still counts those rows, because dropping them from the data would
// quietly change the numbers on screen.
export type ApproximatePositions = "mark" | "aggregate" | "skip";
export const APPROXIMATE_POSITIONS_DEFAULT: ApproximatePositions = "mark";

// What a point map draws where its points crowd: "merge" draws numbered stacks that split as the
// reader zooms in, "fade" draws small see-through marks and says so in a note, "all" draws every
// point at full size. "merge" is the default. A chart reads an absent value (a host older than this
// option) as "fade", and a server that does not merge draws "merge" as "fade" too.
export type CrowdedPoints = "merge" | "fade" | "all";
export const CROWDED_POINTS_DEFAULT: CrowdedPoints = "merge";

// Whether a value axis must contain zero. "zero" forces it in; "fit" (the default) fits the
// data; "auto" fits only where the marks do not encode magnitude by LENGTH. The distinction
// exists because a forced zero is honest for bars and wasteful for lines: a series between 720
// and 1,490 drawn from 0 spends more than half its panel below anything the chart is about, and
// on a difference chart the crossings - the subject - flatten into the top third. A bar is the
// other case: its length IS the number, so a floating baseline lies, and a chart whose marks are
// bars keeps its floor whatever this says.
export type ValueAxisBaseline = "zero" | "fit" | "auto";
export const VALUE_AXIS_BASELINE_DEFAULT: ValueAxisBaseline = "fit";

// Whether a chart may give a lag or a cycle a CALENDAR NAME - the "wk" tag on lag 7 of a
// correlogram, "Lag 12 - annual", a period rule on a cycle plot. A lag is a count of
// OBSERVATIONS, and it means "one week" only when every step in the series is exactly one day, so
// the claim is a measurement rather than a label. "auto" (the default) lets the chart make it only
// where it has PROVED both halves: the sampling grid is even - every gap between consecutive
// timestamps equal - AND the lag is a genuine local peak clearing the significance band. "always"
// names the inferred period even on an uneven grid, for the reader who knows their weekday-only
// series carries a weekly cycle and wants it marked regardless. "never" suppresses period naming
// outright.
//
// Genesis (release-tests page "200 D3 group 3", 2026-09-04): a 44-point api-latency ACF over a
// BUSINESS-DAY grid - gaps of 1 day four times a week and 3 across the weekend - was drawn with
// its x-axis titled "Lag (days)" and lag 7 tagged "wk". Both were false. Seven observations there
// span nine or eleven calendar days; that series' week is FIVE observations; and the ACF was a
// smooth monotone decay (.909 .834 .733 .660 .586 .538 .475 ...) with no spike at lag 7 or
// anywhere else, so the tag announced a weekly cycle that the data does not contain. The archetype
// had asked the model for a SEASONAL_PERIOD literal under the comment "12 monthly, 7 daily, 4
// quarterly" - a calendar word standing where a measurement belongs. The chart now measures the
// grid itself, from timestamps it already holds, and this knob only says what to do with the
// answer.
//
// LIVE, like valueAxisBaseline and maxMapPoints: whether an annotation is ASSERTED is a drawing
// decision, not a generation decision, so a cached chart honours a change of mind with no
// regeneration - which on a freemium tier is the difference between changing your mind and
// spending a credit.
export type SeasonalMarkers = "auto" | "always" | "never";
export const SEASONAL_MARKERS_DEFAULT: SeasonalMarkers = "auto";

// How many points a point map plots before it stops being offered, and what a cached map caps
// itself at when it draws. A host that has a setting passes it; one that does not gets THIS, so
// every host - and every chart whose own code carries an older fallback - agrees on one number.
// 2000 (2026-09-12): an earthquake table of 1,100 epicentres sat just past the old 1000, which
// was sized for a 60,000-row postcode column rather than for a table anybody would call a map.
export const MAX_MAP_POINTS_DEFAULT = 2000;

// Colour Scale Scope for animated continuous scales: "" = ONE global domain over
// every period (default; a colour means the same value in every frame); "frame" =
// re-scale each keyframe to its own min-max (in-frame contrast lens; the chart must
// redraw + relabel the colorbar per frame); "self" = diverging change-vs-own-average
// (2026-07-25 — encodes MOVEMENT rather
// than magnitude: each region's colour is its relative deviation from ITS OWN mean
// across all periods, so a small region's big swing reads as strongly as a large
// region's). Unknown values fail open to global.
export type ColorScaleScope = "" | "frame" | "self";

// The object handed to a generated render(container, data, options). Host-computed
// fields (geometry, theme, closures) are supplied by the caller; the knob fields
// carry the defaults/clamps applied by resolveOptions.
export interface RenderOptions {
    width: number;
    height: number;
    // The host's colors, in its order. One the page nearly hides (contrast under 2) arrives stronger, in the same hue; never on a
    // white page or in high contrast (themeColorsOnPage.ts).
    palette: string[];
    // Geo choropleths: {count, examples} of unresolved regions, and `distinct`, the exact number of distinct
    // unresolved values (examples stops at 8, so a note can say "Dalian, Ningbo, Yantian and 9 more"); absent from
    // an older host, where a chart says "8 or more". Then the geometry FeatureCollection (feature.id = the __geoIso__ join code).
    geoUnmatched?: { count: number; examples: string[]; distinct?: number } | null;
    geo?: any;
    // POINT maps drawing from resolved place names (__geoLat__/__geoLon__ present).
    // `precision` is the COARSEST tier any row needed — "latlon" (real coordinates),
    // "city", "zip3" (a whole 3-digit ZIP prefix) or "state" (a whole state/province) —
    // so the chart can say what it actually plotted rather than implying exact positions.
    // `unplaced` feeds the off-map annotation; `ambiguousRows` counts rows whose name matched
    // several places and were therefore NOT plotted (null coordinates) - refused since the
    // v2 gazetteer (contract 1.2.0), never placed by a tie-break. Null on every other chart.
    // `rolesBackfilled` / `rolesRefused` report what the ROLE resolution did to the
    // binding it was handed. The codegen response names which column is the city, the
    // state and the ZIP, and that answer is verified rather than trusted: a role it omits
    // is filled in from the values, and one it names wrongly is dropped. Both are ABSENT
    // when nothing was adjusted, so presence means "this binding is not what was asked
    // for" — worth a line on the chart, because it changes how the points were placed.
    // `precision` is a CEILING, never a description: one state-centroid row among 41 city
    // rows reports "state" exactly as an all-state map does. Annotate from
    // `precisionCounts` (rows per tier) and name the offenders from `coarseExamples` —
    // "3 of 42 placed at state centres", not a blanket "approximated to state centres"
    // that is false for the other 39.
    geoPoint?: {
        precision: GeoPointPrecision | null;
        precisionCounts: Record<GeoPointPrecision, number>;
        coarseExamples: string[];
        unplaced: number;
        unplacedExamples: string[];
        ambiguousRows: number;
        rolesBackfilled?: string[];
        rolesRefused?: string[];
        // The same decisions as data (refusals first, then backfills), for a host or helper that words them in
        // the reader's language (pointRoleFactText); the sentences above stay English. Absent when both are.
        roleFacts?: GeoPointRoleFact[];
    } | null;
    // geoPointRefused as data (a destination's carry endpoint "destination"), for wording in the reader's language.
    geoPointRefusedFacts?: GeoPointRoleFact[];
    // WHY A POINT MAP HAS NO COORDINATES (a refusal that placed nothing, so geoPoint is absent): the resolver's own
    // sentences, e.g. that every row resolves to the same country. Promoted from the payload like geoPoint, so a map
    // filtered down to one country can say so quietly instead of failing. Absent when nothing was refused.
    geoPointRefused?: string[];
    // THE ROUTE'S OTHER END (origin-destination flow map, 2026-08-15). Identical shape to
    // geoPoint, produced by the identical resolver: on a flow map `geoPoint` describes the
    // ORIGINS and this describes the DESTINATIONS. Null/absent on every other chart, which
    // is also how a chart knows it is drawing routes rather than points.
    //
    // Annotate from BOTH, separately. An arc is only as honest as its WORSE endpoint, and
    // the two ends routinely resolve at different tiers — a table of city-to-country
    // shipments places every origin exactly and every destination on a country anchor. One
    // blended count would claim a precision neither end has and hide which half to fix.
    // True when the host re-anchored local-midnight date cells to the UTC midnight of their day before
    // serialising (contract 1.9.0). Absent means "not known": a chart or a date shim may still see a
    // date at the reader's local midnight and should treat it as the day it names.
    dateCellsAreUtcDays?: boolean;
    // WHETHER EVERY ROW ARRIVED (contract 1.15.0). Host facts about the rows it handed over, never
    // option-pane knobs. `dataComplete` is false when rows the READER did not choose to remove never
    // reached the chart - a row cap, a stalled load, a host memory ceiling, a query limit - and true when
    // none were cut. A filter the reader applied (a slicer, a sheet filter) is their view of the data, not
    // a cut, and does not lower it. ABSENT MEANS UNKNOWN, never true: a chart that draws "only in this set"
    // or a total may say its figures describe the rows that arrived, and must not claim completeness it
    // was not told. `rowsWithheld` is how many rows a cut left out, present only when the host knows the
    // exact number. `rowsFilteredOut` is how many rows the reader's own filter hides inside the bound range
    // (the spreadsheet host's hidden rows); a chart may caption it, and it never counts as a cut.
    dataComplete?: boolean;
    rowsWithheld?: number;
    rowsFilteredOut?: number;
    // WHAT THE HOST HOLDS OF THE SELECTION (1.21.0): the rows of this draw it holds and how many held identities a filter
    // hid (see HostSelectionFact). A chart with its own selection display (a checkbox column) starts from it and can say
    // "2 selected, 2 hidden". Absent means the host cannot say: the chart mirrors the selection paint, as before.
    hostSelection?: HostSelectionFact;
    // THE PAGE FILTER THAT NARROWED THE ROWS BEFORE THEY ARRIVED (1.23.0): a filter applied to this chart's query, which the
    // chart cannot see in its rows (see FilterScopeFact). A chart says so where it names or compares what it drew: a title
    // reads "North America · United States only", a rank "rank 2 of 3 (United States only)". ABSENT MEANS THE HOST SAYS
    // NOTHING NARROWED THE ROWS: the chart titles and compares as before.
    filterScope?: FilterScopeFact;
    // THE ROWS THE PAGE'S FILTERS KEEP, FOR A CHART THAT MODELS ON ALL OF THEM (1.26.0). A chart whose numbers are estimated
    // from every row - a churn risk rated from every customer's history - is handed every row, and the filters the reader
    // picked arrive here instead of narrowing its query: `viewRows`, the positions in data.rows those filters keep, and
    // `viewScope`, what they keep as the reader reads it (a FilterScopeFact). The chart models on every row and draws only
    // these, and says so ("rated against all 3,600 customers; showing the 312 in 2023 Q2"). ABSENT MEANS NO FILTER IS ACTIVE:
    // every row is in view. A chart that doesn't model on its rows draws viewRows' rows only, or ignores it and draws all.
    viewRows?: number[];
    // CONTRACT 1.27.0: the page's tags on customer segments, keyed by the segment's NAME (the segments helper keeps names
    // across a refresh and a filter). The chart draws the newest tag and its owner on that segment's card. Cleaned by
    // resolveOptions (cleanSegmentTags); absent when the page sends none.
    segmentTags?: Record<string, Array<{ tag: string; owner?: string; at?: string }>>;
    viewScope?: FilterScopeFact;
    // HOST SERVICES A CHART MAY CALL (1.18.0). `openUrl` opens an address the host's own way: a sandboxed visual
    // cannot navigate itself, so a link a chart draws calls this, and only http(s) and mailto addresses are ever
    // handed to it. `copyText` writes text to the reader's clipboard the host's own way: a returned or resolved `false`,
    // a throw or a rejection means it could NOT write (the chart then falls back to its own copy sheet), anything else
    // means it did. The text is plain TSV (a tab between cells, CRLF between rows).
    // ABSENT MEANS THE HOST OFFERS NEITHER: a chart then prints a link as its text and offers no copy. A chart
    // never logs the address it opens or the text it copies.
    openUrl?: (url: string) => void;
    copyText?: (text: string) => boolean | void | Promise<boolean | void>;
    // EXPORTING ROWS TO A FILE (1.19.0). The HOST passes `saveFile`, its own way to keep a finished file (false, a throw
    // or a rejection means it did not), and optionally `exportFormats`, the formats that service takes (absent: every
    // format chart-host writes). resolveOptions DERIVES `exportTable` from them and resolves `exportFormats` to the
    // formats actually offered, best first; a value a host passes as exportTable is ignored. A CHART calls
    // exportTable(table, format) with the columns it shows (header, kind of value, number format) and the rows it shows
    // as data, in display order; it resolves true when the host kept the file and never rejects.
    // ABSENT saveFile (or no format left) MEANS THE HOST CANNOT SAVE A FILE: no exportTable, no exportFormats, and a chart
    // shows no export control. A chart never logs the rows it exports.
    saveFile?: SaveFileService;
    exportFormats?: readonly ExportFormat[];
    // WHAT A FORMAT'S EXPORT DOES, IN WORDS (1.28.0): a catalog key per format, from a host whose saveFile does not hand over a
    // file. Present only for formats in exportFormats; a chart that knows the key draws its words, and otherwise the format's.
    exportLabels?: Readonly<Partial<Record<ExportFormat, string>>>;
    // A NOTE UNDER AN EXPORTED WORKBOOK'S TABLE (1.29.0): the host's own line (and link) for the .xlsx, never inside the table's
    // range and never in a CSV. Absent or blank text: no note.
    exportNote?: ExportNote | null;
    exportTable?: ExportTableService;
    geoPointDest?: {
        precision: GeoPointPrecision | null;
        precisionCounts: Record<GeoPointPrecision, number>;
        coarseExamples: string[];
        unplaced: number;
        unplacedExamples: string[];
        ambiguousRows: number;
        rolesBackfilled?: string[];
        rolesRefused?: string[];
        roleFacts?: GeoPointRoleFact[];
    } | null;
    // Point-map mark-count ceiling (the host's "Max Map Points" setting; MAX_MAP_POINTS_DEFAULT
    // when the host has none - resolveOptions fills it, so a chart never sees it absent).
    // The eligibility gate refuses to OFFER a point-map type above this many rows, but
    // a CACHED chart's row count is fixed at generation time while this dial can be
    // lowered afterward with no regeneration — so the chart itself must cap what it
    // draws and say so, live, every render. Undefined = no cap known (older client).
    maxMapPoints?: number;
    // Radius in px for the dot a map draws where a polygon would be sub-pixel. 0 or absent means
    // the chart's own viewport-relative default, so an untouched report is unchanged; the CHART
    // clamps it, because only the chart knows what its viewport can carry.
    geoPointRadiusPx?: number;
    // Rows per page for charts whose rows are a LIST rather than marks competing for one viewport.
    // 0 or absent means no paging - every row drawn, an over-tall body scrolls - which is what
    // those charts did before the knob existed. The shared pager helper owns the slicing.
    pageSize?: number;
    // See ApproximatePositions. Read LIVE at render time, like maxMapPoints: it changes only how
    // existing marks are drawn, so a cached chart honours a change of mind with no regeneration.
    approximatePositions?: ApproximatePositions;
    // See CrowdedPoints. Live for the same reason: it changes only how the existing points are drawn.
    crowdedPoints?: CrowdedPoints;
    // See ValueAxisBaseline. Also live: an axis domain is a drawing decision, not a generation
    // decision, so a cached chart must re-draw under the new rule without being regenerated.
    valueAxisBaseline?: ValueAxisBaseline;
    // See SeasonalMarkers. Live for the same reason: naming a lag "wk" is an assertion the chart
    // makes while drawing, so withdrawing permission must not cost a regeneration.
    seasonalMarkers?: SeasonalMarkers;
    // Live-restyle knobs (changing any of these = re-render, never a regeneration).
    colorScaleLow?: string;
    colorScaleHigh?: string;
    // WHAT A BLANK colorScaleLow / colorScaleHigh MEANS, as two colours (see autoRamp.ts).
    // resolveOptions ALWAYS fills both from the palette and the canvas, so a chart reads
    // `options.colorScaleLow || options.colorScaleAutoLow` and every host draws the same automatic
    // ramp - whose neighbouring classes stay apart as painted - instead of each generation
    // inventing one. A host never sets these; the pickers SHOW them while their own value is blank.
    colorScaleAutoLow?: string;
    colorScaleAutoHigh?: string;
    colorScaleScope?: ColorScaleScope;
    // Outlier clamp (percentile, 50-100) for colorScaleScope="self" only; ignored by
    // the other two scopes. Default 95 — see COLOR_SCALE_SELF_CLAMP_PCT_DEFAULT.
    colorScaleSelfClampPct?: number;
    // Map fills. geoLandColor = the basemap landmass (and, on a choropleth, everywhere the
    // data doesn't reach); geoNoDataColor = regions in the data's geography that have no value
    // for what's currently shown, defaulting to geoLandColor so they're indistinguishable
    // unless deliberately set apart. BOTH are already high-contrast-resolved by the caller —
    // in HC the host substitutes the reserved background slot, so generated code consumes
    // these directly and never branches on isHighContrast (same contract as themeAccent).
    geoLandColor?: string;
    geoNoDataColor?: string;
    // A province map draws the national borders over its provinces unless this is false (the reader's Country Borders
    // setting). Always a boolean after resolution.
    geoBorders?: boolean;
    // DECORATIVE ICONS (1.30.0): small pictures that help a reader recognise a value, such as a flag beside a country's name;
    // the text is always shown too. Always a boolean after resolution (absent = true). A chart never reads it: the host
    // decides from it what to hand over (countryFlags), so a chart saved before it existed is unchanged.
    showDecorations?: boolean;
    // COUNTRY FLAGS (1.30.0): column name -> (the cell's text exactly as the row holds it -> a flag as a data: image). A
    // column present here is a flag column: every cell in it keeps the flag's box, and a cell with no entry (a blank) leaves
    // it empty. Absent: no flags anywhere (the setting is off, high contrast, no country column, or the set not loaded yet).
    // The host fills it (createChartHost loads the set late and draws again once it is in); a host that draws through
    // resolveOptions alone passes its own.
    countryFlags?: Readonly<Record<string, Readonly<Record<string, string>>>>;
    aggregation?: string;
    // Persisted view-state (animated charts persist {frame, selIdx}).
    uiState?: unknown;
    setUiState?: (s: unknown) => void;
    backgroundColor?: string;
    /** The reader chose backgroundColor for this chart themselves, so a style's own background doesn't replace it. */
    backgroundPinned?: boolean;
    // Host theme (report theme canvas/text + high-contrast-safe accent).
    themeBg?: string;
    themeFg?: string;
    // True or false: the caller's word, and its colors are used as they are. Absent: createChartHost asks the browser, and while it
    // forces its colors the chart gets those (background, text, accent) with this set to true. resolveOptions alone never asks.
    isHighContrast?: boolean;
    themeAccent?: string;
    cultureCode?: string;
    allowTooltips?: boolean;
    /** What a chart with nothing left to draw says. Absent or blank, a host that passes `text` gets the package's own
     *  sentence in the reader's language; an English reader gets the chart's own. */
    noDataText?: string;
    /** The reader's language for words a chart's own code draws (renderText(strings) from hostText): text(key,
     *  english, vars?, count?) answers the sentence, or the English given. Absent, a chart draws its English; a chart
     *  saved before this existed never asks. Read today by the deterministic (trivial) charts. */
    text?: (key: string, english: string, vars?: Readonly<Record<string, string | number>>, count?: number) => string;
    /** How far a selection dims the marks outside it, as a share of full opacity (DIM_OPACITY_MIN-1). Absent: the
     *  stylesheet decides - DIM_OPACITY_DEFAULT, or whatever the page sets on --lch-dim-opacity. */
    dimOpacity?: number;
    /** The SELECTION MARKER on every chart that is not a region map (the key keeps its first name, from when the only
     *  markers were glyphs): "auto" (the default; an outline on a chart whose colour ramp has a neutral centre, nothing
     *  elsewhere), "none", "dot" or "check" (a small glyph on each selected mark), or "outline" (a stroke in the text
     *  colour around each selected area mark). Resolved, it reads "dot", "check" or "outline" when one of those was
     *  chosen and undefined otherwise; `selectionMarker` holds the whole choice. */
    selectionGlyph?: "auto" | "none" | "dot" | "check" | "outline";
    /** The selection marker on a REGION MAP (a chart whose rows carry the host's region join column): "outline" (the
     *  default), "none", "dot" or "check". */
    mapSelectionGlyph?: "none" | "dot" | "check" | "outline";
    /** Resolved only: the whole choice `selectionGlyph` made, "auto" when it made none. */
    selectionMarker?: "auto" | "none" | "dot" | "check" | "outline";
    /** Resolved only: the whole choice `mapSelectionGlyph` made, "outline" when it made none. */
    mapSelectionMarker?: "none" | "dot" | "check" | "outline";
    /** A host FACT from the generate answer: this chart's family never takes a selection glyph. */
    suppressSelectionGlyph?: boolean;
    /** A host FACT: this chart works from the keyboard (its code carries the keyboard stamp), so the host has made its
     *  selectable marks focusable. A chart or helper drawing its own controls (a flip arrow, a sort header) gives them
     *  a tabindex, a role and an Enter / Space press when this is true. */
    keyboardMarks?: boolean;
    // Animation.
    animAutoPlay?: boolean;
    animPlaySpeedMs?: number;
    // Seconds resting on the overview between auto-play passes; also paces the
    // delayed auto-play re-engage when a chart resumes with saved view-state.
    // 0 = restart immediately; very large = effectively play once per viewing.
    animLoopDelaySec?: number;
    animMaxIdealFrames?: number;
    animStopAtEnd?: boolean;
    filtersDuringPlay?: boolean;
    animTimelineStyle?: TimelineStyle;
    // How a row that changes rank moves to its new slot in an animated table: "arc" (the default)
    // leaves the slot sideways and comes back in, so crossing rows separate; "straight" slides it.
    // Reduced motion keeps the straight slide whatever this says.
    animRowMotion?: RowMotion;
    // Card decks (the flippable multi-card). Deliberately NOT folded into the animation
    // knobs above: a deck pages through FACES, not time, so animPlaySpeedMs — ms per PERIOD
    // on a time axis a deck does not have, clamped 250..5000 — is the wrong dial.
    //   flipSync       — true (the default) advances every card together, and the deck carries
    //                    ONE control strip; false gives every card its own controls and its own
    //                    face, so a reader can park one card while paging another.
    //   flipIntervalMs — 0 is MANUAL ONLY; a non-zero value is clamped chart-side to 500..120000.
    //                    UNSET arrives as undefined, and the chart supplies its own default: the
    //                    deck is manual (`+(x || 0)`), a carousel turns every 5 s.
    // BOTH ARE BOOLEAN/NUMBER VALUES, never callbacks — a generated chart that treats flipSync
    // as a subscription hook has misread this contract (a real consumer did exactly that).
    flipSync?: boolean;
    flipIntervalMs?: number;
    // WHERE THE FLIP CONTROLS LIVE, which turned out to be a different question from whether
    // the cards move together (2026-08-13: "the ability to flip individual cards shouldn't
    // necessarily stop being able to flip all together too"). flipSync conflated the two, so
    // gaining per-card arrows meant losing the deck-wide ones.
    //   "all"    — one control strip for the deck; every card shows the same face (the old true).
    //   "single" — per-card controls only; each card holds its own face (the old false).
    //   "both"   — per-card controls AND the deck strip; the strip moves every card to one face,
    //              a card's own control moves only that card. The default.
    // flipSync is RETAINED and still honoured: generations that predate this option read only
    // that, and a cached chart must not change behaviour because a newer client shipped. When
    // both are present flipMode wins; when flipMode is absent it derives from flipSync.
    flipMode?: FlipMode;
    // Which way a face turns - see FlipDirection. resolveOptions always fills it; a chart reads it
    // for the turn it animates and nothing else.
    flipDirection?: FlipDirection;
    // How one face of a card gives way to the next - see CardTransition. resolveOptions always fills it.
    cardTransition?: CardTransition;
    // The largest number on a card counts up to its value when the card changes face. Off by default.
    countUp?: boolean;
    // Hover drop lines on a 3D chart: hovering a point runs a line from it to each back wall, so its
    // three values read off the gridlines there. true / false when a reader set it; UNSET (undefined)
    // means the chart's own default - off, unless the request that made the chart asked for them -
    // which is why resolveOptions never fills it.
    hoverDropLines?: boolean;
    // Explicit fill behind each card. Blank/undefined = the chart decides, which is what every
    // deck does today (normally the visual background, so cards read as part of the canvas).
    // A live-restyle knob like the colour-scale endpoints: changing it re-renders, never
    // regenerates. The chart still owns its TEXT colours, so a dark card must still produce
    // legible labels — supplying a background is not permission to leave text unreadable.
    cardBackgroundColor?: string;
    // Optional selection callback some non-animated charts invoke (the DOM event +
    // data-row-idx bridge is the primary mechanism; see the interaction grammar).
    onSelect?: (rowIdxs: number[]) => void;
    /**
     * A reader WORKED one of the chart's own controls — the segmented row today, the slider and
     * the scrubber when they follow. ADVISORY TELEMETRY: the host logs it, and nothing about the
     * chart depends on a host supplying it.
     *
     * Until now no host could tell a control that fired from a control that does nothing. One
     * host left an INDIRECT trace, because working a control persists view-state and that write
     * is logged there; another host's write was silent, so a reader reporting "the buttons do
     * nothing" left no record anywhere. Establishing that a control had in fact fired meant
     * pulling the generated source out of storage and reading it by hand.
     *
     * CLICKS ONLY, and there is deliberately no `phase`. A control also settles on a value at
     * first paint, on every resize and on every re-render; reporting those would bury the
     * gestures under repaints, and the restored value is already in the persisted view-state, so
     * nothing is lost by leaving it out. This field reports what a PERSON did.
     *
     * NEVER FATAL. It is called from inside a click handler, so a host that throws here must not
     * take the reader's gesture with it: the helper swallows anything this raises.
     */
    onControlChange?: (e: ChartControlChange) => void;
    /**
     * THE HOST LASSO (contract 1.16.0): whether this chart gets the gesture that draws around marks and selects the
     * ones inside, and what the host does when it ends. A chart never draws the gesture; it hears it as an
     * `llm-lasso` event on its container.
     *   capable  - the capability the SERVER sent with this chart (the chart's type declares that it has no drag
     *              gesture of its own and that a lasso means something for it). ABSENT MEANS NOT CAPABLE: no host
     *              holds a list of chart types, so a chart saved before the capability existed has none.
     *   enabled  - the reader's setting; on unless it is exactly false. Both must hold for a surface to be drawn.
     *   rowCap   - the most rows in view that still get a lasso; above it the whole lasso is off and a caption says
     *              so. Absent is LASSO_ROW_CAP.
     *   actions  - what the host runs on release, in order, by name. Absent is ["select"]; a name the host does
     *              not know is skipped, so a list can be sent ahead of the build that understands it.
     *   effect   - what circling a group does to the PAGE (1.17.0). "filter", the default (absent, or anything that
     *              is not exactly "highlight"): the marks inside are published as the selection a click makes, so a
     *              page filter bound to the chart sets every circled key and the other charts follow. "highlight":
     *              they light inside the chart only, and nothing is published. A host's choice, never the chart's.
     */
    lasso?: { enabled?: boolean; rowCap?: number; actions?: string[]; capable?: boolean; effect?: "filter" | "highlight" };
}

/** One reader gesture on a chart's own control. */
export interface ChartControlChange {
    /** The helper family that owns the control — "segmented" today. */
    control: string;
    /** The control's name inside the chart: "sort", "form", "measure". Empty for a filter, whose name is a column. */
    key: string;
    /**
     * How the control was used: { op: "picked", choices: 7 } for a filter, { op: "edited", length: 12 } for a text box. Not the
     * value itself: a host may log this report, and what a reader picks or types is their data. The choice is in the view state.
     * A chart made earlier still sends the value as text, so a host that logs the report leaves such a value out.
     * Typed `any` so that a page written for the text still compiles; check for text before using it as text.
     */
    value: any;
}
