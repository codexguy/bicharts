// resolveOptions — the ONE place the render-option defaults/clamps live.
//
// It reproduces EXACTLY the normalization that was inline in the visual's option
// assembly, so moving the assembly onto it is behavior-identical (locked by
// tests/defaults.test.ts, which checks each field against the original expression).
//
// Split of responsibility:
//   • NORMALIZED knobs (animation / colour-scale / aggregation): the caller passes
//     the RAW setting value; resolveOptions applies the default + clamp.
//   • HOST fields (width/height/palette/geo/theme/cultureCode/allowTooltips/
//     noDataText/uiState/setUiState/onSelect): the caller has already computed the
//     final value; resolveOptions passes it through untouched - except a right-to-left
//     cultureCode, which gains Latin digits (chartNumberCulture), and an absent noDataText
//     for a reader of another language, which gains that language's sentence (noDataTextFor).
import {
    type RenderOptions,
    type HostSelectionFact,
    type FilterScopeFact,
    ANIM_PLAY_SPEED_DEFAULT, ANIM_PLAY_SPEED_MIN, ANIM_PLAY_SPEED_MAX,
    ANIM_LOOP_DELAY_DEFAULT, ANIM_LOOP_DELAY_MIN,
    ANIM_MAX_IDEAL_FRAMES_DEFAULT, ANIM_MAX_IDEAL_FRAMES_MIN, ANIM_MAX_IDEAL_FRAMES_MAX,
    COLOR_SCALE_SELF_CLAMP_PCT_DEFAULT, COLOR_SCALE_SELF_CLAMP_PCT_MIN, COLOR_SCALE_SELF_CLAMP_PCT_MAX,
    FLIP_MODE_DEFAULT, FLIP_DIRECTION_DEFAULT, CARD_TRANSITIONS, CARD_TRANSITION_DEFAULT,
    APPROXIMATE_POSITIONS_DEFAULT, CROWDED_POINTS_DEFAULT,
    VALUE_AXIS_BASELINE_DEFAULT,
    SEASONAL_MARKERS_DEFAULT,
    MAX_MAP_POINTS_DEFAULT,
    DIM_OPACITY_MIN,
} from "./contract";
import { toRGBA, compositeOver, relativeLuminance } from "./labelContrast";
import { themeColorsOnPage } from "./themeColorsOnPage";

import { resolveAutoColorScale } from "./autoRamp";
import { chartNumberCulture } from "./numberCulture";
import { readSelectionMarker, readMapSelectionMarker } from "./selectionMarker";
import { exportFormatsFor, exportNoteOf, exportTableService, type ExportFormat, type ExportNote, type ExportTableService, type SaveFileService } from "./exportTable";

// THE EXPORT SERVICE A CHART MAY CALL (contract 1.19.0), from the host's file service: a function or nothing, and the
// formats it takes kept to those chart-host writes. No service, or no format left, gives no export at all. The host's
// note (1.29.0) rides every table the service writes; the .xlsx places it under the table, a CSV leaves it out.
function hostExport(save: unknown, formats: unknown, labels?: unknown, note?: unknown): { saveFile?: SaveFileService; exportFormats?: readonly ExportFormat[]; exportLabels?: Readonly<Partial<Record<ExportFormat, string>>>; exportNote?: ExportNote; exportTable?: ExportTableService } {
    if (typeof save !== "function") return {};
    const offered = exportFormatsFor(Array.isArray(formats) ? formats : undefined);
    if (!offered.length) return {};
    const saveFile = save as SaveFileService;
    // The words a host gives a format's export (1.28.0): a non-empty string per OFFERED format, nothing else.
    let exportLabels: Partial<Record<ExportFormat, string>> | undefined;
    if (labels && typeof labels === "object" && !Array.isArray(labels)) {
        for (const f of offered) {
            const v = (labels as Record<string, unknown>)[f];
            if (typeof v === "string" && v.trim()) (exportLabels ??= {})[f] = v.trim();
        }
    }
    const exportNote = exportNoteOf(note);
    return {
        saveFile, exportFormats: Object.freeze(offered), exportTable: exportTableService(saveFile, offered, exportNote),
        ...(exportLabels ? { exportLabels: Object.freeze(exportLabels) } : {}),
        ...(exportNote ? { exportNote } : {}),
    };
}

