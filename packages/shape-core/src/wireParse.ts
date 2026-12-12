// READING WHAT THE SERVER ANSWERED (2026-09-24): one field list for a generate result, a
// qualify ("what fits") answer and a vision-review verdict.
//
// Every host read these bodies with its own list of fields, and the lists drifted: a field the
// server added reached one host and was silently dropped by another, because a whitelist parse
// drops what it does not name and nothing fails. A point map drew blank on one host for exactly
// that reason, twice. One list, read here, means a field named once reaches every host.
//
// FIELDS ONLY - no policy. Each parser reads every field in either casing (readWireField) and
// normalises its TYPE: text is a string ("" when absent or null), a flag is true only when the
// server sent true, a number is a finite number or null. What a host DOES with a result - which
// message to show, when to retry, when a result is a failure - stays in the host.

import { readWireField } from "./wire";

const str = (v: unknown): string => (v === null || v === undefined ? "" : String(v));
const flag = (v: unknown): boolean => v === true;
/** A wire number that may arrive as a number, a numeric string, or not at all. */
const numOrNull = (v: unknown): number | null => {
    if (typeof v === "number") return Number.isFinite(v) ? v : null;
    if (typeof v === "string" && v.trim() !== "") { const n = Number(v); return Number.isFinite(n) ? n : null; }
    return null;
};
/** A wire size: a finite number above zero, else null. */
const positiveOrNull = (v: unknown): number | null => {
    const n = numOrNull(v);
    return n !== null && n > 0 ? n : null;
};

/** The columns a point map resolves a coordinate from, by role. Only roles the server named. */
export interface WirePointColumns {
    city?: string;
    state?: string;
    zip?: string;
    lat?: string;
    lon?: string;
    country?: string;
}

/** A point binding; `dest` is the second endpoint of a route (an origin-destination flow map). */
export interface WirePointBinding extends WirePointColumns {
    dest?: WirePointColumns;
}

/** One sentence of the composed warning, with the code that names it. */
export interface ParsedNotice {
    /** Stable, kebab-case ("summed-rate", "pick-substituted", ...); "" when the server sent none. */
    code: string;
    /** "blocked" | "substituted" | "data" | "advisory", or "" when absent. */
    severity: string;
    text: string;
}

