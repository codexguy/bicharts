// THE ROWS BEHIND A MARK: what the list holds, and what may be said about it. No DOM; rowsPanel.ts draws it.
//
// The list is the rows the mark SELECTS (its data-row-idx), the same set the selection card counts. Only the chart's own code knows
// what went into a bar's height, so nothing here promises more than that.
//
// A LIST THAT LOOKS COMPLETE AND ISN'T is worse than none, so "all" needs proof: every fact has to come from the host, and a host that
// says nothing about its data gets a sentence that speaks of the chart's data only (rowsCases). Nothing here is sent or logged.

import { columnsTheCodeNames } from "@bicharts/shape-core";
import type { RenderPayload } from "./payload";
import { computeSelectionCard, isMeasureColumn, type SelectionCardOptions } from "./selectionCard";
import { formatSourceDate } from "./sourceDateFormat";
import { formatSourceFigure, formatSourceNumber, numberFormatOf } from "./sourceNumberFormat";
import { chartNumberCulture } from "./numberCulture";
import { hostText } from "./hostText";
import { REGION_JOIN_COLUMN } from "./selectionMarker";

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
    /** True when the host knows that a filter is on but not how many rows it keeps out. */
    filtered?: boolean;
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
    /** The cell's value as the payload holds it. */
    raw(row: number, column: RowsColumn): unknown;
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

/** The rows that have no place on this map, by their position: the host found none for them, or the geometry it drew from has no such shape.
 *  No mark can name them, so a missing mark says nothing against the chart. Empty for a chart that is no map. */
export function rowsOffTheMap(payload: RenderPayload, geo: any): Set<number> {
    const columns = payload.columns as any[], rows = payload.rows as any[][], off = new Set<number>();
    const at = (name: string) => columns.findIndex(c => c?.name === name);
    const join = at(REGION_JOIN_COLUMN), lat = at("__geoLat__"), lon = at("__geoLon__");
    const none = (v: unknown) => v == null || v === "";
    const features: any[] = Array.isArray(geo?.features) ? geo.features : [];
    const ids = join >= 0 && features.length ? new Set(features.filter(f => f?.id != null && f.properties?.kind !== "border").map(f => String(f.id))) : null;
    rows.forEach((r, i) => {
        if (join >= 0) {
            // A map of ZIP areas has one shape for the first three digits.
            const v = none(r?.[join]) ? "" : String(r[join]);
            if (!v || (ids?.size && !ids.has(v) && !(/^\d{5}/.test(v) && ids.has(v.slice(0, 3))))) off.add(i);
        } else if (lat >= 0 && lon >= 0 && (none(r?.[lat]) || none(r?.[lon]))) off.add(i);
    });
    return off;
}

/** The columns a chart's own code names. Code that picks its columns by role or by place names fewer than it draws, or none: a miss costs a place in the
 *  list, no more. */
export function drawnColumns(payload: RenderPayload | null | undefined, code: string | null | undefined): string[] {
    const names = ((payload?.columns as any[]) ?? []).map(c => String(c?.name ?? "")).filter(n => n && !isPlumbing(n));
    return columnsTheCodeNames(code, names);
}

/** The list for a selection, or null when it names no row. `drawn` is what drawnColumns() says of the chart. */
export function markRows(payload: RenderPayload | null | undefined, rowIdxs: readonly number[] | null | undefined,
                         opts: SelectionCardOptions & { drawn?: readonly string[] } = {}): MarkRows | null {
    const all: any[] = (payload?.columns as any[]) ?? [], data: any[][] = (payload?.rows as any[][]) ?? [];
    if (!payload || !all.length || !data.length) return null;
    const rows = positionsOf(payload, rowIdxs ?? []);
    if (!rows.length) return null;

    const own = all.map((c, index) => ({ c, index })).filter(({ c }) => c && !isPlumbing(c.name));
    // What names the mark first, then what the chart drew, then the rest, each in the source's order. A chart that doesn't tell what it drew
    // keeps the source's order after the name: the reader's two anchors are the mark and the sheet, and an order of our own would be a third.
    const isAmount = (c: any) => c.isMeasure === true, drew = new Set(opts.drawn ?? []);
    const name = own.find(({ c }) => !isAmount(c) && drew.has(c.name)) ?? own.find(({ c }) => !isAmount(c));
    const rank = (x: { c: any }) => x === name ? 0 : drew.has(x.c.name) ? 1 : 2;
    const ordered = own.slice().sort((a, b) => rank(a) - rank(b));
    const columns = ordered.map(({ c, index }) => ({
        name: String(c.name), index, numeric: rows.some(r => typeof data[r]?.[index] === "number"),
        date: /^datetime/i.test(String(c.dataType ?? "")),
    }));

    const grouped = numberFormat(opts.cultureCode, true), plain = numberFormat(opts.cultureCode, false);

    // The card's figures, written as the cells above them are, and never shortened.
    const totals = new Map<string, RowsTotal>();
    const card = computeSelectionCard(payload, rowIdxs as number[], { ...opts, maxMeasures: all.length });
    for (const l of card?.lines ?? []) {
        if (l.value == null) continue;
        const at = all.findIndex(c => c?.name === l.column);
        totals.set(l.column, { label: l.label, text: formatSourceFigure(l.value, l.aggregation, rows, data, at, all[at], opts.sourceFormats, opts.cultureCode) ?? grouped(l.value) });
    }

    const text = (row: number, column: RowsColumn): string => {
        const raw = data[row]?.[column.index], col = all[column.index];
        if (raw == null || raw === "") return hostText(opts.strings, "card.blank", "(blank)");
        if (column.date) {
            const shown = formatSourceDate(raw, { format: opts.sourceFormats?.byColumn?.[column.name] ?? null,
                                                  dialect: opts.sourceFormats?.dialect, culture: opts.cultureCode });
            if (shown) return shown;
        }
        if (typeof raw === "number" && Number.isFinite(raw)) {
            const shown = formatSourceNumber(raw, { ...numberFormatOf(row, col, opts.sourceFormats), culture: opts.cultureCode });
            // A year or an id is a number nobody groups; an amount is.
            return shown ?? (isAmount(col) ? grouped : plain)(raw);
        }
        return String(raw);
    };
    return { rows, columns, totals, text, raw: (row, column) => data[row]?.[column.index] };
}

