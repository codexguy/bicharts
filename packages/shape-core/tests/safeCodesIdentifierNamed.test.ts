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

    it("keeps one-digit codes, and every column not named for an identifier", () => {
        expect(stat("Status Code", [1, 2, 3]).topCategoryValues).toEqual(["1", "2", "3"]);
        expect(stat("Year", [2022, 2023, 2024]).topCategoryValues).toEqual(["2022", "2023", "2024"]);
    });
});
