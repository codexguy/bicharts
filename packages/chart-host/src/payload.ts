// The RenderData builder — the exact `data` object generated render(container,
// data, options) expects, shared by the Power BI visual (buildD3DataPayload) and
// the MCP client (dataPayload) so the wire shape can never fork (Phase B remainder
//). Semantics moved VERBATIM from the visual:
//   { columns: [...cols, __rowIdx__ [, __geoIso__] ],
//     rows:    [ [v0, …, vN, rowIdx [, iso]], … ] }   // positional; Date→ISO; null-coalesced
// The trailing __rowIdx__ is HOST METADATA: its value is the row's position, and it
// is what a mark's data-row-idx attribute carries back to the host on click.
// __geoIso__ (geo binding present) is the deterministic ISO/USPS/prefix join key
// (shape-core buildGeoIsoColumn; unmatched → null) the code binds against feature.id.
// Locked by chart-host/tests/payload.test.ts (oracle = the visual's original loop).
// A real PACKAGE specifier, not a path out of this package. The relative form
// ("../../shape-core/src/…") is what made `npm pack` ship a tarball whose every import
// failed, and no tsconfig alias could fix it: TypeScript does not route RELATIVE specifiers
// through `paths`, so `tsc -b` failed where the bundler succeeded.
import {
    buildGeoIsoColumn, isJoinGeoKind, buildGeoPointColumns, resolvePointRoles, type GeoKind,
    normalizeLocalMidnightDates, anchorLocalWallClockDates, type GeoRegion, coordinateAxisOfWords, clusterRows,
} from "@bicharts/shape-core";
// GeoPointPrecision comes from OUR contract, not shape-core: it appears in this module's
// public return type, and shape-core is a build-time devDependency that consumers never
// install — so importing the type here put a dangling specifier in the shipped payload.d.ts.
import type { GeoPointPrecision, GeoMapKind, GeoPointRoleFact } from "./contract";

/** Which columns hold the place parts a coordinate can be resolved from. Any subset;
 *  the cascade uses the most precise tier available per row. */
export interface GeoPointBinding {
    city?: string;
    state?: string;
    zip?: string;
    lat?: string;
    lon?: string;
    // A matching CONSTRAINT like state (any non-blank source attribute must match the
    // same value or a blank in the lookup row), and — since the country tier — also the
    // placement of last resort. Optional: absent = unconstrained.
    country?: string;
    // Which map's gazetteer rows the city tier may use. The v2 table (2026-08-02)
    // carries per-row map-kind flags so ONE list serves every point map, each map
    // declaring its own scope. Absent = "north-america" — the pre-v2 candidate set
    // exactly, so an older caller that never sends this is byte-identical.
    mapKind?: GeoMapKind;
    // The continent a continent bubble map shows (the generation's GeoRegion): a province or town name several
    // countries share is narrowed to it before it is called ambiguous. Absent: no continent narrowing.
    region?: string | null;
}

/** What a point binding's resolution ACHIEVED, so the chart can annotate honestly rather
 *  than implying a precision it does not have. Named (rather than inlined on RenderPayload)
 *  because an origin-destination map carries TWO of them, and the two must be the same
 *  contract — see `geoPointDest`. */
export interface GeoPointReport {
    precision: GeoPointPrecision | null;
    // Rows per tier. `precision` alone is a CEILING and reads the same for 1-of-42
    // and 42-of-42 coarse rows, so a caption written from it can be false for almost
    // the whole map; these counts are what the chart should annotate from.
    precisionCounts: Record<GeoPointPrecision, number>;
    // The rows a coarse-tier caption is actually about, named and capped.
    coarseExamples: string[];
    unplaced: number;
    unplacedExamples: string[];
    ambiguousRows: number;
    // The rows behind ambiguousRows, named so the chart's info call-out can tell the
    // user WHAT to disambiguate (add a state/country column). ADDITIVE + optional —
    // absent on older hosts, and old generated code needs nothing from it: ambiguous
    // rows carry null coordinates, so its own off-map counting already covers them.
    ambiguousExamples?: string[];
    // What the ROLE resolution did to the caller's binding, so the chart can say when
    // its coordinates rest on something other than what was asked for. Both are
    // ADDITIVE and optional: a host on an older contract simply ignores them.
    //   backfilled — roles the binding omitted, resolved from the data
    //                ("state=StateCode (100% states/provinces)")
    //   refused    — roles the binding named that were rejected, with why
    //                ("state=Country (every value is a country, not a state)")
    rolesBackfilled?: string[];
    rolesRefused?: string[];
    // The same decisions as data, refusals first: what a host words in the reader's language.
    roleFacts?: GeoPointRoleFact[];
}

