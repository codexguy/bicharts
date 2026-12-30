import * as fs from "node:fs";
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

    it("adds up a variance whose format says amount, and no other", () => {
        const first = (name: string, more: any, opts: any = {}) => lines(payload([col(name, more)], [["East", 12000], ["East", -3000], ["West", 500]]), [0, 1], opts)[0];
        const { varianceCases } = JSON.parse(fs.readFileSync(new URL("../../shape-core/tests/fixtures/rates-not-summed.json", import.meta.url), "utf8"));
        for (const c of varianceCases) {
            const line = lines(payload([col(c.name, { modelFormat: c.format, additivity: c.additivity })], c.numbers.map((n: number, i: number) => ["R" + i, n])), [0])[0];
            expect(line, `${c.name} ${c.format}`).toMatch(c.expect === "sum" ? /^Sum of/ : /^(Average|Variance) /);
        }
        const excel = (f: string) => ({ sourceFormats: { dialect: "excel", byColumn: { "Budget Variance": f } } });
        expect(first("Budget Variance", { modelFormat: "$#,##0;($#,##0)" })).toMatch(/^Sum of Budget Variance: \$9,000 .*of total/);
        for (const f of ["#,0", "#,##0;(#,##0)", "0", "N0", "C2"]) expect(first("Budget Variance", { modelFormat: f })).toMatch(/^Sum of/);
        for (const f of ["$#,##0.00", "#,##0", "_(* #,##0_);_(* (#,##0);_(* \"-\"??_);_(@_)", "#,##0;[Red]-#,##0", "[$-409]#,##0"]) expect(first("Budget Variance", {}, excel(f))).toMatch(/^Sum of/);
        for (const f of ["0.00", "#,##0.00", "General", "0%", '0.0"%"', "[$-409]0.00", "d/m/yyyy", "0E+0"]) expect(first("Budget Variance", {}, excel(f))).toMatch(/^Average of/);
        expect(first("Budget Variance", {})).toMatch(/^Average of/);
        expect(first("Variance of Sales", { modelFormat: "$#,##0" })).toMatch(/^Average of/);
        const mixed = { sourceFormats: { dialect: "excel", byColumn: {}, ofCell: (r: number) => (r === 2 ? "0.0" : "#,##0") } };
        expect(first("Budget Variance", {}, mixed)).toMatch(/^Average of/);
    });

    it("the total under the rows says the same", () => {
        const totals = markRows(DATA, [0, 1], { cultureCode: "en-US" } as any)!.totals;
        expect([totals.get("RevenueYoY")!.label, totals.get("Revenue")!.label]).toEqual(["Average of RevenueYoY", "Sum of Revenue"]);
    });
});
