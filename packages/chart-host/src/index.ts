// @bicharts/chart-host public surface (Phase A: contract + defaults; Phase B: geometry +
// shared payload; Phase C: the createChartHost runtime).
// NAMED, never `export *`, and that is load-bearing rather than stylistic.
//
// A consumer compiling with TypeScript's `moduleResolution: NodeNext` - the setting a
// Power BI custom visual and any modern Node build use - resolves this package through
// `exports`, lands on dist/types/index.d.ts, and then follows the re-exports inside it.
// The NAMED forms below resolve; a bare `export * from "./contract"` does NOT, and it
// fails SILENTLY: every symbol in contract.ts simply appears not to exist, with an error
// that names the symbol rather than the star. So the entire interaction grammar - the
// mark classes, the row-index attribute, the container slots, the affordance classes -
// was unimportable from a NodeNext consumer for as long as this line was a star, which is
// exactly why one of them ended up keeping its own hand-copied constants. Discovered
// 2026-08-30 when a consumer tried to stop duplicating them.
//
// Keep this list explicit and keep it in sync with contract.ts. `npm run typecheck` fails
// on a name that no longer exists; a name ADDED to contract.ts and not added here is the
// quiet direction, so add both together.
export {
    HOST_CONTRACT_VERSION,
    GEO_POINT_PRECISIONS,
    MARK_CLASS, LEGEND_MARK_CLASS, AXIS_FILTER_CLASS, ROW_IDX_ATTR, LIFT_SELECTED_CLASS, CONTROL_CLASS,
    NO_ROW_MARKS_ATTR, NO_AXIS_PIN_ATTR, NOTE_STYLE_ATTR,
    SELECTION_RULE_ATTR, SELECTION_RULE_CLICKED_MARKS, MARK_KEY_ATTR, CONTAINER_SLOT_CLICKED_MARKS, CONTAINER_SLOT_GEO, CALCULATED_MARK_ATTR, ROWS_UNMARKED_ATTR, ROWS_UNMARKED_PAGED,
    SNAPSHOT_SVG_ATTR,
    XFILTER_REFRESH_EVENT,
    CONTAINER_SLOT_ANIM_STOP, CONTAINER_SLOT_XF_CLEAR,
    CONTAINER_SLOT_INITIAL_XF_MARK, CONTAINER_SLOT_UI_STATE, CONTAINER_SLOT_SCROLL, TABLE_SCROLLER_CLASS,
    CONTAINER_SLOT_HOST_SELECTION,
    VIEW_ONLY_UI_STATE_KEYS, withoutViewOnlyKeys,
    HOST_CONTAINER_CLASS, SELECTION_ACTIVE_CLASS, MARK_SELECTED_CLASS, MARKS_INERT_CLASS, ACTIVE_TICK_CLASS,
    DIM_OPACITY_VAR, DIM_OPACITY_DEFAULT, DIM_OPACITY_MIN, CATEGORY_DELTA_E_FLOOR,
    chartOwnsTimeline, periodTickSuppressesFeedback,
    ANIM_PLAY_SPEED_DEFAULT, ANIM_PLAY_SPEED_MIN, ANIM_PLAY_SPEED_MAX,
    ANIM_LOOP_DELAY_DEFAULT, ANIM_LOOP_DELAY_MIN,
    ANIM_MAX_IDEAL_FRAMES_DEFAULT, ANIM_MAX_IDEAL_FRAMES_MIN, ANIM_MAX_IDEAL_FRAMES_MAX,
    ANIMATION_OPTION_KEYS,
    COLOR_SCALE_SELF_CLAMP_PCT_DEFAULT, COLOR_SCALE_SELF_CLAMP_PCT_MIN, COLOR_SCALE_SELF_CLAMP_PCT_MAX,
    FLIP_MODE_DEFAULT, FLIP_INTERVAL_MIN_MS, FLIP_INTERVAL_MAX_MS, FLIP_DIRECTION_DEFAULT, CARD_TRANSITIONS, CARD_TRANSITION_DEFAULT,
    APPROXIMATE_POSITIONS_DEFAULT,
    VALUE_AXIS_BASELINE_DEFAULT,
    SEASONAL_MARKERS_DEFAULT,
    MAX_MAP_POINTS_DEFAULT,
    type GeoPointPrecision, type GeoMapKind, type TimelineStyle, type RowMotion, type FlipMode, type FlipDirection, type CardTransition,
    type ApproximatePositions, type CrowdedPoints, CROWDED_POINTS_DEFAULT, type ValueAxisBaseline, type SeasonalMarkers,
    type ColorScaleScope, type RenderOptions, type ViewStateProvider, type ChartControlChange,
    type XfilterRefreshDetail, type HostSelectionFact, type FilterScopeFact,
} from "./contract";
export { resolveOptions, cleanHostSelection, cleanFilterScope, type ResolveOptionsInput } from "./defaults";
// The host services a chart may call (contract 1.18.0), built with one set of rules in every host.
export { hostLinkServices, type HostLinkServices, type ClipboardLike } from "./hostLinks";
// Exporting a chart's rows to a file (contract 1.19.0): the CSV and .xlsx writers, and the file service for a page in a
// browser. A host passes its own saveFile (and the formats it takes); resolveOptions derives the chart's exportTable.
export {
    tableToCsv,
    tableToXlsx,
    buildExportFile,
    exportFileName,
    sheetName as exportSheetName,
    excelNumberFormat,
    excelSerial,
    bytesToBase64,
    exportFormatsFor,
    exportTableService,
    browserSaveFile,
    exportNoteOf,
    exportNoteRow,
    EXPORT_FORMATS,
    XLSX_MIME,
    CSV_MIME,
    type ExportTable,
    type ExportColumn,
    type ExportColumnType,
    type ExportCell,
    type ExportFormat,
    type ExportFile,
    type ExportNote,
    type SaveFileService,
    type ExportTableService,
} from "./exportTable";
// THE OPTIONS VOCABULARY (2026-09-25): the reader-facing options every host shares, one row each - the
// default, the bounds, when a change takes effect and where it travels. See optionsVocabulary.ts.
export {
    OPTIONS_VOCABULARY, LIVE_OPTION_KEYS, MAX_MAP_POINTS_MIN, MAX_MAP_POINTS_MAX, LIMIT_COUNT_MAX, wireLimitCount,
    codeReadsOption,
    type OptionVocabularyEntry, type OptionTiming, type OptionWire, type OptionKey,
} from "./optionsVocabulary";
// GEOMETRY IS NOT RE-EXPORTED HERE ON PURPOSE. "./geo" statically imports ~1.3 MB of
// generated FeatureCollections, so re-exporting it from the package entry made every
// consumer pay for a basemap to draw a bar chart. The lazy API below costs nothing until
// called; the sync `geoForKind` lives at the "@bicharts/chart-host/geo" subpath for hosts that
// want everything bundled, and the per-asset "@bicharts/chart-host/geo/<asset>" subpaths for
// hosts that want SOME of it bundled and the rest supplied via registerGeoAsset.
export {
    loadGeo, geoFromCache, registerGeo, registerGeoAsset, geoAssetFor, clearGeoCache,
    type GeoAssetName,
} from "./geoLazy";
// Country flags beside a country's name in a table cell: loaded late by createChartHost itself; the set, bundled
// synchronously, is the "@bicharts/chart-host/flags" subpath.
export { loadFlags, registerFlags, flagsLoaded, flagDataUri, countryFlagsOption, type CountryFlagColumns } from "./flagsLazy";
// Province maps (the continent geometry, its render key, placing a coordinate, the admin-1 lookup loader) are their own
// entry, "@bicharts/chart-host/provinces", off the main entry's eager closure.
// The admin-1 lookup (cities and first-level divisions) is SERVED, not bundled: a host loads it once, on the first
// table that could use it, before profiling. Until it arrives province maps are not offered.
// The city gazetteer is BUNDLED in the resolver (shape-core), deliberately — a served table
// silently coarsens by-name point maps in air-gapped and shared-report sessions, and the
// Power BI sandbox has no durable cache to soften that. registerCityTable is the escape
// hatch for a host that needs a DIFFERENT gazetteer, not a required setup step.
// WRAPPED rather than re-exported: shape-core is bundled INTO this package, not a dependency
// of it, so a shipped .d.ts naming "@bicharts/shape-core" would point consumers at a package
// they never installed. typeSelfContainment.test.ts is what says so, and it caught that.
import { registerCityTable as _registerCityTable } from "@bicharts/shape-core";