/** How a province map's rows were placed (geo binding with grain "admin1"), so the chart can say what its provinces
 *  rest on: the reader's province values, their coordinates, or their cities rolled up. */
export interface GeoProvinceReport {
    /** Rows placed by each source. */
    sources: { province: number; coordinates: number; city: number };
    /** Rows whose city matched more than one province: not placed, never guessed. */
    ambiguousRows: number;
    ambiguousExamples: string[];
    /** Rows whose coordinates landed in no province. */
    unplacedPoints: number;
    /** Ids that stand for several whole shapes, with their name and shapes (shape-core's ProvinceIsoColumn): provinceFrame draws each as one. */
    groups?: Record<string, { name: string; members: string[] }>;
    /** Shapes several divisions in the data share, with their names: provinceFrame writes them on the shape. */
    shared?: Record<string, string[]>;
    /** Of those, the shapes the data also names as a whole, with that name: written on the shape beside its divisions. */
    wholes?: Record<string, string>;
}

/** The province join a host hands a province-map binding: shape-core's buildProvinceIsoColumn. Typed here, not imported,
 *  because the province code lives off this package's main entry (its eager budget): a host already loads shape-core to
 *  profile, so it passes the function it has rather than this bundle carrying a second copy. */
export type ProvinceJoin = (
    rows: Array<{ province?: unknown; city?: unknown; country?: unknown; lat?: unknown; lon?: unknown }>,
    opts: { provinceKind?: string | null; deriveProvinces?: boolean; locate?: (lat: number, lon: number) => string | null },
) => { iso: (string | null)[]; source: ("province" | "coordinates" | "city" | null)[]; unmatched: string[]; matchedRows: number;
       totalRows: number; ambiguousRows: number; ambiguousExamples: string[]; ambiguousDistinct?: number; unplacedPoints: number;
       groups?: GeoProvinceReport["groups"]; shared?: GeoProvinceReport["shared"]; wholes?: GeoProvinceReport["wholes"] };

/** A geo binding. A province map adds `grain: "admin1"`, its continent and `join`; the province value, a blank province's
 *  coordinates (through `locate`, from "@bicharts/chart-host/provinces" provinceLocator) and its city are then read in that
 *  order (the city and coordinate columns may be named in `fallback` beside the bound column), unless the reader turned
 *  deriving provinces off. A province binding without `join` builds no join column. */
export interface GeoBinding {
    column: string;
    kind: string;
    grain?: string | null;
    region?: string | null;
    fallback?: { city?: string | null; country?: string | null; lat?: string | null; lon?: string | null } | null;
    deriveProvinces?: boolean;
    /** Places a coordinate in its province (provinceLocator over the continent's geometry). Absent: coordinates do not place. */
    locate?: ((lat: number, lon: number) => string | null) | null;
    /** Builds the province join (shape-core buildProvinceIsoColumn). Required for grain "admin1". */
    join?: ProvinceJoin | null;
}