/** A generate result's fields, typed. */
export interface ParsedGenerateResponse {
    /** The server's own words when it declined. "" on a success. */
    errorMessage: string;
    /** WHICH message errorMessage is, as a stable code; "" on a success and from an older server.
     *  Decide by this, never by the sentence (messageCodes.ts). */
    errorCode: string;
    /** Which refusal, when the server declined before any model ran; "" otherwise. */
    refusalCode: string;
    /** Whether the same request sent again can answer differently: true or false when the server
     *  said, null when it did not (a success, or an older server - decide as before). */
    retryable: boolean | null;
    /** The composed warning, sentence by sentence; [] when there is none or the server is older.
     *  Joining the texts in order gives warningMessage. */
    notices: ParsedNotice[];
    /** Which freemium state freemiumStatusMessage states; "" when absent. */
    freemiumStatusCode: string;
    code: string;
    language: string;
    /** 0 when absent. */
    version: number;
    codeSummary: string;
    /** The chart drawn: the wire's `chartName` (an older server's `chartType`). */
    chartName: string;
    /** The chart the server settled on after any substitution. */
    finalChartName: string;
    warningMessage: string;
    outputHash: string;
    validatorToken: string;
    editCodeKey: string;
    signedLLMRequestID: string;
    userReply: string;
    userReplyOutcome: string;
    improvementSuggestion: string;
    /** The derived k-means Cluster column the chart reads, when the server added a well-formed one (clusterColumnRef). */
    clusterColumn?: { name: string; k: number; columns: string[] };
    geoColumn: string;
    geoKind: string;
    /** The point-map binding, packed from the point columns the server named; null when none. */
    geoPointCols: WirePointBinding | null;
    /**
     * A continent or province map's frame ("north-america"): which land and borders it draws under its data.
     * Present only when the server sent non-empty text (trimmed); every other chart sends none. A map that loses
     * it draws its data with nothing under it, so a host keeps it with the code for a re-draw from cache.
     */
    geoRegion?: string;
    /** A map's level below the country ("admin1" for a province map). Present only when sent, like geoRegion. */
    geoGrain?: string;
    /** Which source placed a province map's rows: "admin1", "latlon" or "city". Present only when sent. */
    geoSource?: string;
    creditBalanceBefore: number | null;
    creditCost: number | null;
    isServiceError: boolean;
    isRateLimited: boolean;
    /** True only when the server said this chart's family never takes a per-mark selection glyph (a flow or
     *  relationship chart, where a selected series would get one on every point). A host hands it to chart-host
     *  as options.suppressSelectionGlyph, and keeps it with the code so a re-draw from cache honors it too. */
    suppressSelectionGlyph: boolean;
    /** A verdict the server reached before any model ran; asking again gets the same answer. */
    isRefusal: boolean;
    isVersionNotFound: boolean;
    isGenerationCancelled: boolean;
    /** Seconds until a throttle clears, only when the server sent a finite number. */
    retryAfterSeconds: number | null;
    /** Whose generation a fetch by correlation served; "" when the server did not say. */
    servedCorrelationId: string;
    /**
     * A recovery poll's FINAL answer (2026-10-04): no chart is coming for that correlation, ever. Present
     * only when the server sent a boolean, so a body from an older server reads exactly as before.
     * isVersionNotFound rides beside it; a host reads this first (chart-host recoveryFinalOutcome).
     */
    isPollFinal?: boolean;
    /** Which final answer: "cancelled", "failed", "not-received" or "lost-in-restart". Present only when sent. */
    pollOutcome?: string;
    /**
     * The chart type's own minimum drawing size in pixels: below it the chart must SCROLL, never squash.
     * Present only when the server sent a positive number; absent when the generation has no type or the
     * server is older, so a host keeps drawing at whatever size it was given.
     */
    chartMinWidth?: number;
    chartMinHeight?: number;
    /**
     * The account's thumbnail override - an account-level "include thumbnails" setting, which a
     * host counts as the reader's consent to upload a new chart's first rendering. Unlike the flags
     * above it has THREE states: true or false when the server sent a boolean, and ABSENT when it
     * did not, so a host can keep what an earlier answer said rather than read silence as "no".
     */
    overrideThumbnailUpload?: boolean;
    /**
     * The server's forced thumbnail capture for this account - a diagnostic rule that captures a
     * new chart's first rendering whatever the reader chose, and is never the reader's consent.
     * Three states, as the override: true or false when the server sent a boolean, absent when it
     * did not (an older server), so silence never forces anything.
     */
    forceThumbnailUpload?: boolean;
}

const POINT_ROLES: ReadonlyArray<[keyof WirePointColumns, string]> = [
    ["city", "CityColumn"], ["state", "StateColumn"], ["zip", "ZipColumn"],
    ["lat", "LatColumn"], ["lon", "LonColumn"], ["country", "CountryColumn"],
];

/** The point columns under one prefix ("point" or "destPoint"), only those named. */
function pointColumns(data: unknown, prefix: string): WirePointColumns {
    const out: WirePointColumns = {};
    for (const [role, suffix] of POINT_ROLES) {
        const v = str(readWireField(data, prefix + suffix));
        if (v) out[role] = v;
    }
    return out;
}

/** The notices array, each entry read in either casing; entries with no text are dropped. */
function parseNotices(raw: unknown): ParsedNotice[] {
    if (!Array.isArray(raw)) return [];
    return raw.map((n: unknown): ParsedNotice => ({
        code: str(readWireField(n, "code")),
        severity: str(readWireField(n, "severity")),
        text: str(readWireField(n, "text")),
    })).filter(n => n.text !== "");
}

