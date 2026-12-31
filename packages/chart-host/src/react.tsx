// React binding for @bicharts/chart-host — <BicChart> and <BicChartGroup>.
//
// This is ~150 lines that every consumer would otherwise write, and get subtly wrong in the
// same four ways:
//
//   1. StrictMode double-mounts effects (React 19, dev). Without destroy() in cleanup an
//      animated chart leaks a running timer per mount — on every hot reload.
//   2. Prop changes must not RECOMPILE. `options` -> setOptions (live restyle), `data` ->
//      setData; only new code/module tears down and rebuilds. A naive useEffect([deps])
//      recompiles on every prop change and throws away animation state.
//   3. d3 must be INJECTED. There is no global in a bundler app, so `d3` is a required prop.
//   4. The chart OWNS its container's DOM. React must never render children into it.
//
// Cross-chart filtering lives in <BicChartGroup> for a reason that is not cosmetic: rowIdx
// values are positions WITHIN THE PAYLOAD A CHART RECEIVED. Filter the rows for chart B and
// its payload renumbers from zero, so the same integers now denote different records —
// silently. The group owns the source table, builds each chart's payload, keeps the
// payload-row -> source-row map, and translates selections across it. Consumers never see it.
//
// THE GROUP ITSELF IS THE CORE'S createChartGroup (group.ts) since 2026-09-24, so a host with
// no React coordinates charts by the same rules. What stays here is only what is React's: the
// context, the effects that hand a member its payload, and the state a page reads.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode, RefObject } from "react";
import { createChartHost, type ChartHost, type ChartHostConfig } from "./host";
import type { ResolveOptionsInput } from "./defaults";
import type { GeoPointBinding } from "./payload";
import type { RowGrowthNotice } from "./rowGrowth";
import type { RowFacts } from "./markRows";
import type { SelectionCards } from "./selectionCardChrome";
import { sameRowSet } from "./selection";
import { geoFromCache, loadGeo } from "./geoLazy";
import { createChartGroup, syncMemberSelection, toSourceRows, type ChartGroup, type ChartGroupSelection } from "./group";
import { bindFilter, createFilter, createFilterScope, filterScopeOf, payloadRowReader, scopeFilterOf, viewToken, viewFromToken, type PageView,
         type Filter, type FilterBinding, type FilterOptions, type FilterScope, type ScopeSource } from "./filterScope";

export { assembleD3 } from "./host";
import { attachControls, createControls, type Controls, type ControlsAttachment } from "./controls";
export { createControls, type Controls, type ControlInfo } from "./controls";
export { noteBadges, badgeKey, notesFor, type MarkNoteLike, type NoteBadgeOptions } from "./markNotes";
export { viewToken, viewFromToken, LINKED_HOVER_CLASS, type PageView } from "./filterScope";
export { createFilter, createFilterScope, fromVegaInteraction, filterScopeOf, ANY_VALUE, isAnyValue,
         type Filter, type FilterOptions, type FilterScope, type FilterChangeReason, type ScopedFilter, type ScopeSource } from "./filterScope";

/** What a page knows about the rows it gave a chart (rowsBehind). */
export type PageRowFacts = Omit<RowFacts, "marksNameAll"> & {
    /** Lets the reader switch the list to text and copy it. Off unless the page says so: it is a way out for the rows. */
    asText?: boolean;
};