// WHAT AN EMPTY CHART SAYS, IN THE READER'S LANGUAGE. A chart with nothing left to draw prints options.noDataText, or an
// English sentence of its own when the host sent none - so a host that knew the reader's language still showed English over
// an empty chart. With no sentence from the host, the package's own is given in the reader's language (options.text). The
// host's sentence always wins. An English reader, and a host with no language, get exactly what the host sent: the chart's
// own fallback may say more than this one does. A source that throws or answers nothing never costs the reader the chart.
const NO_DATA_ENGLISH = "No data to display";
function noDataTextFor(own: string | undefined, text: RenderOptions["text"] | undefined): string | undefined {
    if ((typeof own === "string" && own.trim() !== "") || typeof text !== "function") return own;
    try {
        const said: unknown = text("chart.no_data", NO_DATA_ENGLISH);
        return typeof said === "string" && said.trim() !== "" && said !== NO_DATA_ENGLISH ? said : own;
    } catch { return own; }
}

// A DARK CANVAS GETS A DARK LANDMASS. A map's land and no-data regions default to a light grey in the chart itself,
// which is right on a light page and a glaring white world on a dark one; only a host that names geoLandColor (the
// Power BI visual) avoided it. When the host names none and the canvas is dark, the land is the theme's ink laid
// over the canvas at 18% - the same relation the light default has to a white page. A light canvas is left alone.
function themedLand(p: { geoLandColor?: string; backgroundColor?: string; themeFg?: string }): string | undefined {
    const bg = p.geoLandColor ? null : toRGBA(p.backgroundColor);
    if (!bg || bg[3] < 1 || relativeLuminance([bg[0], bg[1], bg[2]]) > 0.2) return undefined;
    const fg = toRGBA(p.themeFg) ?? [255, 255, 255, 1];
    return "#" + compositeOver([fg[0], fg[1], fg[2], 0.18], [bg[0], bg[1], bg[2]]).map(v => v.toString(16).padStart(2, "0")).join("");
}

// WHAT THE HOST HOLDS OF THE SELECTION (contract 1.21.0), made safe to hand a chart: rows kept to whole non-negative
// numbers, each once and ascending; hidden to a whole count; narrowed only when both counts are whole and it kept fewer.
// Anything that is not an object with a rows array is absent: a host that cannot say must not look as though it held nothing.
export function cleanHostSelection(v: unknown): HostSelectionFact | undefined {
    if (!v || typeof v !== "object" || !Array.isArray((v as any).rows)) return undefined;
    const raw = (v as any).rows as unknown[];
    const rows = Array.from(new Set(raw.filter((n): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0))).sort((a, b) => a - b);
    const h = Number((v as any).hidden);
    const out: HostSelectionFact = { rows, hidden: Number.isFinite(h) && h > 0 ? Math.floor(h) : 0 };
    const n = (v as any).narrowed;
    if (n && typeof n === "object" && Number.isInteger(n.published) && Number.isInteger(n.kept) && n.kept >= 0 && n.kept < n.published) {
        out.narrowed = { published: n.published, kept: n.kept };
    }
    return out;
}

// THE PAGE FILTER THAT NARROWED THE ROWS (contract 1.23.0), made safe to hand a chart: each value as trimmed text, blanks
// and repeats dropped (a number or a boolean read as its text, anything else dropped); the field as trimmed text, "" when
// it isn't text; a label only when it says something. No value left means nothing narrowed: absent, never an empty scope.
/** The rows a page's filters keep (contract 1.26.0): whole, non-negative positions, sorted and once each; anything else is
 *  absent (every row in view), never an empty view a host didn't mean. An empty array is kept: the filters keep no row. */
export function cleanViewRows(v: unknown): number[] | undefined {
    if (!Array.isArray(v)) return undefined;
    const out: number[] = [];
    for (const x of v) if (typeof x === "number" && Number.isInteger(x) && x >= 0 && !out.includes(x)) out.push(x);
    if (out.length !== v.length) return undefined;
    return out.sort((a, b) => a - b);
}

/** A page's tags on customer segments (contract 1.27.0), cleaned and never invented: an own key (not a prototype key) maps to
 *  a list of { tag, owner?, at? } with a non-empty string tag; owner and at are kept only as strings. Nothing usable is
 *  absent. Bounded, because a bag is untrusted: at most 64 segment names and 100 tags each, 200 characters a field. */