/**
 * The derived Cluster column a generate answer names (`clusterColumn`: name, k, columns), checked: a name, a whole k from 2
 * to 50, and two or more measure names. Null for anything else, so a host keeping it with a chart (and reading it back from
 * storage, which is untrusted) hands the renderer only a well-formed one. `read` reads a field in the casing the source
 * uses; the default reads either casing.
 */
export function clusterColumnRef(
    raw: unknown,
    read: (o: unknown, name: string) => unknown = readWireField,
): { name: string; k: number; columns: string[] } | null {
    if (!raw || typeof raw !== "object") return null;
    const name = read(raw, "name"), k = read(raw, "k"), columns = read(raw, "columns");
    if (typeof name !== "string" || name.trim() === "") return null;
    if (typeof k !== "number" || !Number.isInteger(k) || k < 2 || k > 50) return null;
    if (!Array.isArray(columns) || columns.length < 2 || !columns.every((c) => typeof c === "string" && c !== "")) return null;
    return { name, k, columns: columns as string[] };
}

/**
 * A generate result body -> its fields, typed. Also reads a fetch by correlation and the fix a
 * vision review returns, which are the same shape. A null or non-object body reads as empty.
 */
export function parseGenerateResponse(data: unknown): ParsedGenerateResponse {
    const f = (name: string) => readWireField(data, name);
    const cluster = clusterColumnRef(f("clusterColumn"));
    const retry = f("retryAfterSeconds");
    const thumbnailOverride = f("overrideThumbnailUpload");
    const thumbnailForced = f("forceThumbnailUpload");
    const point: WirePointBinding = pointColumns(data, "point");
    // THE ROUTE'S SECOND ENDPOINT, nested under `dest` so the two ends can never be confused.
    // Dropping it is not a degraded map but a broken one: a route with one resolved end has
    // nothing to draw an arc between.
    const dest = pointColumns(data, "destPoint");
    if (Object.keys(dest).length) point.dest = dest;
    const retryable = f("retryable");
    const pollFinal = f("isPollFinal");
    const minWidth = positiveOrNull(f("chartMinWidth"));
    const minHeight = positiveOrNull(f("chartMinHeight"));
    const geoFrame: Pick<ParsedGenerateResponse, "geoRegion" | "geoGrain" | "geoSource"> = {};
    for (const name of ["geoRegion", "geoGrain", "geoSource"] as const) {
        const v = f(name);
        if (typeof v === "string" && v.trim() !== "") geoFrame[name] = v.trim();
    }
    return {
        errorMessage: str(f("errorMessage")),
        errorCode: str(f("errorCode")),
        refusalCode: str(f("refusalCode")),
        retryable: typeof retryable === "boolean" ? retryable : null,
        notices: parseNotices(f("notices")),
        freemiumStatusCode: str(f("freemiumStatusCode")),
        code: str(f("code")),
        language: str(f("language")),
        version: Number(f("version") ?? 0),
        codeSummary: str(f("codeSummary")),
        chartName: str(f("chartName") ?? f("chartType")),
        finalChartName: str(f("finalChartName")),
        warningMessage: str(f("warningMessage")),
        outputHash: str(f("outputHash")),
        validatorToken: str(f("validatorToken")),
        editCodeKey: str(f("editCodeKey")),
        signedLLMRequestID: str(f("signedLLMRequestID")),
        userReply: str(f("userReply")),
        userReplyOutcome: str(f("userReplyOutcome")),
        improvementSuggestion: str(f("improvementSuggestion")),
        ...(cluster ? { clusterColumn: cluster } : {}),
        geoColumn: str(f("geoColumn")),
        geoKind: str(f("geoKind")),
        geoPointCols: Object.keys(point).length ? point : null,
        ...geoFrame,
        creditBalanceBefore: numOrNull(f("creditBalanceBefore")),
        creditCost: numOrNull(f("creditCost")),
        isServiceError: flag(f("isServiceError")),
        isRateLimited: flag(f("isRateLimited")),
        suppressSelectionGlyph: flag(f("suppressSelectionGlyph")),
        isRefusal: flag(f("isRefusal")),
        isVersionNotFound: flag(f("isVersionNotFound")),
        isGenerationCancelled: flag(f("isGenerationCancelled")),
        retryAfterSeconds: typeof retry === "number" && Number.isFinite(retry) ? retry : null,
        servedCorrelationId: str(f("servedCorrelationId")),
        ...(typeof pollFinal === "boolean" ? { isPollFinal: pollFinal } : {}),
        ...(str(f("pollOutcome")) !== "" ? { pollOutcome: str(f("pollOutcome")) } : {}),
        ...(minWidth !== null ? { chartMinWidth: minWidth } : {}),
        ...(minHeight !== null ? { chartMinHeight: minHeight } : {}),
        ...(typeof thumbnailOverride === "boolean" ? { overrideThumbnailUpload: thumbnailOverride } : {}),
        ...(typeof thumbnailForced === "boolean" ? { forceThumbnailUpload: thumbnailForced } : {}),
    };
}