/** REPLACE the bundled city gazetteer with another packed table. Rarely needed — see the
 *  note above registerCityTable in shape-core's geoPoint.ts before using it. */
export function registerCityTable(packed: string): void { _registerCityTable(packed); }
export { buildRenderPayload, clusterColumnRef, type RenderPayload, type GeoPointBinding, type GeoBinding, type GeoProvinceReport, type ProvinceJoin } from "./payload";
// Which clock a chart reads its dates in - a host asks before passing buildRenderPayload opts.utcDays.
export { codeReadsDatesInLocalTime, vegaSpecReadsDatesInLocalTime } from "./dateCells";
// requiredD3Plugins + explainRenderFailure are the two halves of the d3-plugin story (GAP-6):
// ask BEFORE rendering, explain AFTER a failure. Both belong on the public surface — a host
// that can only do the second one has already drawn a blank chart.
// stripEsmExports is on the surface for the same reason: a host that receives the
// module-form artifact and wants to compile it itself needs the same normalization the
// host applies, or the two paths disagree about what a valid chart artifact is.
export { createChartHost, compileRenderFn, stripEsmExports, requiredD3Plugins, explainRenderFailure,
    sessionViewStateProvider, noopViewStateProvider, assembleD3, D3_PLUGIN_PACKAGES,
    type ChartHost, type ChartHostConfig, type RenderFn, type SelectionPaintReport, type SelectionChangeMeta } from "./host";
// NOTES ON MARKS: badges the host draws on a key's mark after every render (ChartHostConfig.annotations).
export { ANNOTATION_CLASS, ANNOTATION_LAYER_CLASS, type MarkAnnotation, type AnnotationReport } from "./annotations";
// THE KEYBOARD (contract 1.22.0): the stamp a server writes into a chart's code, and the wiring a host that draws charts
// without createChartHost (the Power BI visual) installs itself; createChartHost installs it for a stamped chart.
export { KEYBOARD_STAMP, KEYBOARD_CLASS, WIRED_ATTR as KEYBOARD_WIRED_ATTR, codeHasKeyboardStamp, installKeyboard, rowNameOf, markNameOf,
    type KeyboardEnv, type KeyboardHandle, type MarkNameData, type MarkPeers } from "./keyboardMarks";
// A STYLE'S BACKGROUND AND TEXT COLOR (contract 1.32.0): the header line a server writes into a chart's code, and what it comes
// to in a host that draws charts without createChartHost (the Power BI visual); createChartHost applies it itself.
export { STYLE_PAGE_STAMP, STYLE_INK_MIN_CONTRAST, STYLE_PAGE_ATTR, readStylePage, stylePageInForce,
    stylePageBackgroundOf, stylePagePainter,
    type StylePage, type StylePageHost, type StylePageInForce, type StylePagePainter } from "./stylePage";
