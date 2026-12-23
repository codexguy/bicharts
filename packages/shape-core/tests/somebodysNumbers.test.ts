import { describe, it, expect } from "vitest";
import { IndexedText } from "../src/indexedText";
import { boundsToOneDigit, isASpacedLongNumber, namesAPerson } from "../src/recordNumbers";

// A CUSTOMER NUMBER IS SOMEBODY'S IN EVERY STATISTIC, NOT ONLY IN THE LIST OF VALUES. The lowest and highest of the column are
// two people's numbers, the median is a third's, and over one row the average and the sum are that row's. Every value here is
// made up.
type Col = { name: string; dataType?: string; measure?: boolean; hostAggregation?: string };
const profile = (col: Col, values: (string | number)[], level = "30", locale = "en-US") => {
    const t = new IndexedText();
    t.dedupRows = false;
    t.setColumns([
        { name: "Region", dataType: "String", isMeasure: false, isGrouping: true } as any,
        { name: col.name, dataType: col.dataType ?? "Integer", isMeasure: !!col.measure, isGrouping: !col.measure,
          ...(col.hostAggregation ? { hostAggregation: col.hostAggregation } : {}) } as any,
        { name: "Amount", dataType: "Decimal", isMeasure: true, isGrouping: false } as any,
    ]);
    values.forEach((v, i) => t.addRow([`R${i % 3}`, v, i * 1.5 + 0.25]));
    return t.getColumnsWithStats(level, locale)[1];
};
/** Every number and every run of digits the profile carries, however deep. */
const said = (c: unknown): Set<string> => new Set(JSON.stringify(c).match(/\d+(?:\.\d+)?/g) ?? []);
const NUMBERS = [30147, 31882, 33019, 34756, 36221, 38940, 41573, 42108, 45519, 48211];

describe("no value of a column of somebody's numbers is in its profile", () => {
    it.each<[string, Col]>([
        ["a customer number", { name: "Customer Number" }],
        ["one bound as a measure", { name: "Customer Number", measure: true }],
        ["one summed over a row each", { name: "Sum of Customer Number", measure: true, hostAggregation: "Sum" }],
        ["one written as a decimal", { name: "Customer No", dataType: "Decimal", measure: true }],
        ["a patient ID", { name: "PatientID" }],
        ["one under another language's word", { name: "Kundennummer" }],
        ["one under the bare word for a person", { name: "Employee" }],
        ["one kept as text", { name: "Member No", dataType: "String" }],
    ])("%s", (_what, col) => {
        const text = col.dataType === "String";
        const c = profile(col, text ? NUMBERS.map(String) : NUMBERS);
        const sent = said(c);
        for (const v of NUMBERS) expect(sent.has(String(v)), String(v)).toBe(false);
        for (const k of ["avgValue", "medianValue", "sum", "quantiles", "topCategoryValues", "safeDistinctValues", "numericTextMin", "numericTextMax"])
            expect(c, k).not.toHaveProperty(k);
        expect(c.distinctCount).toBe(NUMBERS.length);
        if (!text) expect(c).toMatchObject({ lowValue: 30000, highValue: 50000, boundsRounded: true });
    });

    it("over one value, the range says nothing and goes too", () => {
        for (const col of [{ name: "Customer Number" }, { name: "Customer Number", measure: true }]) {
            const c = profile(col, [30147, 30147, 30147]);
            expect(said(c).has("30147")).toBe(false);
            expect(c).not.toHaveProperty("lowValue");
            expect(c).not.toHaveProperty("boundsRounded");
            expect(c.distinctCount).toBe(1);
        }
    });

    it("an account number that reads as a year and month names no month either", () => {
        const c = profile({ name: "Account ID" }, [201201, 201202, 201305, 201406]);
        expect(JSON.stringify(c)).not.toMatch(/2012-?0[12]|2013-?05|2014-?06/);
    });

    it("the rounded lowest keeps its count of digits, which is what tells a long key from a short code", () => {
        for (const low of [100000, 100001, 123456, 999999]) expect(boundsToOneDigit(low, 9e6)[0]).toBeGreaterThanOrEqual(100000);
        for (const low of [99999, 10000, 1]) expect(boundsToOneDigit(low, 9e6)[0]).toBeLessThan(100000);
    });
});