export interface RenderPayload {
    columns: any[];
    rows: any[][];
    /** Present only for a province map: what placed its rows. */
    geoProvince?: GeoProvinceReport;
    // Present only when a geo binding was given: feeds options.geoUnmatched
    // ("N regions unmatched"). undefined for non-geo payloads.
    geoUnmatched?: { count: number; examples: string[] };
    // Diagnostics companion: DISTINCT raw values that failed to resolve (examples is
    // capped at 8; this is the uncapped count the visual's geoIso-d3 log reports).
    geoUnmatchedDistinct?: number;
    // Present only when a POINT binding was given (city/state/zip -> coordinates).
    // Feeds options.geoPoint so the chart can annotate honestly: `precision` is the
    // COARSEST tier any row needed; `ambiguousRows` counts rows whose name matched
    // MULTIPLE places and were therefore NOT plotted (v2 matching, 2026-08-02 — refusal
    // replaced the old largest-city tie-break).
    geoPoint?: GeoPointReport;
    /**
     * WHY THERE IS NO MAP — the refusals that survive when nothing could be placed.
     *
     * `geoPoint.rolesRefused` above only exists when a binding resolved, so the one case where
     * an explanation is worth most — the resolver rejected every candidate and the chart is
     * about to draw its own empty state — reported NOTHING. That is how "no coordinate data
     * available" over a table full of countries cost a day: the classifier had a precise
     * reason ("only 95.5% of values are country identifiers") and no way to say it.
     *
     * Present whenever a point binding was attempted and something was refused, whether or not
     * a map came out of it. 2026-08-02: "be sure to provide feedback in the output that
     * helps call out exceptions / decisions like this, if possible."
     */
    geoPointRefused?: string[];
    /**
     * The SECOND endpoint's resolution report (origin-destination flow map, 2026-08-15).
     * Identical in shape to `geoPoint` because it is produced by the identical function —
     * the two ends of a route must be placed by the same rules or the arc between them is a
     * line drawn to the wrong place.
     *
     * Present ONLY when a destination binding was given, which keeps every other chart's
     * options object byte-identical. A flow map annotates from BOTH: "12 of 40 origins" and
     * "31 of 40 destinations positioned at the largest city in each country" are separate
     * facts, and a single blended count would hide which end of the route is the coarse one.
     */
    geoPointDest?: GeoPointReport;
    /**
     * The host re-anchored date cells to the UTC midnight of their day (opts.utcDays). Promoted into
     * options.dateCellsAreUtcDays, which tells a chart - and the server-shipped date shim inside it -
     * that no cell can still be sitting at the reader's local midnight. Present only when utcDays was
     * requested, so every other payload is unchanged.
     */
    dateCellsAreUtcDays?: boolean;
    /** Which columns the re-anchoring actually moved (diagnostics; empty when every date was already
     *  UTC midnight). Present only alongside dateCellsAreUtcDays. */
    utcDayColumns?: string[];
    /** The host re-anchored timed date cells to the UTC wall clock (opts.localWallClock). Present only when it was requested. */
    dateCellsAreUtcWallClock?: boolean;
    /** Which columns that moved (diagnostics). Present only alongside dateCellsAreUtcWallClock. */
    utcWallClockColumns?: string[];
}

/** One resolved point channel — the coordinate arrays plus the metadata a chart annotates
 *  from. Factored out of buildRenderPayload so an ORIGIN and a DESTINATION endpoint resolve
 *  through BYTE-IDENTICAL code (2026-08-15, the origin-destination flow map). Two endpoints
 *  that placed places by different rules would draw an arc between two different geographies:
 *  the same city name landing at its gazetteer coordinate at one end of a route and at its
 *  country's anchor at the other is not a subtle error, it is a line drawn to the wrong place.
 *  Sharing the function is what makes that impossible rather than merely unlikely. */
interface PointChannel {
    lat: (number | null)[] | null;
    lon: (number | null)[] | null;
    prec: (string | null)[] | null;
    geoPoint: GeoPointReport | undefined;
    rolesRefused: string[];
    refusedFacts: GeoPointRoleFact[];
}

/** The host column carrying each row's position in the payload - what a mark's data-row-idx reports. */
const ROW_IDX_COLUMN = "__rowIdx__";

