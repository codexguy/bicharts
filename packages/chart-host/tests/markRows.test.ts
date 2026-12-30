import { describe, it, expect } from "vitest";
import { drawnColumns, markRows, rowsName, rowsCases, showsTotals, findRowsAgain } from "../src/markRows";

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
        expect(cells(p, [0])[0]).toEqual(["2024", "Denver", "1,234,567.5", "0.1"]);
    });
    describe("the order of its columns", () => {
        const order = (code: string | null) => { const p = payload(); return markRows(p, [0], { drawn: drawnColumns(p, code) })!.columns.map(c => c.name); };
        it("is the source's, and never shows plumbing, when nothing is known of the chart", () => {
            expect(markRows(payload(), [0])!.columns.map(c => c.name)).toEqual(["Year", "City", "Revenue", "Rate"]);
            expect(order(null)).toEqual(["Year", "City", "Revenue", "Rate"]);
        });
        it("starts with what names the mark, then what the chart drew; an amount it didn't draw stays in its place", () => {
            expect(order(`const x = at("City"), y = at("Rate");`)).toEqual(["City", "Rate", "Year", "Revenue"]);
            expect(order(`rows.map(d => d.Year + d.Rate)`)).toEqual(["Year", "Rate", "City", "Revenue"]);
            expect(order(`const y = at("Rate");`)).toEqual(["Year", "Rate", "City", "Revenue"]);
        });
        it("starts with the ones it names when it picks others by role; it is the source's when it names none", () => {
            expect(order(`const y = columns.findIndex(c => c.isMeasure), x = at("City");`)).toEqual(["City", "Year", "Revenue", "Rate"]);
            expect(order(`const y = columns.findIndex(c => c.isMeasure);`)).toEqual(["Year", "City", "Revenue", "Rate"]);
            expect(order(`draw(rows);`)).toEqual(["Year", "City", "Revenue", "Rate"]);
        });
    });
    it("a region made from several rows lists each of them, and no other region's", () => {
        const p = { columns: [col("State", "String"), col("Sales", "Double", true), col("__geoIso__", "String"), col("__rowIdx__", "Int64")],
                    rows: [["Ohio", 1, "39", 0], ["Utah", 2, "49", 1], ["Ohio", 3, "39", 2], ["Ohio", 4, "39", 3], ["Utah", 5, "49", 4]] };
        expect(cells(p, [0, 2, 3])).toEqual([["Ohio", "1"], ["Ohio", "3"], ["Ohio", "4"]]);
    });
    it("shows whole values: a year ungrouped, an amount grouped, no binary noise, a blank said", () => {
        expect(cells(payload(), [0, 2, 3])).toEqual([
            ["2024", "Denver", "1,234,567.5", "0.1"], ["2025", "Denver", "0.3", "0.2"], ["2025", "(blank)", "400", "(blank)"]]);
    });
    it("gives the card's own figures as totals", () => {
        expect(markRows(payload(), [1, 3], { aggregation: "sum" })!.totals.get("Revenue")).toEqual({ label: "Sum of Revenue", text: "600" });
    });
    it("shows totals only under a list that is proven whole", () => {
        const m = markRows(payload(), [0, 1])!;
        expect(showsTotals(m, ["all"])).toBe(true);
        for (const c of ["window", "unknown", "grouped", "filtered", "partial", "columns", "changed"] as const) expect(showsTotals(m, [c])).toBe(false);
    });
});