/**
 * What kind of thing a chart type is, beyond a plain chart, in the gallery's own families: an app
 * (a type with its own controls or logic), a table, a map or a KPI card. A plain chart has no kind.
 */
export type QualifyKind = "app" | "table" | "map" | "kpi";

/** Every kind a qualify row may carry, in the gallery's family order. */
export const QUALIFY_KINDS: readonly QualifyKind[] = ["app", "table", "map", "kpi"];

/** A wire value as a known kind; anything else (a plain chart, an older server, a kind this
 *  version does not know) is undefined, so a host never draws a badge it cannot name. */
export function qualifyKindOf(v: unknown): QualifyKind | undefined {
    return typeof v === "string" && (QUALIFY_KINDS as readonly string[]).includes(v) ? v as QualifyKind : undefined;
}

/** One chart type that qualifies, as the server describes it. */
export interface ParsedQualifyChart {
    /** The wire's `name` (an older server's `chartTypeName`). Never empty: a nameless row is dropped. */
    name: string;
    /** The wire's `description` (an older server's `chartDesc`). */
    description: string;
    /** 1 = the best fit; undefined when the server sent none. */
    rank: number | undefined;
    /** 0..100 relative weight; undefined when the server sent none. */
    score: number | undefined;
    renderer: string | undefined;
    language: string | undefined;
    /** True only when the server said so: a newer, less proven type. */
    isPreview: boolean;
    /** The type's kind when it is an app, a table, a map or a KPI card; undefined for a plain chart,
     *  from an older server, and for a kind this version does not know. A label, never a gate. */
    kind?: QualifyKind;
    /** True only when the server said so: one of the "also worth a look" picks below the top fits, drawn for variety. A hint, never a gate. */
    alsoWorthALook: boolean;
    /** False = a required channel is poorly served; undefined = unassessed, never a demotion. */
    recommended: boolean | undefined;
    /** Non-empty when the type qualifies only against an aggregated projection. */
    viaProjection: string | undefined;
    viaProjectionKey: string | undefined;
    /** Why the type moved under a level-of-detail preference, in the reader's terms. */
    detailNote: string | undefined;
}

/** One chart type that did not qualify, and why. */
export interface ParsedQualifyRefusal {
    name: string;
    /** A sentence naming one requirement the data fails; "" when the server could not name it. */
    reason: string;
    /** Which gate wrote the reason, as a stable code; "" when there is no reason or the server is
     *  older. A host may word a code it knows itself; the sentence is the fallback. */
    reasonCode: string;
    /**
     * True only when the server said so: a required channel is absent and no rebinding supplies
     * it. Absent, null or anything but true reads as a preference an explicit pick may override -
     * the safe direction on an older server.
     */
    isVeto: boolean;
}