export interface BicChartProps {
    /** Generated render() source (an ES module's `code` export, or the raw string). */
    code?: string;
    /** Pre-compiled render function — the alternative to `code`. */
    renderFn?: ChartHostConfig["renderFn"];
    /** The payload: { columns, rows, geoUnmatched?, geoPoint? } — MCP's data.sample.json verbatim. */
    data?: ChartHostConfig["data"];
    /** Raw options; shared defaults/clamps are applied by resolveOptions. */
    options?: ResolveOptionsInput;
    /** REQUIRED: the d3 v7 namespace. There is no global in a bundled app. */
    d3: any;
    /** Attach the bundled geometry for this kind as options.geo (choropleth or basemap). */
    geoKind?: string;
    /**
     * WHERE THIS APP KEEPS THE CHART'S RESTING VIEW-STATE - a sort, an expanded row, a 3D
     * camera. Omit for the session store parked on the container element, which is the right
     * answer for most pages: the chart remembers while it is mounted and forgets on reload.
     *
     * Supply one to outlive the page. A React app is the host that most often has somewhere
     * better to put it - localStorage, a URL query, a user profile on the server - and no
     * default could pick between them, which is why this is a prop rather than a flag.
     */
    viewState?: ChartHostConfig["viewState"];
    /**
     * REMEMBER THE READER'S ZOOM AND PAN on a chart that calls d3.zoom(), across re-renders and, if
     * the hook's store keeps it, across a reload. Build it with createZoomMemoryHook() from
     * "@bicharts/chart-host/zoom-memory" over one ZoomMemoryHost per chart (module scope, useRef or
     * useMemo) with somewhere to keep the view. Absent (null or undefined), nothing is remembered. Host config:
     * a hook that arrives after mount, or goes away, rebuilds the host; a change from one hook to another does
     * not, and applies at the next rebuild (a new `code`, say), or at once if the component is remounted with a
     * `key`. So a hook built inline in the props is harmless. See createChartHost's `zoomMemory`.
     */
    zoomMemory?: ChartHostConfig["zoomMemory"];
    /**
     * CAN THE LABELS ON THE MARKS BE READ? Default on: after every render a label sitting on a
     * mark it cannot be read against is recoloured black or white. Pass `false` for a page that
     * owns its label colours, or `{ pageBg }` to name the canvas the chart sits on - a dark or
     * themed page is not white, and readability is measured against it. See createChartHost.
     */
    labelContrast?: ChartHostConfig["labelContrast"];
    /**
     * KEEP THE READER'S SCROLL when the same chart repaints (new data, new options, a rebuild).
     * Default on; a different chart opens at the top. Pass `false` for a page that manages the
     * chart's scrolling itself. Host config: changing it rebuilds the host. See createChartHost.
     */
    restoreScroll?: ChartHostConfig["restoreScroll"];
    /** What the label-contrast pass did after each render - counts, for a page that logs. */
    onLabelContrast?: ChartHostConfig["onLabelContrast"];
    /**
     * A WHITE PLATE BEHIND A LOGO that doesn't stand out from the background it sits on. Default on; the logo itself is never
     * changed. Pass `false` for a page that wants its pictures left as drawn. See createChartHost.
     */
    logoPlate?: ChartHostConfig["logoPlate"];
    /** What the logo pass did after a render of a chart that carries a picture - counts, for a page that logs. */
    onLogoPlate?: ChartHostConfig["onLogoPlate"];
    /** What the selection-glyph pass did after each paint, when `options.selectionGlyph` is set - counts, for a page
     *  that logs. The glyph itself, the dim level and the suppression fact ride the `options` prop. */
    onSelectionGlyphs?: ChartHostConfig["onSelectionGlyphs"];
    /**
     * A LAYOUT PASS run after every render, after label contrast and before the fit - e.g.
     * `createLegendFitPass()` from "@bicharts/chart-host/legend-fit", which slides a legend clear of
     * the plot and fits text to the frame. Absent by default. Build it ONCE (module scope or useMemo):
     * a new function each render rebuilds the host. See createChartHost's `layoutPass`.
     */
    layoutPass?: ChartHostConfig["layoutPass"];
    /**
     * THE CHART STOPPED BECAUSE THE DATA LACKS A COLUMN IT IS BUILT ON. Supplied: the chart's
     * container is left empty and this is called with the chart's reason, instead of the throw
     * reaching React - so a page can say what is missing where the chart would be. Absent: the
     * chart's place says it, in the language of `options.cultureCode`, and the console has the reason. See
     * createChartHost's `onInvalidSentinel`.
     */
    onInvalidSentinel?: ChartHostConfig["onInvalidSentinel"];
    /**
     * YOUR OWN WORDS for a chart that stopped because its data lacks something it is built on, shown in the chart's place:
     * a text ("{reason}" is replaced by the chart's own reason), or a function of the reason. Shown as you wrote it, in every
     * language. "" shows nothing. Absent: the package's sentence, in the language of `options.cultureCode`. Not read when
     * `onInvalidSentinel` is given, because then the page says it itself.
     */
    stoppedMessage?: string | ((reason: string) => string);
    /** The rows this chart's code was generated on. Every render compares the rows it drew against it (see createChartHost). */
    builtForRows?: ChartHostConfig["builtForRows"];
    /** Called when the rows drawn far outnumber builtForRows. Absent: chart-host says it once in the console. */
    onRowGrowth?: ChartHostConfig["onRowGrowth"];
    /** Identity within a <BicChartGroup> — the key other charts filter by. */
    id?: string;
    /** Take this group member's selection as a filter on THIS chart's rows. */
    filteredBy?: string;
    /**
     * How this chart REACTS to a sibling's selection.
     *
     *   "filter"    (default) — re-render with only the selected rows.
     *   "highlight"           — keep every mark, dim the ones outside the selection.
     *
     * A map almost always wants "highlight": filtering a bubble map to one city throws the
     * geography away, and the dashboard that motivated this option hand-rolled the dim out
     * of the `lch-*` classes to get it back. A table almost always wants "filter". The pair
     * — map highlights, table filters — is the ordinary coordinated dashboard, and it is
     * now two props rather than a DOM workaround.
     */
    respondsWith?: "filter" | "highlight";
    /**
     * THE PAGE FILTER THIS CHART SELECTS - from useBicFilter("RegionCode"). A click sets it, the
     * same click or a click on empty canvas clears it, and the filter's state is painted onto the
     * marks whoever changed it: `filter.clear()` from a page button clears the marks too. New data
     * keeps the selection, a key it no longer draws included; the chart is told how many are hidden.
     * The page reads `filter.value` / `filter.row` and never writes a select handler. With
     * `selects`, the filter owns what this chart shows as selected.
     */
    selects?: Filter;
    /**
     * THE PAGE FILTERS THIS CHART'S QUERY ALREADY APPLIES - a KPI deck whose query takes the picked country, a table the
     * page narrows with `filter.keep(rows)` before handing it over. The rows arrive narrowed, so the chart can't see the
     * filter; while one of these is active the chart is told (options.filterScope: the filter's label and the values its
     * chip shows), and its titles and comparisons say so ("North America · United States only", "rank 2 of 3 (United
     * States only)"). Cleared again when the filters clear. Not for the filter this chart `selects` unless its own rows
     * are narrowed by it too. Absent: the page's own options.filterScope, if any, goes through untouched.
     * A query that maps only some of a compound key's columns names them, `{ filter, takes }`: with
     * `treatAs(cell, "Accounts[Region]")` on a Region x Stage pick, `scopedBy={{ filter: cell, takes: ["Region"] }}` says
     * the region alone, and a stage-label pick (any region) says nothing, since that query keeps every row.
     */
    scopedBy?: ScopeSource | readonly ScopeSource[];
    /**
     * THE PAGE FILTERS THIS CHART APPLIES TO ITS OWN ROWS - for a chart that models on EVERY row and shows only the ones the
     * reader picked: a churn risk list rated from every customer, shown for one joining quarter. Give it every row (its query
     * takes none of these picks) carrying the picks' key columns, and pass the picks here; while one is active the chart is
     * told which rows it keeps (options.viewRows, positions in its rows) and what it keeps (options.viewScope), and it draws
     * only those. A filter whose key columns aren't in the chart's rows can't be applied and is left out, with one console
     * warning. Not for a filter the chart's query applies: that is `scopedBy`.
     */
    viewedBy?: ScopeSource | readonly ScopeSource[];
    /**
     * THE CHART'S OWN CONTROLS AS PAGE STATE - from useBicControls(). For a chart that draws
     * sliders (the What-if projection's rate and horizon): `controls.values` holds every
     * knob's value from the first draw (no slider has to move first), `controls.info` / `summary`
     * the chart's own label and readout for each ("growth per year +5.5%"), `controls.set(saved)`
     * applies a saved scenario and `controls.reset()` returns to the defaults. It owns the chart's
     * uiState / setUiState.
     */
    controls?: Controls;
    /**
     * Selection callback in SOURCE row indices (group) or payload indices (standalone). An empty
     * list means the selection was CLEARED: the same mark clicked again, a click on empty canvas,
     * or new data that no longer draws what was selected. The chart toggles for you - set your
     * state from exactly what this gives you, never toggle it again. Prefer `selects`.
     */
    onSelect?: (rowIdxs: number[]) => void;
    /**
     * Notes on marks: a badge on each key's mark, redrawn after every render - e.g.
     * `[{ column: "RegionCode", value: "JPN", label: "2", title: "..." }]`. Keyed by a value in a column,
     * never a row position, so a filter or a re-query never moves one.
     */
    annotations?: ChartHostConfig["annotations"];
    /** A badge was clicked (the mark beneath is not selected). */
    onAnnotationClick?: ChartHostConfig["onAnnotationClick"];
    /**
     * THE ROWS BEHIND A MARK. On, a click on a mark opens a small card beside it: the mark's name, its amounts, and "Show rows",
     * which lists the rows it was drawn from inside the chart's frame. Only for a chart whose generate answer says
     * `capabilities.rows.all` (the component chart-mcp writes sets it for you); where the drawn marks don't together name every
     * row, nothing is offered. No row leaves the page. An object turns it on and says what the page knows about the rows it handed over:
     * `{ complete: true, grain: "row", filteredOut: 0 }` for a whole table, `{ grain: "group" }` for a query that sums. What it doesn't say,
     * the list doesn't promise. `asText: true` adds a switch that shows the rows as text to copy. Rows a group or `scopedBy` filtered away are told by themselves.
     */
    rowsBehind?: boolean | PageRowFacts;
    className?: string;
    style?: React.CSSProperties;
    /** What a screen reader announces for the chart ("Occupancy vs average daily rate, by country"). */
    ariaLabel?: string;
}

