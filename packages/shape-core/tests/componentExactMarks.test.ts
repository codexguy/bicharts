import { describe, expect, it } from "vitest";
import { MARKS_THAT_GO_WITH_IT } from "../src/componentExact";
import { ingest } from "../src/ingest";

// Saved code that reads one of a column's descriptions draws other figures when that description changes. Which ones change
// with the measure mark is measured here, on one table profiled with each number marked and not marked, so a description added
// later can't go unnoticed. isMeasure itself is found by the reader of roles and positions (codeColumnReads.ts).

const rows: Record<string, unknown>[] = [];
["North", "South", "East"].forEach((region, r) => ["Q1", "Q2", "Q3", "Q4"].forEach((quarter, q) => {
    for (let k = 0; k < 3; k++) {
        rows.push({
            Region: region, Quarter: quarter, Revenue: 100 + r * 37 + q * 11 + k * 5.5, "Revenue Share": (r + 1) / 72,
            Grade: 0.4 + r * 0.1 + k * 0.01, Year: 2020 + k, Latitude: 40 + r + 0.25 * k, Flag: k % 2,
            "Zip Code": [10001, 60614, 94105, 77002][q], "County FIPS": [6037, 17031, 48201][r], "Event Time": 1700000000 + r * 86400 + q * 3600 + k * 60,
        });
    }
}));
// A chart calls d3.sum everywhere, so the word says nothing about the column's own total.
const TOO_COMMON = ["sum"];
const numbers = ["Revenue", "Revenue Share", "Grade", "Year", "Latitude", "Flag", "Zip Code", "County FIPS", "Event Time"];

function profile(name: string, measure: boolean): Record<string, unknown> {
    const measures = numbers.filter(n => measure || n !== name);
    const r = ingest({ kind: "objects", rows }, { measures, dimensions: measure ? [] : [name], groupBy: ["Region", "Quarter"], nonAdditive: ["Grade"], dedup: false });
    return r.columns.find(c => c.name === name) as unknown as Record<string, unknown>;
}

describe("what goes with the measure mark", () => {
    it("is on the list the exact check reads", () => {
        const found = new Set<string>();
        for (const n of numbers) {
            const as = profile(n, true), not = profile(n, false);
            for (const k of new Set([...Object.keys(as), ...Object.keys(not)])) {
                if (JSON.stringify(as[k]) !== JSON.stringify(not[k])) found.add(k);
            }
        }
        expect(found.has("additivity") && found.has("isMeasure")).toBe(true);
        expect([...found].filter(k => k !== "isMeasure" && !TOO_COMMON.includes(k) && !MARKS_THAT_GO_WITH_IT.includes(k))).toEqual([]);
    });
});