// What the reader was typing in, kept across a redraw that clears the container (createChartHost does this itself).
export { rememberFocus, restoreFocus, trackFocus, type FocusMemory, type FocusTracker } from "./focusKeep";
// One painted frame between raising a busy indicator and a synchronous render, so the indicator is on screen while it runs.
export { yieldForPaint, PAINT_YIELD_FALLBACK_MS } from "./paintYield";
// READERS' NOTES, IN-CHART CONTROLS AS PAGE STATE, PAGE FILTERS (2026-10-02): their TYPES here, so a generated
// component can name them; their code in "./page" (and "./react"), so this entry's eager closure - every host loads it -
// stays within its budget (scripts/checkEagerSize.mjs). A host that only draws charts never loads them.
export type { MarkNoteLike, NoteBadgeOptions } from "./markNotes";
export type { Controls, ControlInfo, ControlsAttachment } from "./controls";
// THE CROSS-FILTER GROUP (2026-09-24): several charts over one source table and one selection,
// with the payload-row -> source-row translation owned here. <BicChartGroup> in "./react" is a
// wrapper over it; a host without React calls it directly.
export { createChartGroup, toSourceRows, syncMemberSelection,
    type ChartGroup, type ChartGroupMember, type ChartGroupSelection, type ChartGroupChange,
    type ChartGroupMemberOptions, type ChartGroupSourceOptions, type ChartGroupPayload } from "./group";
// THE PAGE'S FILTERS (2026-10-02): the types; the code is in "./page" and "./react" (see the note above).
export type { Filter, FilterScope, FilterOptions, FilterKey, FilterChangeReason, FilterBinding, BindFilterOptions,
    VegaInteractionEvent, PageView, ScopedFilter, ScopeSource } from "./filterScope";
export {
    createMarkResolver, isInsideControl, rowIdxsFromMark, nextSelection,
    DRAG_NOT_CLICK_PX, gestureWasDrag, trackPress, pressOf, clearPress, clickWasDrag, CONTAINER_SLOT_PRESS_AT,
    type PressPoint,
    dispatchRowSet, validRowSet, ROW_SET_MAX,
    selectionRuleOf, markKeyOf, planSelectionPaint, nextClickedMarks, sameRowSet,
    type SelectionRule, type ClickedMarks, type SelectionPaintMark, type SelectionPaintMode, type SelectionPaintPlan,
    collectD3GlyphCenters, clearSelectionGlyphs, paintSelectionGlyphs, SELECTION_GLYPH_CLASS,
    type MarkResolver, type MarkResolverEnv, type GlyphCenter, type SelectionGlyphStyle, type SelectionModifiers,
} from "./selection";
// WHAT MARKS A SELECTION BEYOND THE DIM: the choice every host offers (a glyph, an outline, or "auto"), which charts
// count as region maps and which declare a neutral-centre ramp, and the outline the host draws over its area marks.
export {
    readSelectionMarker, readMapSelectionMarker, selectionMarkerFor, SELECTION_MARKER_DEFAULT, MAP_SELECTION_MARKER_DEFAULT,
    REGION_JOIN_COLUMN, isRegionMapData, NEUTRAL_CENTRE_RAMP_SELECTOR, hasNeutralCentreRamp,
    isAreaMark, collectOutlineMarks, outlineWindowOf, controlBoxesIn, paintSelectionOutlines, SELECTION_OUTLINE_CLASS,
    type SelectionMarkerChoice, type MapSelectionMarkerChoice, type SelectionMarker, type SelectionOutlineStyle,
    type OutlineMarkFilter,
} from "./selectionMarker";
// FOLLOWING MARKS THAT MOVE WITHOUT A RENDER (a pan, a zoom, a transition, a resize): the one mechanism a host uses to
// keep what it paints over the marks (glyphs, outlines) on them.
export { followMarks, MARK_MOVE_ATTRIBUTES, type MarkFollower, type MarkFollowerOptions } from "./markFollower";
// THE HOST LASSO: one gesture, owned by the host, for any chart whose server-sent capability says it may.
export {
    installLasso, clearLasso, lassoVerdict, lassoRowCap, lassoActions, lassoEffect, registerLassoAction, pointInShape,
    LASSO_ROW_CAP, LASSO_DRAG_PX, LASSO_SAMPLE_PX, LASSO_MAX_VERTICES, LASSO_RESTORE_MAX_VERTICES, LASSO_RESTORE_MAX_SHAPES,
    LASSO_EVENT, LASSO_SURFACE_CLASS, LASSO_OUTLINE_CLASS, LASSO_COUNT_CLASS, LASSO_NOTE_CLASS, LASSO_PLOT_CLASS,
    LASSO_MODE_ATTR, LASSO_KNOB_KEY, LASSO_AXES_SLOT, LASSO_DEFAULT_ACTIONS, LASSO_DEFAULT_EFFECT,
    type LassoSetting, type LassoVerdict, type LassoEffect, type LassoMode, type LassoSpace, type LassoShape, type LassoStored,
    type LassoEventDetail, type LassoAxes, type LassoAction, type LassoActionContext, type LassoEnv, type LassoHandle,
} from "./lasso";
// THE RENDERER ADAPTER (the seam between the renderer-neutral core and one renderer's binding): the types only,
// which cost nothing at run time. The D3 binding and NULL_ADAPTER are "@bicharts/chart-host/adapters".
export type {
    AdapterEvent, AdapterHit, AdapterId, AdapterScene, MarkHandle, MarkInfo, MarkRole, PaintRequest, RendererAdapter,
    RowTable,
} from "./adapters/types";
// Deterministic charts for shapes with exactly one defensible answer: a single value, a
// single categorical column, a single numeric column. Returns null for everything else, so
// a host can ask BEFORE paying for a generation and fall through the moment the answer
// becomes a real choice. d3-free by design — these draw before any chart library loads.
// It emits SOURCE, not a closure: a host persists chart code and re-renders it on reopen,
// shares it inside a report, and may open it on an older build — so a deterministic chart
// has to be ordinary render() source that travels the same path as generated code.
export { planTrivialChart, compileTrivialSource, type TrivialPlan, type TrivialShapeKind } from "./trivial";

