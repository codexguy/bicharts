import { describe, it, expect } from "vitest";
import { IndexedText } from "../src/indexedText";
import { readNumericText } from "../src/numberText";
import type { LLMColumnWithValue } from "../src/models";

// NUMBERS STORED AS TEXT. A report can hand over a KPI column as text ("12.5%", "₹4,20,000") - a FORMAT() measure, a text
// column, a calculated column - and the host types it String. The profile then calls it a category, and a server that reads
// only DataType and ValueNature offers diagrams whose nodes are those numbers. The column keeps its type (the host cannot rebind
// it); the shape gains three facts: numericText, its unit, and the parsed range.

describe("readNumericText reads one unit token and the culture's separators", () => {
    it("a trailing percent", () => {
        expect(readNumericText(["12.5%", "3%", "-1.25%"], "en-US")).toEqual({ unit: "percent", min: -1.25, max: 12.5 });
    });
    it("dot decimal with comma thousands, no unit", () => {
        expect(readNumericText(["1,234.50", "980.25", "12"], "en-US")).toEqual({ unit: "plain", min: 12, max: 1234.5 });
    });
    it("parentheses are a negative", () => {
        expect(readNumericText(["(300)", "450", "1,200"], "en-US")).toEqual({ unit: "plain", min: -300, max: 1200 });
    });
    it("R$ under pt-BR: comma decimal, dot thousands", () => {
        expect(readNumericText(["R$ 1.234,56", "R$ 99,90", "R$ -12,00"], "pt-BR")).toEqual({ unit: "currency:BRL", min: -12, max: 1234.56 });
    });
    it("₹ under en-IN: lakh grouping", () => {
        expect(readNumericText(["₹1,00,000", "₹4,20,000", "₹950"], "en-IN")).toEqual({ unit: "currency:INR", min: 950, max: 420000 });
    });
    it("a trailing ISO code and a leading one", () => {
        expect(readNumericText(["1,500 USD", "200 USD"], "en-US")).toEqual({ unit: "currency:USD", min: 200, max: 1500 });
        expect(readNumericText(["EUR 1.500,00", "EUR 20,50"], "de-DE")).toEqual({ unit: "currency:EUR", min: 20.5, max: 1500 });
    });
    it("a trailing euro sign, and a minus before the symbol", () => {
        expect(readNumericText(["1.234,5 €", "-3 €"], "fr-FR")).toEqual({ unit: "currency:EUR", min: -3, max: 1234.5 });
        expect(readNumericText(["-$40", "$1,000"], "en-US")).toEqual({ unit: "currency:USD", min: -40, max: 1000 });
    });

    it("stays text: N/A, quarter codes, years alone, one non-number, all blank, mixed units", () => {
        expect(readNumericText(["N/A", "N/A"], "en-US")).toBeNull();
        expect(readNumericText(["Q1", "Q2", "Q3"], "en-US")).toBeNull();
        expect(readNumericText(["2024", "2025", "2023"], "en-US")).toBeNull();
        expect(readNumericText(["12.5%", "13%", "N/A"], "en-US")).toBeNull();
        expect(readNumericText(["", "  "], "en-US")).toBeNull();
        expect(readNumericText([], "en-US")).toBeNull();
        expect(readNumericText(["12.5%", "$300"], "en-US")).toBeNull();
        expect(readNumericText(["12.5%", "300"], "en-US")).toBeNull();
    });
    it("stays text: zero-padded codes", () => {
        expect(readNumericText(["02134", "10001", "00501"], "en-US")).toBeNull();
    });
});

const col = (name: string, dataType: string, isMeasure = false): LLMColumnWithValue => ({ name, dataType, isMeasure });

function profile(cols: LLMColumnWithValue[], rows: any[][], pl = "20", locale = "en-US") {
    const t = new IndexedText();
    t.setColumns(cols);
    for (const r of rows) t.addRow(r);
    const out = t.getColumnsWithStats(pl, locale);
    return (name: string) => out.find(c => c.name === name)!;
}

describe("the profile stamps numeric text on the column and leaves its type alone", () => {
    it("a 3887-shaped table: six unit-named text KPI columns, three rows, en-IN: all six stamp", () => {
        const names = ["GM NEW VEHICLES (%)", "CO EBIT (INR)", "GM SERVICES (%)", "NWC OVER SALES (%)", "OPEX", "RPC PRODUCTION"];
        const p = profile(names.map(n => col(n, "String")), [
            ["12.5%", "₹4,20,000", "45.2%", "-3.4%", "1,20,500", "8,450"],
            ["11.8%", "₹3,95,500", "44.9%", "(2.1%)", "1,18,250", "9,120"],
            ["13.1%", "₹5,10,250", "46.0%", "1.5%", "1,25,000", "7,980"],
        ], "20", "en-IN");
        const expected: Record<string, [string, number, number]> = {
            "GM NEW VEHICLES (%)": ["percent", 11.8, 13.1],
            "CO EBIT (INR)": ["currency:INR", 395500, 510250],
            "GM SERVICES (%)": ["percent", 44.9, 46],
            "NWC OVER SALES (%)": ["percent", -3.4, 1.5],
            "OPEX": ["plain", 118250, 125000],
            "RPC PRODUCTION": ["plain", 7980, 9120],
        };
        for (const n of names) {
            const c = p(n);
            expect(c.numericText, n).toBe(true);
            expect(c.numericTextUnit, n).toBe(expected[n][0]);
            expect(c.numericTextMin, n).toBe(expected[n][1]);
            expect(c.numericTextMax, n).toBe(expected[n][2]);
            expect(c.dataType, n).toBe("String");
            expect(c.valueNature, n).toBe("Categorical");
        }
    });

    it("a String measure (a FORMAT() measure) stamps too", () => {
        const p = profile([col("Region", "String"), col("Margin", "String", true)],
            [["North", "12.5%"], ["South", "8%"], ["East", "10.25%"]]);
        expect(p("Margin").numericText).toBe(true);
        expect(p("Margin").numericTextUnit).toBe("percent");
        expect(p("Margin").dataType).toBe("String");
    });

    it("absent, not false, on every other column: the keys are not on the object at all", () => {
        const p = profile([col("Region", "String"), col("Year", "String"), col("Code", "String"), col("Sales", "Decimal", true)],
            [["North", "2024", "Q1", 10.5], ["South", "2025", "N/A", 20], ["East", "2023", "Q3", 7]]);
        for (const n of ["Region", "Year", "Code", "Sales"]) {
            for (const k of ["numericText", "numericTextUnit", "numericTextMin", "numericTextMax"]) {
                expect(Object.prototype.hasOwnProperty.call(p(n), k), `${n}.${k}`).toBe(false);
            }
        }
    });

    it("the flag and unit ship at every tier (opaque); the range rides the pl >= 20 gate lowValue rides", () => {
        for (const pl of ["0", "10"]) {
            const c = profile([col("Share", "String")], [["12.5%"], ["8%"]], pl)("Share");
            expect(c.numericText).toBe(true);
            expect(c.numericTextUnit).toBe("percent");
            expect("numericTextMin" in c).toBe(false);
            expect("numericTextMax" in c).toBe(false);
        }
    });

    it("a re-measure at another tier drops what the earlier pass stamped", () => {
        const t = new IndexedText();
        t.setColumns([col("Share", "String")]);
        t.addRow(["12.5%"]); t.addRow(["8%"]);
        expect(t.getColumnsWithStats("20", "en-US")[0].numericTextMin).toBe(8);
        expect("numericTextMin" in t.getColumnsWithStats("0", "en-US")[0]).toBe(false);
    });
});
