// THE ROWS BEHIND A MARK: what the list holds, and what may be said about it. No DOM; rowsPanel.ts draws it.
//
// The list is the rows the mark SELECTS (its data-row-idx), the same set the selection card counts. Only the chart's own code knows
// what went into a bar's height, so nothing here promises more than that.
//
// A LIST THAT LOOKS COMPLETE AND ISN'T is worse than none, so "all" needs proof: every fact has to come from the host, and a host that
// says nothing about its data gets a sentence that speaks of the chart's data only (rowsCases). Nothing here is sent or logged.

import type { RenderPayload } from "./payload";
import { computeSelectionCard, type SelectionCardOptions } from "./selectionCard";
import { formatSourceDate } from "./sourceDateFormat";
import { chartNumberCulture } from "./numberCulture";
import { hostText } from "./hostText";

/** What the host knows about the rows it handed over. Every field may be left out: unknown is an answer, and is said as one. */
export interface RowFacts {
    /** "group": the rows were summed before the chart got them (a report's model, a pivot), so a line isn't one record. */
    grain?: "row" | "group";
    /** False when rows are missing that the reader didn't filter out (a row limit, a sample); true when the host knows none are. */
    complete?: boolean;
    /** With `complete: false`: the rows the chart got and the rows the source has, when the host knows both. */
    sentRows?: number;
    sourceRows?: number;
    /** Rows the reader's own filter or hidden rows kept out; 0 when the host knows of none. */
    filteredOut?: number;
    /** True when the chart's type is reviewed: its marks name every row they are drawn from. Without it no list is offered.
     *  A chart's code can be older than the review, so the drawn marks must bear it out as well (marksCover, selectionCardChrome.ts). */
    marksNameAll?: boolean;
    /** True when columns were kept back from the chart. */
    columnsWithheld?: boolean;
}

/** One thing to say about how complete the list is. "changed" is the panel's own: the source moved on since the drawing. */
export type RowsCase = "changed" | "partial" | "grouped" | "filtered" | "columns" | "window" | "all" | "unknown";

export interface RowsColumn {
    name: string;
    /** Its place in the payload's columns. */
    index: number;
    numeric: boolean;
    /** A date the source formats: kept on one line, like a number. */
    date: boolean;
}

export interface RowsTotal {
    /** "Sum of Revenue", the card's own words. */
    label: string;
    text: string;
}

export interface MarkRows {
    /** Payload positions, each once, in the source's order. */
    rows: number[];
    columns: RowsColumn[];
    /** The card's figures by column name. Drawn only under a list that is proven whole (showsTotals). */
    totals: Map<string, RowsTotal>;
    /** What one cell reads, whole. */
    text(row: number, column: RowsColumn): string;
}

/** Rows drawn at once, added by each press, and at most. */
export const ROWS_STEP = 50;
export const ROWS_MAX = 500;

const isPlumbing = (name: unknown) => String(name ?? "").startsWith("__");

/** The positions of the rows a selection names, each once and in the source's order. */
export function positionsOf(payload: RenderPayload, rowIdxs: readonly number[]): number[] {
    const columns = payload.columns as any[], rows = payload.rows as any[][];
    const at = columns.findIndex(c => c?.name === "__rowIdx__");
    const byIdx = at < 0 ? null : new Map(rows.map((r, i) => [Number(r?.[at]), i] as const));
    const out = new Set<number>();
    for (const idx of rowIdxs) {
        const p = byIdx ? byIdx.get(idx) : idx;
        if (p != null && Number.isInteger(p) && p >= 0 && p < rows.length) out.add(p);
    }
    return [...out].sort((a, b) => a - b);
}

