import { describe, it, expect } from "vitest";
import { computeSelectionCard } from "../src/selectionCard";
import { markRows } from "../src/markRows";

// THE CARD AND THE TOTAL UNDER THE ROWS DON'T ADD UP RATES: "Sum of RevenueYoY: 0.22 (16.7% of total)" said nothing true.

const col = (name: string, more = {}) => ({ name, dataType: "Double", isMeasure: true, ...more });
const payload = (columns: any[], rows: any[][]): any => ({ columns: [{ name: "Region", dataType: "String", isMeasure: false }, ...columns], rows });
const lines = (p: any, picked: number[], opts: any = {}) => computeSelectionCard(p, picked, { cultureCode: "en-US", ...opts })!.lines.map(l => `${l.label}: ${l.valueText}${l.sharePct == null ? "" : " " + l.shareText}`);
const DATA = payload([col("RevenueYoY"), col("TargetAttainment"), col("Revenue")], [["East", 0.2, 0.9, 100], ["East", 0.1, 1.1, 200], ["West", 0.3, 0.8, 700]]);

describe("the selection card on rates", () => {
    it("averages them without a share of a total, and still sums the revenue", () => {
        expect(lines(DATA, [0, 1])).toEqual(["Average of RevenueYoY: 0.15", "Average of TargetAttainment: 1", expect.stringMatching(/^Sum of Revenue: 300 .*30\.0% of total/)]);
    });

    it("does so for a reader who chose Sum", () => {
        expect(lines(DATA, [0, 1], { aggregation: "sum" })[0]).toBe("Average of RevenueYoY: 0.15");
    });

    it("reads the percent format of a sheet, of single cells and of a report's model", () => {
        const growth = (more: any, opts: any) => lines(payload([col("Growth", more)], [["East", 0.2], ["East", 0.1], ["West", 0.3]]), [0, 1], opts)[0];
        const percent = "Average of Growth: 15%", plain = /^Sum of Growth/;
        expect(growth({}, { sourceFormats: { dialect: "excel", byColumn: { Growth: "0%" } } })).toBe(percent);
        expect(growth({}, { sourceFormats: { dialect: "excel", byColumn: {}, ofCell: () => "0%" } })).toBe(percent);
        expect(growth({ modelFormat: "0%;-0%;0%" }, {})).toBe(percent);
        expect(growth({}, { sourceFormats: { dialect: "excel", byColumn: {}, ofCell: (r: number) => (r === 2 ? "0.0" : "0%") } })).toMatch(plain);
        expect(growth({}, { sourceFormats: { dialect: "excel", byColumn: { Growth: '0.0"%"' } } })).toMatch(plain);
        expect(growth({}, {})).toMatch(plain);
    });

    it("leaves a change in money a sum", () => {
        const yoy = (f: string) => lines(payload([col("Revenue YoY")], [["East", 1.5], ["West", 2.25]]), [0], { sourceFormats: { dialect: "excel", byColumn: { "Revenue YoY": f } } })[0];
        for (const f of ["$#,##0.00", '"$"0.0', "#,##0.00 [$€-407]", "[$USD] 0.0"]) expect(yoy(f)).toMatch(/^Sum of/);
        expect(yoy("[$-409]0.00")).toMatch(/^Average of/);
    });

    it("decides on all the rows of the chart, so the words stay the same from click to click", () => {
        const split = payload([col("Allocation", { modelFormat: "0%" })], [["A", 0.4], ["B", 0.35], ["C", 0.25]]);
        for (const picked of [[0], [1], [0, 1], [0, 1, 2]]) expect(lines(split, picked)[0]).toMatch(/^Sum of Allocation: \d+% .*of total/);
        for (const picked of [[0], [1], [0, 1], [2]]) expect(lines(DATA, picked)[0]).toMatch(/^Average of RevenueYoY/);
    });

    it("the total under the rows says the same", () => {
        const totals = markRows(DATA, [0, 1], { cultureCode: "en-US" } as any)!.totals;
        expect([totals.get("RevenueYoY")!.label, totals.get("Revenue")!.label]).toEqual(["Average of RevenueYoY", "Sum of Revenue"]);
    });
});
