import { describe, it, expect } from "vitest";
import { computeSelectionCard } from "../src/selectionCard";

const col = (name: string, more = {}) => ({ name, dataType: "Double", isMeasure: true, ...more });
const payload = (columns: any[], rows: any[][]): any => ({ columns: [{ name: "Region", dataType: "String" }, ...columns], rows });
const texts = (p: any, opts: any = {}, rows = [0, 1]) => computeSelectionCard(p, rows, { aggregation: "average", ...opts })!.lines.map(l => l.valueText);
const DATA = payload([col("Margin"), col("Revenue"), col("Units")], [["East", 0.125, 1200.5, 3.25], ["East", 0.375, 800, 4.75], ["West", 0.5, 10, 1]]);
const EXCEL = { dialect: "excel", byColumn: { Margin: "0.0%", Revenue: "$#,##0.00" } };

describe("the card writes a figure as its column's cells are written", () => {
    it("a percent and an amount of money, in the reader's separators; a column without a format as before", () => {
        expect(texts(DATA, { sourceFormats: EXCEL, cultureCode: "en-US" })).toEqual(["25.0%", "$1,000.25", "4"]);
        expect(texts(DATA, { sourceFormats: EXCEL, cultureCode: "de-DE" })).toEqual(["25,0%", "$1.000,25", "4"]);
        expect(texts(DATA, { cultureCode: "en-US" })).toEqual(["0.25", "1,000", "4"]);
    });
    it("a report's column brings its own format", () => {
        const p = payload([col("Margin", { modelFormat: "0.0%;-0.0%;0.0%" }), col("Revenue", { modelFormat: "\\$#,0.00;(\\$#,0.00);\\$#,0.00" })], [["East", 0.125, -1200.5], ["East", 0.375, 800]]);
        expect(texts(p, { cultureCode: "en-US" })).toEqual(["25.0%", "($200.25)"]);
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