/** The list for a selection, or null when it names no row. */
export function markRows(payload: RenderPayload | null | undefined, rowIdxs: readonly number[] | null | undefined,
                         opts: SelectionCardOptions = {}): MarkRows | null {
    const all: any[] = (payload?.columns as any[]) ?? [], data: any[][] = (payload?.rows as any[][]) ?? [];
    if (!payload || !all.length || !data.length) return null;
    const rows = positionsOf(payload, rowIdxs ?? []);
    if (!rows.length) return null;

    const own = all.map((c, index) => ({ c, index })).filter(({ c }) => c && !isPlumbing(c.name));
    // What names the mark first (the card's header column), then the amounts, then the rest, each in the source's order.
    const isAmount = (c: any) => c.isMeasure === true;
    const name = own.find(({ c }) => !isAmount(c));
    const ordered = [...(name ? [name] : []), ...own.filter(x => isAmount(x.c)), ...own.filter(x => x !== name && !isAmount(x.c))];
    const columns = ordered.map(({ c, index }) => ({
        name: String(c.name), index, numeric: rows.some(r => typeof data[r]?.[index] === "number"),
        date: /^datetime/i.test(String(c.dataType ?? "")),
    }));

    const totals = new Map<string, RowsTotal>();
    const card = computeSelectionCard(payload, rowIdxs as number[], { ...opts, maxMeasures: all.length });
    for (const l of card?.lines ?? []) {
        if (l.value != null) totals.set(l.column, { label: l.label, text: l.valueText });
    }

    const grouped = numberFormat(opts.cultureCode, true), plain = numberFormat(opts.cultureCode, false);
    const text = (row: number, column: RowsColumn): string => {
        const raw = data[row]?.[column.index], col = all[column.index];
        if (raw == null || raw === "") return hostText(opts.strings, "card.blank", "(blank)");
        if (column.date) {
            const shown = formatSourceDate(raw, { format: opts.sourceFormats?.byColumn?.[column.name] ?? null,
                                                  dialect: opts.sourceFormats?.dialect, culture: opts.cultureCode });
            if (shown) return shown;
        }
        // A year or an id is a number nobody groups; an amount is.
        if (typeof raw === "number" && Number.isFinite(raw)) return (isAmount(col) ? grouped : plain)(raw);
        return String(raw);
    };
    return { rows, columns, totals, text };
}

/** Whole numbers: every digit the source has, less the noise of binary fractions (0.1 + 0.2). */
function numberFormat(culture: string | undefined, useGrouping: boolean): (n: number) => string {
    try {
        const f = new Intl.NumberFormat(chartNumberCulture(culture) || undefined, { useGrouping, maximumSignificantDigits: 15 });
        return n => f.format(n);
    } catch { return n => String(n); }
}

/** What the status line has to say, the most limiting first. Never empty. */
export function rowsCases(facts: RowFacts | null | undefined, state: { rows: number; drawn: number; changed?: boolean }): RowsCase[] {
    const f = facts ?? {}, out: RowsCase[] = [];
    if (state.changed) out.push("changed");
    if (f.complete === false) out.push("partial");
    if (f.grain === "group") out.push("grouped");
    if ((f.filteredOut ?? 0) > 0) out.push("filtered");
    if (f.columnsWithheld) out.push("columns");
    if (state.drawn < state.rows) out.push("window");
    if (out.length) return out;
    // Proof, field by field: what the host didn't say it doesn't know.
    return [f.marksNameAll === true && f.complete === true && f.grain === "row" && f.filteredOut === 0 ? "all" : "unknown"];
}

/** Whether the card's figures may stand under the list: it is proven whole, and drawn whole. */
export const showsTotals = (list: MarkRows, cases: readonly RowsCase[]) => cases.includes("all") && list.totals.size > 0;

// ---- FINDING THE ROWS AGAIN ----------------------------------------------------------------------------------------------------

/** Where the asked rows are now, as places in the source, or why nothing may be pointed at. */
export type RowPlaces = { at: "found"; places: number[] } | { at: "changed" };

const keyOf = (cells: readonly unknown[]): string => JSON.stringify(cells.map(v =>
    v == null || v === "" ? null : v instanceof Date ? ["d", v.getTime()] : typeof v === "number" ? ["n", String(v)] : [typeof v, String(v)]));

/**
 * Find rows of the drawn table in the table as it is now, by their whole content: no key column is needed and none is assumed.
 * `drawn` and `now` hold the source's raw cells; `places[i]` is where now[i] sits. All or nothing: one row that can't be found, or
 * that can't be told from an equal row nobody asked for, and nothing is pointed at.
 */
export function findRowsAgain(drawn: readonly (readonly unknown[])[], asked: readonly number[],
                              now: readonly (readonly unknown[])[], places: readonly number[]): RowPlaces {
    const want = [...new Set(asked)];
    if (!want.length || want.some(i => !drawn[i])) return { at: "changed" };
    const then = drawn.map(keyOf), today = now.map(keyOf);
    // Nothing moved: each row is where it was, equal rows included.
    if (then.length === today.length && then.every((k, i) => k === today[i])) return { at: "found", places: want.map(i => places[i]).sort((a, b) => a - b) };
    const count = (keys: Iterable<string>) => { const m = new Map<string, number>(); for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1); return m; };
    const had = count(then), has = count(today), wanted = count(want.map(i => then[i]));
    for (const [k, n] of wanted) if (n !== had.get(k) || n !== has.get(k)) return { at: "changed" };
    return { at: "found", places: today.flatMap((k, i) => (wanted.has(k) ? [places[i]] : [])).sort((a, b) => a - b) };
}
