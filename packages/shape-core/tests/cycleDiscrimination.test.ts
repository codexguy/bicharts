import { describe, it, expect } from "vitest";
import { IndexedText } from "../src/indexedText";
import type { LLMColumnWithValue } from "../src/models";

// Does a measure move with the day of the week or the month of the year? The weekday is not a column, so nothing else on the
// wire answers it, and a chart that lines the weekdays up needs to know.

const DAY = 86400000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Deterministic noise, -1..1. */
function noise(seed: number) {
    let s = seed;
    return () => { s = (s * 1664525 + 1013904223) % 4294967296; return (s / 4294967296) * 2 - 1; };
}

function profile(rows: (string | number)[][], pl = "10"): LLMColumnWithValue {
    const t = new IndexedText();
    t.setColumns([{ name: "Date", dataType: "DateTime", isMeasure: false }, { name: "Store", dataType: "String", isMeasure: false },
        { name: "Amount", dataType: "Decimal", isMeasure: true }] as LLMColumnWithValue[]);
    for (const r of rows) t.addRow(r as any);
    return t.getColumnsWithStats(pl).find(c => c.name === "Amount")!;
}

const start = Date.UTC(2024, 0, 1);   // a Monday
const daily = (days: number, value: (weekday: number, i: number) => number, stores = ["A", "B"]) =>
    Array.from({ length: days }, (_, i) => i).flatMap(i => stores.map(s => [iso(start + i * DAY), s, value(new Date(start + i * DAY).getUTCDay(), i)]));

describe("cycleDiscrimination", () => {
    it("sees a weekend peak through a trend that is far larger", () => {
        const r = noise(1);
        const e = profile(daily(365, (d, i) => 100 + i * 5 + (d === 6 ? 120 : 0) + r() * 10)).cycleDiscrimination!.find(x => x.cycle === "weekday")!;
        expect(e.otherColumn).toBe("Date");
        expect(e.totalEta2).toBeGreaterThan(0.9);
        expect(e.averageGapPct).toBeGreaterThan(8);
        expect(e.periods).toBe(359);
    });

    it("reads next to nothing when the weekdays are alike", () => {
        const r = noise(2);
        const e = profile(daily(365, () => 1000 + r() * 100)).cycleDiscrimination!.find(x => x.cycle === "weekday")!;
        expect(e.totalEta2).toBeLessThan(12.59 / e.periods);
        expect(e.totalGapPct).toBeLessThan(3);
    });

    it("tells more rows on a day from larger values on a day", () => {
        const r = noise(3);
        const rows = Array.from({ length: 120 }, (_, i) => i).flatMap(i => {
            const at = start + i * DAY, bills = new Date(at).getUTCDay() === 6 ? 40 : 20;
            return Array.from({ length: bills }, () => [iso(at), "A", 30 + r() * 2]);
        });
        const e = profile(rows).cycleDiscrimination!.find(x => x.cycle === "weekday")!;
        expect(e.totalEta2).toBeGreaterThan(0.9);
        expect(e.averageGapPct).toBeLessThan(2);
    });

    it("measures the months of monthly data, and leaves out the end months of daily data", () => {
        const months = Array.from({ length: 60 }, (_, i) => [iso(Date.UTC(2020, i, 1)), "A", 100 + i + (i % 12 === 11 ? 50 : 0)]);
        const m = profile(months).cycleDiscrimination!;
        expect(m.map(x => x.cycle)).toEqual(["month"]);
        expect(m[0].totalEta2).toBeGreaterThan(0.95);
        expect(m[0].periods).toBe(48);
        // Four years less ten days: the short last month is no quiet December.
        const r = noise(4);
        const d = profile(daily(1451, () => 100 + r())).cycleDiscrimination!.find(x => x.cycle === "month")!;
        expect(d.averageGapPct).toBeLessThan(2);
        expect(d.periods).toBe(34);
    });

    it("reads a five-day week as five days", () => {
        const r = noise(5);
        const e = profile(daily(364, d => 100 + (d === 1 ? 30 : 0) + r()).filter(x => ![0, 6].includes(new Date(x[0] as string).getUTCDay()))).cycleDiscrimination!;
        expect(e[0].cycle).toBe("weekday");
        expect(e[0].totalEta2).toBeGreaterThan(0.9);
    });

    it("reads a six-day week as six days", () => {
        const r = noise(6), openDays = (x: (string | number)[]) => new Date(x[0] as string).getUTCDay() !== 0;
        const e = profile(daily(364, d => 100 + (d === 6 ? 30 : 0) + r()).filter(openDays)).cycleDiscrimination!;
        expect(e[0].cycle).toBe("weekday");
        expect(e[0].periods).toBe(306);
        expect(e[0].totalEta2).toBeGreaterThan(0.9);
        const flat = profile(daily(364, () => 100 + r()).filter(openDays)).cycleDiscrimination!;
        expect(flat[0].averageGapPct).toBeLessThan(2);
    });

    it("says nothing when the dates can't tell, and forgets what an earlier read said", () => {
        expect(profile(daily(12, d => d)).cycleDiscrimination).toBeUndefined();
        const weekly = Array.from({ length: 40 }, (_, i) => [iso(start + i * 7 * DAY), "A", i]);
        expect(profile(weekly).cycleDiscrimination).toBeUndefined();
        const t = new IndexedText();
        t.setColumns([{ name: "Date", dataType: "DateTime", isMeasure: false }, { name: "Amount", dataType: "Decimal", isMeasure: true }] as LLMColumnWithValue[]);
        for (const x of daily(60, d => d, ["A"])) t.addRow([x[0], x[2]] as any);
        expect(t.getColumnsWithStats("10")[1].cycleDiscrimination?.length).toBe(1);
        expect(t.getColumnsWithStats("0")[1].cycleDiscrimination?.length).toBe(1);
    });

    it("holds no value from the data", () => {
        const e = profile(daily(365, d => 1000 + d)).cycleDiscrimination![0];
        expect(Object.keys(e).sort()).toEqual(["averageEta2", "averageGapPct", "cycle", "otherColumn", "periods", "totalEta2", "totalGapPct"]);
    });
});
