import { describe, it, expect } from "vitest";
import { IndexedText } from "../src/indexedText";
import type { LLMColumnWithValue } from "../src/models";

// TASK GRAIN OF A DATE: which column is the date's own grain?
//
// A shipping table carries one row per container, and every voyage has one sail date and one
// arrival date. Each vessel sails many voyages. Asked for an interval chart, a model drew one bar
// per vessel, from its first sailing to its last arrival, which hides every voyage. The fact
// the server needs is measured here: for each date column, the COARSEST non-measure column
// whose every value carries exactly one value of that date (fixedBy). A row-identity column
// fixes every date trivially, so it is never the answer.

function col(name: string, dataType: string, isMeasure = false): LLMColumnWithValue {
    return { name, dataType, isMeasure };
}

function build(cols: LLMColumnWithValue[], rows: any[][]): LLMColumnWithValue[] {
    const t = new IndexedText();
    t.setColumns(cols);
    for (const r of rows) t.addRow(r);
    return t.getColumnsWithStats("10");
}

const day = (n: number) => new Date(Date.UTC(2025, 0, 1 + n)).toISOString().slice(0, 10);

/** 20 voyages over 4 vessels, 6 containers a voyage; each voyage has its own sail and arrival date. */
function voyages(opts: { sameDayWithinVoyage?: boolean } = {}) {
    const rows: any[][] = [];
    let container = 0;
    for (let v = 0; v < 20; v++) {
        const vessel = "Vessel " + (v % 4);
        const sail = v * 9;
        for (let r = 0; r < 6; r++) {
            const s = opts.sameDayWithinVoyage === false ? sail + r : sail;
            rows.push(["C" + (container++), "V" + (100 + v), vessel, day(s), day(s + 14), (v * 7 + r) % 50]);
        }
    }
    return build([col("ContainerNumber", "String"), col("VoyageNumber", "String"), col("VesselName", "String"),
        col("SailDate", "DateTime"), col("ArrivalDate", "DateTime"), col("WeightKG", "Integer", true)], rows);
}

const find = (cols: LLMColumnWithValue[], name: string) => cols.find(c => c.name === name)!;

describe("date task grain (fixedBy)", () => {
    it("names the voyage as the grain of both dates, not the vessel or the container", () => {
        const cols = voyages();
        expect(find(cols, "SailDate").fixedBy).toEqual({ column: "VoyageNumber", distinctCount: 20 });
        expect(find(cols, "ArrivalDate").fixedBy).toEqual({ column: "VoyageNumber", distinctCount: 20 });
    });

    it("claims nothing when no repeating column carries one value of the date", () => {
        // Dates move within each voyage: only the per-row container fixes them, and that is row identity.
        const cols = voyages({ sameDayWithinVoyage: false });
        expect(find(cols, "SailDate").fixedBy).toBeUndefined();
    });

    it("never puts the stat on a non-date column, and never names a measure or another date", () => {
        const cols = voyages();
        expect(find(cols, "VoyageNumber").fixedBy).toBeUndefined();
        expect(find(cols, "WeightKG").fixedBy).toBeUndefined();
        for (const c of cols) if (c.fixedBy) expect(["WeightKG", "SailDate", "ArrivalDate", "ContainerNumber"]).not.toContain(c.fixedBy.column);
    });

    it("chooses the coarsest column that fixes the date", () => {
        // A route that sails on one schedule: every route value carries one sail date, so the route
        // (5 values) is coarser than the voyage (20) and is the grain of the sail date.
        const rows: any[][] = [];
        for (let v = 0; v < 20; v++)
            for (let r = 0; r < 4; r++)
                rows.push(["V" + v, "Route " + (v % 5), day((v % 5) * 3), (v + r) % 9]);
        const cols = build([col("VoyageNumber", "String"), col("Route", "String"), col("SailDate", "DateTime"),
            col("Teu", "Integer", true)], rows);
        expect(find(cols, "SailDate").fixedBy).toEqual({ column: "Route", distinctCount: 5 });
    });
});

// NEAR GRAIN: a voyage loads at several ports on different days, so its sail date is not one value, but every sail
// date of a voyage falls within a few days, against a table that spans more than a year. The voyage is still the task.
// nearFixedBy names the coarsest column whose every value keeps the date within a small spread (5% of the date's own
// range), and that spread in whole days, rounded up.
describe("date task grain, near (nearFixedBy)", () => {
    /** 30 voyages over 5 vessels; each loads at 3 ports on 3 days (0, 2, 5) and arrives on one day, 4 rows a port. */
    function multiPort() {
        const rows: any[][] = [];
        let container = 0;
        for (let v = 0; v < 30; v++) {
            const sail = v * 12;
            for (const [p, off] of [[0, 0], [1, 2], [2, 5]] as const)
                for (let r = 0; r < 4; r++)
                    rows.push(["C" + (container++), "V" + (100 + v), "Vessel " + (v % 5), "Port " + p, day(sail + off), day(sail + 25), r]);
        }
        return build([col("ContainerNumber", "String"), col("VoyageNumber", "String"), col("VesselName", "String"), col("PortOfLoad", "String"),
            col("SailDate", "DateTime"), col("ArrivalDate", "DateTime"), col("Teu", "Integer", true)], rows);
    }

    it("names the voyage with the spread of each date when the dates move a little within a voyage", () => {
        const cols = multiPort();
        expect(find(cols, "SailDate").fixedBy).toBeUndefined();          // not exact: three sail days a voyage
        expect(find(cols, "SailDate").nearFixedBy).toEqual({ column: "VoyageNumber", distinctCount: 30, maxSpreadDays: 5 });
        expect(find(cols, "ArrivalDate").nearFixedBy).toEqual({ column: "VoyageNumber", distinctCount: 30, maxSpreadDays: 0 });
    });

    it("never names a column whose values spread a date across much of its range", () => {
        const cols = multiPort();
        for (const c of cols) if (c.nearFixedBy) expect(["VesselName", "PortOfLoad", "ContainerNumber"]).not.toContain(c.nearFixedBy.column);
    });

    it("agrees with the exact grain when the dates are exact", () => {
        const cols = voyages();
        expect(find(cols, "SailDate").nearFixedBy).toEqual({ column: "VoyageNumber", distinctCount: 20, maxSpreadDays: 0 });
    });
});
