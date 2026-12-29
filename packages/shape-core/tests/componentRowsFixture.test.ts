import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { componentRowsDifference, type FieldInfo, type KeptRows, type TableRows } from "../src/index";

// Rows against totals as a shared contract: the server decides with its own port, a host previews with this one, both on this file.

interface Case { name: string; kept: KeptRows; fields: FieldInfo[]; mapping: Record<string, string>; now: TableRows; expect: string | null }

const { cases } = JSON.parse(readFileSync(resolve(__dirname, "fixtures/component-rows.json"), "utf8")) as { cases: Case[] };

describe("component rows fixture", () => {
    it("holds both answers", () => {
        expect(cases.some(c => c.expect === null) && cases.some(c => c.expect !== null)).toBe(true);
    });
    for (const c of cases) it(c.name, () => expect(componentRowsDifference(c.kept, c.fields, c.mapping, c.now)).toBe(c.expect));
});
