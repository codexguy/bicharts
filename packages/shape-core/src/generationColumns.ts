// THE COLUMNS A CHART WAS GENERATED ON, KEPT WITH THE CHART.
//
// A host that redraws saved chart code can only compare the columns bound now with the columns bound a moment ago. Two
// questions need the columns the code was WRITTEN for instead: "is this missing name the same field under the name another
// language gave it?" (the host renames an automatic aggregation per viewer) and "was this removed field ever part of the
// chart?" (a field added after generation and removed again was not). A host stores this beside the saved code and reads it
// back with it. A chart saved without it answers "unknown" to both, and the host behaves as it did before.

/** One bound column as the host delivered it when the generate was asked. */
export interface GenerationColumn {
    /** The host's display name. */
    n: string;
    /** The host's query name, "" when the host has none. */
    q: string;
    /**
     * Which side of the number/category line the column was on when the generate was asked: "n" a number, "c" a category.
     * Absent when the host didn't say (and in every map stored before sides were kept). A same-name column on the other side now is
     * a field the code was not written for, even in a report saved after the swap.
     */
    s?: GenerationColumnSide;
}

/** "n": a number (the host's numeric types). "c": anything else - text, dates, booleans. */
export type GenerationColumnSide = "n" | "c";

const sideOf = (v: unknown): GenerationColumnSide | undefined => (v === "n" || v === "c" ? v : undefined);

/**
 * THE one side rule, for every host that stores or compares a side: a column of data type Integer or Decimal is a number ("n"),
 * any other known type (String, DateTime, Boolean...) a category ("c"). Integer <-> Decimal is the same side, and so is text <-> date:
 * neither is the number the chart computes with. No type, no side (undefined), so the column never counts as changed.
 */
export function generationSideOf(dataType: string | null | undefined): GenerationColumnSide | undefined {
    if (typeof dataType !== "string" || dataType.trim() === "") return undefined;
    const t = dataType.trim();
    return t === "Integer" || t === "Decimal" ? "n" : "c";
}

export interface GenerationColumns {
    v: 1;
    /** The host's locale tag when the generate was asked, "" when unknown. */
    l: string;
    c: GenerationColumn[];
}

/** A stored value longer than this is not written: the chart then behaves as one saved without the structure. */
export const GENERATION_COLUMNS_MAX_CHARS = 16000;

/**
 * The text a host stores. "" when there is nothing to store or the text would pass the cap. Sides cost 8 characters a column, so a
 * wide map that only fits without them is stored without them (the bytes a host stored before sides were kept): the gone-column
 * check keeps working and only the side check goes quiet, as it does for an older map.
 */
export function serializeGenerationColumns(cols: ReadonlyArray<{ n: unknown; q?: unknown; s?: unknown }> | null | undefined,
                                           locale: string | null | undefined): string {
    // A real array only: test doubles and half-built contexts hand over other things, and those store nothing.
    if (!Array.isArray(cols)) return "";
    const c: GenerationColumn[] = [];
    for (const col of cols) {
        const n = typeof col?.n === "string" ? col.n : "";
        if (n === "") continue;
        const side = sideOf(col?.s);
        c.push(side ? { n, q: typeof col?.q === "string" ? col.q : "", s: side } : { n, q: typeof col?.q === "string" ? col.q : "" });
    }
    if (c.length === 0) return "";
    const l = typeof locale === "string" ? locale : "";
    const text = JSON.stringify({ v: 1, l, c });
    if (text.length <= GENERATION_COLUMNS_MAX_CHARS) return text;
    if (!c.some(e => e.s)) return "";
    const sideless = JSON.stringify({ v: 1, l, c: c.map(e => ({ n: e.n, q: e.q })) });
    return sideless.length > GENERATION_COLUMNS_MAX_CHARS ? "" : sideless;
}

/** Read a stored value back. Anything unusable reads as null (unknown), never as an empty list. */
export function parseGenerationColumns(raw: unknown): GenerationColumns | null {
    if (typeof raw !== "string" || raw === "" || raw.length > GENERATION_COLUMNS_MAX_CHARS) return null;
    let o: any;
    try { o = JSON.parse(raw); } catch { return null; }
    if (!o || o.v !== 1 || !Array.isArray(o.c)) return null;
    const c: GenerationColumn[] = [];
    for (const e of o.c) {
        if (!e || typeof e.n !== "string" || e.n === "") return null;
        const side = sideOf(e.s);
        c.push(side ? { n: e.n, q: typeof e.q === "string" ? e.q : "", s: side } : { n: e.n, q: typeof e.q === "string" ? e.q : "" });
    }
    return c.length === 0 ? null : { v: 1, l: typeof o.l === "string" ? o.l : "", c };
}

/**
 * May the stored names stand in for live ones in this session? Only when the session's locale differs from the generation's.
 * In the same locale the host composes the same names, so a stored name that is missing now was renamed or re-aggregated by
 * the reader - a real field change. An unknown locale on either side allows it.
 */
export function generationColumnsAnswerInLocale(gen: GenerationColumns | null | undefined, liveLocale: string | null | undefined): boolean {
    if (!gen) return false;
    const a = gen.l.trim().toLowerCase();
    const b = String(liveLocale ?? "").trim().toLowerCase();
    return a === "" || b === "" || a !== b;
}

/**
 * Of the names that went away, the ones the chart was never generated on. Empty when the generation's columns are unknown:
 * the host then says what it said before.
 */
export function columnsNeverGeneratedOn(goneNames: readonly string[], gen: GenerationColumns | null | undefined): string[] {
    if (!gen || gen.c.length === 0) return [];
    const written = new Set(gen.c.map(c => c.n));
    return goneNames.filter(n => !written.has(n));
}

/**
 * Of the columns bound now, the ones the chart was generated on under the same name but on the OTHER side of the
 * number/category line (an Integer measure replaced by Min() of a text column, keeping its name). Read from the stored map, so
 * a report saved after the swap still knows. A column whose side either map doesn't know is never counted, so a map stored
 * before sides were kept answers [] and the host says what it said before.
 */
export function columnsChangedSideSinceGeneration(gen: GenerationColumns | null | undefined,
                                                  live: ReadonlyArray<{ n: string; s?: GenerationColumnSide }>): string[] {
    if (!gen || gen.c.length === 0) return [];
    const then = new Map<string, GenerationColumnSide>();
    for (const c of gen.c) if (c.s) then.set(c.n, c.s);
    const out: string[] = [];
    for (const c of live) {
        const was = then.get(c.n);
        if (was && c.s && was !== c.s && !out.includes(c.n)) out.push(c.n);
    }
    return out;
}
