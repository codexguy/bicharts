import { describe, it, expect } from "vitest";
import { safeDistinctValuesToShip } from "../src/ordinalDetector";
import { IndexedText } from "../src/indexedText";

// A COLUMN NAMED FOR AN IDENTIFIER DOES NOT SHIP ITS CODES.
//
// "At most one letter plus a digit" describes a machine number (J-01) and an employee number (K317)
// equally well: the values cannot tell the two apart, and the column's name can. A column called `ID`
// holding two such codes ships neither, because its name says whose they are.
//
// Words from the generic list and single characters still ship under any name. They identify nobody,
// and a `Result code` of H / A / D is unreadable without them.
function shippedFor(name: string, values: string[], level = "20"): string[] | undefined {
    const t = new IndexedText();
    t.dedupRows = false;
    t.setColumns([
        { name, dataType: "String", isMeasure: false, isGrouping: true } as any,
        { name: "Amount", dataType: "Integer", isMeasure: true, isGrouping: false } as any,
    ]);
    values.forEach((v, i) => t.addRow([v, i + 1]));
    return t.getColumnsWithStats(level)[0].safeDistinctValues;
}

describe("an identifier-named column withholds its code values", () => {
    it.each(["ID", "Label ID", "EmployeeId", "rep_id", "Customer Key", "Kundennummer"])("%s", name => {
        expect(shippedFor(name, ["K317", "K582"])).toBeUndefined();
    });

    it("withholds the whole column when one value is a code", () => {
        expect(shippedFor("Rep ID", ["A", "B", "R17"])).toBeUndefined();
    });

    it("still ships generic words and single characters", () => {
        expect(shippedFor("Result code", ["H", "A", "D"])).toEqual(["H", "A", "D"]);
        expect(shippedFor("Size code", ["S", "M", "XL"])).toEqual(["S", "M", "XL"]);
    });
});

// A NUMBERED LIST IS READ AS A SCALE from its shape alone ("1 - Low", "2 - High"), and then ships every label in order. Under
// an identifier's name the same shape is a number and the person it belongs to.
describe("an identifier-named column withholds a numbered list", () => {
    const domainFor = (name: string, values: string[]) => {
        const t = new IndexedText();
        t.dedupRows = false;
        t.setColumns([
            { name, dataType: "String", isMeasure: false, isGrouping: true } as any,
            { name: "Amount", dataType: "Integer", isMeasure: true, isGrouping: false } as any,
        ]);
        values.forEach((v, i) => t.addRow([v, i + 1]));
        const c = t.getColumnsWithStats("20")[0];
        return { pattern: c.ordinalPattern, domain: c.orderedDomain, safe: c.safeDistinctValues };
    };

    it.each(["Employee ID", "Customer No"])("%s", name => {
        expect(domainFor(name, ["1 - Marlow", "2 - Okafor", "3 - Lindqvist"]))
            .toEqual({ pattern: undefined, domain: undefined, safe: undefined });
    });

    it("keeps it under any other name, and keeps a scale or a calendar under an identifier's", () => {
        expect(domainFor("Priority", ["1 - Broken", "2 - Slow", "3 - Cosmetic"]).domain).toHaveLength(3);
        expect(domainFor("Severity Code", ["Low", "Medium", "High"]).domain).toEqual(["Low", "Medium", "High"]);
        expect(domainFor("Month Key", ["Jan", "Feb", "Mar", "Apr"]).domain).toEqual(["Jan", "Feb", "Mar", "Apr"]);
    });
});

describe("a column not named for an identifier is unchanged", () => {
    it("ships its short codes", () => {
        expect(shippedFor("Machine", ["J-01", "J-02"])).toEqual(["J-01", "J-02"]);
        expect(shippedFor("Program Week", ["W3", "W1"])).toEqual(["W3", "W1"]);
    });

    it("ships nothing below the detailed-stats level, whatever the name", () => {
        expect(shippedFor("Machine", ["J-01", "J-02"], "10")).toBeUndefined();
    });

    it("the value test alone keeps its answer when no name is given", () => {
        expect(safeDistinctValuesToShip(["J-01", "J-02"])).toEqual(["J-01", "J-02"]);
    });
});