/** A number whose source states no format: the card's two decimals, and never the stored digits behind them. Unlike the card it is not shortened
 *  ("1.2M"), and a small one keeps its first three digits, for a line is there to be compared. */
function numberFormat(culture: string | undefined, useGrouping: boolean): (n: number) => string {
    try {
        const of = (o: Intl.NumberFormatOptions) => new Intl.NumberFormat(chartNumberCulture(culture) || undefined, { useGrouping, ...o });
        const f = of({ maximumFractionDigits: 2 }), small = of({ maximumSignificantDigits: 3 });
        return n => (Math.abs(n) < 0.1 ? small : f).format(n);
    } catch { return n => String(n); }
}

/**
 * What the mark is, in its own rows' words, for the heading of their list: the values its rows share, taken until no other row of the
 * chart shares them ("Denver"; "iOS, Oct 2023" for one point of one line). Rows that no shared value sets apart, a quarter of days, add
 * the first and last date ("Operations, Jan 3, 2024 – Mar 14, 2024"). `header` is the card's own name for them, or "" when it only counts.
 */
export function rowsName(payload: RenderPayload | null | undefined, list: MarkRows, header: string): string {
    const data = (payload?.rows as any[][]) ?? [], first = list.rows[0], mine = new Set(list.rows);
    const dims = list.columns.filter(c => !isMeasureColumn((payload?.columns as any[])?.[c.index]));
    const like = (c: RowsColumn) => { const v = String(data[first]?.[c.index] ?? ""); return (r: number) => String(data[r]?.[c.index] ?? "") === v; };
    const shared = dims.filter(c => list.rows.every(like(c)));
    let others = data.map((_, i) => i).filter(i => !mine.has(i));
    const alone = shared.find(c => !others.some(like(c)));
    // A date inside a name is never broken over two lines.
    const say = (r: number, c: RowsColumn) => (c.date ? list.text(r, c).replace(/\s/g, "\u00a0") : list.text(r, c));
    if (alone) return say(first, alone);
    const words: string[] = [];
    // Words before dates, and only those that set the rows further apart.
    for (const c of [...shared.filter(c => !c.date), ...shared.filter(c => c.date)]) {
        const left = others.filter(like(c));
        if (others.length && words.length < 3 && (left.length < others.length || !words.length)) { words.push(say(first, c)); others = left; }
    }
    if (!words.length && header && !dims[0]?.date) return header;
    const days = others.length || !words.length ? dims.find(c => c.date && !shared.includes(c)) : undefined;
    if (days) {
        const at = (r: number) => Date.parse(String(data[r][days.index])), dated = list.rows.filter(r => Number.isFinite(at(r))).sort((a, b) => at(a) - at(b));
        if (dated.length === list.rows.length) words.push(`${say(dated[0], days)} – ${say(dated[dated.length - 1], days)}`);
    }
    return words.length ? words.join(", ") : header;
}

/** What the status line has to say, the most limiting first. Never empty. */
export function rowsCases(facts: RowFacts | null | undefined, state: { rows: number; drawn: number; changed?: boolean }): RowsCase[] {
    const f = facts ?? {}, out: RowsCase[] = [];
    if (state.changed) out.push("changed");
    if (f.complete === false) out.push("partial");
    if (f.grain === "group") out.push("grouped");
    if ((f.filteredOut ?? 0) > 0 || f.filtered === true) out.push("filtered");
    if (f.columnsWithheld) out.push("columns");
    if (state.drawn < state.rows) out.push("window");
    if (out.length) return out;
    // Proof, field by field: what the host didn't say it doesn't know.
    return [f.marksNameAll === true && f.complete === true && f.grain === "row" && f.filteredOut === 0 ? "all" : "unknown"];
}

/** Whether the card's figures may stand under the list: it is proven whole, drawn whole, and more than the one line that already shows them. */
export const showsTotals = (list: MarkRows, cases: readonly RowsCase[]) => cases.includes("all") && list.rows.length > 1 && list.totals.size > 0;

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