function resolvePointChannel(
    cols: Array<{ name: string } & Record<string, any>>,
    rowObjs: Array<Record<string, any>>,
    point: GeoPointBinding | null | undefined,
): PointChannel {
    // POINT geocoding: resolve each row to a coordinate from whatever place parts it has
    // (City+State -> ZIP -> State) and append __geoLat__/__geoLon__. This is what lets a
    // point map draw from city NAMES alone, with no lat/lon columns in the data. Skipped
    // entirely when the caller supplied no point binding, so non-map charts pay nothing.
    let pLat: (number | null)[] | null = null;
    let pLon: (number | null)[] | null = null;
    // Aligned 1:1 with pLat/pLon so a MARK can disclose its own precision. The aggregate
    // counts below can only ever say "19 of 117 approximated" - true, and useless to the
    // reader hovering one bubble, who gets a city name over a DIFFERENT city's coordinates.
    let pPrec: (string | null)[] | null = null;
    let geoPoint: GeoPointReport | undefined;
    // The caller's binding is a HINT, not the last word. The codegen response names these
    // roles and can leave one out — a production point map named the city, not the state, so
    // City+State never engaged and 8 marks landed on the wrong same-named city. Verify
    // what was named and backfill what was not, from the values themselves.
    // Measures are excluded: a place is a dimension, and a 5-digit Revenue reads as a ZIP.
    let bind: GeoPointBinding | null = point ?? null;
    let rolesBackfilled: string[] = [];
    let rolesRefused: string[] = [];
    let roleFacts: GeoPointRoleFact[] = [];
    // The column the resolver passed over, kept ONLY so an unplaced row can be named. When a
    // country hint is swapped for a cleaner column, the rows that then fail are typically the
    // ones whose value in the WINNING column is blank — so without this the report can count
    // them and not say which they are, which is the silent drop it exists to prevent.
    let labelCol: string | undefined;
    if (bind) {
        const dims = cols.filter(c => !c.isMeasure).map(c => c.name);
        // COORDINATES COME FROM THE FULL SET (2026-09-02). `dims` excludes measures for a good
        // reason — a store number would be adopted as the ZIP column on digit shape alone — but
        // that same list also decided whether an EXPLICITLY HINTED latitude was used, and a
        // coordinate is always a measure. So the lat/lon roles were unreachable by construction
        // and every point map fell through to geocoding place NAMES instead: measured on a
        // 21-city table with explicit Latitude/Longitude, `precisionCounts.latlon = 0`, two rows
        // refused outright for an ambiguous name while carrying exact coordinates, and the rest
        // drawn at the gazetteer's coordinates rather than the sheet's — so editing a Latitude
        // cell moved no mark. The archetype prompts say the opposite in as many words ("read
        // coordinates from the data rows ... NEVER geocode place names"), so this was the host
        // contradicting the contract it hands the model. resolvePointRoles range-checks both
        // roles now that they are reachable; the backfill still draws from `dims` alone.
        const res = resolvePointRoles(dims, rowObjs, bind, point?.mapKind, cols.map(c => c.name));
        bind = res.bind;
        rolesBackfilled = res.backfilled;
        rolesRefused = res.refused;
        roleFacts = res.facts ?? [];
        const lf = res.labelFallback;
        labelCol = lf && (lf.country || lf.city || lf.state || lf.zip);
    }
    // COUNTRY is a PLACEABLE role, not merely a matching constraint. It was only the latter
    // when this gate was written; the COUNTRY precision tier (shape-core 0.4.2, "COUNTRY
    // precision tier + the world basemap kind") made country-alone a real placement — "the
    // coarsest honest answer" — and this line was never updated alongside it. The effect was
    // silent and total: a World point map over country-only data took this branch as false,
    // never called buildGeoPointColumns, appended no __geoLat__/__geoLon__, and the chart
    // drew its own "no coordinate data" empty state — while the resolver was perfectly
    // capable of placing every row. Seen on a real country-metrics dataset: 44 countries,
    // server binding {"country":"Country"}.
    const hasPointBind = !!bind && !!(bind.city || bind.state || bind.zip || bind.country || (bind.lat && bind.lon));
    if (hasPointBind) {
        const p = bind!;
        const built = buildGeoPointColumns(rowObjs.map(r => ({
            lat: p.lat ? r[p.lat] : null,
            lon: p.lon ? r[p.lon] : null,
            city: p.city ? r[p.city] : null,
            state: p.state ? r[p.state] : null,
            zip: p.zip ? r[p.zip] : null,
            country: p.country ? r[p.country] : null,
            label: labelCol ? r[labelCol] : null,
        })), point?.mapKind, (point?.region ?? null) as GeoRegion | null);
        pLat = built.lat; pLon = built.lon; pPrec = built.precisions;
        geoPoint = {
            precision: built.precision,
            precisionCounts: built.precisionCounts,
            coarseExamples: built.coarseExamples,
            // STRICTLY no-match. Ambiguous rows are deliberately NOT in here: new charts
            // report them from ambiguousRows/ambiguousExamples, while OLD generated code
            // still shows them — it computes its own off-map count from null coordinates
            // and takes max(offMap, unplaced), so the not-shown total stays right without
            // double-counting on either side of the upgrade.
            unplaced: built.totalRows - built.matchedRows - built.ambiguousRows,
            unplacedExamples: built.unmatched.slice(0, 8),
            ambiguousRows: built.ambiguousRows,
            ...(built.ambiguousExamples.length ? { ambiguousExamples: built.ambiguousExamples } : {}),
            // Omitted entirely when nothing was adjusted, so the common case adds no bytes
            // and a chart can treat presence as "something about this binding is worth
            // saying".
            ...(rolesBackfilled.length ? { rolesBackfilled } : {}),
            ...(rolesRefused.length ? { rolesRefused } : {}),
            ...(roleFacts.length ? { roleFacts } : {}),
        };
    }
    return { lat: pLat, lon: pLon, prec: pPrec, geoPoint, rolesRefused, refusedFacts: roleFacts.filter(f => f.kind === "refused") };
}