export function cleanSegmentTags(v: unknown): Record<string, Array<{ tag: string; owner?: string; at?: string }>> | undefined {
    if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
    const out: Record<string, Array<{ tag: string; owner?: string; at?: string }>> = {};
    const str = (s: unknown) => typeof s === "string" && s !== "" ? s.slice(0, 200) : undefined;
    let names = 0;
    for (const name of Object.keys(v)) {
        if (names >= 64 || name === "__proto__" || name === "constructor" || name === "prototype") continue;
        const list = (v as Record<string, unknown>)[name];
        if (!Array.isArray(list)) continue;
        const kept: Array<{ tag: string; owner?: string; at?: string }> = [];
        for (const t of list.slice(0, 100)) {
            const tag = t && typeof t === "object" ? str((t as any).tag) : undefined;
            if (!tag) continue;
            const e: { tag: string; owner?: string; at?: string } = { tag };
            const owner = str((t as any).owner), at = str((t as any).at);
            if (owner) e.owner = owner;
            if (at) e.at = at;
            kept.push(e);
        }
        if (kept.length) { out[name] = kept; names++; }
    }
    return names ? out : undefined;
}

export function cleanFilterScope(v: unknown): FilterScopeFact | undefined {
    if (!v || typeof v !== "object" || !Array.isArray((v as any).values)) return undefined;
    const values: string[] = [];
    for (const x of (v as any).values as unknown[]) {
        if (typeof x !== "string" && typeof x !== "number" && typeof x !== "boolean" && typeof x !== "bigint") continue;
        const s = String(x).trim();
        if (s && !values.includes(s)) values.push(s);
    }
    if (!values.length) return undefined;
    const field = typeof (v as any).field === "string" ? ((v as any).field as string).trim() : "";
    const out: FilterScopeFact = { field, values };
    const label = typeof (v as any).label === "string" ? ((v as any).label as string).trim() : "";
    if (label) out.label = label;
    return out;
}

// Raw input: every field optional/loose (the knobs arrive as raw setting values).
export type ResolveOptionsInput = { [K in keyof RenderOptions]?: any };

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
// For knobs where 0 is a MEANINGFUL value: the usual `Number(raw) || DEFAULT`
// idiom would silently turn an explicit 0 into the default. Default only when
// the value is absent, blank, or not a number.
const numberOr = (raw: unknown, dflt: number) => {
    const n = raw == null || raw === "" ? NaN : Number(raw);
    return Number.isFinite(n) ? n : dflt;
};

