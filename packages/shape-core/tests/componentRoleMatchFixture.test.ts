import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { matchComponentRoles, type ComponentRole, type FieldInfo } from "../src/index";

// THE ROLE MATCH AS A SHARED CONTRACT. A server that lists kept charts maps fields the way a host does before it draws one,
// with its own port of matchComponentRoles. Both suites run this one file, so a change to the matcher that its port lacks
// (or the reverse) fails a suite instead of a list that promises one mapping and a draw that uses another.

interface Case {
    name: string;
    roles: ComponentRole[];
    fields: FieldInfo[];
    expect: { outcome: string; mapping: Record<string, string>; reasons?: Record<string, string>;
              choices?: Record<string, string[]>; missing?: string[] };
}

const fixture = JSON.parse(readFileSync(resolve(__dirname, "fixtures/component-role-match.json"), "utf8")) as { cases: Case[] };

describe("component role match fixture", () => {
    it("covers every outcome", () => {
        const kinds = new Set(fixture.cases.map(c => c.expect.outcome));
        expect([...kinds].sort()).toEqual(["choose", "mapped", "missing"]);
    });

    for (const c of fixture.cases) {
        it(c.name, () => {
            const r = matchComponentRoles(c.roles, c.fields);
            expect(r.outcome).toBe(c.expect.outcome);
            expect(r.mapping).toEqual(c.expect.mapping);
            if (r.outcome === "missing") expect(r.missing.map(m => m.name)).toEqual(c.expect.missing);
            else expect(r.reasons).toEqual(c.expect.reasons);
            if (r.outcome === "choose") expect(r.choices).toEqual(c.expect.choices);
        });
    }
});
