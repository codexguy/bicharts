import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import { defaultAggregation, readAggregationNumbers, shareOfTotalIsHonest } from "../src/index";

// A VARIANCE IS ADDED UP WHERE ITS FORMAT SAYS AMOUNT: money, or a number without decimals. The statistic and a percent are averaged.
//
// The cases are a table of their own, so that another copy of the rule can be held to the same answers.

interface Case { name: string; numbers: number[]; shownAs: "percent" | "currency" | "whole" | null; additivity?: string; expect: "average" | "sum" }
const { varianceCases } = JSON.parse(fs.readFileSync(new URL("./fixtures/rates-not-summed.json", import.meta.url), "utf8")) as { varianceCases: Case[] };

describe("a variance that is an amount", () => {
    it.each(varianceCases.map(c => [`${c.name} ${JSON.stringify(c.numbers)} ${c.shownAs ?? "no format"} ${c.additivity ?? ""}`, c] as const))("%s", (_, c) => {
        const column = { name: c.name, isMeasure: true, dataType: "Double", additivity: c.additivity, numbers: readAggregationNumbers(c.numbers, c.shownAs) };
        expect(defaultAggregation(column)).toBe(c.expect);
        expect(shareOfTotalIsHonest(column, "sum")).toBe(c.expect === "sum");
    });
});