// The rendered chart AS PIXELS. Telemetry thumbnails, the AI vision review, an export
// affordance - anything that wants "what the user is actually looking at" goes through the
// same serialize/rasterize/fallback path, and its traps (CSS-only sizing, non-latin1 labels,
// hung decodes) are solved once here rather than once per host.
export { captureSvgSnapshot, svgToDataUrl, svgNaturalSize, rasterizeSvgToPngDataUrl, tableHostOf, chartSvgOf, htmlToSvgDataUrl, htmlNaturalSize, type SnapshotOptions } from "./snapshot";
// The AI vision review's pure decision core: when to review, what the wire looks like, and
// how a verdict maps to an action. Hosts own the capture, the POST, and the ask-the-user
// dialog; the DECIDING lives here so every host resolves ambiguity the same way - toward the
// outcome that costs the user nothing.
export { shouldReview, buildReviewWire, bareBase64, actionFor, type ReviewGate, type ReviewWire, type ReviewVerdict, type ReviewAction } from "./review";
// The consent half of the same flow. It briefly existed once per host, and two copies of
// "every ambiguous answer is No" is how two hosts come to charge differently for the same
// click. Hosts localize strings and skin the chrome; the resolution rule is not an option.
export { askApplyImprovements, reviewDialogText, type ReviewDialogOptions, type ReviewDialogText } from "./reviewDialog";
// A reader's suggestion box on a host's landing page (2026-09-16). Every host shows the same states - Send disabled
// until there is a message, disabled while sending, cleared on success, and the typed words KEPT on failure - and sends
// one payload shape; the host owns placement, words and its signed transport.
export {
    mountProductFeedbackBox, normaliseProductFeedbackText, productFeedbackSendable, buildProductFeedbackPayload,
    PRODUCT_FEEDBACK_MAX_CHARS, PRODUCT_FEEDBACK_MIN_CHARS,
    type ProductFeedbackBox, type ProductFeedbackBoxOptions, type ProductFeedbackText, type ProductFeedbackSendResult,
    type ProductFeedbackPayload, type ProductFeedbackIdentity, type ProductFeedbackHost,
} from "./productFeedback";

// The quiet "share it / rate it" line beside it. The service decides whether to ask and sends every URL; the line draws
// only https links in the service's order and opens nothing itself (the host's `open` does).
export {
    mountShareRateLine, shareRateLineModel,
    type ShareRateLine, type ShareRateLineOptions, type ShareRateText, type ShareRateModel, type ShareLink,
    type ShareAskWire, type ShareTargetWire,
} from "./shareRate";

// Where the "what fits?" list breaks into groups. The server decides the ORDER; hosts have to
// notice the boundaries and label them identically, or a preview block floated to the top reads
// as the highest-ranked charts in one host and as an unlabelled oddity in the other.
export {
    qualifyGroupHeadingFor, newQualifyGroupState,
    type QualifyGroupRow, type QualifyGroupState, type QualifyGroupHeading,
    // ...and the same job for the REFUSED half, behind "Show all chart types". The
    // boundary there is possibility rather than quality: `refusalIsSelectable` is the one place
    // either host decides whether a refused type gets a control or only a sentence.
    orderRefusalsForDisplay, refusalIsSelectable, hasRefusalsToShow,
    qualifyRefusalHeadingFor, newQualifyRefusalGroupState,
    // ...and the sentence for a refusal that names no requirement. A null reason is a real
    // answer, so every host has to write SOMETHING; leaving each one to remember that is how
    // three surfaces came to render a bare chart name under a heading claiming to know why.
    qualifyRefusalReason, QUALIFY_REFUSAL_UNSPECIFIED, qualifyRefusalUnspecified, qualifyTooSmallHeading,
    // ...and the refusals that are about the TILE rather than the fields. The server's code decides
    // which rows those are; the heading over them is one string, so every host says the same thing.
    refusalIsTileBound, QUALIFY_TILE_REFUSAL_CODES, QUALIFY_TOO_SMALL_HEADING,
    type QualifyRefusalRow, type QualifyRefusalGroupState, type QualifyRefusalHeading,
} from "./qualifyGroups";

// The same list used as a LAUNCH PAD - opened by Generate rather than browsed beside it. Which
// outcomes exist (pick / auto / cancel, never two), when there is room to draw the chooser at
// all, and when a failed qualify may fall through to a generation. Hosts own the chrome; these
// answers are the ones that mislead silently when two hosts differ.
export {
    qualifyPick, qualifyAuto, qualifyCancel,
    launchGenerates, launchFavorStyle,
    chooserFitsViewport, shouldOpenChooserOnGenerate, shouldOpenInlineChooserOnGenerate,
    canConfirmLaunch, confirmLaunch, qualifyFailureFallsOpen,
    CHOOSER_MIN_WIDTH_PX, CHOOSER_MIN_HEIGHT_PX,
    type QualifyLaunchOutcome, type ChooserGateInput,
} from "./qualifyLaunch";