describe("no other column of the table names one either", () => {
    // Every pass that compares columns writes on the OTHER column: the time axis names the series that miss a month.
    const table = (col: Col, values: (string | number)[], level = "30") => {
        const t = new IndexedText();
        t.dedupRows = false;
        t.setColumns([
            { name: "Month", dataType: "DateTime", isMeasure: false, isGrouping: true } as any,
            { name: col.name, dataType: col.dataType ?? "Integer", isMeasure: !!col.measure, isGrouping: !col.measure } as any,
            { name: "Site Group", dataType: "String", isMeasure: false, isGrouping: true } as any,
            { name: "Amount", dataType: "Decimal", isMeasure: true, isGrouping: false } as any,
        ]);
        for (let m = 0; m < 14; m++) values.forEach((v, i) => {
            if (i > 1 && m % (i + 2) === 1) return;
            t.addRow([new Date(Date.UTC(2031, m, 1)), v, `G${i % 2}`, 40 + m * 3 + i * 7.25]);
        });
        return t.getColumnsWithStats(level, "en-US");
    };
    const SERIES = [30147, 31882, 33019, 34756, 36221];
    it.each<[string, Col]>([
        ["a customer number", { name: "Customer No" }],
        ["the bare word for a person", { name: "Employee" }],
        ["a text column", { name: "Member No", dataType: "String" }],
        ["bound as a measure", { name: "Customer No", measure: true }],
    ])("%s", (_what, col) => {
        const cols = table(col, col.dataType === "String" ? SERIES.map(String) : SERIES);
        const sent = said(cols);
        for (const v of SERIES) expect(sent.has(String(v)), String(v)).toBe(false);
    });
    it("and the same table over a plain number does name its series", () => {
        const cols = table({ name: "Line" }, [101, 102, 103, 104, 105]);
        expect(JSON.stringify(cols[0].seriesCompleteness)).toMatch(/10[345]/);
    });
});

describe("a column that is nobody's keeps its numbers", () => {
    it.each<[string, Col, number[]]>([
        ["revenue in the millions", { name: "Revenue", measure: true }, [5550101, 5550204, 5561234, 5570000, 5580000]],
        ["a count of customer IDs", { name: "Count of Customer ID", measure: true }, [31, 47, 52, 64, 88]],
        ["the same, named by the host", { name: "Customer ID", measure: true, hostAggregation: "CountNonNull" }, [31, 47, 52, 64, 88]],
        ["how many employees", { name: "Employees", measure: true }, [31, 47, 52, 64, 88]],
        ["a measure called Customer", { name: "Customer", measure: true }, [31, 47, 52, 64, 88]],
        ["years", { name: "Year" }, [2019, 2020, 2021, 2022, 2023]],
        ["a date key", { name: "DateKey" }, [20240115, 20240116, 20240117, 20240118, 20240119]],
    ])("%s", (_what, col, values) => {
        const c = profile(col, values);
        expect(c.lowValue).toBe(values[0]);
        expect(c.highValue).toBe(values[values.length - 1]);
        expect(c).not.toHaveProperty("boundsRounded");
    });

    it("one-character codes under an identifier's name", () => {
        expect(profile({ name: "Status Code" }, [1, 2, 3, 2, 1])).toMatchObject({ lowValue: 1, highValue: 3 });
    });

    it("a plain 1 to N keeps its range, which is the row count said twice, and not its values", () => {
        const c = profile({ name: "Customer No" }, Array.from({ length: 40 }, (_, i) => i + 1));
        expect(c).toMatchObject({ lowValue: 1, highValue: 40 });
        expect(c).not.toHaveProperty("topCategoryValues");
        expect(c).not.toHaveProperty("boundsRounded");
    });

    it("a second measure at another privacy level starts from the data again", () => {
        const t = new IndexedText();
        t.dedupRows = false;
        t.setColumns([{ name: "Customer No", dataType: "Integer", isMeasure: false, isGrouping: true } as any]);
        NUMBERS.forEach(v => t.addRow([v]));
        expect(t.getColumnsWithStats("20")[0]).toMatchObject({ lowValue: 30000, highValue: 50000 });
        expect(t.getColumnsWithStats("30")[0]).toMatchObject({ lowValue: 30000, highValue: 50000, boundsRounded: true });
        expect(t.getColumnsWithStats("10")[0]).not.toHaveProperty("lowValue");
    });
});

describe("a category under a name that says nothing", () => {
    const phones = [5550101, 5550102, 5550103, 5550104, 5550105, 5550106, 5550107, 5550108];
    it.each(["Integer", "Decimal"])("%s: one number of seven digits or more keeps the column's own numbers back", dataType => {
        for (const values of [phones, [12, 13, 14, 5550101]]) {
            const c = profile({ name: "Contact", dataType }, values);
            // Bound as a category; inferred to be a measure it could as well be an amount.
            if (c.isMeasure) continue;
            for (const v of values.filter(x => x > 1e6)) expect(said(c).has(String(v)), `${dataType} ${v}`).toBe(false);
        }
    });
    it("declared a category, always", () => {
        const t = new IndexedText();
        t.dedupRows = false;
        t.setColumns([{ name: "Contact", dataType: "Integer", isMeasure: false, isGrouping: true } as any]);
        t.declareDimensions(t.getColumns());
        phones.forEach(v => t.addRow([v]));
        const c = t.getColumnsWithStats("30")[0];
        expect(c.isMeasure).toBe(false);
        for (const v of phones) expect(said(c).has(String(v))).toBe(false);
        expect(c.topCategories).toHaveLength(8);
    });
    it("ratings, years, day keys, short numbers and amounts with cents still ship", () => {
        for (const values of [[1, 2, 3, 4, 5], [20240115, 20240116], [100100, 999999]])
            expect(profile({ name: "Label" }, values).topCategoryValues ?? profile({ name: "Label" }, values).lowValue).toBeDefined();
        expect(profile({ name: "Label", dataType: "Decimal" }, [1234567.5, 2345678.25])).not.toHaveProperty("boundsRounded");
    });
});

