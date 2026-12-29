// DOES A FIGURE KEEP ITS MEANING BETWEEN ROW-BY-ROW DATA AND TOTALS? A chart kept on one and started on the other runs the same
// code over other rows: a card that showed a total shows the average of the rows behind it, and a chart that counts rows counts
// groups. Nothing changes only when every combination of categories has exactly one row, because then the rows are the totals.
// Every gap in what is known reads as a difference. The saved code is never read for how it adds up: that can't be made sure.
//
// Between two tables of the same sort (rows and rows, totals and totals) this asks nothing.

import type { FieldInfo } from "./componentRecord";

export interface KeptRole {
    name: string;
    kind: string;
    /** What the host made this total with ("Sum", "Average"), as the kept version's signature has it. */
    hostAggregation?: string | null;
}

/** What is known of the table a version was kept from. */
export interface KeptRows {
    roles: readonly KeptRole[];
    /** Its rows held their own numbers (Excel, Sheets), or were a host's totals. Null when not known. */
    rawNumbers?: boolean | null;
    /** It had one row for each combination of categories. */
    oneRowEach?: boolean | null;
}

/** The table it is started on. */
export interface TableRows {
    rawNumbers: boolean;
    /** All its rows, also the ones a host left out. */
    rows?: number | null;
    /** How many combinations its columns make that are not marked as a measure. */
    combinations?: number | null;
}

const isGroup = (r: KeptRole): boolean => r.kind !== "measure";

/**
 * Is there certainly one row for each combination of the columns that play a category or a date? True when one of them alone tells
 * every row apart, or when the combinations counted are as many as the rows and only such columns were counted. A number that
 * plays a measure without being marked as one is counted too, and then the count proves nothing.
 */
export function hasOneRowEach(roles: readonly KeptRole[], fields: readonly FieldInfo[], mapping: Readonly<Record<string, string>>,
    rows?: number | null, combinations?: number | null): boolean {
    if (rows === 1) return true;
    if (!rows || rows < 0) return false;
    const groups = new Set(roles.filter(isGroup).map(r => mapping[r.name]).filter(n => n !== undefined));
    if (fields.some(f => groups.has(f.name) && f.distinctCount === rows)) return true;
    const counted = fields.filter(f => f.isMeasure !== true);
    return counted.length > 0 && counted.every(f => groups.has(f.name)) && combinations === rows;
}

/** With one row behind it, a total made like this is that row's own number. A count is not. */
const KEEPS_ONE_ROWS_NUMBER = /^(?:sum|average|avg|min|max)$/i;

/** Null when the figures keep their meaning; else what stands in the way. `mapping` is role -> field. */
export function componentRowsDifference(kept: KeptRows, fields: readonly FieldInfo[], mapping: Readonly<Record<string, string>>, now: TableRows): string | null {
    if (kept.rawNumbers === now.rawNumbers) return null;
    if (kept.rawNumbers == null) return "rows:kept-unknown";
    const measures = kept.roles.filter(r => !isGroup(r));
    const plain = measures.some(r => fields.some(f => f.name === mapping[r.name] && f.isMeasure !== true));
    if ((now.rawNumbers || plain) && !hasOneRowEach(kept.roles, fields, mapping, now.rows, now.combinations)) return "rows:now";
    if (kept.rawNumbers) return kept.oneRowEach === true ? null : "rows:kept";
    const other = measures.find(r => !KEEPS_ONE_ROWS_NUMBER.test(r.hostAggregation ?? ""));
    return other ? "total-kind:" + other.name : null;
}
