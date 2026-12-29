import { describe, it, expect } from "vitest";
import { markRows, rowsCases, showsTotals, findRowsAgain } from "../src/markRows";

const col = (name: string, dataType: string, isMeasure = false) => ({ name, dataType, isMeasure });
const payload = (over: any = {}) => ({
    columns: [col("Year", "Int64"), col("City", "String"), col("Revenue", "Double", true), col("Rate", "Double", true), col("__rowIdx__", "Int64")],
    rows: [[2024, "Denver", 1234567.5, 0.1, 0], [2024, "Miami", 200, 0.3, 1], [2025, "Denver", 0.1 + 0.2, 0.2, 2], [2025, null, 400, null, 3]],
    ...over,
}) as any;
const cells = (p: any, idx: number[]) => { const m = markRows(p, idx)!; return m.rows.map(r => m.columns.map(c => m.text(r, c))); };

describe("the list of a mark's rows", () => {
    it("holds exactly the rows the mark selects, each once, in the source's order", () => {
        expect(markRows(payload(), [2, 0, 2])!.rows).toEqual([0, 2]);
        expect(markRows(payload(), [])).toBeNull();
        expect(markRows(payload(), [99])).toBeNull();
        expect(markRows(null, [0])).toBeNull();
    });
    it("reads the row through __rowIdx__, not by position", () => {
        const p = payload(); p.rows.reverse();
        expect(cells(p, [0])[0][1]).toBe("1,234,567.5");
    });
    it("puts the naming column first, then the amounts, and never shows plumbing", () => {
        expect(markRows(payload(), [0])!.columns.map(c => c.name)).toEqual(["Year", "Revenue", "Rate", "City"]);
    });
    it("shows whole values: a year ungrouped, an amount grouped, no binary noise, a blank said", () => {
        expect(cells(payload(), [0, 2, 3])).toEqual([
            ["2024", "1,234,567.5", "0.1", "Denver"], ["2025", "0.3", "0.2", "Denver"], ["2025", "400", "(blank)", "(blank)"]]);
    });
    it("gives the card's own figures as totals, and over groups only the sums", () => {
        const opts = { aggregation: "average" };
        expect(markRows(payload(), [1, 3], { aggregation: "sum" })!.totals.get("Revenue")).toEqual({ label: "Sum of Revenue", text: "600" });
        expect(markRows(payload(), [1, 3], opts)!.totals.has("Revenue")).toBe(true);
        expect(markRows(payload(), [1, 3], opts, { grain: "group" })!.totals.size).toBe(0);
    });
    it("shows no totals while a row is missing from the drawing", () => {
        const m = markRows(payload(), [0, 1])!;
        expect(showsTotals(m, 1)).toBe(false);
        expect(showsTotals(m, 2)).toBe(true);
    });
});

describe("what is said about the list", () => {
    const whole = { grain: "row", complete: true, filteredOut: 0 } as const, state = { rows: 6, drawn: 6 };
    it("says all only when the host proved every part of it", () => {
        expect(rowsCases(whole, state)).toEqual(["all"]);
        for (const facts of [undefined, null, {}, { grain: "row" }, { ...whole, grain: undefined }, { ...whole, complete: undefined },
                             { ...whole, filteredOut: undefined }] as any[])
            expect(rowsCases(facts, state)).toEqual(["unknown"]);
    });
    it("never says all beside anything that limits it, and puts the most limiting first", () => {
        expect(rowsCases({ ...whole, complete: false }, state)).toEqual(["partial"]);
        expect(rowsCases({ grain: "group", complete: false, filteredOut: 3, columnsWithheld: true }, { rows: 90, drawn: 50, changed: true }))
            .toEqual(["changed", "partial", "grouped", "filtered", "columns", "window"]);
        expect(rowsCases(whole, { rows: 90, drawn: 50 })).toEqual(["window"]);
    });
});

describe("finding the rows again", () => {
    const drawn = [["a", 1], ["b", 2], ["b", 2], ["c", 3]], at = [10, 11, 12, 13];
    const find = (asked: number[], now: unknown[][], places = now.map((_, i) => 10 + i)) => findRowsAgain(drawn, asked, now, places);
    it("stays put when nothing changed, equal rows included", () => {
        expect(find([1], drawn, at)).toEqual({ at: "found", places: [11] });
    });
    it("follows a sort", () => {
        expect(find([0, 3], [["c", 3], ["b", 2], ["b", 2], ["a", 1]])).toEqual({ at: "found", places: [10, 13] });
    });
    it("takes the place from the host, so hidden rows between don't shift it", () => {
        expect(find([3], [["c", 3], ["a", 1]], [20, 27])).toEqual({ at: "found", places: [20] });
    });
    it("points at equal rows only when all of them were asked for", () => {
        const sorted = [["b", 2], ["b", 2], ["a", 1], ["c", 3]];
        expect(find([1], sorted)).toEqual({ at: "changed" });
        expect(find([1, 2], sorted)).toEqual({ at: "found", places: [10, 11] });
    });
    it("points at nothing when a row was edited, deleted or doubled", () => {
        expect(find([0, 3], [["a", 1], ["b", 2], ["b", 2]])).toEqual({ at: "changed" });
        expect(find([0], [["a", 9], ["b", 2], ["b", 2], ["c", 3]])).toEqual({ at: "changed" });
        expect(find([0], [["a", 1], ["a", 1], ["c", 3]])).toEqual({ at: "changed" });
        expect(find([], drawn, at)).toEqual({ at: "changed" });
    });
    it("tells a number from the same digits as text", () => {
        expect(findRowsAgain([[1]], [0], [["1"]], [5])).toEqual({ at: "changed" });
    });
});