// THE SAME NUMBER STORED AS AN INTEGER left by another field: a non-text column ships its five most common values as they
// are, which is right for true/false and for a year, and is five account numbers when the column is an account's.
describe("an identifier-named numeric column withholds its top values", () => {
    const stat = (name: string, values: number[]) => {
        const t = new IndexedText();
        t.dedupRows = false;
        t.setColumns([
            { name, dataType: "Integer", isMeasure: false, isGrouping: true } as any,
            { name: "Amount", dataType: "Integer", isMeasure: true, isGrouping: false } as any,
        ]);
        values.forEach((v, i) => t.addRow([v, i + 1]));
        return t.getColumnsWithStats("20")[0];
    };

    it.each(["ID", "Patient ID", "chain_id", "CustomerKey"])("%s", name => {
        const c = stat(name, [700123, 700456, 700789]);
        expect(c.topCategoryValues).toBeUndefined();
        // How many rows each value holds names nobody, and the engine sizes a chart from it.
        expect(c.topCategories).toEqual([1, 1, 1]);
        expect(c.distinctCount).toBe(3);
    });

    it("keeps them for a place, which is not a person's number", () => {
        const c = stat("ZipCode", [10001, 60601, 94105, 30301, 73301, 98101]);
        expect(c.geoKind).toBeDefined();
        expect(c.topCategoryValues).toHaveLength(5);
    });

    it("keeps them for a date key, which carries an identifier's word and is a calendar", () => {
        const c = stat("DateKey", [20240101, 20240102, 20240103, 20240104]);
        expect(c.isTemporal).toBe(true);
        expect(c.topCategoryValues).toEqual(["20240101", "20240102", "20240103", "20240104"]);
        expect(shippedFor("Period Code", ["2024-01", "2024-02", "2024-03"])).toEqual(["2024-01", "2024-02", "2024-03"]);
    });

    // THE VALUES ALONE LOOK LIKE A PLACE OR A MONTH. Any five digits read as a ZIP code and any six that start 19 or 20 and
    // end 01-12 read as a year and month, so the NAME has to say place or calendar before the values are let through.
    it.each(["Customer ID", "Patient ID", "Parish Member ID"])("withholds five digits under %s", name => {
        const c = stat(name, [10017, 60614, 94110, 30309, 73344, 98122]);
        expect(c.topCategoryValues).toBeUndefined();
    });

    it("withholds six digits that happen to read as a year and month", () => {
        const c = stat("Account ID", [201201, 201202, 201305, 201406]);
        expect(c.topCategoryValues).toBeUndefined();
        expect(shippedFor("Account ID", ["201201", "201202", "201305"])).toBeUndefined();
        expect(shippedFor("Case ID", ["2024-01", "2024-02", "2024-03"])).toBeUndefined();
    });

    it("withholds eight digits when one of them is not a day", () => {
        expect(stat("Patient ID", [20240115, 20240231, 20240310]).topCategoryValues).toBeUndefined();
    });

    // With eight rows or more a column also reports p05, p25, p75 and p95, which are values of the column and not averages.
    it("withholds the quantiles, which are the column's own values", () => {
        const nine = [700101, 700202, 700303, 700404, 700505, 700606, 700707, 700808, 700909];
        const c = stat("Customer ID", nine);
        expect(c.quantiles).toBeUndefined();
        expect(c.distinctCount).toBe(9);
        expect(stat("Weight", nine).quantiles).toBeDefined();
        // The five most common can all be one digit long while the quantiles are not.
        expect(stat("Customer ID", [1, 2, 3, 4, 5, 611, 702, 803, 904]).quantiles).toBeUndefined();
        expect(stat("DateKey", nine.map((_, i) => 20240101 + i)).quantiles).toBeDefined();
    });

    it("keeps the quantiles of a measure, whose name can end in an identifier's word", () => {
        const t = new IndexedText();
        t.dedupRows = false;
        t.setColumns([
            { name: "Region", dataType: "String", isMeasure: false, isGrouping: true } as any,
            { name: "Count of Customer ID", dataType: "Integer", isMeasure: true, isGrouping: false } as any,
        ]);
        for (let i = 0; i < 9; i++) t.addRow([`Region ${i}`, 120 + i * 7]);
        expect(t.getColumnsWithStats("20")[1].quantiles).toBeDefined();
    });

    it.each([
        "Customer Number", "CustomerNo", "Customer No", "Employee Number", "Account Number", "Account Nr", "Order No", "Order #", "Order#",
        "Invoice Number", "Case Nº", "Phone Number", "MRN", "Patient MRN", "NIF", "DNI", "Matricule", "Passport", "IBAN",
    ])("reads %s as somebody's number", name => {
        expect(stat(name, [700123, 700456, 700789]).topCategoryValues).toBeUndefined();
        expect(shippedFor(name, ["K317", "K582"])).toBeUndefined();
    });

    it.each(["Week Number", "Machine No", "Number of Customers", "Policy Type", "Line Number"])("does not read %s as one", name => {
        expect(stat(name, [11, 12, 13]).topCategoryValues).toEqual(["11", "12", "13"]);
    });

    it.each(["Month Key", "Week ID", "Fiscal Quarter Code", "Código Mes"])("keeps %s, which is a calendar at any length", name => {
        expect(stat(name, [10, 11, 12]).topCategoryValues).toEqual(["10", "11", "12"]);
    });

    it.each(["Postal Code", "Customer ZIP Code", "County FIPS", "PLZ"])("keeps %s, a place's own code", name => {
        expect(stat(name, [10017, 60614, 94110, 30309, 73344, 98122]).topCategoryValues).toHaveLength(5);
    });

    it("keeps one-digit codes, and every column not named for an identifier", () => {
        expect(stat("Status Code", [1, 2, 3]).topCategoryValues).toEqual(["1", "2", "3"]);
        expect(stat("Year", [2022, 2023, 2024]).topCategoryValues).toEqual(["2022", "2023", "2024"]);
    });
});
