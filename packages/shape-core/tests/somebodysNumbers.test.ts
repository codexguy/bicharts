import { describe, it, expect } from "vitest";
import { IndexedText } from "../src/indexedText";
import { areOfficialNumbers, boundsToOneDigit, isAWholeNumber, isASpacedLongNumber, namesAPerson, namesARate, namesARecordNumber, textHoldsADate } from "../src/recordNumbers";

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

    // `Mobile` and `Phone` are channels, `Policy` is a product, and an amount for each customer is not a customer's number.
    const small = [2150, 2340, 2875, 3120, 3610, 3985];
    it.each<[string, number[]]>([
        ["Mobile", small], ["Sessions Mobile", small], ["Revenue - Mobile", small], ["Bounce Rate Mobile", [31, 47, 52, 64, 88]],
        ["Calls by Phone", small], ["Sales Phone", small], ["Fax", small], ["Premium per Policy", small],
        ["Orders per Customer No", [11, 14, 17, 23]], ["Revenue per Account Number", [5550101, 5550204, 5561234]],
        ["Visits per Patient ID", [11, 14, 17, 23]],
    ])("the measure %s", (name, values) => {
        const c = profile({ name, measure: true }, values);
        expect(c).toMatchObject({ lowValue: values[0], highValue: values[values.length - 1] });
        expect(c).toHaveProperty("medianValue");
        expect(c).not.toHaveProperty("boundsRounded");
    });
    it.each([6, 12, 24, 60])("a table of devices nobody gave a role, over %d months", months => {
        const t = new IndexedText();
        t.dedupRows = false;
        t.setColumns([{ name: "Month", dataType: "DateTime", isMeasure: false, isGrouping: true } as any,
            ...["Desktop", "Mobile", "Tablet"].map(name => ({ name, dataType: "Integer", isMeasure: false, isGrouping: true }) as any)]);
        for (let m = 0; m < months; m++) t.addRow([new Date(Date.UTC(2031, m, 1)), 4011 + m * 53, 2017 + m * 31, 611 + m * 7]);
        const [, desktop, mobile] = t.getColumnsWithStats("30", "en-US");
        const shape = (c: any) => ({ measure: c.isMeasure, keys: Object.keys(c).sort() });
        expect(shape(mobile)).toEqual(shape(desktop));
        expect(mobile).toMatchObject({ lowValue: 2017, highValue: 2017 + (months - 1) * 31 });
    });
    it("a measure split by channel that nobody gave a role, beside another channel", () => {
        for (const [a, b] of [["Sessions Mobile", "Sessions Desktop"], ["Sales Phone", "Sales Web"], ["Phone", "Chat"], ["Sales Phone", "Sales Store"]]) {
            const t = new IndexedText();
            t.dedupRows = false;
            t.setColumns([a, b].map(name => ({ name, dataType: "Integer", isMeasure: false, isGrouping: false }) as any));
            small.forEach((v, i) => t.addRow([v, v + 1000 + i]));
            expect(t.getColumnsWithStats("30", "en-US")[0], a).toMatchObject({ lowValue: 2150, highValue: 3985 });
        }
        const alone = profile({ name: "Calls by Phone" }, small);
        expect(alone).toMatchObject({ lowValue: 2150, highValue: 3985 });
    });
    it("how many staff, with no role", () => {
        const c = profile({ name: "Staff" }, [12, 17, 22, 17, 12]);
        expect(c).toMatchObject({ lowValue: 12, highValue: 22 });
        expect(c).not.toHaveProperty("boundsRounded");
    });
    it("per is an amount for each, and by can be who did it", () => {
        expect(["Orders per Customer No", "Cost Per Patient ID"].every(namesARate)).toBe(true);
        expect(["Per Customer No", "Created by Employee No", "Calls by Phone", "Person No", "Performer ID"].some(namesARate)).toBe(false);
    });
    it("a city, a company and a month's turnover, bound as measures in the millions", () => {
        for (const name of ["Tel Aviv", "Tel Aviv Sales", "Mobil Umsatz", "Mobil 1 Sales", "Mob Revenue", "Telefon Umsatz"]) {
            const c = profile({ name, measure: true }, small.map(v => v * 1000 + 17));
            expect(c, name).toHaveProperty("avgValue");
            expect(c, name).not.toHaveProperty("boundsRounded");
        }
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

describe("a measure under a word that is a channel or a number holds long numbers", () => {
    it.each(["Phone", "Mobile", "Customer Phone", "Policy", "Passport"])("%s", name => {
        for (const extra of [[], [0], [-1], [-1, 0]]) {
            const c = profile({ name, measure: true }, [...extra, 5550101234, 5550104567, 5550109876]);
            for (const v of ["5550101234", "5550104567", "5550109876"]) expect(said(c).has(v), v).toBe(false);
            expect(c.boundsRounded).toBe(true);
        }
    });
    it("a number word beside it needs no long value", () => {
        expect(profile({ name: "Policy No", measure: true }, NUMBERS).boundsRounded).toBe(true);
        expect(profile({ name: "Created by Employee No", measure: true }, NUMBERS).boundsRounded).toBe(true);
    });
});

describe("extensions, bound as a category", () => {
    // As a host declares them: a category and a column nobody gave a role look the same.
    const declared = (names: string[], rows: (string | number)[][], level: string) => {
        const t = new IndexedText();
        t.dedupRows = false;
        t.setColumns(names.map((name, i) => ({ name, dataType: typeof rows[0][i] === "string" ? "String" : "Integer", isMeasure: false, isGrouping: false }) as any));
        rows.forEach(r => t.addRow(r));
        return t.getColumnsWithStats(level, "en-US");
    };
    it.each(["Phone", "Mobile", "Telefon", "Handy", "Fax", "Tlf", "Puhelinnumero", "Asiakasnumero", "Desk Phone"])("%s", name => {
        for (const level of ["20", "30"]) for (const base of [0, 500000]) for (const beside of ["Sales Rep", "Fax", "Floor", "WhatsApp"]) {
            const values = NUMBERS.map(v => v + base);
            const cols = declared([beside === name ? "Room" : beside, name], values.map((v, i) => [beside === "Sales Rep" ? `Rep ${i}` : 4000 + i * 37, v]), level);
            const sent = said(cols);
            for (const v of values) expect(sent.has(String(v)), `${level} ${beside} ${v}`).toBe(false);
            expect(cols[1].boundsRounded).toBe(true);
        }
    });
    it("beside a store, a branch or a laptop with a number of its own", () => {
        for (const beside of ["Store", "Branch", "Kiosk", "Laptop", "Tablet", "Home Branch", "Web Store"]) for (const name of ["Phone", "Mobile"]) {
            const rows = Array.from({ length: 40 }, (_, i) => [101 + i, 51615 + i * 137]);
            const sent = said(declared([beside, name], rows, "30")[1]);
            for (const [, v] of rows) expect(sent.has(String(v)), `${beside} ${name} ${v}`).toBe(false);
        }
    });
    it("a phone number under a name that says how somebody was reached, in any role", () => {
        const long = NUMBERS.map(v => 5550100000 + v);
        for (const name of ["Contact by Phone", "Reached by Mobile", "Verified by Phone", "Order by Fax"]) for (const measure of [false, true]) {
            const sent = said(profile({ name, measure }, long));
            for (const v of long) expect(sent.has(String(v)), `${name} ${measure} ${v}`).toBe(false);
        }
    });
    it("eight digits, as a Danish or a Norwegian phone has", () => {
        for (const name of ["Mobil", "Mobiltelefon", "Tlf.", "Tel", "Mob No", "WhatsApp", "Matkapuhelin", "Telefonszám", "Komórka", "Мобильный"]) {
            const values = NUMBERS.map(v => 20000000 + v);
            const sent = said(declared(["Sales Rep", name], values.map((v, i) => [`Rep ${i}`, v]), "30"));
            for (const v of values) expect(sent.has(String(v)), `${name} ${v}`).toBe(false);
        }
    });
});

describe("an unknown person written as -1", () => {
    it.each(["Employee", "Patient", "Customer No"])("%s: does not send the others' numbers", name => {
        for (const dataType of ["Integer", "Decimal"]) for (const unknown of [-1, 0]) {
            const c = profile({ name, dataType }, [unknown, ...NUMBERS]);
            const sent = said(c);
            for (const v of NUMBERS) expect(sent.has(String(v)), `${dataType} ${v}`).toBe(false);
            expect(c).toMatchObject({ lowValue: unknown, highValue: 50000, boundsRounded: true });
        }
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

describe("a numbered list whose numbers are somebody's", () => {
    it.each([
        [["5550130147 - Ada Marlow", "5550131882 - Ben Ortiz", "5550133019 - Cy Doyle"]],
        [["30147 - Ada Marlow", "31882 - Ben Ortiz", "33019 - Cy Doyle"]],
        [["1001 - Ada Marlow", "1002 - Ben Ortiz", "1003 - Cy Doyle"]],
    ])("%j", values => {
        for (const level of ["20", "30"]) for (const name of ["Contact", "Line", "Rep"]) {
            const c = profile({ name, dataType: "String" }, values, level);
            expect(c).not.toHaveProperty("orderedDomain");
            for (const v of values) for (const part of v.split(" - ")) expect(JSON.stringify(c), part).not.toContain(part);
        }
    });
    it("a place in a list and a year still ship", () => {
        for (const v of [["10 - Draft", "20 - Review", "110 - Done"], ["2022 - Budget", "2023 - Plan", "2024 - Forecast"]])
            expect(profile({ name: "Step", dataType: "String" }, v).orderedDomain).toEqual(v);
    });
});

describe("a number in another language, or under no name that says so", () => {
    const long = NUMBERS.map(v => 5550100000 + v);
    it.each(["Telefon", "Téléphone", "Teléfono del cliente", "Kunde Telefon", "Телефон", "电话", "N° client", "Número de cliente", "Numero fattura"])(
        "%s", name => {
            expect(namesARecordNumber(name)).toBe(true);
            const c = profile({ name }, long);
            for (const v of long) expect(said(c).has(String(v)), String(v)).toBe(false);
            expect(c.boundsRounded).toBe(true);
        });
    it("the owner's number in one language, however long", () => {
        for (const name of ["N° client", "Número de cliente"]) expect(profile({ name }, NUMBERS).boundsRounded).toBe(true);
    });
    it("a count is not one", () => {
        expect(["Número de clientes", "Numero clienti", "N", "Nombre de clients"].some(namesARecordNumber)).toBe(false);
    });
    it("with no role, a run of official numbers under a name that says nothing", () => {
        for (const extra of [[], [-1], [0]]) {
            const c = profile({ name: "Xyz" }, [...extra, ...long]);
            for (const v of long) expect(said(c).has(String(v)), String(v)).toBe(false);
        }
        expect(profile({ name: "Xyz", measure: true }, long)).toMatchObject({ lowValue: long[0] });
    });
    it("amounts are not such a run", () => {
        for (const v of [[331002651, 1412600000, 83240525], [1200000000, 3400000000, 5100000000], [1234567, 2345678, 3456789], [5550101234.5, 5550104567.5], [5550101234]])
            expect(areOfficialNumbers(v.map(String)), String(v)).toBe(false);
    });
});

describe("a person's number written with decoration", () => {
    it.each<[string, (v: number) => string]>([
        ["a decimal nothing", v => `${v}.0`], ["a comma", v => v.toLocaleString("en-US")], ["a point", v => v.toLocaleString("de-DE")],
        ["Arabic digits", v => String(v).replace(/\d/g, d => String.fromCharCode(0x0660 + Number(d)))],
    ])("%s", (_what, write) => {
        for (const name of ["Employee", "Patient", "Member No"]) {
            const c = profile({ name, dataType: "String" }, [...NUMBERS.map(write), "-1"]);
            expect(c).not.toHaveProperty("numericTextMin");
            expect(c).not.toHaveProperty("numericTextMax");
        }
    });
    it("a long one with a decimal nothing, under any name", () => {
        const c = profile({ name: "Contact", dataType: "String" }, NUMBERS.map(v => `${5550100000 + v}.0`));
        expect(c).not.toHaveProperty("numericTextMin");
    });
    it("a percent and an amount with cents keep their range", () => {
        expect(profile({ name: "Employee", dataType: "String" }, ["12.5%", "14.5%", "20%"])).toHaveProperty("numericTextMin");
        expect(profile({ name: "Sales", dataType: "String" }, ["1234567.00", "2345678.00"])).toHaveProperty("numericTextMin");
        expect(["30147", "-1", "30147.0", "30,147", "1.030.147"].every(isAWholeNumber)).toBe(true);
        expect(["12.5", "$30,147", "30%", "E1234", ""].some(isAWholeNumber)).toBe(false);
    });
});

describe("a sample row masks the numbers the profile keeps back", () => {
    const PHONES = NUMBERS.map((_, i) => 5550130147 + i * 911);
    const table = (cols: [string, boolean, (i: number) => unknown][]) => {
        const t = new IndexedText();
        t.dedupRows = false;
        t.setColumns(cols.map(([name, measure, v]) => ({ name, dataType: typeof v(0) === "string" ? "String" : "Integer", isMeasure: measure, isGrouping: !measure } as any)));
        NUMBERS.forEach((_, i) => t.addRow(cols.map(c => c[2](i))));
        return t;
    };
    const cells = (csv: string) => csv.split(/\r?\n/).map(r => r.split(","));
    const COLS: [string, boolean, (i: number) => unknown][] = [
        ["Region", false, i => `R${i % 3}`], ["Phone No", false, i => PHONES[i]], ["Customer No", true, i => NUMBERS[i]], ["Units", true, i => 700 + i], ["Row No", false, i => i + 1],
    ];
    it.each([[true], [false]])("with the profile measured first: %s", async measured => {
        const t = table(COLS);
        if (measured) t.getColumnsWithStats("30", "en-US");
        const rows = cells(await t.getCSVAsync(true));
        expect(rows.length).toBe(NUMBERS.length);
        rows.forEach((r, i) => {
            expect(r[1]).toMatch(/^[1-9]\d{9}$/);
            expect(r[2]).toMatch(/^[1-9]\d{4}$/);
            expect([r[3], r[4]]).toEqual([String(700 + i), String(i + 1)]);
        });
        for (const v of [...PHONES, ...NUMBERS]) expect(rows.flat()).not.toContain(String(v));
    });
    it("one number is one mask, and the chart's own rows keep the number", async () => {
        const t = table([["Phone No", false, i => PHONES[i % 2]], ["Units", true, i => 700 + i]]);
        t.getColumnsWithStats("30", "en-US");
        expect(new Set(cells(await t.getCSVAsync(true)).map(r => r[0])).size).toBe(2);
        expect(cells(await t.getCSVAsync(false))[0][0]).toBe(String(PHONES[0]));
    });
    it("a sample taken first doesn't fix the level or the language of the profile", async () => {
        const t = table(COLS);
        await t.getCSVAsync(true);
        expect(t.getColumnsWithStats("10", "en-US")[3]).toEqual(table(COLS).getColumnsWithStats("10", "en-US")[3]);
    });
});

describe("of a date of birth, the year alone leaves", () => {
    const DAYS = ["1951-08-23", "1962-03-14", "1962-03-14", "1978-11-05", "1984-02-29", "1990-07-19", "2003-12-30"];
    const table = (name: string, value: (day: string) => unknown, dataType = "DateTime", days = DAYS) => {
        const t = new IndexedText();
        t.dedupRows = false;
        t.setColumns([{ name, dataType, isMeasure: false, isGrouping: true } as any, { name: "Visits", dataType: "Integer", isMeasure: true, isGrouping: false } as any]);
        days.forEach((d, i) => t.addRow([value(d), 40 + i]));
        return t;
    };
    const local = (d: string) => { const [y, m, n] = d.split("-").map(Number); return new Date(y, m - 1, n); };
    it.each([
        "Date of Birth", "DOB", "PatientBirthDate", "birth_date", "Birthday", "Geburtsdatum", "Date de naissance", "Fecha de nacimiento", "Data di nascita",
        "Födelsedatum", "Fødselsdato", "Data urodzenia", "Doğum tarihi", "Дата рождения", "生年月日", "생년월일",
    ])("%s", async name => {
        const t = table(name, local);
        const c = t.getColumnsWithStats("30", "en-US")[0];
        expect(c).toMatchObject({ lowValue: "1951-01-01T00:00:00.000Z", highValue: "2003-12-31T00:00:00.000Z", boundsRounded: true, distinctCount: 6 });
        const sample = await t.getCSVAsync(true);
        for (const d of DAYS) {
            expect(JSON.stringify(c)).not.toContain(d);
            expect(sample).not.toContain(d);
            expect(sample).toContain(`${d.slice(0, 4)}-01-01T00:00:00.000Z`);
        }
        expect(await t.getCSVAsync(false)).toContain("1962-03-14T00:00:00.000Z");
    });
    it("written as a whole number", async () => {
        const t = table("DOB", d => Number(d.replace(/-/g, "")), "Integer");
        const c = t.getColumnsWithStats("30", "en-US")[0], sample = await t.getCSVAsync(true);
        for (const d of DAYS.map(x => x.replace(/-/g, ""))) {
            expect(said(c).has(d)).toBe(false);
            expect(sample).not.toContain(d);
        }
        expect(sample).toContain("19620101");
    });
    it("with a time of day, or for one person", () => {
        const c = table("Date of Birth", d => new Date(`${d}T07:45:00Z`)).getColumnsWithStats("30", "en-US")[0];
        for (const d of DAYS) expect(JSON.stringify(c)).not.toContain(d);
        const one = table("Date of Birth", local, "DateTime", ["1962-03-14", "1962-03-14"]).getColumnsWithStats("30", "en-US")[0];
        expect(JSON.stringify(one)).not.toContain("1962");
    });
    it.each<[string, (d: string) => string]>([
        ["year first", d => d], ["month first", d => { const [y, m, n] = d.split("-").map(Number); return `${m}/${n}/${y}`; }],
        ["in words", d => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })],
        ["eight digits", d => d.replace(/-/g, "")],
    ])("kept as text, %s", async (_what, write) => {
        const many = Array.from({ length: 30 }, (_, i) => `19${50 + i}-03-${10 + (i % 18)}`);
        for (const days of [DAYS, many]) for (const level of ["20", "30"]) for (const name of ["Date of Birth", "PatientDOB", "Geburtsdatum"]) {
            const t = table(name, write, "String", days), c = JSON.stringify(t.getColumnsWithStats(level, "en-US")[0]), sample = await t.getCSVAsync(true);
            for (const d of days) for (const form of [write(d), d]) {
                expect(c).not.toContain(form);
                expect(sample).not.toContain(form);
            }
        }
    });
    it("text that is no whole date keeps its labels", () => {
        const labels = (name: string, values: string[]) => { const t = table(name, (d: string) => d, "String", values); return t.getColumnsWithStats("30", "en-US")[0]; };
        expect(["1984", "Mar 1984", "1980-1989", "1950s", "March", ""].some(textHoldsADate)).toBe(false);
        expect(["1984-03-12", "3/12/1984", "12 March 84", "19840312", "١٩٨٤-٠٣-١٢"].every(textHoldsADate)).toBe(true);
        expect(labels("Birth Decade", ["1950", "1960", "1970"]).safeDistinctValues ?? labels("Birth Decade", ["1950", "1960", "1970"]).orderedDomain).toBeTruthy();
    });
    it("a number that arrives as a string is masked too", async () => {
        const t = new IndexedText();
        t.dedupRows = false;
        t.setColumns([{ name: "Customer Phone", dataType: "Integer", isMeasure: false, isGrouping: true } as any, { name: "Date of Birth", dataType: "Integer", isMeasure: false, isGrouping: true } as any]);
        DAYS.forEach((d, i) => t.addRow([String(4155520147 + i * 977), d.replace(/-/g, "")]));
        const sample = await t.getCSVAsync(true);
        DAYS.forEach((d, i) => { expect(sample).not.toContain(String(4155520147 + i * 977)); expect(sample).not.toContain(d.replace(/-/g, "")); });
    });
    it("a date of something held for birthdays, and a month of birth, keep their range", () => {
        for (const name of ["Birthday Campaign Start", "Birthday Party Booking Date", "BirthdayPartyDate", "Bday Offer Sent"])
            expect(table(name, local).getColumnsWithStats("30", "en-US")[0].boundsRounded, name).toBeUndefined();
        const firsts = DAYS.map(d => `${d.slice(0, 8)}01`);
        for (const name of ["Birth Month", "BirthMonth", "month_of_birth"]) {
            expect(table(name, local, "DateTime", firsts).getColumnsWithStats("30", "en-US")[0]).toMatchObject({ lowValue: "1951-08-01T00:00:00.000Z" });
            expect(table(name, local).getColumnsWithStats("30", "en-US")[0].boundsRounded, name).toBe(true);
        }
    });
    it.each(["Party Date of Birth", "Third Party DOB", "Booking Passenger DOB", "Event Attendee Date of Birth", "Tour Guest Birth Date",
        "Party Birthday", "Booking Contact Birthday", "Birthday (Party)", "Birthday Party Guest DOB", "Birthdays", "Birthday Tourist", "Birthday Partygoer",
        "Birthday Party Child Birthday", "Birthday Event Attendee Birthday"])("a person who is a party or a guest: %s", async name => {
        for (const [write, type] of [[local, "DateTime"], [(d: string) => d, "String"]] as [(d: string) => any, string][]) for (const level of ["20", "30"]) {
            const t = table(name, write, type), c = JSON.stringify(t.getColumnsWithStats(level, "en-US")[0]), sample = await t.getCSVAsync(true);
            for (const d of DAYS) { expect(c).not.toContain(d); expect(sample).not.toContain(d); }
        }
    });
    it("any other date, and a year of birth, are sent as they were", async () => {
        const t = table("Order Date", local);
        expect(t.getColumnsWithStats("30", "en-US")[0]).toMatchObject({ lowValue: "1951-08-23T00:00:00.000Z", highValue: "2003-12-30T00:00:00.000Z" });
        expect(await t.getCSVAsync(true)).toContain("1962-03-14T00:00:00.000Z");
        expect(table("Birth Year", d => Number(d.slice(0, 4)), "Integer").getColumnsWithStats("30", "en-US")[0]).toMatchObject({ lowValue: 1951, highValue: 2003 });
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
