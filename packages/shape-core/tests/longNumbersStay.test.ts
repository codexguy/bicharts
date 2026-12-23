import { describe, it, expect } from "vitest";
import { safeDistinctValuesToShip } from "../src/ordinalDetector";
import { isACalendarDay, isASpanOfYears } from "../src/recordNumbers";
import { IndexedText } from "../src/indexedText";

// A SHORT CODE IS SHORT. "At most one letter and a digit" also fits a phone number, an account number and an IP address, and
// a column's name does not always say which it holds. Every column here is called something neutral on purpose.
// Every value is made up.
const profile = (name: string, values: string[], locale = "en-US", level = "30") => {
    const t = new IndexedText();
    t.dedupRows = false;
    t.setColumns([
        { name, dataType: "String", isMeasure: false, isGrouping: true } as any,
        { name: "Amount", dataType: "Integer", isMeasure: true, isGrouping: false } as any,
    ]);
    values.forEach((v, i) => t.addRow([v, i + 1]));
    return t.getColumnsWithStats(level, locale)[0];
};

describe("a value with seven digits or more, or an IP address, is not a short code", () => {
    it.each([
        ["nine-digit IDs", ["123456789", "123456790"]],
        ["ten-digit phone numbers", ["5550101234", "5550101235", "5550101236"]],
        ["phone numbers with a dash", ["555-0101", "556-0102", "557-0103"]],
        ["phone numbers in four and four", ["5550-1234", "5551-2345"]],
        ["phone numbers with a plus", ["+555010123", "+555010124"]],
        ["phone numbers in another script's digits", ["٥٥٥٠١٠١", "٥٥٥٠١٠٢"]],
        ["a letter and seven digits", ["A1234567", "B1234568"]],
        ["ZIP+4", ["10001-1234", "10002-1234"]],
        ["short IP addresses", ["10.0.0.10", "10.0.0.11"]],
        ["IP addresses with different first numbers", ["10.0.0.1", "11.0.0.1", "172.16.0.1"]],
        ["short IPv6 addresses", ["2001::1", "2001::2"]],
        ["IP addresses with a port", ["10.0.0.1:80", "10.0.0.2:80"]],
        ["eight digits that are not days", ["20241301", "20240230"]],
        ["days outside 1900 to 2099", ["18991231", "21000101"]],
        ["years the wrong way round", ["2024-2023", "2025-2024"]],
        ["number bands", ["1000-1999", "2000-2999"]],
        ["names", ["Ana Marlow", "Ben Okafor"]],
    ])("%s are held back", (_what, values) => {
        const c = profile("Contact", values);
        const sent = JSON.stringify(c);
        expect(c.safeDistinctValues).toBeUndefined();
        for (const v of values) expect(sent).not.toContain(v);
    });

    it("one long number holds back the whole column", () => {
        expect(safeDistinctValuesToShip(["J-01", "J-02", "5550101234"])).toBeNull();
        expect(safeDistinctValuesToShip(["20240115", "20240116", "20241301"])).toBeNull();
        expect(safeDistinctValuesToShip(["N/A", "555-0101"])).toBeNull();
        expect(safeDistinctValuesToShip(["2023-2024", "2024-2025", "555-0101"])).toBeNull();
    });
});

describe("short codes and calendar days still ship", () => {
    it.each([
        ["machines", ["J-01", "J-02"]],
        ["sizes", ["S", "M", "XL"]],
        ["weeks", ["2024-W03", "2024-W04"]],
        ["months", ["202401", "202402"]],
        ["five-digit codes", ["70012", "70013"]],
        ["six digits", ["700-123", "700-124"]],
        ["versions", ["1.2.3", "1.2.4"]],
        ["compact days", ["20240115", "20240116"]],
        ["one compact day", ["20240115"]],
        ["ISO days", ["2024-01-15", "2024-01-16"]],
        ["days beside a blank word", ["2024-01-15", "N/A"]],
        ["school years", ["2022-2023", "2023-2024", "2024-2025"]],
        ["fiscal years with a slash", ["2023/2024", "2024/2025"]],
        ["decades", ["1980-1989", "1990-1999"]],
    ])("%s", (_what, values) => {
        expect(profile("Label", values).safeDistinctValues).toEqual(values);
    });

    it("quarters, weekdays and grades keep their order", () => {
        const domain = (values: string[]) => profile("Label", values).orderedDomain;
        expect(domain(["Q2", "Q1", "Q4", "Q3"])).toEqual(["Q1", "Q2", "Q3", "Q4"]);
        expect(domain(["Wed", "Mon", "Fri", "Tue", "Thu"])).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri"]);
        expect([...domain(["A", "B", "C", "D", "F"])!].sort()).toEqual(["A", "B", "C", "D", "F"]);
    });

    it.each(["20240131", "2024-01-31", "2024/1/31", "2024.01.31", "1/31/2024", "31/1/2024", "31.01.2024", "31-01-2024", "01-31-2024",
        "1900-01-01", "2099-12-31", "2024-02-29"])("%s is a day", v => expect(isACalendarDay(v)).toBe(true));

    it.each(["20240231", "2023-02-29", "2024-13-01", "13/13/2024", "2024-01/31", "1899-12-31", "2100-01-01", "555-0101", "10001-1234",
        "202401", "2024-01", "31.01.24", ""])("%s is not", v => expect(isACalendarDay(v)).toBe(false));
});

describe("two years joined by a mark", () => {
    it.each(["2024/2025", "1990-1999", "2020\u20132024", "1900-2099"])("%s is a span", v => expect(isASpanOfYears(v)).toBe(true));
    it.each(["2024-2023", "2024-2024", "1899-1900", "2099-2100", "2024-25", "555-0101", "2024 2025", ""])("%s is not",
        v => expect(isASpanOfYears(v)).toBe(false));
});

describe("the range of a text column of numbers", () => {
    const range = (values: string[], locale?: string) => {
        const c = profile("Contact", values, locale);
        return { numeric: c.numericText, unit: c.numericTextUnit, min: c.numericTextMin, max: c.numericTextMax };
    };

    it.each([
        ["ten digits", ["5550101234", "5550101235"]],
        ["seven digits", ["5550101", "5550102"]],
        ["a leading plus", ["+15550101234", "+15550101235"]],
        ["one long number among short ones", ["123", "5550101234"]],
        ["another script's digits", ["٥٥٥٠١٠١٢٣٤", "٥٥٥٠١٠١٢٣٥"]],
    ])("is left out for %s, and the column still says it is numbers", (_what, values) => {
        expect(range(values)).toEqual({ numeric: true, unit: "plain", min: undefined, max: undefined });
        expect("numericTextMin" in profile("Contact", values)).toBe(false);
    });

    it("stays for amounts, however large, and for short numbers", () => {
        expect(range(["$1,234,567", "$2,345,678"])).toEqual({ numeric: true, unit: "currency:USD", min: 1234567, max: 2345678 });
        expect(range(["$1234567", "$2345678"])).toMatchObject({ min: 1234567, max: 2345678 });
        expect(range(["1,234,567", "2,345,678"])).toMatchObject({ unit: "plain", min: 1234567, max: 2345678 });
        expect(range(["1.234.567", "2.345.678"], "de-DE")).toMatchObject({ unit: "plain", min: 1234567, max: 2345678 });
        expect(range(["1234567.5", "2345678.25"])).toMatchObject({ min: 1234567.5, max: 2345678.25 });
        expect(range(["12", "999999"])).toMatchObject({ min: 12, max: 999999 });
    });
});