// Finding a chart type BY NAME in a list that reaches 137 rows. A filter, never a search: it
// hides rows and never reorders them, because the order is the picker's own ranking and
// re-sorting throws the answer away. Shared because three surfaces have to agree on whether
// "gan" matches a row, and a product that finds a chart in one host and not in another is the
// class of drift nobody notices from inside either one. The two size predicates live here for
// the same reason as the chooser's: two hosts, two layouts, two honest answers, written next
// to each other so the difference reads as a decision.
export {
    normalizeFilterTerm, filterQualifyRows, readQualifyChartRow, readQualifyRefusalRow,
    // The reader's match style - loose (the default) or exact - which every host exposes as a
    // setting and passes to filterQualifyRows / computeQualifyFilterView.
    DEFAULT_FILTER_MATCH_STYLE, filterMatchStyleOf, type FilterMatchStyle,
    filterFitsChooser, listNeedsFilter, qualifyFilterGate, inlineFilterGate,
    FILTER_MIN_TERM_CHARS, FILTER_ROW_PX, FILTER_MIN_WIDTH_PX, FILTER_MIN_HEIGHT_PX,
    INLINE_FILTER_MIN_ROWS,
    // ...and the whole filtered VIEW - which rows, which headings are left introducing nothing,
    // whether the refusal block has to open, and which of the four sentences applies. Written
    // twice in two hosts before it was written once here, and identical both times.
    computeQualifyFilterView, qualifyFilterCountText,
    type QualifyFilterTier, type QualifyFilterResult, type QualifyFilterRead,
    type QualifyFilterGateReason, type QualifyFilterGateInput,
    type QualifyFilterRow, type QualifyFilterGroup, type QualifyFilterView,
    type QualifyFilterNoteKind,
} from "./qualifyFilter";
export {
    qualifyTableRows, type QualifyTableRow, type QualifyTableSource,
    QUALIFY_KIND_BADGES, qualifyKindBadgeStyle, type QualifyKind, type QualifyKindBadge, type QualifyKindBadgeColours,
    type QualifyKindPane, type QualifyKindBadgeStyle,
} from "./qualifyTable";

// What a click on a mark AMOUNTS to (2026-08-25). The dimming already tells the reader WHICH
// marks they picked; in a host with no cross-filter to answer into — Excel, MCP, React — that
// dimming is also the ONLY response, so the selection has to state its own numbers. Arithmetic
// only, and deliberately so: it runs over the payload every consumer already holds at draw
// time, which is what makes "all chart types" true by construction and hands the capability to
// already-cached charts retroactively.
export {
    computeSelectionCard, normaliseAggregation,
    type SelectionCardModel, type SelectionCardLine, type SelectionCardOptions,
} from "./selectionCard";
// A sheet's number formats, cleaned for a request: money, a percent or a number with its decimals, never the sheet's own words.
export { cleanColumnFormat, cleanSourceFormat } from "./sourceNumberFormat";
// A mark that says what it is (one map shape holding several of the data's divisions): the words a host's own tooltip and card use for it.
export { MARK_TIP_ATTR, parseMarkTip, selectedMarkName, selectedMarkTip, type MarkTip } from "./markTip";
// The text a reader sees, in the reader's language: a host passes `chartHostStrings(cultureCode)` ("@bicharts/chart-host/strings") or its own source
// as HostServices.strings and to the card; none passed reads English.
export {
    hostText, catalogSource, renderText,
    type StringSource, type CatalogValue, type TextVars, type RenderTextFn,
} from "./hostText";
// A right-to-left reader's numbers in Latin digits, their language unchanged: chartNumberCulture(cultureCode) is the tag
// to format a chart's numbers with (resolveOptions already hands a chart's code that tag as options.cultureCode).
export { isRightToLeft, chartNumberCulture } from "./numberCulture";
// The chrome around it (where the card opens, pinning, dismissal, the compact card) is
// "@bicharts/chart-host/card", not this entry: only a host that mounts a card loads it, and this
// entry's eager closure - every host loads it - is budgeted (scripts/checkEagerSize.mjs).

// A date, printed the way its SOURCE prints it (2026-09-09). The payload's date cells are ISO
// instants by contract, and anything that shows one to a reader has to undo that — the selection
// card first, but a host tooltip or a host-drawn label is the same problem. Exported with its
// `SourceFormats` shape because the host is the only thing that KNOWS the format: Excel reads
// `range.numberFormat`, the visual reads the model's format string, and a CSV has none, which is
// why the locale fallback is a first-class answer rather than an error path.
// `isExcelDateFormat` is the other half of the same reading: whether a cell holding 46082 is a date
// at all. One parser answers both questions, so a host cannot type a column as a date by a looser
// reading of its format than the one the card then renders it with.
export {
    formatSourceDate, formatSourceDateFor, isExcelDateFormat,
    type SourceFormats, type SourceFormatDialect, type SourceDateOptions,
} from "./sourceDateFormat";

// THE CHART'S DESCRIPTION AND ITS GENERATION WARNING, joined as two statements rather than one
// run-on sentence (2026-08-31). Every host shows the pair somewhere - a panel over the tile, a
// status bar under the pane, a tool result - and where one sentence ends and the next begins is
// the kind of one-line rule that gets rewritten slightly differently in each. The words around
// it stay per host.
export { composeSummaryText } from "./summaryText";
export { pointRoleFactText, pointRoleFactKey, POINT_ROLE_FACT_ENGLISH } from "./geoRoleText";
export type { GeoPointRoleFact } from "./contract";

// A DECLARED mark that cannot receive a click is not a mark (2026-08-30). Two codegen habits
// leave a tagged element unhittable: an inert <g> whose painted children are all
// pointer-events:none (the canonical legend swatch), and a painted element that is itself
// pointer-events:none. createChartHost runs this after every render; it is exported for a host
// that drives render() itself. Additive, idempotent, and incapable of turning an UNtagged
// element into a target, so it cannot regress a chart that already works.
export { ensureCrossfilterHitTargets, type HitTargetReport } from "./hitTargets";

