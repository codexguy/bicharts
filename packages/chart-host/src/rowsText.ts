// THE ROWS BEHIND A MARK AS TEXT TO COPY: tabs between the cells, one line per row, the headings first. Pasted into a spreadsheet it is the
// list again. The values are the list's own, as the reader saw them; a cell with nothing in it stays empty rather than saying so.

import { FORMULA_START_RE } from "./exportTable";
import type { MarkRows, RowsColumn } from "./markRows";

const PLAIN_NUMBER = /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

/** A text that starts like a formula would run where it is pasted: it gets a leading apostrophe, as in a chart's CSV export. Spaces before it do not
 *  help: some programs drop them. */
const guarded = (t: string) => (FORMULA_START_RE.test(t) || FORMULA_START_RE.test(t.trimStart())) && !PLAIN_NUMBER.test(t) ? `'${t}` : t;

/** A text as one cell. One that holds a tab, a line break or a quote is quoted, so that it stays one cell. */
export function textCell(text: string, figure = false): string {
    const t = figure ? text : guarded(text);
    return /["\t\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

/** The rows as text, in the order given. */
export function rowsAsText(list: MarkRows, rows: readonly number[]): string {
    const cell = (row: number, c: RowsColumn) => {
        const raw = list.raw(row, c);
        return raw == null || raw === "" ? "" : textCell(list.text(row, c), typeof raw === "number");
    };
    return [list.columns.map(c => textCell(c.name)), ...rows.map(r => list.columns.map(c => cell(r, c)))].map(l => l.join("\t")).join("\r\n");
}

const markup = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\r\n?|\n/g, '<br style="mso-data-placement:same-cell">');

/** The same rows as a table, for a spreadsheet that reads one: a text says there that it is a text, so that "00123" or "1-2" stays what it is. One that
 *  starts like a formula keeps its apostrophe, and so does each line in a text: not every program reads the marks. The figures and the dates are the list's own. */
export function rowsAsTable(list: MarkRows, rows: readonly number[]): string {
    const guardedLines = (t: string) => guarded(t).split(/(\r\n?|\n)/).map((l, i) => i % 2 ? l : i ? guarded(l) : l).join("");
    const words = (t: string) => `<td style='white-space:pre-wrap;mso-number-format:"\\@"' data-sheets-value="${markup(JSON.stringify({ 1: 2, 2: t }))}">${markup(t)}</td>`;
    const cell = (row: number, c: RowsColumn) => {
        const raw = list.raw(row, c), text = raw == null || raw === "" ? "" : list.text(row, c);
        if (!text || typeof raw === "number" || typeof raw === "boolean") return `<td>${markup(text)}</td>`;
        const t = guardedLines(text);
        return c.date && t === text ? `<td>${markup(text)}</td>` : words(t);
    };
    return `<table>${[list.columns.map(c => words(guardedLines(c.name))), ...rows.map(r => list.columns.map(c => cell(r, c)))].map(l => `<tr>${l.join("")}</tr>`).join("")}</table>`;
}