/** A qualify answer's fields, typed. */
export interface ParsedQualifyResponse {
    errorMessage: string;
    /** Which message errorMessage is; "" on success and from an older server. */
    errorCode: string;
    /** In the server's order - it IS the ranking. null when the body carried no list at all. */
    charts: ParsedQualifyChart[] | null;
    refused: ParsedQualifyRefusal[];
    /** The server's headline for an empty list, when it can state a fact; "" otherwise. */
    noFitSummary: string;
}

const numOrUndefined = (v: unknown): number | undefined => (v === null || v === undefined ? undefined : Number(v));
const textOrUndefined = (v: unknown): string | undefined => str(v) || undefined;

/** A qualify ("what fits") body -> its fields, typed. A null or non-object body reads as empty. */
export function parseQualifyResponse(data: unknown): ParsedQualifyResponse {
    const rawCharts = readWireField(data, "charts");
    const rawRefused = readWireField(data, "refused");
    const charts: ParsedQualifyChart[] | null = Array.isArray(rawCharts)
        ? rawCharts.map((c: unknown): ParsedQualifyChart => {
            const f = (name: string) => readWireField(c, name);
            const recommended = f("recommended");
            return {
                name: str(f("chartTypeName") ?? f("name")),
                description: str(f("description") ?? f("chartDesc")),
                rank: numOrUndefined(f("rank")),
                score: numOrUndefined(f("score")),
                renderer: textOrUndefined(f("renderer")),
                language: textOrUndefined(f("language")),
                isPreview: flag(f("isPreview")),
                kind: qualifyKindOf(f("kind")),
                alsoWorthALook: flag(f("alsoWorthALook")),
                recommended: typeof recommended === "boolean" ? recommended : undefined,
                viaProjection: textOrUndefined(f("viaProjection")),
                viaProjectionKey: textOrUndefined(f("viaProjectionKey")),
                detailNote: textOrUndefined(f("detailNote")),
            };
        }).filter(c => c.name)
        : null;
    const refused: ParsedQualifyRefusal[] = Array.isArray(rawRefused)
        ? rawRefused.map((r: unknown): ParsedQualifyRefusal => ({
            name: str(readWireField(r, "chartTypeName") ?? readWireField(r, "name")),
            reason: str(readWireField(r, "reason")),
            reasonCode: str(readWireField(r, "reasonCode")),
            isVeto: flag(readWireField(r, "isVeto")),
        })).filter(r => r.name)
        : [];
    return {
        errorMessage: str(readWireField(data, "errorMessage")),
        errorCode: str(readWireField(data, "errorCode")),
        charts,
        refused,
        noFitSummary: str(readWireField(data, "noFitSummary")),
    };
}

/** A vision-review verdict's fields. */
export interface ParsedReviewVerdict {
    /** "PROPOSED" | "OK" | "NOCHANGE" | "REFUSED" | "ERROR", or whatever a newer server sends. */
    status: string;
    verdictReason: string | null;
    /** Set on PROPOSED: the instruction, sent back verbatim if the reader accepts. */
    instruction: string | null;
    /**
     * On OK, the finished fix: a whole generate result, left as the raw body because
     * parseGenerateResponse is what reads that shape.
     */
    fix: unknown;
    errorMessage: string | null;
    /** Which message errorMessage is (a REVIEW_* or licence code); null when absent. A fix's own
     *  code is on the fix. */
    errorCode: string | null;
}

/** A vision-review body -> its verdict. null for a null or non-object body. */
export function parseReviewVerdict(data: unknown): ParsedReviewVerdict | null {
    if (!data || typeof data !== "object") return null;
    return {
        status: String(readWireField(data, "status") ?? ""),
        verdictReason: readWireField(data, "verdictReason") ?? null,
        instruction: readWireField(data, "instruction") ?? null,
        fix: readWireField(data, "fix") ?? null,
        errorMessage: readWireField(data, "errorMessage") ?? null,
        errorCode: readWireField(data, "errorCode") ?? null,
    };
}
