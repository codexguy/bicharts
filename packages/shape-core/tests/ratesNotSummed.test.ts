import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import { classifyForAggregation, defaultAggregation, isAggregationAllowed, readAggregationNumbers, shareOfTotalIsHonest } from "../src/index";
import { PERCENT_RATE_WORDS } from "../src/aggregation";

// A RATE IS NOT ADDED UP, WHERE THE NAME SUGGESTS ONE AND THE NUMBERS AGREE, OR WHERE THE FORMAT SAYS PERCENT.
//
// The cases are a table of their own, so that another copy of the rule can be held to the same answers.

interface Case { name: string; numbers: unknown[]; shownAs: "percent" | "currency" | null; additivity?: string; expect: "average" | "sum"; why?: string }
const { cases } = JSON.parse(fs.readFileSync(new URL("./fixtures/rates-not-summed.json", import.meta.url), "utf8")) as { cases: Case[] };
const column = (c: Case) => ({ name: c.name, isMeasure: true, dataType: "Double", additivity: c.additivity, numbers: readAggregationNumbers(c.numbers, c.shownAs) });

describe("rates are not summed", () => {
    it.each(cases.map(c => [`${c.name} ${JSON.stringify(c.numbers)} ${c.shownAs ?? "no format"} ${c.additivity ?? ""}`, c] as const))("%s", (_, c) => {
        expect(defaultAggregation(column(c))).toBe(c.expect);
        expect(shareOfTotalIsHonest(column(c), "sum")).toBe(c.expect === "sum");
        expect(isAggregationAllowed(column(c), "sum")).toBe(c.expect === "sum");
    });

    it("the name alone changes nothing: without the numbers the column is summed as before", () => {
        for (const name of ["RevenueYoY", "TargetAttainment"]) expect(classifyForAggregation({ name, isMeasure: true, dataType: "Double" }).basis).toBe("default");
    });

    it("a name that already meant a rate is one still, whatever the numbers add up to", () => {
        expect(defaultAggregation({ name: "Market Share", isMeasure: true, numbers: readAggregationNumbers([0.4, 0.6], "percent") })).toBe("average");
    });

    it("the words that name a rate in percents are the ones in the shared table", () => {
        const table = JSON.parse(fs.readFileSync(new URL("./fixtures/rates-not-summed.json", import.meta.url), "utf8")) as { percentRates: unknown };
        expect(PERCENT_RATE_WORDS).toEqual(table.percentRates);
    });
});
