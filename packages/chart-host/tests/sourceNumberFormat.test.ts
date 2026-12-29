import { describe, it, expect } from "vitest";
import { formatSourceNumber } from "../src/sourceNumberFormat";

const x = (n: number, format: string, culture = "en-US") => formatSourceNumber(n, { format, dialect: "excel", culture });
const net = (n: number, format: string, culture = "en-US") => formatSourceNumber(n, { format, dialect: "dotnet", culture });

describe("a number as its source shows it", () => {
    it.each([
        [0.5, "0.0%", "50.0%"], [0.12345, "0%", "12%"], [1234.5, "$#,##0.00", "$1,234.50"], [-1234.5, "$#,##0.00", "-$1,234.50"],
        [-1234.5, "$#,##0.00;($#,##0.00)", "($1,234.50)"], [-5, "0.00;[Red]0.00", "5.00"], [1234.5, "#,##0.00 [$€-407]", "1,234.50 €"], [1234, "[$-409]#,##0", "1,234"],
        [1234.5, '_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)', "$1,234.50"], [0, '_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)', "$-"],
        [1234567, '#,##0.0,,"M"', "1.2M"], [1234567, '0,"K"', "1235K"], [7, "00000", "00007"], [5551234567, "(000) 000-0000", "(555) 123-4567"],
        [0.5, "#.00", ".50"], [3, "0.##", "3"], [3.14159, "0.##", "3.14"], [12345.678, "0.00E+00", "1.23E+04"], [9.999, "0.0E+0", "1.0E+1"],
        [1500, '[>=1000]0.0,"K";0', "1.5K"], [500, '[>=1000]0.0,"K";0', "500"], [5, 'General" kg"', "5 kg"], [5, "0;-0;;@", "5"], [0, "0;-0;;@", ""],
        [12, "0 %", "1200 %"], [12, '0" %"', "12 %"], [0, "#,##0", "0"], [0.4, "0,000", "0,000"],
    ] as [number, string, string][])("a sheet: %s in %s is %s", (n, f, want) => expect(x(n, f)).toBe(want));

    it("a cell without a format shows what a sheet shows, ungrouped, and never a power of ten", () => {
        expect([5.66666666666667, 0.934118866313143, 124000, 2024, 0.1 + 0.2, -2.5, 0].map(n => x(n, "General")))
            .toEqual(["5.666666667", "0.934118866", "124000", "2024", "0.3", "-2.5", "0"]);
        expect(x(1234567890123, "General")).toBe("1234567890123");
        expect(x(0.0000123, "General")).toBe("0.0000123");
        expect(x(5.66666666666667, "0.###############")).toBe("5.666666667");
    });
    it("rounds the digits the sheet keeps, half away from zero", () => {
        expect([x(1.005, "0.00"), x(2.5, "0"), x(-2.5, "0"), x(0.285, "0%"), x(999.995, "#,##0.00"), x(0.004, "0.00"), x(0.05, "0")])
            .toEqual(["1.01", "3", "-3", "29%", "1,000.00", "0.00", "0"]);
    });
    it("a length of time is hours and minutes; a dated cell among numbers is its date", () => {
        expect([x(1.5, "[h]:mm:ss"), x(0.0625, "[h]:mm")]).toEqual(["36:00:00", "1:30"]);
        expect(x(46082, "yyyy-mm-dd")).toBe("2026-03-01");
    });
    it.each([
        [0.5, "0.0%;-0.0%;0.0%", "50.0%"], [1234.5, "\\$#,0.00;(\\$#,0.00);\\$#,0.00", "$1,234.50"], [-1234.5, "\\$#,0.00;(\\$#,0.00);\\$#,0.00", "($1,234.50)"],
        [1234567, "#,0", "1,234,567"], [2024, "0", "2024"], [0.256, "P1", "25.6%"], [1234.5, "N0", "1,235"], [-0.001, "0.00", "0.00"], [5.66666666666667, "#,0.###############", "5.666666667"],
    ] as [number, string, string][])("a report: %s in %s is %s", (n, f, want) => expect(net(n, f)).toBe(want));

    it("a report: a number that rounds to nothing is a zero, in the zero section or the first, and has no sign", () => {
        expect([net(-0.001, "$0.00;($0.00)"), net(-0.001, "$0.00;($0.00);none"), net(0.001, "$0.00;($0.00);none"), net(-0.001, "$0.00;($0.00);"), net(-0.01, "$0.00;($0.00)")])
            .toEqual(["$0.00", "none", "none", "$0.00", "($0.01)"]);
        expect([net(-0.4, "0;;zero"), net(-0.4, "#,0;;\\-"), net(-3, "0;;zero")]).toEqual(["zero", "-", "-3"]);
        expect(x(-0.001, "$0.00;($0.00)")).toBe("($0.00)");
    });
    it("a report: a comma after the decimals and a bracket are left alone, for they may not mean what a sheet means", () => {
        for (const f of ["#,0.0,", "#,0.0,,", '0.0,,"M"', "[$-409]#,0.00"]) expect(net(1234567, f), f).toBeNull();
        expect([net(1234567, '0,,.0"M"'), net(1234567, "#,0,"), x(1234567, "#,##0.0,,")]).toEqual(["1.2M", "1,235", "1.2"]);
    });

    it("a report: a format that is only a name is no pattern to write the number by", () => {
        for (const f of ["Currency", "Percent", "Standard", "Fixed", "Scientific", "General Number", "Short Date", "Yes/No", "E2", "X"]) expect(net(1234567, f), f).toBeNull();
        expect([net(12, '0 "Currency"'), net(0.256, "P1"), net(1234.5, "N0"), net(7, "General")]).toEqual(["12 Currency", "25.6%", "1,235", "7"]);
    });

    it("uses the reader's separators", () => {
        expect([x(1234.5, "#,##0.00", "de-DE"), x(1234.5, "#,##0.0", "es-ES"), x(0.5, "0.0%", "de-DE")]).toEqual(["1.234,50", "1.234,5", "50,0%"]);
    });
    it("agrees with the platform's own decimals on ordinary numbers", () => {
        const f = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        for (let i = 1; i < 400; i++) { const n = (i * 7919 % 100003) * 12.37 - 300000 + 0.001; expect(x(n, "#,##0.00")).toBe(f.format(n)); }
    });
    it("answers null for what it can't read whole, and without a format", () => {
        for (const f of ["# ?/?", "##0.0E+0", "", "@ 0", "0.0.0"]) expect(x(1.25, f), f).toBeNull();
        expect(formatSourceNumber(1, { format: "0" })).toBeNull();
        expect(x(NaN, "0")).toBeNull();
    });
});