describe("a code under the bare word for a person", () => {
    it.each(["Employee", "Patient", "Member", "Student", "Assigned Employee"])("%s", name => {
        const c = profile({ name, dataType: "String" }, ["E1234", "E1235", "E1236"]);
        expect(c).not.toHaveProperty("safeDistinctValues");
        expect(JSON.stringify(c)).not.toMatch(/E123/);
    });
    it("a machine's code and a yes or no still ship", () => {
        expect(profile({ name: "Machine", dataType: "String" }, ["J-01", "J-02"]).safeDistinctValues).toEqual(["J-01", "J-02"]);
        expect(profile({ name: "Member", dataType: "String" }, ["Yes", "No"]).safeDistinctValues).toBeDefined();
    });
    it("one person, not how many", () => {
        expect(["Employee", "Assigned Patient", "member"].every(namesAPerson)).toBe(true);
        expect(["Employees", "Employee Count", "Patient Segment", ""].some(namesAPerson)).toBe(false);
        // As often a company, whose short code names its series in a chart.
        expect(["Customer", "Client"].some(namesAPerson)).toBe(false);
    });
});

describe("a phone number written as something else", () => {
    it.each([
        [["1 - (555) 010-1234", "2 - (555) 010-1235", "3 - (555) 010-1236"]],
        [["1 - +1 555 010 1234", "2 - +1 555 010 1235", "3 - +1 555 010 1236"]],
        [["1 - Tel 555-010-1234", "2 - Tel 555-010-1235", "3 - Front desk"]],
        [["1 - 555-010-1234", "2 - 555-010-1235", "3 - 555-010-1236"]],
    ])("after a number in a list, under any name: %j", values => {
        const c = profile({ name: "Line", dataType: "String" }, values);
        expect(c).not.toHaveProperty("orderedDomain");
        expect(JSON.stringify(c)).not.toMatch(/010.123/);
    });
    it("a numbered list of steps keeps its order, years and days in it included", () => {
        for (const v of [["1 - Draft", "2 - Review", "3 - Done"], ["1 - FY 2022/2023", "2 - FY 2023/2024", "3 - FY 2024/2025"],
            ["1 - Kickoff 2024-01-15", "2 - Review 2024-02-15", "3 - Launch 2024-03-15"]])
            expect(profile({ name: "Step", dataType: "String" }, v).orderedDomain).toEqual(v);
    });
    it.each(["fr-FR", "de-DE", "en-US"])("with spaces between its digits, in %s", locale => {
        const c = profile({ name: "Contact", dataType: "String" }, ["123 456 789", "555 010 123", "555 010 124"], "30", locale);
        expect(c).not.toHaveProperty("numericTextMin");
        expect(c).not.toHaveProperty("numericTextMax");
    });
    it("an amount with a currency keeps its range", () => {
        const c = profile({ name: "Sales", dataType: "String" }, ["1 234 567 €", "2 345 678 €"], "30", "fr-FR");
        if (c.numericText) expect(c).toHaveProperty("numericTextMin");
        expect(isASpacedLongNumber("1 234 567 €")).toBe(false);
        expect(isASpacedLongNumber("12 345")).toBe(false);
    });
});

describe("boundsToOneDigit", () => {
    it.each([
        [30147, 48211, 30000, 50000], [1, 9, 1, 9], [0, 7, 0, 7], [10, 99, 10, 100], [1000, 1000000, 1000, 1000000],
        [-48211, -30147, -50000, -30000], [-12, 34, -20, 40], [0.0123, 0.98, 0.01, 1], [5550101234, 9995550101, 5000000000, 10000000000],
        [999, 1001, 900, 2000],
    ])("%d to %d is %d to %d", (lo, hi, a, b) => {
        expect(boundsToOneDigit(lo, hi)).toEqual([a, b]);
        expect(boundsToOneDigit(lo, hi)[0]).toBeLessThanOrEqual(lo);
        expect(boundsToOneDigit(lo, hi)[1]).toBeGreaterThanOrEqual(hi);
    });
});