// ── Group coordination ──────────────────────────────────────────────────────
//
// ONE active selection for the group, tagged with which chart produced it — the same
// model every BI tool uses. Every OTHER chart filters to it; the originating chart does
// not (it keeps showing all its marks, with the selected ones highlighted, so the user
// can see what they picked in context and click again to change it). That single rule
// gives mutual cross-filtering for free: click a bubble and the table filters, click a
// table row and the map filters, with no possibility of a feedback loop. The rules live in
// the core group; the context carries it, a snapshot of its selection - a new object on every
// publish and clear, which is what re-evaluates the members - and a token that changes only
// with the source table. A member's payload is re-derived when the token or ITS OWN filter
// changes, never merely because the selection did: a member whose rows did not change is
// repainted, not redrawn.
interface GroupCtx {
    group: ChartGroup;
    /** The whole group's active selection, whoever produced it. */
    selection: ChartGroupSelection;
    /** A new object whenever the source table (or its bindings) changes, and only then. */
    source: object;
}
const Ctx = createContext<GroupCtx | null>(null);

/** Read the group's selection from a page — for a "clear" button or a count. */
export function useBicSelection() {
    const g = useContext(Ctx);
    return {
        rows: (g?.selection.rows ?? []) as number[],
        sourceId: g?.selection.sourceId ?? null,
        clear: () => g?.group.clear(),
    };
}

export interface BicChartGroupProps {
    /** The ONE source table. Every member's payload is derived from it. */
    rows: Record<string, any>[];
    columns: any[];
    /** Choropleth join binding, applied when building each member's payload. */
    geo?: { column: string; kind: string } | null;
    /** Point-map geocoding binding (city/state/zip/lat/lon column names). */
    point?: GeoPointBinding | null;
    /** A route's far end (an origin-destination flow map); `point` is then the origin. */
    destination?: GeoPointBinding | null;
    children: ReactNode;
}

/**
 * Owns the source table and the selection bus. Members declare `id` and optionally
 * `filteredBy`; the group re-derives the filtered member's payload and translates row
 * indices in both directions, so a click in one chart filters another CORRECTLY.
 */