export function buildRenderPayload(
    cols: Array<{ name: string } & Record<string, any>>,
    rowObjs: Array<Record<string, any>>,
    geo?: GeoBinding | null,
    point?: GeoPointBinding | null,
    // THE SECOND ENDPOINT (2026-08-15, origin-destination flow map). When present, `point`
    // is the ORIGIN and this is the DESTINATION, and the payload gains __geoLatD__ /
    // __geoLonD__ / __geoPrecisionD__ beside the origin's three. Purely ADDITIVE: absent —
    // which is every chart but one — the output is byte-identical to before, because the
    // new columns are appended last and nothing existing moves.
    destination?: GeoPointBinding | null,
    // DATE CELLS AS THE DAY THEY NAME. `utcDays: true` re-anchors every date column that arrived at the
    // reader's LOCAL midnight to the UTC midnight of its day before serialising (shape-core
    // normalizeLocalMidnightDates), so a chart's UTC reads print the cell's day east of Greenwich too.
    // A host passes it only for a chart that reads no date in local time (codeReadsDatesInLocalTime /
    // vegaSpecReadsDatesInLocalTime): local-time code reads a local-midnight date correctly already.
    // Absent, the payload is byte-identical to before.
    //
    // A TIME OF DAY ON THE READER'S CLOCK. `localWallClock: true` tells the builder the host's Date cells are the reader's
    // local wall clock (a Power BI date-time field); every date column that carries a time of day is re-anchored to the UTC
    // wall clock before serializing (shape-core anchorLocalWallClockDates), so a chart's UTC reads print the reader's own
    // times. Same rule as utcDays: a host passes it only for a chart that reads no date in local time. Absent, nothing moves.
    //
    // A COLUMN'S SECOND NAME. `aliases` are the compatibility names a host armed for cached code
    // (shape-core IndexedText.getArmedAliases): the host's pre-collapse `Sum of Sum of Revenue`, or
    // the English name of an aggregation the host composed in another language. Generated code
    // resolves `columns.findIndex(c => c.name === ...)`, so an alias that only reached the row
    // objects left that code at -1. Each one is appended as a copy of its column AFTER every other
    // column, so nothing already in the payload moves. Absent or empty, nothing changes.
    //
    // THE DERIVED CLUSTER COLUMN. `cluster` names a k-means grouping the server added to the chart's shape (the reader's
    // Cluster column setting): the rows are labelled here with shape-core clusterRows at that k, on those measures, and the
    // labels ("1" to "k", null for a row missing a value) are appended LAST under that name. Labelled on THIS payload's
    // rows, so a re-draw after a filter labels what the reader now sees; if it cannot cluster them the column is still
    // there, all null, so code written for it never loses a column. Absent, nothing changes.
    opts?: {
        utcDays?: boolean; localWallClock?: boolean; aliases?: ReadonlyArray<{ name: string; alias: string }> | null;
        cluster?: { name: string; columns: ReadonlyArray<string>; k: number } | null;
    } | null,
): RenderPayload {
    // THE PAYLOAD OWNS ITS HOST COLUMNS (2026-09-25). `__rowIdx__` is the row's position in THIS payload,
    // so a caller's column of that name - rows built from a data.sample.json carry one, holding the
    // sample's positions - is stale the moment the rows are a subset, and a second column of the name
    // made `columns.findIndex` read the stale one: a filtered chart's clicks went to the wrong rows, or to
    // none. It is dropped before anything reads the columns; a caller's `__geo*` column is dropped below,
    // only where this builder appends its own.
    cols = cols.filter(c => c.name !== ROW_IDX_COLUMN);
    let utcDayColumns: string[] | null = null;
    if (opts?.utcDays) {
        const norm = normalizeLocalMidnightDates(cols as any, rowObjs);
        rowObjs = norm.rows;
        utcDayColumns = norm.columns;
    }
    let utcWallClockColumns: string[] | null = null;
    if (opts?.localWallClock) {
        const wall = anchorLocalWallClockDates(cols as any, rowObjs);
        rowObjs = wall.rows;
        utcWallClockColumns = wall.columns;
    }

    const o = resolvePointChannel(cols, rowObjs, point);
    const d = resolvePointChannel(cols, rowObjs, destination);
    const pLat = o.lat, pLon = o.lon, pPrec = o.prec;
    const dLat = d.lat, dLon = d.lon, dPrec = d.prec;
    const geoPoint = o.geoPoint;
    const geoPointDest = d.geoPoint;
    // A refusal names the END it happened at. "state=Country (country column)" twice over,
    // undifferentiated, tells a reader which rule fired but not which half of the route is
    // resting on it — and on a flow map those are different problems with different fixes.
    const rolesRefused = [...o.rolesRefused, ...d.rolesRefused.map(s => `destination: ${s}`)];
    // The same list as data. Only a flow map has a destination, so only then does a fact say which end it is.
    const refusedFacts = destination
        ? [...o.refusedFacts.map(f => ({ ...f, endpoint: "origin" as const })), ...d.refusedFacts.map(f => ({ ...f, endpoint: "destination" as const }))]
        : o.refusedFacts;

    // Geo choropleth: precompute the deterministic __geoIso__ join column (normal-
    // form ISO/USPS/FIPS via shape-core; unmatched → null) so each region <path>
    // binds a CODE, never a name→code map the generated code invents. Only when the
    // server named a geo column + kind for this render.
    let geoIso: (string | null)[] | null = null;
    let geoUnmatched: { count: number; examples: string[] } | undefined;
    let geoUnmatchedDistinct: number | undefined;
    // isJoinGeoKind guard: "city-name" (and any future coordinate-feeding kind) is a
    // GeoKind but not a JOIN kind — building __geoIso__ from it nulls every row and
    // the choropleth draws blank with "N regions unmatched" = 100%. Skip instead: no
    // __geoIso__ appended → the archetype's guarded probe reports honestly.
    let geoProvince: GeoProvinceReport | undefined;
    if (geo && geo.column && geo.grain && geo.grain.toLowerCase() === "admin1" && geo.join) {
        // PROVINCE MAP: __geoIso__ holds the province id. The bound column is the province, the city or the latitude,
        // whichever the server resolved; the other sources fill a blank province (shape-core buildProvinceIsoColumn).
        const kind = (geo.kind || "").toLowerCase();
        const fb = geo.fallback ?? {};
        const isProvince = kind.startsWith("admin1-") || kind.startsWith("us-state-");
        const latCol = kind === "latlon" ? geo.column : fb.lat ?? null;
        const lonCol = fb.lon ?? (latCol ? longitudeBeside(cols.map(c => c.name)) : null);
        const cityCol = kind.startsWith("city") ? geo.column : fb.city ?? null;
        const locate = geo.locate ?? undefined;
        const built = geo.join(rowObjs.map(r => ({
            province: isProvince ? r[geo.column] : undefined,
            city: cityCol ? r[cityCol] : undefined,
            country: fb.country ? r[fb.country] : undefined,
            lat: latCol ? r[latCol] : undefined,
            lon: lonCol ? r[lonCol] : undefined,
        })), { provinceKind: isProvince ? kind : null, deriveProvinces: geo.deriveProvinces, locate: locate ?? undefined });
        geoIso = built.iso;
        // A name several places share is off the map like one nobody knows, and only its name tells the reader what to fix (a country column).
        const shared = built.ambiguousExamples.filter(n => !built.unmatched.includes(n));
        geoUnmatched = { count: built.totalRows - built.matchedRows, examples: [...built.unmatched, ...shared].slice(0, 8) };
        geoUnmatchedDistinct = built.unmatched.length + Math.max(shared.length, built.ambiguousDistinct ?? 0);
        const sources = { province: 0, coordinates: 0, city: 0 };
        for (const s of built.source) if (s) sources[s]++;
        geoProvince = { sources, ambiguousRows: built.ambiguousRows, ambiguousExamples: built.ambiguousExamples, unplacedPoints: built.unplacedPoints,
            ...(built.groups ? { groups: built.groups } : {}), ...(built.shared ? { shared: built.shared } : {}),
            ...(built.wholes ? { wholes: built.wholes } : {}) };
    } else if (geo && geo.column && geo.kind && isJoinGeoKind(geo.kind)) {
        const built = buildGeoIsoColumn(rowObjs.map(r => r[geo.column]), geo.kind as GeoKind);
        geoIso = built.iso;
        geoUnmatched = { count: built.totalRows - built.matchedRows, examples: built.unmatched.slice(0, 8) };
        geoUnmatchedDistinct = built.unmatched.length;
    }

    // Project the row objects back into arrays in the column order to keep the wire
    // shape predictable for the LLM. DateTime cells come straight off the index;
    // coerce to ISO so the contract in PromptPreable holds. Trailing columns:
    // __rowIdx__ [+ __geoIso__].
    const hostNames: string[] = [ROW_IDX_COLUMN];
    if (geoIso) hostNames.push("__geoIso__");
    if (pLat) hostNames.push("__geoLat__", "__geoLon__", "__geoPrecision__");
    if (dLat) hostNames.push("__geoLatD__", "__geoLonD__", "__geoPrecisionD__");
    // A caller's column carrying the name of a host column appended below is dropped: the builder's is
    // computed from this payload's rows and its binding, and one name must mean one column. A `__geo*`
    // column this payload does NOT append (no binding this time) is the caller's data, and stays.
    const owned = new Set(hostNames);
    if (cols.some(c => owned.has(c.name))) cols = cols.filter(c => !owned.has(c.name));
    const colNames = cols.map(c => c.name);
    // Resolved against every name the payload already carries, so an alias can never shadow a
    // bound column or a host column, and two aliases can never claim one name.
    const aliasCols: { from: number; name: string }[] = [];
    if (opts?.aliases && opts.aliases.length > 0) {
        const claimed = new Set<string>([...colNames, ...hostNames]);
        for (const a of opts.aliases) {
            const from = a ? colNames.indexOf(a.name) : -1;
            if (from < 0 || !a.alias || claimed.has(a.alias)) continue;
            claimed.add(a.alias);
            aliasCols.push({ from, name: a.alias });
        }
    }
    let clusterName: string | null = null;
    let clusterLabels: Int32Array | null = null;
    const cl = opts?.cluster;
    if (cl && cl.name && cl.k >= 2 && cl.columns.length >= 2
        && !colNames.includes(cl.name) && !hostNames.includes(cl.name) && !aliasCols.some(ac => ac.name === cl.name)) {
        clusterName = cl.name;
        const num = (v: unknown) => (typeof v === "number" ? v : v === null || v === undefined || v === "" ? null : Number(v));
        const res = clusterRows(cl.columns.map(n => ({ name: n, values: rowObjs.map(row => num(row[n])) })), { forceK: cl.k });
        if (res.ok) clusterLabels = res.labels;
    }
    const extra = hostNames.length + aliasCols.length + (clusterName ? 1 : 0);
    const out: any[][] = new Array(rowObjs.length);
    for (let r = 0; r < rowObjs.length; r++) {
        const row = rowObjs[r];
        const a = new Array(cols.length + extra);
        for (let c = 0; c < cols.length; c++) {
            const v = row[colNames[c]];
            if (v instanceof Date) {
                a[c] = v.toISOString();
            } else {
                a[c] = v ?? null;
            }
        }
        // Trailing `__rowIdx__` — its value IS the row's position, exactly the index
        // the host bridge expects in data-row-idx. __geoIso__ / __geoLat__ / __geoLon__
        // are the same class: host-computed metadata, not plottable dimensions.
        let k = cols.length;
        a[k++] = r;
        if (geoIso) a[k++] = geoIso[r];
        if (pLat && pLon) { a[k++] = pLat[r]; a[k++] = pLon[r]; a[k++] = pPrec ? pPrec[r] : null; }
        if (dLat && dLon) { a[k++] = dLat[r]; a[k++] = dLon[r]; a[k++] = dPrec ? dPrec[r] : null; }
        for (const ac of aliasCols) a[k++] = a[ac.from];
        if (clusterName) a[k++] = clusterLabels && clusterLabels[r] >= 0 ? String(clusterLabels[r] + 1) : null;
        out[r] = a;
    }
    const colsOut = [...cols, { name: ROW_IDX_COLUMN, dataType: "Integer", isMeasure: false, modelDesc: "" }];
    if (geoIso) colsOut.push({ name: "__geoIso__", dataType: "String", isMeasure: false, modelDesc: "" });
    if (pLat) colsOut.push(
        { name: "__geoLat__", dataType: "Double", isMeasure: false, modelDesc: "" },
        { name: "__geoLon__", dataType: "Double", isMeasure: false, modelDesc: "" },
        // Host metadata like the two above: which TIER placed this row ("latlon" | "city" |
        // "zip3" | "state" | "country"), null when it was not placed. Never a dimension,
        // never a label, never a colour grouping.
        { name: "__geoPrecision__", dataType: "String", isMeasure: false, modelDesc: "" });
    // The DESTINATION endpoint's three, same class and same rules: host metadata, never a
    // dimension, never a label, never a colour grouping. Appended AFTER the origin's so a
    // chart written against the single-point contract reads exactly the columns it always did.
    if (dLat) colsOut.push(
        { name: "__geoLatD__", dataType: "Double", isMeasure: false, modelDesc: "" },
        { name: "__geoLonD__", dataType: "Double", isMeasure: false, modelDesc: "" },
        { name: "__geoPrecisionD__", dataType: "String", isMeasure: false, modelDesc: "" });
    // LAST, after the host's own columns - see opts.aliases. `aliasOf` names the live column so a
    // host reading the payload can tell the copy from the original.
    for (const ac of aliasCols) colsOut.push({ ...cols[ac.from], name: ac.name, aliasOf: cols[ac.from].name });
    // The derived Cluster column, last: a category the host computed, which the chart labels as an inference.
    if (clusterName) colsOut.push({ name: clusterName, dataType: "String", isMeasure: false, modelDesc: "", derivedFrom: "k-means" });
    return {
        columns: colsOut as any[], rows: out, geoUnmatched, geoUnmatchedDistinct, geoPoint,
        // Omitted when there is no second endpoint, so every existing chart's options object
        // is unchanged rather than gaining an undefined key.
        ...(geoPointDest ? { geoPointDest } : {}),
        // Survives a refusal that placed nothing — see geoPointRefused. Omitted when empty so
        // the ordinary case adds no bytes.
        ...(rolesRefused.length ? { geoPointRefused: rolesRefused } : {}),
        ...(refusedFacts.length ? { geoPointRefusedFacts: refusedFacts } : {}),
        ...(utcDayColumns ? { dateCellsAreUtcDays: true, utcDayColumns } : {}),
        ...(utcWallClockColumns ? { dateCellsAreUtcWallClock: true, utcWallClockColumns } : {}),
        ...(geoProvince ? { geoProvince } : {}),
    };
}

