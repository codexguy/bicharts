import { describe, it, expect } from "vitest";
import { componentSampleRows, componentPictureSeed, SAMPLE_LAST_MONTH, type ComponentRole } from "../src/index";

// A kept component is drawn on MADE-UP rows built from its roles only, never from the table it
// was made on. Same component and version -> same rows (a test can pin the picture).

const role = (name: string, kind: ComponentRole["kind"], dataType = kind === "measure" ? "Decimal" : kind === "temporal" ? "DateTime" : "String",
    extra: Partial<ComponentRole> = {}): ComponentRole => ({ name, kind, dataType, required: true, ...extra });

describe("componentSampleRows", () => {
    it("is deterministic: the same seed gives the same rows, another seed other numbers", () => {
        const roles = [role("Region", "category"), role("Revenue", "measure")];
        const a = componentSampleRows(roles, 42), b = componentSampleRows(roles, 42), c = componentSampleRows(roles, 43);
        expect(a).toEqual(b);
        expect(a.ok && c.ok && JSON.stringify(a.rows) !== JSON.stringify(c.rows)).toBe(true);
    });

    it("carries every role as a column, in the record's order", () => {
        const roles = [role("Revenue", "measure"), role("Region", "category"), role("Month", "temporal")];
        const r = componentSampleRows(roles, 1);
        expect(r.ok && r.columns).toEqual(["Revenue", "Region", "Month"]);
    });

    it("names categories A, B, C... and clamps their count to 3-8 from the recorded distinct count", () => {
        const many = componentSampleRows([role("Product", "category", "String", { distinctCount: 400 }), role("Units", "measure")], 7);
        const few = componentSampleRows([role("Product", "category", "String", { distinctCount: 2 }), role("Units", "measure")], 7);
        expect(many.ok && many.rows.map(r => r[0])).toEqual(["A", "B", "C", "D", "E", "F", "G", "H"]);
        expect(few.ok && few.rows.map(r => r[0])).toEqual(["A", "B", "C"]);
    });

    it("makes 12 months ending at a FIXED month, never today", () => {
        const r = componentSampleRows([role("Month", "temporal"), role("Sales", "measure")], 3);
        if (!r.ok) throw new Error("expected rows");
        const months = r.rows.map(x => (x[0] as Date).toISOString().slice(0, 7));
        expect(months.length).toBe(12);
        expect(months[11]).toBe(SAMPLE_LAST_MONTH);
    });

    it("crosses categories with periods, and a second category nests 2-3 children under each parent", () => {
        const r = componentSampleRows([role("Region", "category", "String", { distinctCount: 3 }), role("City2", "category"), role("Month", "temporal"), role("Sales", "measure")], 5);
        if (!r.ok) throw new Error("expected rows");
        const parents = new Set(r.rows.map(x => x[0]));
        expect([...parents]).toEqual(["A", "B", "C"]);
        for (const p of parents) {
            const kids = new Set(r.rows.filter(x => x[0] === p).map(x => x[1] as string));
            expect(kids.size).toBeGreaterThanOrEqual(2);
            expect(kids.size).toBeLessThanOrEqual(3);
            for (const k of kids) expect(k.startsWith(p as string)).toBe(true);
            for (const k of kids) expect(r.rows.filter(x => x[1] === k).length).toBe(12);
        }
    });

    it("gives positive numbers, whole for an Integer measure, and a different shape for a second measure", () => {
        const r = componentSampleRows([role("Month", "temporal"), role("Revenue", "measure"), role("Orders", "measure", "Integer")], 9);
        if (!r.ok) throw new Error("expected rows");
        for (const x of r.rows) { expect(x[1] as number).toBeGreaterThan(0); expect(Number.isInteger(x[2])).toBe(true); expect(x[2] as number).toBeGreaterThan(0); }
        const norm = (i: number) => { const v = r.rows.map(x => x[i] as number); const m = Math.max(...v); return v.map(n => n / m); };
        const a = norm(1), b = norm(2);
        expect(a.some((v, i) => Math.abs(v - b[i]) > 0.15)).toBe(true);
    });

    it("refuses a required role it can't fake honestly (geography, images, free text): the card shows the type's icon", () => {
        for (const name of ["Country", "Latitude", "postal_code", "ImageUrl", "CustomerComment"]) {
            const r = componentSampleRows([role(name, "category"), role("Sales", "measure")], 1);
            expect(r.ok).toBe(false);
            if (!r.ok) expect(r.role).toBe(name);
        }
    });

    it("fills a role the code never reads, whatever its name", () => {
        const r = componentSampleRows([role("Region", "category"), role("Country", "category", "String", { required: false }), role("Sales", "measure")], 1);
        expect(r.ok).toBe(true);
    });

    it("never carries a value from anywhere but the roles: no column names leak into the values", () => {
        const r = componentSampleRows([role("SecretClientName", "category"), role("Margin", "measure")], 11);
        if (!r.ok) throw new Error("expected rows");
        expect(JSON.stringify(r.rows)).not.toContain("Secret");
    });
});

describe("componentPictureSeed", () => {
    it("is stable per (component, version) and differs between versions", () => {
        expect(componentPictureSeed(17, 3)).toBe(componentPictureSeed(17, 3));
        expect(componentPictureSeed(17, 3)).not.toBe(componentPictureSeed(17, 4));
    });
});
