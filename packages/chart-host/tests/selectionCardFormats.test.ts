import { describe, it, expect } from "vitest";
import { computeSelectionCard } from "../src/selectionCard";

const col = (name: string, more = {}) => ({ name, dataType: "Double", isMeasure: true, ...more });
const payload = (columns: any[], rows: any[][]): any => ({ columns: [{ name: "Region", dataType: "String" }, ...columns], rows });
const texts = (p: any, opts: any = {}, rows = [0, 1]) => computeSelectionCard(p, rows, { aggregation: "average", ...opts })!.lines.map(l => l.valueText);
const DATA = payload([col("Margin"), col("Revenue"), col("Units")], [["East", 0.125, 1200.5, 3.25], ["East", 0.375, 800, 4.75], ["West", 0.5, 10, 1]]);
const EXCEL = { dialect: "excel", byColumn: { Margin: "0.0%", Revenue: "$#,##0.00" } };

describe("the card writes a figure as its column's cells are written", () => {
    it("a percent and an amount of money, in the reader's separators; a column without a format as before", () => {
        expect(texts(DATA, { sourceFormats: EXCEL, cultureCode: "en-US" })).toEqual(["25.0%", "$1,000", "4"]);
        expect(texts(DATA, { sourceFormats: EXCEL, cultureCode: "de-DE" })).toEqual(["25,0%", "$1.000", "4"]);
        expect(texts(DATA, { cultureCode: "en-US" })).toEqual(["0.25", "1,000", "4"]);
    });
    it("shortens the number as it always did, with the column's own currency where the column has it", () => {
        const money = (f: string, v: number, cultureCode = "en-US") => texts(payload([col("Revenue")], [["East", v], ["East", null]]), { aggregation: "sum", cultureCode, sourceFormats: { dialect: "excel", byColumn: { Revenue: f } } })[0];
        expect([money("$#,##0.00", 2184388.7), money("$#,##0.00", -2184388.7), money("$#,##0;($#,##0)", -2184388.7), money("#,##0", 2184388.7), money("$#,##0", 560000), money("$#,##0", 2.5)])
            .toEqual(["$2.2M", "-$2.2M", "($2.2M)", "2.2M", "$560,000", "$2.5"]);
        expect(money("#,##0.00 [$€-407]", 2184388.7, "de-DE")).toBe("2,2 Mio. €");
        // A format that says more than a unit writes the number itself.
        expect([money('0.0,,"M"', 2184388.7), money("0%", 12000), money("0.00E+00", 2184388.7), money("(000) 000-0000", 5551234567)]).toEqual(["2.2M", "1200000%", "2.18E+06", "(555) 123-4567"]);
    });
    it("a report's column brings its own format", () => {
        const p = payload([col("Margin", { modelFormat: "0.0%;-0.0%;0.0%" }), col("Revenue", { modelFormat: "\\$#,0.00;(\\$#,0.00);\\$#,0.00" })], [["East", 0.125, -1200.5], ["East", 0.375, 800]]);
        expect(texts(p, { cultureCode: "en-US" })).toEqual(["25.0%", "($200)"]);
    });
    it("cells of different kinds have no common one, a count has none at all, and General is no format", () => {
        const cells = { dialect: "excel", byColumn: {}, ofCell: (r: number, c: string) => (c === "Revenue" ? (r ? "0%" : "$0") : c === "Margin" ? "0.0%" : "General") };
        expect(texts(DATA, { sourceFormats: cells, cultureCode: "en-US" })).toEqual(["25.0%", "1,000", "4"]);
        expect(texts(DATA, { sourceFormats: EXCEL, aggregation: "count", cultureCode: "en-US" })).toEqual(["2", "2", "2"]);
    });
    it("dates are not added up into another date", () => {
        const p = payload([col("Start")], [["East", 46082], ["East", 46083]]), f = { dialect: "excel", byColumn: { Start: "yyyy-mm-dd" } };
        expect(texts(p, { sourceFormats: f, aggregation: "max", cultureCode: "en-US" })).toEqual(["2026-03-02"]);
        expect(texts(p, { sourceFormats: f, aggregation: "sum", cultureCode: "en-US" })).toEqual(["92,165"]);
    });
});
