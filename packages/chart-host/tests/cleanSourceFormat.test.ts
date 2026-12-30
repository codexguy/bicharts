import { describe, it, expect } from "vitest";
import { cleanColumnFormat, cleanSourceFormat } from "../src/sourceNumberFormat";

// A SHEET'S NUMBER FORMAT, CLEANED: money, a percent or a number with its decimals, written as a report's model writes it. Never the
// sheet's own words: a format can hold a project's name, and a percent sign that is only text divides nothing.

const CASES: [string | null, string | null, string?][] = [
    ["$#,##0", "$#,##0"], ["$#,##0.00", "$#,##0.00"], ['"$"#,##0.00', "$#,##0.00"], ["[$$-409]#,##0.00", "$#,##0.00"],
    ["_($* #,##0.00_);_($* (#,##0.00);_($* \"-\"??_);_(@_)", "$#,##0.00", "accounting: the padding goes, brackets become a minus"],
    ["#,##0.00 [$\u20ac-407]", "#,##0.00 \u20ac", "the sign stays on its side"], ["[$\u20ac-2] #,##0", "\u20ac #,##0"], ["\u00a3#,##0;[Red]-\u00a3#,##0", "\u00a3#,##0"],
    ["[$CHF] #,##0.00", "\"CHF\" #,##0.00"], ['#,##0.00 "USD"', "#,##0.00 \"USD\""], ["[$kr-41D] #,##0", "\"kr\" #,##0"],
    ["#,##0", "#,##0"], ["0", "0"], ["0.00", "0.00"], ["#,##0.0##", "#,##0.0##"], ["_(* #,##0_);_(* \\(#,##0\\);_(* \"-\"_);_(@_)", "#,##0"], ["[Blue]#,##0;[Red](#,##0)", "#,##0"], ["[$-409]#,##0.0", "#,##0.0"],
    ["0%", "0%"], ["0.0%", "0.0%"], ["0.00 %", "0.00%"], ["0.0%;[Red]-0.0%", "0.0%"],
    // Nothing is sent, on purpose.
    ['0.0"%"', null, "the percent sign is only text"], ["0.0\\%", null], ['0"\u2030"', null], ["0.0\u2030", null],
    ["#,##0,", null, "divides by a thousand"], ['#,##0.0,,"M"', null], ["[>=1000]#,##0;0.0", null, "a condition"], ["0.00E+00", null], ["# ?/?", null], ["00000", null, "a code, not an amount"],
    ['#,##0 "Project Falcon"', null, "words are the sheet's own"], ['"Falcon" $#,##0', null], ['#,##0 "FAL"', null, "three letters, and no currency"], ["(000) 000-0000", null], ["0.0%%", null],
    ["[$R$-416] #,##0.00", null, "a chart would read a plain dollar"], ["US$#,##0", null],
    ["General", null], ["@", null], ["", null], [null, null], ["m/d/yyyy", null], ["[h]:mm", null], ["h:mm AM/PM", null], ["$0.00%", null], ["$\u20ac#,##0", null],
];

describe("a sheet's number format, cleaned", () => {
    it.each(CASES)("%s -> %s %s", (raw, clean) => { expect(cleanSourceFormat(raw)).toBe(clean); });

    it("is the same when it is cleaned again as a sheet's own", () => {
        for (const clean of new Set(CASES.map(c => c[1]))) if (clean) expect(cleanSourceFormat(clean), clean).toBe(clean);
    });
});

describe("the format of a whole column", () => {
    const of = (cells: [any, string | null][], names?: string[]) =>
        cleanColumnFormat(cells.map((c, i) => [names?.[i] ?? "Row " + i, c[0]]), 1, r => cells[r][1]);

    it("is sent where every number agrees", () => {
        expect(of([[1, "$#,##0"], [2, "$#,##0"]])).toBe("$#,##0");
        expect(of([[1, "$#,##0"], [2, "General"]])).toBeNull();
        expect(of([[1, "$#,##0"], [2, "\u20ac#,##0"]])).toBeNull();
        expect(of([[1, "$#,##0"], [2, "#,##0"], [0.2, "0%"]])).toBeNull();
        expect(of([[1, "#,##0"], [2, "$#,##0"], [3, "#,##0"]])).toBeNull();
        expect(of([])).toBeNull();
    });

    it("passes over blanks and text", () => {
        expect(of([[1, "0%"], [null, "General"], ["", "General"], ["n/a", "@"], [2, "0%"]])).toBe("0%");
        expect(of([[null, "$#,##0"], ["n/a", "$#,##0"]])).toBeNull();
    });

    it("passes over total and subtotal rows, unless there is nothing else", () => {
        for (const name of ["Total", "Grand Total", "Subtotal East", "East total", "TOTAL:", "Summe", "Total g\u00e9n\u00e9ral", "Total general", "Gesamtergebnis", "Eindtotaal"])
            expect(of([[1, "#,##0"], [2, "#,##0"], [3, "$#,##0.00"]], ["East", "West", name]), name).toBe("#,##0");
        expect(of([[3, "$#,##0.00"]], ["Total"])).toBe("$#,##0.00");
        expect(of([[1, "#,##0"], [2, "0%"]], ["East", "Totally Fresh"])).toBeNull();
    });

    it("reads the accountant's way, the sign on the first line and the total only, as money", () => {
        expect(of([[1, "$#,##0"], [2, "#,##0"], [3, "#,##0"], [6, "$#,##0"]], ["East", "West", "North", "Total"])).toBe("$#,##0");
        expect(of([[1, "$#,##0"], [0.2, "0%"], [0.3, "0%"]])).toBeNull();
    });

    it("takes the decimals most of its numbers have, and the first of two equal ones", () => {
        expect(of([[1, "$#,##0"], [2, "$#,##0.00"], [3, "$#,##0.00"]])).toBe("$#,##0.00");
        expect(of([[1, "0.0%"], [2, "0%"]])).toBe("0.0%");
    });
});