/** The longitude column of a lat/lon pair, read from the names the profile reads them by (lon, lng, long, longitude), then by
 *  another language's longitude word (`longitud`, `Längengrad`). Only reached once the server has resolved the LATITUDE of a
 *  range-checked pair, so naming its partner by a localized word is safe. */
function longitudeBeside(names: string[]): string | null {
    const words = (n: string) => n.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-zÀ-ɏ]+/);
    return names.find(n => words(n).some(w => w === "lon" || w === "lng" || w === "long" || w === "longitude"))
        ?? names.find(n => coordinateAxisOfWords(words(n)) === "lon") ?? null;
}


/**
 * The derived Cluster column a generate answer names (`clusterColumn`: name, k, columns), checked: a name, a whole k from 2
 * to 50, and two or more measure names. Null for anything else, so a host keeping it with a chart (and reading it back from
 * storage, which is untrusted) hands buildRenderPayload only a well-formed one. `read` reads a field in the casing the
 * source uses (a wire answer may be PascalCase).
 *
 * shape-core's parseGenerateResponse applies the same check (its own clusterColumnRef). This copy stays here because
 * importing shape-core's pulls its wire module, and the gzip library with it, into chart-host's eager bundle (28 KB over
 * the budget); tests/clusterColumnRefTwin.test.ts fails if the two ever answer differently.
 */
export function clusterColumnRef(
    raw: unknown,
    read: (o: unknown, name: string) => unknown = (o, n) => (o as Record<string, unknown>)[n],
): { name: string; k: number; columns: string[] } | null {
    if (!raw || typeof raw !== "object") return null;
    const name = read(raw, "name"), k = read(raw, "k"), columns = read(raw, "columns");
    if (typeof name !== "string" || name.trim() === "") return null;
    if (typeof k !== "number" || !Number.isInteger(k) || k < 2 || k > 50) return null;
    if (!Array.isArray(columns) || columns.length < 2 || !columns.every((c) => typeof c === "string" && c !== "")) return null;
    return { name, k, columns: columns as string[] };
}
