import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { matchComponentRoles, type ComponentRole, type FieldInfo } from "../src/index";

// Which number may play which role, as a shared contract with the server's port (component-role-match.json's companion).

interface Case {
    name: string; rawNumbers?: boolean; roles: ComponentRole[]; fields: FieldInfo[];
    expect: { outcome: string; mapping: Record<string, string>; reasons?: Record<string, string>; choices?: Record<string, string[]>; missing?: string[] };
}

const fixture = JSON.parse(readFileSync(resolve(__dirname, "fixtures/component-role-numbers.json"), "utf8")) as { cases: Case[] };

describe("component role numbers fixture", () => {
    for (const c of fixture.cases) {
        it(c.name, () => {
            const r = matchComponentRoles(c.roles, c.fields, { rawNumbers: c.rawNumbers });
            expect({ outcome: r.outcome, mapping: r.mapping }).toEqual({ outcome: c.expect.outcome, mapping: c.expect.mapping });
            if (r.outcome === "missing") expect(r.missing.map(m => m.name)).toEqual(c.expect.missing);
            else expect(r.reasons).toEqual(c.expect.reasons);
            if (r.outcome === "choose") expect(r.choices).toEqual(c.expect.choices);
        });
    }
});
