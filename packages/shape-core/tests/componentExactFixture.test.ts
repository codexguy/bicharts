import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { componentExactDifference, type ExactSaved, type FieldInfo } from "../src/index";

// The exact check as a shared contract: the server decides with its own port, a host previews with this one, both on this file.

interface Case {
    name: string; saved: ExactSaved; fields: FieldInfo[]; mapping: Record<string, string>;
    rawNumbers?: boolean; keepsRoleKinds?: boolean; expect: string | null;
}

const fixture = JSON.parse(readFileSync(resolve(__dirname, "fixtures/component-exact.json"), "utf8")) as { cases: Case[] };

describe("component exact fixture", () => {
    it("holds both answers", () => {
        expect(fixture.cases.some(c => c.expect === null)).toBe(true);
        expect(fixture.cases.some(c => c.expect !== null)).toBe(true);
    });
    for (const c of fixture.cases) {
        it(c.name, () => {
            expect(componentExactDifference(c.saved, c.fields, c.mapping, { rawNumbers: c.rawNumbers, keepsRoleKinds: c.keepsRoleKinds })).toBe(c.expect);
        });
    }
});