// CAN THE LABELS ON THE MARKS BE READ? Generated code picks an in-mark label's colour from the
// mark's NOMINAL hue, and the mark's ACTUAL rendered fill is often something else - a
// low-opacity band over white, a translucent pill over a tile, an arc whose hole is canvas. Only
// a post-render read of the real DOM knows the difference. Written and proven in the Power BI
// visual across a run of incidents (each named in the module), none of it Power-BI-specific, so
// it lives here now and the other hosts stop shipping unreadable labels. createChartHost runs
// `applyLabelContrast` after every render; the pure decision is exported for a host that measures
// its own DOM, and the constants so a host's telemetry reads the same as the visual's.
export {
    applyLabelContrast, LABEL_CONTRAST_DONE_ATTR, LABEL_CONTRAST_CAP, LABEL_PILL_CLASS,
    type LabelContrastOptions, type LabelContrastReport,
} from "./labelContrastDom";
// The page those passes judge against: the color behind the container, under whatever the chart paints behind all its text.
export { chartPageColor } from "./pageColor";
// Every chart's ids are scoped to its host after each render, so same-size charts on one page never share a clip
// path; the pass is exported for a host that draws outside createChartHost.
export { scopeChartIds, newIdScope, type IdScopeReport } from "./idScope";
export { DARK_PAGE_CLASS, MARK_HOVER_FILTER, MARK_HOVER_FILTER_DARK, isDarkPage, markPageTone } from "./hoverTone";
export {
    decideLabelColor, toRGBA, compositeOver, relativeLuminance, contrastRatio,
    isPillBackdropAlpha, pillBacksGlyph, backingHoldsGlyph, cellSuppressesNormalize, glyphSampleGrid,
    DARK_TEXT, LIGHT_TEXT, MIN_CONTRAST, WHITE_MIN_CONTRAST, WHITE_TEXT_BG_LUM,
    PILL_MIN_ALPHA, PILL_OPAQUE_ALPHA, PILL_MIN_COVERAGE, PAGE_MATCH_TOLERANCE,
    BACKING_MAJORITY, GLYPH_SAMPLE_N,
    straddles, straddleSampleGrid, minContrastOver, pickColorOver,
    STRADDLE_COLS, STRADDLE_ROWS, STRADDLE_MIN_SHARE, STRADDLE_TARGET_CONTRAST, STRADDLE_PILL_ALPHA,
    type LabelDecision,
} from "./labelContrast";

// A chart that ran clean and painted nothing (2026-09-01). The mark contract
// asking a question about itself: all three hosts run the same generated code against the same
// classes, so all three can go blank the same way and a copy per host is three chances to
// disagree about what blank means.
export { censusMarks, isBlankRender, blankRenderFlag, type MarkCensus, type BlankVerdictInput } from "./blankRender";

// A chart that STOPPED ON PURPOSE. Generated code throws the INVALID sentinel when a column it is
// built on is gone from the data - a data state, not a crash, and every host has to tell the two
// apart by the same rule or one host says "did not run" where another says what is missing.
// createChartHost routes the throw to `onInvalidSentinel`; these are for a host that runs
// render() itself or reads the message out of a log.
export { isInvalidSentinelError, invalidSentinelReason } from "./invalidSentinel";
export { rowGrowthNotice, ROW_GROWTH_MIN_RATIO, ROW_GROWTH_MIN_EXTRA, ROW_GROWTH_TINY_BUILT_MAX, type RowGrowthNotice } from "./rowGrowth";

// A mark drawn as a thin open stroke can only be clicked if you aim perfectly (2026-09-03). The
// sibling question to ensureCrossfilterHitTargets, one step further out: that pass heals marks
// that cannot be clicked AT ALL, this one MEASURES marks whose hit target is a hairline. It only
// counts — widening a hit band has a real failure mode (a band that is too generous steals the
// clicks of the marks beneath it), so the measurement ships on its own first. And it reads
// COMPUTED stroke width, which is the half a server-side code check structurally cannot see: a
// width bound to a scale is a number only the browser knows.
export { censusHitBands, hitBandFlag, MIN_HIT_BAND_PX, type HitBandCensus } from "./hitBands";

// HOW MUCH OF THIS CHART IS ONE SHADE (2026-09-09)? A right-skewed measure on a linear colour
// ramp is accurate and unreadable: the outliers eat the ramp and the dense bulk lands in one
// indistinguishable tint. The guardrail asking for a quantile/log scale exists and fires, and the
// model writes scaleLinear anyway - instruction without verification. This measures the OUTCOME
// rather than the mechanism, so a well-spread scale of any kind reports well and a curved or
// hand-rolled ramp is not a special case. It also sees what no code check can: whether a scale
// washes out depends on the DATA, and the shape's own Skewness is measured on the raw column
// while the ramp encodes an AGGREGATE - 2.04 against 5.00 on the chart that raised this.
export { censusClippedText, clippedTextFlag, CLIP_TOLERANCE_PX, type ClippedTextCensus, type ClippedText } from "./clippedText";
export { censusColourSpread, colourSpreadFlag, SAME_SHADE_DELTA_E, MIN_RAMP_FILLS,
    type ColourSpreadCensus } from "./colourSpread";
// CAN THE CATEGORIES BE TOLD APART, IN THE COLOURS ACTUALLY PAINTED? One colour per category (legend first, else the
// marks), the closest pair by CIEDE2000 at full strength, over the page at each element's opacity, and dimmed. A report
// with the pairs under CATEGORY_DELTA_E_FLOOR as painted and the red-green simulated distances, as a finding a host logs;
// no repaint. Reached through the host's onCategoryColourCensus, which loads it on first
// use, so only its types are exported here: a value export would put it in every host's eager load.
export type { CategoryColourCensus, CategoryColourCensusOptions } from "./categoryColours";
// A logo that doesn't stand out from what is behind it gets a white plate (createChartHost's logoPlate, on by default). A host
// that draws its own container calls it from "@bicharts/chart-host/logo-plate"; only the types are here, off the eager load.
export type { LogoPlateOptions, LogoPlateReport } from "./logoPlate";
// HOW DID THE DRAWING COME OUT? Cut and overlapping text, the share of the frame the marks use, and whether a few extreme marks
// squeeze the rest, measured on the finished chart: numbers only. Through the host's onLayoutCensus, which loads it on first use,
// or from "@bicharts/chart-host/layout-census" for a host that draws on its own; only its types are exported here.
export type { LayoutCensus, LayoutCensusOptions } from "./layoutCensus";
// IS EACH DOT DRAWN AT ITS VALUE? A force layout pushes a beeswarm's dots along both axes, so on a
// dense column they drift off their values and pile against the band walls while the chart still
// looks right. This reads each single-row dot back to its row, finds the value axis as the column a
// straight line through the positions explains, and buckets the share more than a radius off it.
export { censusValuePlacement, valuePlacementFlag, VALUE_AXIS_MIN_FIT,
    type ValuePlacementCensus } from "./valuePlacement";