describe("what is said about the list", () => {
    const whole = { marksNameAll: true, grain: "row", complete: true, filteredOut: 0 } as const, state = { rows: 6, drawn: 6 };
    it("says all only when the host proved every part of it", () => {
        expect(rowsCases(whole, state)).toEqual(["all"]);
        for (const facts of [undefined, null, {}, { grain: "row" }, { ...whole, marksNameAll: undefined }, { ...whole, grain: undefined }, { ...whole, complete: undefined },
                             { ...whole, filteredOut: undefined }] as any[])
            expect(rowsCases(facts, state)).toEqual(["unknown"]);
    });
    it("never says all beside anything that limits it, and puts the most limiting first", () => {
        expect(rowsCases({ ...whole, complete: false }, state)).toEqual(["partial"]);
        expect(rowsCases({ grain: "group", complete: false, filteredOut: 3, columnsWithheld: true }, { rows: 90, drawn: 50, changed: true }))
            .toEqual(["changed", "partial", "grouped", "filtered", "columns", "window"]);
        // A report says that a filter is on, never how many rows it hides.
        expect(rowsCases({ grain: "group", complete: true, filtered: true }, state)).toEqual(["grouped", "filtered"]);
        expect(rowsCases({ ...whole, filtered: true }, state)).toEqual(["filtered"]);
        expect(rowsCases({ ...whole, filtered: false }, state)).toEqual(["all"]);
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

describe("what the heading calls the mark", () => {
    const D = "2024-0";
    const table = (columns: any[], rows: any[][]) => ({ columns: [...columns, col("__rowIdx__", "Int64")], rows: rows.map((r, i) => [...r, i]) }) as any;
    const called = (p: any, idx: number[], header = "") => rowsName(p, markRows(p, idx, { cultureCode: "en-US" })!, header);
    const billing = table([col("Date", "DateTime"), col("Practice", "String"), col("Line", "String"), col("Billing", "Double", true)], [
        [D + "1-03", "Operations", "Supply", 1], [D + "3-14", "Operations", "Lean", 2], [D + "2-05", "Operations", "Supply", 3],
        [D + "1-03", "People", "HR", 4], [D + "7-01", "Operations", "Supply", 5]]);
    const users = table([col("Month", "DateTime"), col("Platform", "String"), col("Users", "Double", true)], [
        [D + "1-01", "iOS", 1], [D + "1-01", "Web", 2], [D + "2-01", "iOS", 3], [D + "2-01", "Web", 4]]);
    it("the one value that sets its rows apart, and nothing beside it", () => {
        const cities = table([col("City", "String"), col("Segment", "String"), col("Revenue", "Double", true)], [["Denver", "Central", 1], ["Miami", "East", 2], ["Miami", "East", 3]]);
        expect(called(cities, [0], "Denver")).toBe("Denver");
        expect(called(cities, [1, 2], "Miami")).toBe("Miami");
    });
    it("a point of one line by its line and its date, a whole line by its own name", () => {
        expect(called(users, [0], "Jan")).toMatch(/^iOS, .*2024/);
        expect(called(users, [0, 2])).toBe("iOS");
    });
    it("a point that sums a stretch of time by the first and last day in it", () => {
        const name = called(billing, [0, 1, 2]);
        expect(name).toMatch(/^Operations, .* – /);
        expect(name.split(" – ").map(s => /1\/3|Jan|01-03/.test(s) || /3\/14|Mar|03-14/.test(s))).toEqual([true, true]);
    });
    it("a date in a name is never broken over two lines", () => {
        const name = called(billing, [0, 1, 2]);
        expect(name.replace("Operations, ", "").split(" – ").filter(day => / /.test(day))).toEqual([]);
    });
    it("keeps the card's own name for values its rows don't share, and no name when there is none", () => {
        const cities = table([col("City", "String"), col("Revenue", "Double", true)], [["Denver", 1], ["Miami", 2], ["Boston", 3]]);
        expect(called(cities, [0, 1], "Denver, Miami")).toBe("Denver, Miami");
        expect(called(cities, [0, 1])).toBe("");
    });
});

describe("numbers as their source shows them", () => {
    const p = () => ({ columns: [col("City", "String"), col("Share", "Double", true), col("Price", "Double", true), col("__rowIdx__", "Int64")],
                       rows: [["Denver", 0.5, 1234.5, 0], ["Miami", 0.934118866313143, 5.66666666666667, 1]] }) as any;
    const read = (q: any, opts: any) => { const m = markRows(q, [0, 1], { cultureCode: "en-US", ...opts })!; return m.rows.map(r => m.columns.slice(1).map(c => m.text(r, c))); };
    it("cell by cell in a sheet, where one column can hold two formats", () => {
        const formats = [{ Share: "0.0%", Price: "$#,##0.00" }, { Share: "0%", Price: "General" }] as any[];
        expect(read(p(), { sourceFormats: { dialect: "excel", byColumn: {}, ofCell: (r: number, c: string) => formats[r][c] } })).toEqual([["50.0%", "$1,234.50"], ["93%", "5.666666667"]]);
    });
    it("by the column's own format from a report, or one the page passed", () => {
        const q = p(); q.columns[1].modelFormat = "0.00%"; q.columns[2].modelFormat = "\\$#,0.00";
        expect(read(q, {})).toEqual([["50.00%", "$1,234.50"], ["93.41%", "$5.67"]]);
        expect(read(p(), { sourceFormats: { dialect: "dotnet", byColumn: { Share: "0%" } } })[1]).toEqual(["93%", "5.67"]);
    });
    describe("and the total under them", () => {
        const total = (formats: any[], aggregation: string, q = p()) => { const m = markRows(q, [0, 1], { cultureCode: "en-US", aggregation, sourceFormats: { dialect: "excel", byColumn: {}, ofCell: (r: number, c: string) => formats[r][c] } })!; return [m.totals.get("Share")!.text, m.totals.get("Price")!.text]; };
        const same = [{ Share: "0.0%", Price: "$#,##0.00" }, { Share: "0.0%", Price: "$#,##0.00" }];
        it("is written as they are where the calculation keeps their unit", () => {
            expect(total(same, "average")).toEqual(["71.7%", "$620.08"]);
            expect(total(same, "max")).toEqual(["93.4%", "$1,234.50"]);
        });
        it("a count is a plain whole number", () => { expect(total(same, "count")).toEqual(["2", "2"]); });
        it("is plain when the listed cells differ, or have no format", () => {
            expect(total([same[0], { Share: "General", Price: "0%" }], "average")).toEqual(["0.72", "620.08"]);
            expect(total([{}, {}], "average")).toEqual(["0.72", "620.08"]);
        });
        it("an average keeps up to two decimals where the cells have none, and a zero isn't one of them", () => {
            const q = (a: number, b: number) => { const x = p(); x.rows[0][2] = a; x.rows[1][2] = b; return x; }, f = [{ Price: "$#,##0" }, { Price: "$#,##0" }];
            const price = (agg: string, a: number, b: number, w = f) => total(w, agg, q(a, b))[1];
            expect([price("average", 2, 3), price("average", 2, 4), price("average", 1000, 1000.5), price("median", 2, 3)]).toEqual(["$2.5", "$3", "$1,000.25", "$2.5"]);
            expect([price("min", 2.4, 3), price("max", 2, 3.4), price("median", 3, 3)]).toEqual(["$2", "$3", "$3"]);
            expect([price("average", 1200000, 1250000, [{ Price: '0,"K"' }, { Price: '0,"K"' }]), price("average", 2, 3, [{ Price: "0.00" }, { Price: "0.00" }])]).toEqual(["1225K", "2.50"]);
        });
        it("is never shortened", () => {
            const q = p(); q.rows[0][2] = 2345678.4;
            expect(total([{}, {}], "max", q)[1]).toBe("2,345,678.4");
            expect(total(same, "max", q)[1]).toBe("$2,345,678.40");
        });
        it("takes a report column's own format", () => {
            const q = p(); q.columns[1].modelFormat = "0.0%";
            expect(markRows(q, [0, 1], { cultureCode: "en-US", aggregation: "average" })!.totals.get("Share")!.text).toBe("71.7%");
        });
    });
    it("without one, or with one that can't be read, never the stored digits", () => {
        expect(read(p(), {})).toEqual([["0.5", "1,234.5"], ["0.93", "5.67"]]);
        expect(read(p(), { sourceFormats: { dialect: "excel", byColumn: { Share: "# ?/?" } } })[1][0]).toBe("0.93");
    });
});