export function resolveOptions(p: ResolveOptionsInput): RenderOptions {
    const exp = hostExport(p.saveFile, p.exportFormats, p.exportLabels, p.exportNote);
    const theme = themeColorsOnPage(p);
    return {
        // ---- host fields: pass through exactly as supplied ----
        width: p.width,
        height: p.height,
        // As supplied, except a color this page nearly hides (themeColorsOnPage.ts): a stronger one of the same hue.
        palette: theme.palette,
        geoUnmatched: p.geoUnmatched,
        geo: p.geo,
        geoPoint: p.geoPoint,
        // THIRD AND FOURTH OCCURRENCES OF THE animLoopDelaySec OMISSION, found together by
        // reading the contract against this list rather than by a bug report. geoPointDest is
        // declared on RenderOptions, passed by the visual and read by the route archetypes, and
        // was missing here - so a chart that claims "an arc is only as honest as its worse
        // endpoint" never saw the destination end at all. The guard test at the bottom of
        // tests/defaults.test.ts now compares the two lists, because four instances of one
        // omission is a missing check, not four mistakes.
        geoPointDest: p.geoPointDest,
        // Why a point map placed nothing (the resolver's sentences), passed through untouched.
        geoPointRefused: p.geoPointRefused,
        // The same refusals as data, for wording in the reader's language (pointRoleFactText), passed through untouched.
        geoPointRefusedFacts: p.geoPointRefusedFacts,
        // A host FACT about the data it serialised (contract 1.9.0), passed through untouched.
        dateCellsAreUtcDays: p.dateCellsAreUtcDays,
        // Host FACTS about whether every row arrived (contract 1.15.0), passed through untouched: an
        // absent flag means the host does not know, and must stay absent rather than become true.
        dataComplete: p.dataComplete,
        rowsWithheld: p.rowsWithheld,
        rowsFilteredOut: p.rowsFilteredOut,
        // A host FACT about its selection (contract 1.21.0), cleaned, never invented: absent stays absent.
        hostSelection: cleanHostSelection(p.hostSelection),
        // A host FACT about a filter applied before the rows arrived (contract 1.23.0), cleaned, never invented.
        filterScope: cleanFilterScope(p.filterScope),
        // The rows the page's filters keep for a chart that models on every row (contract 1.26.0), cleaned, never invented.
        viewRows: cleanViewRows(p.viewRows),
        // A page's tags on customer segments, keyed by segment name (contract 1.27.0), cleaned, never invented.
        segmentTags: cleanSegmentTags(p.segmentTags),
        viewScope: cleanFilterScope(p.viewScope),
        // Host services (contract 1.18.0): a FUNCTION or nothing, so a junk value never reaches a chart as something
        // it would try to call. Passed through untouched otherwise: the host owns what opening or copying means.
        openUrl: typeof p.openUrl === "function" ? p.openUrl : undefined,
        copyText: typeof p.copyText === "function" ? p.copyText : undefined,
        // Exporting rows to a file (contract 1.19.0): exportTable is DERIVED from the host's saveFile, never taken from
        // the host, so a chart offers an export only where a file can really be kept. See hostExport above.
        saveFile: exp.saveFile,
        exportFormats: exp.exportFormats,
        exportLabels: exp.exportLabels,
        exportNote: exp.exportNote,
        exportTable: exp.exportTable,
        // NO LONGER A PASS-THROUGH. A host without a Max Map Points setting used to leave this
        // undefined, and every map chart then fell back to whatever number its own code carried -
        // 1000 in every archetype written so far - while the offer gate used the server's. One
        // default here makes the chart and the gate agree in every host. A positive value from
        // the host wins; absent, blank, zero or junk means the shared default.
        maxMapPoints: (() => {
            const n = numberOr(p.maxMapPoints, 0);
            return n > 0 ? Math.round(n) : MAX_MAP_POINTS_DEFAULT;
        })(),
        // FIFTH AND SIXTH OCCURRENCES, and the two that argue hardest for the guard test: both
        // were passed by the visual AND read by the charts, and neither was ever declared here or
        // in the contract - so the contract-vs-whitelist check could not see them either. What
        // found them was scanning the OTHER direction, from the caller and the charts inward.
        // 0 is MEANINGFUL for both ("let the chart choose", "no paging"), so numberOr rather than
        // `|| DEFAULT`, which would turn an explicit 0 into something else. Clamping stays
        // chart-side for the same reason it does for flipIntervalMs.
        geoPointRadiusPx: Math.max(0, numberOr(p.geoPointRadiusPx, 0)),
        pageSize: Math.max(0, numberOr(p.pageSize, 0)),
        uiState: p.uiState,
        setUiState: p.setUiState,
        backgroundColor: p.backgroundColor,
        backgroundPinned: p.backgroundPinned,
        themeBg: p.themeBg,
        themeFg: p.themeFg,
        isHighContrast: p.isHighContrast,
        themeAccent: theme.themeAccent,
        // NOT A PASS-THROUGH FOR A RIGHT-TO-LEFT READER. A chart's own code formats its numbers with this tag, and an
        // Arabic tag formats Arabic-Indic digits beside the Latin ones every other number in the chart prints. So a
        // right-to-left tag gains Latin digits, and Arabic the Gregorian calendar its data is in (`ar-SA` ->
        // `ar-SA-u-ca-gregory-nu-latn`); its language is unchanged, and every
        // other tag, English first, passes through untouched. See numberCulture.ts.
        cultureCode: chartNumberCulture(p.cultureCode),
        allowTooltips: p.allowTooltips,
        noDataText: noDataTextFor(p.noDataText, p.text),
        text: p.text,
        // A finite number, or a string that is numeric once trimmed, is clamped to DIM_OPACITY_MIN-1; anything else (absent,
        // blank, a boolean, an array, an object) stays undefined so the stylesheet - and a page's own CSS override - still
        // decides. Not numberOr: Number() reads true as 1 and false, [] and whitespace as 0, which would dim to the floor.
        // Above 1 is clamped to 1, which dims nothing; it is never reinterpreted as a percentage, so the option keeps one
        // unit (a share of full opacity) for every value. Never defaulted here: that would override every page's CSS.
        dimOpacity: (() => {
            const v = p.dimOpacity as unknown;
            const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
            return Number.isFinite(n) ? clamp(n, DIM_OPACITY_MIN, 1) : undefined;
        })(),
        // A recognised marker or nothing: an unknown string must never reach the painter as a live mode. "none" and
        // "auto" read undefined here, as a host that passes nothing does; what tells them apart is selectionMarker.
        selectionGlyph: ((): RenderOptions["selectionGlyph"] => {
            const v = (p.selectionGlyph == null ? "" : String(p.selectionGlyph)).toLowerCase();
            return v === "dot" || v === "check" || v === "outline" ? v : undefined;
        })(),
        // THE WHOLE CHOICE: absent, unknown and "auto" are the default ("auto"), and "none" is a reader's None. The map's
        // choice beside it, its default "outline" when it made none.
        selectionMarker: readSelectionMarker(p.selectionGlyph),
        mapSelectionGlyph: ((): RenderOptions["mapSelectionGlyph"] => {
            const v = (p.mapSelectionGlyph == null ? "" : String(p.mapSelectionGlyph)).toLowerCase();
            return v === "none" || v === "dot" || v === "check" || v === "outline" ? v : undefined;
        })(),
        mapSelectionMarker: readMapSelectionMarker(p.mapSelectionGlyph),
        // A host FACT from the generate answer, true only for a literal true: silence never suppresses anything.
        suppressSelectionGlyph: p.suppressSelectionGlyph === true ? true : undefined,
        // A host FACT (1.22.0): the chart works from the keyboard. True only for a literal true, like the one above.
        keyboardMarks: p.keyboardMarks === true ? true : undefined,
        onSelect: p.onSelect,
        // Control gestures (1.10.0). Passed straight through like onSelect: the host owns what a gesture MEANS,
        // and a host that supplies nothing leaves every control behaving exactly as before.
        onControlChange: p.onControlChange,
        // The host lasso setting (1.16.0): the host's own facts and choices - what the server sent, what the reader
        // chose - passed through untouched. lasso.ts reads it as untrusted, so there is nothing to clamp here.
        lasso: p.lasso,

        // ---- live-restyle knobs: `raw || undefined` / `.toString() || undefined` ----
        colorScaleLow: p.colorScaleLow || undefined,
        colorScaleHigh: p.colorScaleHigh || undefined,
        // DERIVED, never passed: the automatic ends a blank picker stands for, resolved from the
        // same palette and canvas the chart is handed on this render (autoRamp.ts).
        colorScaleAutoLow: resolveAutoColorScale(p).low,
        colorScaleAutoHigh: resolveAutoColorScale(p).high,
        // "" (global, the default), "frame", or "self"; anything else fails open to global.
        colorScaleScope: (p.colorScaleScope === "frame" || p.colorScaleScope === "self" ? p.colorScaleScope : "") as RenderOptions["colorScaleScope"],
        // Math.max(50, Math.min(100, Number(raw) || 95)) — only meaningful under "self".
        colorScaleSelfClampPct: clamp(Number(p.colorScaleSelfClampPct) || COLOR_SCALE_SELF_CLAMP_PCT_DEFAULT, COLOR_SCALE_SELF_CLAMP_PCT_MIN, COLOR_SCALE_SELF_CLAMP_PCT_MAX),
        // Map fills: `raw || undefined` like the colour-scale endpoints. The no-data ->
        // land cascade is left to the chart (so the fallback chain is visible in the
        // generated code); HC substitution has already happened in the caller.
        geoLandColor: p.geoLandColor || themedLand(p) || undefined,
        geoNoDataColor: p.geoNoDataColor || undefined,
        // Borders on unless the host says false: a province map of several countries needs them to read.
        geoBorders: p.geoBorders !== false,
        // Decorative Icons: on unless the host says false. countryFlags passes through as the host built it (a plain object
        // or nothing); createChartHost fills it itself when the host leaves it unset.
        showDecorations: p.showDecorations !== false,
        countryFlags: p.countryFlags && typeof p.countryFlags === "object" && !Array.isArray(p.countryFlags) ? p.countryFlags : undefined,
        aggregation: (p.aggregation == null ? "" : String(p.aggregation)) || undefined,
        // A recognised value wins, anything else falls to the default: an unknown string must
        // never reach a chart as a live mode. Both of these are read on EVERY render, so a
        // reader can change their mind about a cached chart without regenerating it.
        approximatePositions: ((): RenderOptions["approximatePositions"] => {
            const v = (p.approximatePositions == null ? "" : String(p.approximatePositions)).toLowerCase();
            return v === "mark" || v === "aggregate" || v === "skip"
                ? (v as RenderOptions["approximatePositions"])
                : APPROXIMATE_POSITIONS_DEFAULT;
        })(),
        crowdedPoints: ((): RenderOptions["crowdedPoints"] => {
            const v = (p.crowdedPoints == null ? "" : String(p.crowdedPoints)).toLowerCase();
            return v === "merge" || v === "fade" || v === "all" ? (v as RenderOptions["crowdedPoints"]) : CROWDED_POINTS_DEFAULT;
        })(),
        valueAxisBaseline: ((): RenderOptions["valueAxisBaseline"] => {
            const v = (p.valueAxisBaseline == null ? "" : String(p.valueAxisBaseline)).toLowerCase();
            return v === "zero" || v === "fit" || v === "auto"
                ? (v as RenderOptions["valueAxisBaseline"])
                : VALUE_AXIS_BASELINE_DEFAULT;
        })(),
        // Same shape, and the same reason for it: an unrecognised string must never reach a chart
        // as a live mode. Failing open to "auto" is the conservative direction here — "auto" is
        // the setting that makes the chart PROVE the grid before it names a period, so a garbled
        // value withdraws the claim rather than asserting one.
        seasonalMarkers: ((): RenderOptions["seasonalMarkers"] => {
            const v = (p.seasonalMarkers == null ? "" : String(p.seasonalMarkers)).toLowerCase();
            return v === "auto" || v === "always" || v === "never"
                ? (v as RenderOptions["seasonalMarkers"])
                : SEASONAL_MARKERS_DEFAULT;
        })(),

        // ---- animation: booleans, default+clamp numerics, "" default enum ----
        animAutoPlay: !!p.animAutoPlay,
        // Math.max(250, Math.min(5000, Number(raw) || 1000))
        animPlaySpeedMs: clamp(Number(p.animPlaySpeedMs) || ANIM_PLAY_SPEED_DEFAULT, ANIM_PLAY_SPEED_MIN, ANIM_PLAY_SPEED_MAX),
        // Loop-restart delay (seconds on the overview between auto-play passes).
        // Floored at 0, deliberately NO upper clamp (huge = play once per viewing),
        // and 0 must survive as 0 — hence numberOr, not `|| DEFAULT`. This field was
        // MISSING from the resolve list when the assembly moved here, so callers
        // that passed it saw it dropped: the scrubber read undefined -> 0 -> every
        // pass restarted instantly and resumed-state auto-play lost its pacing.
        animLoopDelaySec: Math.max(ANIM_LOOP_DELAY_MIN, numberOr(p.animLoopDelaySec, ANIM_LOOP_DELAY_DEFAULT)),
        // Math.max(3, Math.min(500, Number(raw) || 60))
        animMaxIdealFrames: clamp(Number(p.animMaxIdealFrames) || ANIM_MAX_IDEAL_FRAMES_DEFAULT, ANIM_MAX_IDEAL_FRAMES_MIN, ANIM_MAX_IDEAL_FRAMES_MAX),
        animStopAtEnd: !!p.animStopAtEnd,
        filtersDuringPlay: !!p.filtersDuringPlay,
        animTimelineStyle: (p.animTimelineStyle || "").toString() as RenderOptions["animTimelineStyle"],
        // Only "straight" turns the arc off; anything else, blank included, is the arc the chart draws by default.
        animRowMotion: p.animRowMotion === "straight" ? "straight" : "arc",
        // ---- card deck ----
        // SECOND OCCURRENCE OF THE animLoopDelaySec BUG, six lines above (2026-08-13). The
        // visual passed both of these, the generated code read both correctly, and this
        // function — a whitelist that returns a NEW object — dropped them in between. Symptoms
        // were exactly what the two defaults produce: flipSync undefined -> `!== false` -> true
        // -> always synced, so "Flip Cards Together = Off" did nothing and the deck kept its
        // shared strip; flipIntervalMs undefined -> `+(undefined || 0)` -> 0 -> the timer branch
        // never ran, so a 1000 ms interval produced no flips. Two dead knobs, one omission.
        //
        // flipSync DEFAULTS TRUE, so it cannot use `!!p.flipSync` — that would read a missing
        // value as "independent" and hand every deck twelve control strips. Absent means
        // synced; only an explicit false switches it.
        flipSync: p.flipSync === undefined || p.flipSync === null ? true : !!p.flipSync,
        // WHERE the controls live, which is a different question from whether the cards move
        // together (2026-08-13: "the ability to flip individual cards shouldn't necessarily
        // stop being able to flip all together too"). Resolution order matters and is the whole
        // back-compat story:
        //   1. an explicit, recognised flipMode wins;
        //   2. otherwise DERIVE from flipSync, so a chart generated before this option existed
        //      behaves exactly as it did - true -> "all", false -> "single";
        //   3. and a caller that sends neither gets the default.
        // Deriving rather than defaulting is the point: a cached chart must not change behaviour
        // because a newer client shipped, and "both" would have done exactly that to every deck
        // already in a report.
        flipMode: ((): RenderOptions["flipMode"] => {
            const m = (p.flipMode == null ? "" : String(p.flipMode)).toLowerCase();
            if (m === "single" || m === "all" || m === "both") return m as RenderOptions["flipMode"];
            if (p.flipSync === false) return "single";
            if (p.flipSync === true) return "all";
            return FLIP_MODE_DEFAULT;
        })(),
        // WHICH WAY A FACE TURNS. Anything unrecognised - including absent, which is every host
        // that predates the option - is the default, side to side, which is what every chart that
        // turns did before it existed.
        flipDirection: ((): RenderOptions["flipDirection"] => {
            const d = (p.flipDirection == null ? "" : String(p.flipDirection)).toLowerCase();
            return d === "horizontal" || d === "vertical" ? d : FLIP_DIRECTION_DEFAULT;
        })(),
        cardTransition: ((): RenderOptions["cardTransition"] => {
            const t = (p.cardTransition == null ? "" : String(p.cardTransition)).toLowerCase();
            return CARD_TRANSITIONS.find(x => x === t) ?? CARD_TRANSITION_DEFAULT;
        })(),
        countUp: p.countUp === true,
        // 0 is MEANINGFUL here (manual only), so numberOr — not `|| DEFAULT` — for the same
        // reason animLoopDelaySec uses it. UNSET STAYS UNSET (undefined), because the default is
        // the CHART's, not this function's: the card deck reads `+(x || 0)` and is manual, a
        // carousel reads `x == null ? 5000 : +x` and turns by itself. Resolving unset to 0 here
        // made the carousel's default unreachable - every host handed it an explicit "manual".
        // Clamping stays chart-side too: the archetypes clamp 500..120000, and two clamps in two
        // repositories is how they end up disagreeing.
        flipIntervalMs: ((): number | undefined => {
            const n = numberOr(p.flipIntervalMs, NaN);
            return Number.isFinite(n) ? Math.max(0, n) : undefined;
        })(),
        // `raw || undefined`, the same idiom as the colour-scale endpoints and the map fills:
        // blank must arrive as ABSENT, not as an empty string, because the chart's fallback is
        // `options.cardBackgroundColor || <its own choice>` and "" would satisfy a truthiness
        // test in some hands while painting nothing in others.
        cardBackgroundColor: p.cardBackgroundColor || undefined,
        // A reader's on / off, or UNSET - never filled with false, for the flipIntervalMs reason: the
        // default is the chart's (on only where its request asked for drop lines), and a host that
        // turned unset into false would make that default unreachable. Pane choices arrive as text.
        hoverDropLines: ((): boolean | undefined => {
            const v = p.hoverDropLines;
            if (typeof v === "boolean") return v;
            const s = v == null ? "" : String(v).trim().toLowerCase();
            return s === "on" || s === "true" || s === "1" ? true : s === "off" || s === "false" || s === "0" ? false : undefined;
        })(),
    };
}