export function BicChartGroup({ rows, columns, geo, point, destination, children }: BicChartGroupProps) {
    // ONE core group for the component's life. A member captures it when its host is built, so
    // it is never replaced: a new source table goes in through setSource, which keeps the
    // selection, as this component always did.
    const groupRef = useRef<ChartGroup | null>(null);
    if (!groupRef.current) groupRef.current = createChartGroup(columns, rows, { geo, point, destination });
    const group = groupRef.current;
    const [sel, setSel] = useState<ChartGroupSelection>(group.selection);
    // Applied during render, before the members render, so they derive from the new table in
    // the same pass. Idempotent, so StrictMode's double render costs nothing.
    const source = useMemo(() => {
        group.setSource(columns, rows, { geo, point, destination });
        return {};
    }, [group, rows, columns, geo, point, destination]);
    // A "source" change is this component's own props: the render already carries it.
    useEffect(() => group.onChange((s, change) => { if (change !== "source") setSel(s); }), [group]);
    const value = useMemo<GroupCtx>(() => ({ group, selection: sel, source }), [group, sel, source]);
    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function BicChart(props: BicChartProps) {
    const { code, renderFn, options: pageOptions, d3, geoKind, viewState, zoomMemory, labelContrast, restoreScroll, onLabelContrast, logoPlate, onLogoPlate, onSelectionGlyphs, layoutPass,
            onInvalidSentinel, stoppedMessage, builtForRows, onRowGrowth, id, filteredBy, respondsWith, onSelect, annotations, onAnnotationClick,
            className, style, selects, scopedBy, viewedBy, controls, ariaLabel, rowsBehind } = props;

    // THE FILTERS THIS CHART'S QUERY APPLIES (scopedBy): followed here, so the chart is told when one changes even when the
    // page component that holds them doesn't re-render this one. While one is active, options.filterScope says what it
    // keeps; otherwise the page's own options.filterScope, if any. Once scopedBy has been given the key is always sent,
    // because an options change MERGES into what the chart was last handed: a fact left out would never clear.
    const scopeSources: readonly ScopeSource[] = scopedBy == null ? [] : Array.isArray(scopedBy) ? scopedBy as readonly ScopeSource[] : [scopedBy as ScopeSource];
    const scopeList = scopeSources.map(scopeFilterOf).filter((f): f is Filter => !!f);
    const scopeIds = scopeList.map(f => f?.id).join("\u0001");
    const subscribeScope = useCallback((cb: () => void) => {
        const offs = scopeList.map(f => f?.onChange?.(() => cb()));
        return () => { for (const off of offs) off?.(); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [scopeIds]);
    const scopeSnapshot = () => scopeList.map(f => f?.version).join(",");
    useSyncExternalStore(subscribeScope, scopeSnapshot, scopeSnapshot);
    const [scopeEver, setScopeEver] = useState(scopedBy !== undefined);
    if (scopedBy !== undefined && !scopeEver) setScopeEver(true);
    const scopeFact = scopedBy === undefined ? undefined : filterScopeOf(scopeSources);
    const scopeKey = scopeFact ? JSON.stringify(scopeFact) : "";
    const options = useMemo<ResolveOptionsInput | undefined>(
        () => scopeEver ? { ...(pageOptions ?? {}), filterScope: scopeFact ?? pageOptions?.filterScope } : pageOptions,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [pageOptions, scopeEver, scopeKey]);

    const ref = useRef<HTMLDivElement | null>(null);
    const hostRef = useRef<ChartHost | null>(null);
    const rowMapRef = useRef<number[] | null>(null);
    const ctx = useContext(Ctx);
    const group = ctx ? ctx.group : null;

    // Resolve this chart's payload: from the group (filtered + mapped) or the raw prop.
    // `filteredBy` narrows this to ONE partner when a page wants explicit one-way wiring;
    // omit it and the chart responds to whichever sibling published — mutual by default.
    const incoming = group ? group.incomingFor(id, filteredBy) : null;
    // HIGHLIGHT mode keeps the FULL payload — the sibling's selection is painted onto the
    // marks below instead of removing rows. Splitting it here rather than downstream is
    // what makes it a re-paint and not a re-render: the chart is never rebuilt, so a map
    // keeps its projection, its zoom and its basemap while the table beside it filters.
    const highlightMode = respondsWith === "highlight";
    const filterSel = highlightMode ? null : incoming;
    const built = useMemo(() => {
        if (!group) return null;
        return group.payloadFor(filterSel);
        // Re-derived only when this member's rows can differ: a new source table, or a new filter
        // for THIS member. A selection change that leaves its filter where it was - the origin, a
        // highlight member, a member wired to a different partner - keeps the same payload, so the
        // data effect below does nothing and the selection effect repaints.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [group, ctx?.source, filterSel && filterSel.join(",")]);
    const data = built ? built.payload : props.data;
    rowMapRef.current = built ? built.rowMap : null;

    // THE FILTERS THIS CHART APPLIES TO ITS OWN ROWS (viewedBy): followed like scopedBy, and turned into the positions of the
    // rows they keep. Once viewedBy has been given the keys are always sent (options MERGE), so a cleared pick clears.
    const viewSources: readonly ScopeSource[] = viewedBy == null ? [] : Array.isArray(viewedBy) ? viewedBy as readonly ScopeSource[] : [viewedBy as ScopeSource];
    const viewList = viewSources.map(scopeFilterOf).filter((f): f is Filter => !!f);
    const viewIds = viewList.map(f => f.id).join("\u0001");
    const subscribeView = useCallback((cb: () => void) => {
        const offs = viewList.map(f => f.onChange?.(() => cb()));
        return () => { for (const off of offs) off?.(); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [viewIds]);
    const viewSnapshot = () => viewList.map(f => f.version).join(",");
    const viewVersion = useSyncExternalStore(subscribeView, viewSnapshot, viewSnapshot);
    const [viewEver, setViewEver] = useState(viewedBy !== undefined);
    if (viewedBy !== undefined && !viewEver) setViewEver(true);
    const view = useMemo(() => viewEver ? viewOf(viewList, data as any) : null,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [viewEver, viewVersion, viewIds, data]);
    const viewKey = view ? JSON.stringify(view) : "";
    const optionsWithView = useMemo<ResolveOptionsInput | undefined>(
        () => view ? { ...(options ?? {}), viewRows: view.rows, viewScope: view.scope } : options,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [options, viewKey]);
    const dataRef = useRef(data);
    dataRef.current = data;
    // What the page filter reads a drawn row as: the SOURCE row object in a group (the page's own
    // rows, keyed by column name), or the payload row otherwise.
    const groupRef = useRef(group);
    groupRef.current = group;
    const bindingRef = useRef<FilterBinding | null>(null);
    const controlsRef = useRef<ControlsAttachment | null>(null);
    const readControlsSoon = () => {
        const h = hostRef.current, c = controlsRef.current;
        if (h && c) h.rendered.then(c.read, () => {});
    };
    // Whether the selection this chart shows now was made by the reader on it (not painted in).
    const userSelectedRef = useRef(false);
    const optKey = useMemo(() => JSON.stringify(optionsWithView ?? {}), [optionsWithView]);
    // THE ZOOM MEMORY: whether there is one is what rebuilds the host (the prop going from absent to present or back; null
    // and undefined are both absent), not which hook it is. A hook written inline, createZoomMemoryHook({ ... }) in the
    // props, is a new object on every parent render, over a new ZoomMemoryHost literal too; rebuilding on that would drop
    // the selection, restart the animation and lose the session's zoom on every render, and a callback that sets the
    // parent's state (onSelectionGlyphs) could loop. The latest COMMITTED hook is kept in a ref, set in a layout effect
    // that runs before the build below, so a host built for another reason (a new `code`) is built with the hook the page
    // passes now, and a render that was started and abandoned (a transition that suspends) cannot leave its prop behind.
    // A swap with nothing else changed applies at the next rebuild; a page that needs it at once remounts with a `key`.
    // Truthiness, not != null: a JavaScript page that writes zoomMemory={enabled && hook} passes false first.
    const zoomOn = !!zoomMemory;
    const zoomRef = useRef(zoomMemory || null);
    useLayoutEffect(() => { zoomRef.current = zoomMemory || null; });
    // LATE DATA: a page that passes data={query.data} mounts with none, and the build below bails. Its arrival bumps this
    // (see the layout effect after the build) so the host is built then. Data going away again keeps the host as it is.
    const [lateData, setLateData] = useState(0);
    const builtWithRef = useRef<{ data?: unknown; optKey?: string } | null>(null);
    // What this chart's selection reaches outside it, read when a lasso circles a group (selectionReachesPage).
    const reachRef = useRef({ selects, group, id });
    reachRef.current = { selects, group, id };

    // THE ROWS BEHIND A MARK: what the page says about its rows, and the card once its module is here.
    const rowsOn = !!rowsBehind;
    const cardsRef = useRef<SelectionCards | null>(null);
    const rowFactsRef = useRef<RowFacts>({});
    /** The reader's own pick on this chart, by its payload rows. */
    const pickRef = useRef<number[]>([]);
    const pickMovedRef = useRef(false);
    const { asText = false, ...said }: PageRowFacts = typeof rowsBehind === "object" ? rowsBehind : {};
    const asTextRef = useRef(asText);
    asTextRef.current = asText;
    const filteredAway = group && built ? group.rows.length - built.rowMap.length : 0;
    rowFactsRef.current = { ...said, marksNameAll: true, ...(filteredAway || scopeFact ? { filteredOut: filteredAway || said.filteredOut || 1 } : {}) };
    const cardOptionsRef = useRef<ResolveOptionsInput | undefined>(undefined);
    cardOptionsRef.current = optionsWithView;

    // Keep the newest callback without making it a rebuild trigger.
    const onSelectRef = useRef(onSelect);
    onSelectRef.current = onSelect;
    const onLabelContrastRef = useRef(onLabelContrast);
    onLabelContrastRef.current = onLabelContrast;
    const onLogoPlateRef = useRef(onLogoPlate);
    onLogoPlateRef.current = onLogoPlate;
    const onSelectionGlyphsRef = useRef(onSelectionGlyphs);
    onSelectionGlyphsRef.current = onSelectionGlyphs;
    const onInvalidSentinelRef = useRef(onInvalidSentinel);
    onInvalidSentinelRef.current = onInvalidSentinel;
    const stoppedMessageRef = useRef(stoppedMessage);
    stoppedMessageRef.current = stoppedMessage;
    const stoppedSeq = useRef(0);
    const builtForRowsRef = useRef(builtForRows);
    builtForRowsRef.current = builtForRows;
    const onRowGrowthRef = useRef(onRowGrowth);
    onRowGrowthRef.current = onRowGrowth;
    const onAnnotationClickRef = useRef(onAnnotationClick);
    onAnnotationClickRef.current = onAnnotationClick;
    // By content, so a page that builds the list inline on every render does not redraw the badges each time.
    const annKey = useMemo(() => JSON.stringify(annotations ?? []), [annotations]);
    const annotationsRef = useRef(annotations);
    annotationsRef.current = annotations;

    // GEOMETRY — core render() is synchronous by contract, so the host can only attach what
    // is already cached; a cold cache used to mean a bubble map that painted its marks over
    // NO land, with nothing but a console warning (2026-08-01). This binding is the one
    // async-aware layer, so it owns the fetch: when `geoKind` names geometry the cache
    // doesn't hold, load it and re-render.
    // loadGeo is cached and idempotent (StrictMode double-run is free), and a chart with no
    // geoKind never touches it. Preloading before mount still works and skips the one-frame
    // basemap pop-in.
    const [geoTick, setGeoTick] = useState(0);
    useEffect(() => {
        if (!geoKind || geoFromCache(geoKind)) return;
        let alive = true;
        loadGeo(geoKind).then(g => { if (alive && g) setGeoTick(t => t + 1); });
        return () => { alive = false; };
    }, [geoKind]);
    useEffect(() => {
        if (geoTick) hostRef.current?.render();
    }, [geoTick]);

    // BUILD/TEARDOWN — only when the code identity changes. useLayoutEffect so the chart
    // paints before the browser does, avoiding a flash of empty container.
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || (!code && !renderFn) || !data) return;
        const ctl = controls ? attachControls(() => hostRef.current, el, controls) : null;
        controlsRef.current = ctl;
        const hostOptions = ctl ? { ...(optionsWithView ?? {}), ...ctl.options } : optionsWithView;
        const host = createChartHost(el, { code, renderFn, data, options: hostOptions, d3, geoKind, viewState, zoomMemory: zoomRef.current,
                                           labelContrast, logoPlate, layoutPass, restoreScroll,
                                           onLabelContrast: r => onLabelContrastRef.current?.(r),
                                           onLogoPlate: r => onLogoPlateRef.current?.(r),
                                           onSelectionGlyphs: r => onSelectionGlyphsRef.current?.(r),
                                           // The page's own handling, or the sentence in the chart's place. Read when the
                                           // chart stops, so the newest prop wins without a rebuild.
                                           onInvalidSentinel: info => {
                                               const own = onInvalidSentinelRef.current;
                                               if (own) { own(info); return; }
                                               const mine = ++stoppedSeq.current;
                                               const say = info.reason || info.message;
                                               try { console.warn(`[@bicharts/chart-host] a chart stopped: ${say}`); } catch { /* no console */ }
                                               const el = ref.current;
                                               if (!el) return;
                                               import("./stoppedNote").then(m => {
                                                   // A later draw, a later stop or an unmount owns the element now.
                                                   if (mine !== stoppedSeq.current || ref.current !== el || el.firstChild) return;
                                                   m.showStopped(el, say, (cardOptionsRef.current as any)?.cultureCode, stoppedMessageRef.current);
                                               }, () => { /* the console has it */ });
                                           },
                                           // Getters, the onInvalidSentinel pattern: read at render time, so a new prop needs no
                                           // rebuild, and an absent callback stays absent (the console fallback is decided by presence).
                                           get builtForRows() { return builtForRowsRef.current ?? null; },
                                           get onRowGrowth() {
                                               return onRowGrowthRef.current ? (n: RowGrowthNotice) => onRowGrowthRef.current?.(n) : undefined;
                                           },
                                           annotations: annotationsRef.current ?? [],
                                           onAnnotationClick: a => onAnnotationClickRef.current?.(a),
                                           // What a filtering lasso reaches: the page filter (`selects`), or the
                                           // siblings of a chart that has an id in a group. This binding always
                                           // subscribes to the selection (for onSelect), so the host cannot count
                                           // subscribers here; an onSelect callback alone is not the page's filter.
                                           selectionReachesPage: () => !!reachRef.current.selects || !!(reachRef.current.group && reachRef.current.id),
                                           // Whether a click on a mark does anything at all: the same two,
                                           // or an onSelect the page passed. A chart with none of them draws its marks
                                           // inert rather than dimming the others for a click that filters nothing.
                                           marksSelect: () => !!reachRef.current.selects || !!(reachRef.current.group && reachRef.current.id)
                                               || typeof onSelectRef.current === "function" || rowsOn });
        hostRef.current = host;
        builtAnnKeyRef.current = annKey;
        const off = host.selection.onChange((payloadIdxs, source) => {
            // "host" = a programmatic clear WE issued (below) to drop a stale highlight.
            // Publishing it would overwrite the selection another chart just made — the
            // feedback loop that makes mutual cross-filtering fight itself.
            if (source === "host") return;
            userSelectedRef.current = payloadIdxs.length > 0;
            // Translate to SOURCE indices before anything leaves this chart.
            const sourceIdxs = toSourceRows(rowMapRef.current, payloadIdxs);
            if (group && id) group.publish(id, sourceIdxs);
            onSelectRef.current?.(sourceIdxs);
        });
        host.render();
        readControlsSoon();
        // What the host was BUILT with, so the effects below do not hand the same data or options
        // straight back: that was a second full render of every chart on mount.
        builtWithRef.current = { data, optKey };
        return () => {
            // StrictMode double-mount and every unmount land here: stop the timer, drop the
            // listeners, clear the DOM. Skipping this is the animated-chart leak.
            off();
            ctl?.detach();
            if (controlsRef.current === ctl) controlsRef.current = null;
            stoppedSeq.current++;       // a sentence still loading has no chart to stand for
            host.destroy();
            hostRef.current = null;
        };
        // labelContrast, logoPlate, layoutPass, restoreScroll and zoomMemory are HOST config, read once at creation, so changing one
        // is a rebuild (cheap: the code identity is unchanged, only the config) rather than a silent no-op - a zoom
        // memory hook that arrives after mount would otherwise never be used (zoomMemory counts only as present or absent).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [code, renderFn, d3, geoKind, labelContrast, logoPlate, layoutPass, restoreScroll, zoomOn, controls, lateData, rowsOn]);

    // The card for the reader's own pick. It goes with the pick, and when a sibling's selection or the page's own takes its place.
    useLayoutEffect(() => {
        const host = hostRef.current, el = ref.current;
        if (!host || !el || !rowsOn) return;
        let alive = true;
        pickRef.current = [];
        const off = host.selection.onChange((rows, source) => {
            if (source === "host" && sameRowSet(rows, pickRef.current)) return;     // the page painting back what was just picked
            pickRef.current = source === "host" ? [] : rows.slice();
            cardsRef.current?.onSelect(pickRef.current);
        });
        import("./reactRows").then(m => {
            if (!alive) return;
            const doc = el.ownerDocument.defaultView;
            if (doc?.getComputedStyle(el).position === "static") el.style.position = "relative";
            cardsRef.current = m.mountPageRows({
                container: el,
                getPayload: () => dataRef.current,
                getAggregation: () => String((cardOptionsRef.current as any)?.aggregation ?? ""),
                getCode: () => code,
                getFacts: () => rowFactsRef.current,
                getAsText: () => asTextRef.current,
                cultureCode: (cardOptionsRef.current as any)?.cultureCode,
            });
            if (pickRef.current.length) cardsRef.current.onSelect(pickRef.current);
        }, () => { /* the chart works as before without it */ });
        return () => {
            alive = false;
            off();
            cardsRef.current?.destroy();
            cardsRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [rowsOn, code, renderFn, d3, geoKind, labelContrast, logoPlate, layoutPass, restoreScroll, zoomOn, controls, lateData]);

    // No host yet and the data has just arrived (or the code changed while there was none): build now, before paint.
    useLayoutEffect(() => {
        if (!hostRef.current && data && ref.current && (code || renderFn)) setLateData(n => n + 1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);

    // THE PAGE FILTER - bound once the host exists, and again whenever the host is rebuilt or the
    // filter replaced. The first paint restores a selection made before this chart mounted (a
    // chart that remounts on a re-query shows what the page still holds).
    useLayoutEffect(() => {
        const host = hostRef.current;
        if (!host || !selects) return;
        const payloadRows = payloadRowReader(() => dataRef.current as any);
        const b = bindFilter(host, selects, {
            container: ref.current,
            rowAt(i) {
                const g = groupRef.current, map = rowMapRef.current;
                if (g && map) {
                    const s = map[i];
                    return s === undefined ? null : (g.rows[s] as Record<string, unknown>) ?? null;
                }
                return payloadRows.rowAt(i);
            },
            rowCount() {
                const map = rowMapRef.current;
                return groupRef.current && map ? map.length : payloadRows.rowCount();
            },
        });
        bindingRef.current = b;
        // Reconcile, not just paint: a chart that remounted after its query reloaded adopts the
        // selection its click made and drops it if the new rows don't carry it.
        b.reconcile();
        return () => {
            b.detach();
            if (bindingRef.current === b) bindingRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selects, code, renderFn, d3, geoKind, labelContrast, logoPlate, layoutPass, restoreScroll, zoomOn, controls, lateData, rowsOn]);

    // LIVE RESTYLE — options change without recompiling (colour scale, aggregation,
    // animMaxIdealFrames, maxMapPoints…). This is the whole point of setOptions. Skipped when the
    // options are the ones the host was just built with.
    useEffect(() => {
        if (!hostRef.current || !optionsWithView) return;
        if (builtWithRef.current?.optKey === optKey) return;
        builtWithRef.current = { ...builtWithRef.current, optKey };
        cardsRef.current?.clear();
        hostRef.current.setOptions(optionsWithView);
        readControlsSoon();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [optKey]);

    // NOTES ON MARKS changed - the badges alone are redrawn; the chart is not.
    const builtAnnKeyRef = useRef<string | null>(null);
    useEffect(() => {
        if (!hostRef.current || builtAnnKeyRef.current === annKey) return;
        builtAnnKeyRef.current = annKey;
        hostRef.current.setAnnotations(annotationsRef.current ?? []);
    }, [annKey]);

    // DATA change (including a cross-filter re-derive) — a redraw, never a recompile. Skipped when
    // it is the payload the host was just built with.
    useEffect(() => {
        if (!hostRef.current || !data) return;
        if (builtWithRef.current?.data === data) return;
        builtWithRef.current = { ...builtWithRef.current, data };
        cardsRef.current?.clear();
        pickMovedRef.current = pickRef.current.length > 0;
        hostRef.current.setData(data);
        // The page filter's selection, against the rows drawn now: kept if its key is still here.
        bindingRef.current?.reconcile();
        readControlsSoon();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);

    // Drop a STALE highlight: once the group's selection belongs to someone else (or was
    // cleared), this chart must stop showing its own marks as selected. Without it a
    // "Clear" button empties the filter while the origin chart stays visibly dimmed.
    //
    // In HIGHLIGHT mode the same effect does the opposite job as well: a sibling's
    // selection is PAINTED here rather than clearing. Both branches route through the
    // host's `"host"` source, so nothing published here comes back as a new selection.
    //
    // A chart bound to a page filter (`selects`) skips this: the filter owns what it shows.
    //
    // NEW DATA THAT DROPS A SELECTION IS REPORTED. When a new source table makes this effect clear
    // a selection the reader made on this chart, `onSelect([])` says so - the page's own state of
    // what's selected would otherwise go stale, still showing a pick the chart no longer does.
    const lastSourceRef = useRef<object | undefined>(ctx?.source);
    useEffect(() => {
        const host = hostRef.current;
        if (!host || !ctx) return;
        const sourceChanged = lastSourceRef.current !== ctx.source;
        lastSourceRef.current = ctx.source;
        if (selects) return;
        const before = (host.selection.current ?? []).length;
        const moved = pickMovedRef.current;
        pickMovedRef.current = false;
        syncMemberSelection(host, ctx.selection, id, highlightMode, incoming, rowMapRef.current);
        // A pick on a chart a sibling had filtered takes that filter off: the chart is redrawn with all its rows, and the card is for the
        // same mark in them.
        if (moved && !sourceChanged && ctx.selection.sourceId === id) {
            pickRef.current = (host.selection.current ?? []).slice();
            if (pickRef.current.length) cardsRef.current?.onSelect(pickRef.current);
        }
        if (sourceChanged && before && !(host.selection.current ?? []).length && userSelectedRef.current) {
            userSelectedRef.current = false;
            onSelectRef.current?.([]);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ctx?.selection, id, ctx, highlightMode, incoming && incoming.join(","), selects]);

    // No children: the chart owns this element's contents.
    return <div ref={ref} className={className} style={style}
                role={ariaLabel ? "figure" : undefined} aria-label={ariaLabel || undefined} />;
}

// ── The page's filters ─────────────────────────────────────────────────────────
//
// What a page filters by, kept by column VALUES (a country code, a route's two ends) rather than
// by any chart's row positions, so it survives re-queries and works across charts drawn from
// different queries. See filterScope.ts for the rules; these are the React handles.

// The page every filter belongs to unless a <BicPage> says otherwise: one per app, so a page needs
// no provider for <BicFilterChips /> to list its filters - and a hook called in the same component
// that renders the chips can't miss them by sitting outside its own provider.
const defaultScope = createFilterScope();
const PageCtx = createContext<FilterScope>(defaultScope);

/**
 * A SEPARATE filter scope, for an app with several independent pages or panels mounted at once.
 * Not needed otherwise: every filter joins the app's one default scope. Call useBicFilter in a
 * component INSIDE it - a hook can't see a provider its own component renders.
 */
export function BicPage({ children }: { children: ReactNode }) {
    const ref = useRef<FilterScope | null>(null);
    if (!ref.current) ref.current = createFilterScope();
    return <PageCtx.Provider value={ref.current}>{children}</PageCtx.Provider>;
}

/**
 * A page filter keyed by one model column ("RegionCode") or several (a route:
 * ["OriginCode", "DestinationCode"]). Pass it to a chart's `selects` and read
 * `value` / `values` / `row` / `active` for the rest of the page; `clear()` clears it and the
 * chart's marks. Re-renders the component on every change. The key columns are read once.
 *
 * SEVERAL PANELS PICKING ONE KEY ARE ONE PICK: give their filters one `group` ("country") and the most recent pick is
 * the page's one pick - a pick in one clears the others, the picked mark shows in every member's chart and a click on it
 * in any of them clears it, and only the member holding it is active (one chip, one scope line). Each panel's query
 * still takes every member but its own, so the panel a reader picked in keeps all its marks.
 */
export function useBicFilter(columns: string | readonly string[], opts?: FilterOptions): Filter {
    const scope = useContext(PageCtx);
    const ref = useRef<Filter | null>(null);
    if (!ref.current) ref.current = createFilter(columns, opts);
    const f = ref.current;
    useEffect(() => scope.add(f), [scope, f]);
    // A group member re-renders when a sibling takes or drops the pick, too.
    const snapshot = () => `${f.version}:${f.pick?.id ?? ""}:${f.pick?.version ?? ""}`;
    useSyncExternalStore(cb => f.onPick ? f.onPick(() => cb()) : f.onChange(() => cb()), snapshot, snapshot);
    return f;
}

/**
 * A chart's in-chart controls as page state: pass to the chart's `controls`, read `values`, `info`
 * and `summary`, `set(saved)` to apply a saved scenario, `reset()` for the defaults. Re-renders the
 * component on every change. `initial` seeds the values the chart first draws with.
 */
export function useBicControls(initial?: Readonly<Record<string, unknown>>, opts?: { id?: string }): Controls {
    const scope = useContext(PageCtx);
    const ref = useRef<Controls | null>(null);
    if (!ref.current) ref.current = createControls(initial);
    const c = ref.current;
    // Registered with the page, so a saved view (useBicView, useBicUrlState) carries the chart's controls too.
    useEffect(() => scope.addControls(opts?.id ?? "controls", c), [scope, c, opts?.id]);
    useSyncExternalStore(cb => c.onChange(() => cb()), () => c.version, () => c.version);
    return c;
}

/**
 * THE PAGE'S VIEW, SAVED AND PUT BACK: every page filter's keys and every chart's controls (useBicControls). `save()`
 * returns a JSON-safe view to store (a saved view, a user preference); `restore(view)` puts one back; `token()` /
 * `restoreToken(t)` do the same as a URL-safe string for a link.
 */
export function useBicView(): { save: () => PageView; restore: (v: PageView | null | undefined) => void;
                                token: () => string; restoreToken: (t: string | null | undefined) => void } {
    const scope = useContext(PageCtx);
    return useMemo(() => ({
        save: () => scope.save(),
        restore: (v: PageView | null | undefined) => scope.restore(v),
        token: () => viewToken(scope.save()),
        restoreToken: (t: string | null | undefined) => scope.restore(viewFromToken(t)),
    }), [scope]);
}

/**
 * THE VIEW IN THE ADDRESS BAR (opt-in): restores the page's filters and controls from `?<param>=` on mount, then keeps
 * the parameter current as they change (history.replaceState - no navigation, no new history entries). A copied link
 * opens the page as it was. Call once, in the page component, after its useBicFilter / useBicControls calls.
 *
 * Only a change of a filter's or controls' VALUE rewrites the parameter. A filter or a chart's controls coming or going
 * does not: under React's StrictMode the simulated unmount removes every filter before this hook unsubscribes, and
 * writing then saved an empty page and dropped the view from the address bar right after it was restored.
 */
export function useBicUrlState(param = "view"): void {
    const scope = useContext(PageCtx);
    useEffect(() => {
        if (typeof window === "undefined") return;
        const url = new URL(window.location.href);
        scope.restore(viewFromToken(url.searchParams.get(param)));
        const members = () => [...scope.filters, ...scope.controls.values()];
        let seen = members();
        return scope.onChange(() => {
            const now = members();
            const joinedOrLeft = now.length !== seen.length || now.some((m, i) => m !== seen[i]);
            seen = now;
            if (joinedOrLeft) return;
            const u = new URL(window.location.href);
            const view = scope.save();
            const empty = !view.filters && !view.controls;
            if (empty) u.searchParams.delete(param); else u.searchParams.set(param, viewToken(view));
            if (u.href !== window.location.href) window.history.replaceState(window.history.state, "", u.href);
        });
    }, [scope, param]);
}

/**
 * A DEVELOPER'S VIEW OF THE PAGE'S STATE: every filter (its keys, its text, the last change and why), every chart's
 * controls, and the last changes in order. Collapsed in a corner; render it only in development.
 */
export function BicDevtools({ max = 20 }: { max?: number }) {
    const scope = useContext(PageCtx);
    const [, tick] = useState(0);
    const log = useRef<string[]>([]);
    useEffect(() => scope.onChange(() => {
        const at = new Date().toLocaleTimeString();
        const changed = scope.filters.map(f => `${f.label}: ${f.active ? f.text : "(none)"}${f.reason ? ` [${f.reason}]` : ""}`);
        log.current = [`${at}  ${changed.join(" | ")}`, ...log.current].slice(0, max);
        tick(t => t + 1);
    }), [scope, max]);
    const box: React.CSSProperties = { position: "fixed", right: 8, bottom: 8, zIndex: 2147483000, maxWidth: 420,
        maxHeight: "50vh", overflow: "auto", font: "12px/1.4 ui-monospace, monospace", background: "Canvas",
        color: "CanvasText", border: "1px solid GrayText", borderRadius: 6, padding: 6, opacity: 0.95 };
    return (
        <details className="bic-devtools" style={box}>
            <summary style={{ cursor: "pointer" }}>chart-host: {scope.active.length} filter(s) active</summary>
            {scope.filters.map(f => (
                <div key={f.id}>
                    <b>{f.label}</b> [{scope.keyOf?.(f) ?? f.key}] {f.active ? JSON.stringify(f.keys) : "(none)"} {f.text && `"${f.text}"`}
                    {f.reason ? ` - last: ${f.reason}` : ""} v{f.version}
                </div>
            ))}
            {[...scope.controls].map(([k, c]) => <div key={k}><b>controls</b> [{k}] {c.summary || JSON.stringify(c.values)}</div>)}
            <div style={{ marginTop: 4, opacity: 0.8 }}>{log.current.map((l, i) => <div key={i}>{l}</div>)}</div>
        </details>
    );
}

/** Every filter on the page (or the enclosing <BicPage>), and its clear-all - for a page's own chip bar or count. */
export function useBicFilters(): { filters: readonly Filter[]; active: readonly Filter[]; clearAll: () => void } {
    const scope = useContext(PageCtx);
    const [, tick] = useState(0);
    useEffect(() => scope.onChange(() => tick(t => t + 1)), [scope]);
    return { filters: scope.filters, active: scope.active, clearAll: () => scope.clearAll() };
}

export interface BicFilterChipsProps {
    className?: string;
    /** Each chip's class (the label, the value and its × are inside). */
    chipClassName?: string;
    /** The words on the clear-all button, shown when two or more filters are active. Default "Clear all". */
    clearAllText?: string;
    style?: React.CSSProperties;
}

/**
 * What the page is filtered by: one chip per active filter ("Country: Japan ×"), a × that
 * clears it (and its chart's marks), and "Clear all" when two or more are active. Renders nothing
 * while nothing is filtered. Plain markup with class names to style.
 */
export function BicFilterChips({ className, chipClassName, clearAllText = "Clear all", style }: BicFilterChipsProps) {
    const { active, clearAll } = useBicFilters();
    if (!active.length) return null;
    const chip: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 6, padding: "2px 4px 2px 10px",
                                        border: "1px solid currentColor", borderRadius: 999, font: "inherit", lineHeight: 1.6 };
    const x: React.CSSProperties = { border: 0, background: "transparent", color: "inherit", cursor: "pointer",
                                     font: "inherit", padding: "0 6px", lineHeight: 1 };
    return (
        <div className={["bic-filter-chips", className].filter(Boolean).join(" ")} role="group" aria-label="Filters"
             style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", ...style }}>
            {active.map(f => (
                <span key={f.id} className={["bic-filter-chip", chipClassName].filter(Boolean).join(" ")}
                      style={chipClassName ? undefined : chip}>
                    <span className="bic-filter-chip-label">{f.label}: </span>
                    <span className="bic-filter-chip-value">{f.text}</span>
                    <button type="button" className="bic-filter-chip-clear" aria-label={`Clear ${f.label}`}
                            style={chipClassName ? undefined : x} onClick={() => f.clear()}>×</button>
                </span>
            ))}
            {active.length > 1 && (
                <button type="button" className="bic-filter-chips-clear-all" onClick={clearAll}
                        style={{ font: "inherit", background: "transparent", border: 0, color: "inherit",
                                 textDecoration: "underline", cursor: "pointer" }}>{clearAllText}</button>
            )}
        </div>
    );
}

/**
 * THE SIZE A CHART SHOULD DRAW AT: the element's measured box, kept current as it resizes.
 *
 * A chart draws to `options.width` / `options.height`, and a page that hard-codes them draws the
 * same size in a phone and on a wall. Give the element its size in CSS (a width of 100%, a height
 * or an aspect ratio) and pass what this measures. `{ width: 0, height: 0 }` until the element has
 * been measured - skip rendering until then rather than drawing at zero.
 */
export function useMeasuredSize(ref: RefObject<Element | null>): { width: number; height: number } {
    const [size, setSize] = useState({ width: 0, height: 0 });
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const read = () => {
            const r = el.getBoundingClientRect();
            const width = Math.round(r.width), height = Math.round(r.height);
            // Same box, same object: a resize callback that changes nothing must not re-render.
            setSize(s => (s.width === width && s.height === height ? s : { width, height }));
        };
        read();
        if (typeof ResizeObserver === "undefined") return;
        const ro = new ResizeObserver(read);
        ro.observe(el);
        return () => ro.disconnect();
    }, [ref]);
    return size;
}

/** The rows a chart's view filters keep: positions in data.rows passing EVERY active filter whose key columns the rows carry, and
 *  what they keep as a reader reads it. Undefined values (no active, applicable filter) mean every row is in view. Exported for tests. */
const warnedView = new Set<string>();
export function viewOf(filters: readonly Filter[], data: { columns?: readonly { name: string }[]; rows?: readonly unknown[] } | null | undefined):
        { rows: number[] | undefined; scope: ReturnType<typeof filterScopeOf> } {
    const names = (data?.columns ?? []).map(c => c.name);
    const active = filters.filter(f => f.active);
    const usable = active.filter(f => {
        const ok = f.columns.every(c => names.includes(c));
        if (!ok && !warnedView.has(f.id)) {
            warnedView.add(f.id);
            try { console.warn(`[chart-host] viewedBy: filter "${f.label}" is keyed by ${f.columns.join(", ")}, which this chart's rows `
                + `don't carry, so it can't keep rows here - add the column to the chart's query.`); } catch { /* no console */ }
        }
        return ok;
    });
    if (!usable.length) return { rows: undefined, scope: undefined };
    const rows: number[] = [];
    const list = data?.rows ?? [];
    for (let i = 0; i < list.length; i++) {
        const r = list[i];
        const o: Record<string, unknown> = {};
        if (Array.isArray(r)) names.forEach((n, k) => { o[n] = r[k]; });
        else Object.assign(o, r as Record<string, unknown>);
        if (usable.every(f => f.has(o))) rows.push(i);
    }
    return { rows, scope: filterScopeOf(usable) };
}