// DOES THE CHART FIT ITS FRAME, AND WHAT DO YOU DO WHEN IT DOES NOT (2026-09-03). The outermost
// <svg> clips at its own viewport in every browser and every host, so a chart that sets
// `svg height = options.height` and draws a taller body loses the overflow outright - the rows
// past the fold are not cramped, they are never painted, and the container's scrollHeight agrees
// that everything fits. Written and proven in the Power BI visual, where it recovered 9 of 25 lost
// rows on a paged Gantt; none of it was Power-BI-specific, so it lives here now and the other
// hosts stop clipping silently. `fitRenderedChart(container)` is the one call after a render.
export {
    SCROLL_SLACK_PX, MAX_FRAME_GROW_FACTOR, PHANTOM_FRACTION, FIT_CONTENT_SELECTOR,
    needsScroll, contentExtentOf, scrollFitFor, planFrameGrow, isPhantomBox,
    type MeasuredBox, type ContentExtent, type ScrollFit, type FrameGrowPlan,
} from "./fit";
export {
    fitRenderedChart, fitReadingFor, measureContainerBoxes, svgInkReach, ctmScaleOf,
    type FitReading, type InkReach, type FitRenderedChartOptions, type FitRenderedChartResult,
} from "./fitDom";
// THE AXIS STAYS WHILE THE ROWS SCROLL (2026-09-04). The row-scrollable family sizes one <svg>
// to its content and lets the host scroll it - correct for the rows, and it takes the time axis
// with them: on a 90-task schedule chart the axis was on screen for ~2% of the scroll range.
// `fitRenderedChart` now pins a copy of the horizontal axis at the viewport edge while the
// original is scrolled out, and hides it when the original is back. The pure planner is here for
// a host that scrolls on its own terms; `pinScrolledAxis` is the DOM half it calls.
export {
    AXIS_PIN_MIN_LABELS, AXIS_PIN_BAND_PAD_PX, AXIS_PIN_MAX_BAND_FRACTION, AXIS_PIN_TRACK_REACH_PX,
    isHorizontalLabelRow, labelBand, planAxisPin, axisPinPlacement,
    type LabelRowBox, type AxisBand, type AxisPinCandidate, type AxisPinPlan, type AxisPinEdge,
} from "./fit";
export { pinScrolledAxis, unpinScrolledAxis, type AxisPinReport } from "./fitDom";
// A REDRAW OF THE SAME CHART KEEPS THE READER'S SCROLL. createChartHost does it on its own (the memory is parked on the
// container, so a host re-created on the same element keeps it too); the pure plan and the two DOM halves are here for a
// host that clears and fits its container itself. A table scrolls its rows inside its own frame (TABLE_SCROLLER_CLASS):
// rememberScroll keeps those offsets too, and restoreInnerScroll puts them back once the same chart has drawn.
export { planScrollRestore, type ScrollMemory, type ScrollMetrics } from "./fit";
export { rememberScroll, takeScroll, restoreInnerScroll } from "./fitDom";

// A CATEGORICAL PALETTE FROM THE SURFACE THE CHART SITS ON (2026-09-09). Proven in the Power BI
// visual against the report theme; none of it was Power-BI-specific, and the hosts without it
// were sending an empty palette and letting the model reach for d3.schemeCategory10. The visual
// seeds each slot from its own theme colour; a host with only ONE resolvable accent (an Excel
// table's fill) calls buildPaletteFromSeed and lets the walk do the spreading.
export {
    MIN_DELTA_E, pickDistinctColorFromSeed,
    // buildPalette is the RICH form - the host names each slot's base colour, which is
    // what a report theme is. buildPaletteFromSeed is the fallback for a host that can
    // resolve only one. Do not migrate a host from the first to the second.
    buildPalette, buildPaletteFromSeed,
    // For a host that assembles its OWN pool of surface colours with no authored order (an Excel
    // workbook's accents and their tints): most distinct first, then into buildPalette.
    orderMostDistinct,
    // Invented colours stay off both page extremes; `lightnessBand: null` re-derives what the
    // walk produced before the band, for a host recognising a palette it stored back then.
    LEGIBLE_LIGHTNESS,
    type PaletteResult, type SeedForSlot, type PaletteOptions,
} from "./palette";
// Perceptual distance between two hex colours (CIEDE2000, in-house - see deltaE.ts for why not
// the library). Exported so a host can state a palette's separation in its own tests and logs
// with the same number the package decides by.
export { deltaEHex } from "./deltaE";
// WHAT A BLANK COLOUR SCALE PICKER MEANS, AS TWO COLOURS. Nothing defined "automatic", so every
// generation invented one - a brighter() green that clipped to lime, six classes nobody could tell
// apart as painted. resolveOptions hands these to every chart as colorScaleAutoLow / High, and a
// host's pickers show the same two values while the reader's own are blank.
export { resolveAutoColorScale, autoRampMinStep, autoRampCanvas, AUTO_RAMP_CLASSES, AUTO_RAMP_DRAWN_OPACITY,
    AUTO_RAMP_MIN_STEP_DELTA_E, type AutoColorScale, type AutoColorScaleInput } from "./autoRamp";
// THE PENDING-GENERATE MARKER AND ITS RECOVERY DECISIONS. A generate is a promise the
// server keeps whether or not the client is still there to receive the answer, and every host that
// can lose a transport mid-stream needs the same answers: is this marker still worth polling for,
// does the served correlation prove the answer is ours, does a late pickup keep or clear it. Pure
// and host-neutral - the persistence and the polling stay per host, the DECISIONS do not.
export {
    PENDING_RECOVERY_WINDOW_MS, PENDING_RECOVERY_POLL_MS, PENDING_RECOVERY_FIRST_POLL_MS,
    PENDING_RECOVERY_FAST_PHASE_MS, PENDING_RECOVERY_MID_POLL_MS,
    PENDING_RECOVERY_SLOW_PHASE_MS, PENDING_RECOVERY_SLOW_POLL_MS,
    pendingRecoveryNextDelayMs, encodePendingGenerate, parsePendingGenerate,
    markerArmedBlind, markerArmedAtMs, isBlindMarker, servedCorrelationProves, sameMarker,
    decidePendingRecovery, recoveryPollRunning, recoveryOwnsTheSentence,
    latePickupAction, latePickupKeepsMarker, pollGiveUpKeepsMarker,
    pendingRecoveryRemainingMs, transportFailureShouldRecover,
    TRANSPORT_LOST_CHECKING_MESSAGE, GENERATION_CANCELLED_MESSAGE,
    recoveryAnswerIsCancelled, generationCancelledMessage,
    recoveryFinalOutcome, recoveryProvesNothingCharged, recoveryGiveUpRefunds, recoveryLooksUnreachable,
    recoveryFinalMessage, PENDING_RECOVERY_UNREACHABLE_POLLS, GENERATION_NOT_RECEIVED_MESSAGE,
    GENERATION_FAILED_MESSAGE, GENERATION_LOST_IN_RESTART_MESSAGE, RECOVERY_UNREACHABLE_MESSAGE,
    type PendingGenerateMarker, type PendingRecoveryDecision, type LatePickupAction, type RecoveryFinalOutcome,
} from "./pendingGenerate";
// Comment-blind code reading: a host deciding what a chart needs from its source must not count a word
// that only appears in a comment (requiredD3Plugins reads through it).
export { stripJsComments } from "./codeComments";
// A standing chart-type pick checked against a fresh qualify list - the one place a pick may be dropped
// for the reader, and always with a sentence saying so.
export { reconcileChartPick, type ChartPickReconciliation } from "./chartPick";
// Duplicate-generate suppression (2026-09-25): one user action never sends the same generate twice - an
// identical request is held while the previous one runs and for a short window after it started; a
// retry, a field change or a different pick always passes. Pure; the host keeps the state and the clock.
export {
    isDuplicateGenerate, armGenerateGuard, DUPLICATE_GENERATE_WINDOW_MS,
    type GenerateGuardKey, type GenerateGuardState,
} from "./duplicateGenerateGuard";
// The way back to the last working chart (2026-09-25): offer it whenever a positive version and its code
// are cached, whatever the current version is; restore it by itself after a licence is saved only when
// the reader was parked on version 0. Pure; the host passes its persisted cache.
export { canShowLastChart, shouldRestoreVersionAfterLicenseSave } from "./lastChart";
// Filter narrowing (2026-09-25): a per-schema high-water row count tells "a filter took the rows away"
// (fewer rows, or none, than this schema has delivered) from "the fields changed" (the schema moved).
// Pure; the host keeps the high water.
export {
    isNarrowedByFilter, isEmptiedByFilter, updateRowHighWater, type NarrowingState,
} from "./filterNarrowing";
// Thumbnail capture (2026-09-25): capture when the service forces it, or when the reader opted in (or the
// host's terms capture by default) on the first render of a generation; the consent flag beside the
// image is the opt-in alone. Pure; the host resolves each input.
export { shouldCaptureThumbnail, type ThumbnailGate, type ThumbnailDecision } from "./thumbnailPolicy";
// The model picker (2026-09-25): the rules every host's model list shares - no bring-your-own-key code in
// the open list, the default marked " — default" and sorted first, a stale pick back to the default.
// Labels, cost text and any row of the host's own stay the host's.
export {
    isPickableModelCode, markDefaultModel, defaultModelFirst, reconcileModelPick, DEFAULT_MODEL_SUFFIX,
} from "./modelPicker";
// Client identity (2026-09-24): the one ThumbmarkJS recipe every browser host fingerprints with - the user agent and
// browser version excluded, so an id outlives a browser release; vendor logging off - plus where an id came from and a
// per-component digest that names the input when a fingerprint moves. The library itself is injected by each host.
export { stableFingerprintOptions, fingerprintComponentDigest, type ClientIdSource } from "./clientIdentity";
// HOST SERVICES (2026-09-24): the object a host constructs and passes to shared logic, and the
// render-level services inside it - marker storage, preferences, theme, thumbnail consent, the
// snapshot target. An absent optional member is the host saying it cannot do that thing. Types
// only; each host's adapter is proven by the matching check in "@bicharts/chart-host/testing".
export type {
    HostServices, MarkerStore, PreferenceSource, HostTheme, ThemeSource, ThumbnailConsent, SnapshotTarget,
    WireSigner, WireTransport, WireResponse, CredentialTriple, CredentialSource,
    ViewportSource, Clock, DiagnosticEntry, DiagnosticsSink, RendererId,
    ViewStateKeyPolicy, ViewStateService,
} from "./host/services";
