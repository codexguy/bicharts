import { describe, it, expect } from "vitest";
import { captureComponentRoles, matchComponentRoles, rebindComponentRows, readComponentRecord, COMPONENT_RECORD_VERSION, type FieldInfo, type ComponentRecord } from "../src/index";

// A saved component re-bound onto another table by renaming its fields, never by a model call.

const BAR_BY_NAME = `
const { columns, rows } = data;
const cat = columns.findIndex(c => c.name === 'Region');
const val = columns.findIndex(c => c.name === 'Revenue');
`;
const BY_POSITION = `const m = data.columns.findIndex(c => c.isMeasure); const first = row[0];`;

const SAVED: FieldInfo[] = [
    { name: "Region", dataType: "String", isMeasure: false, distinctCount: 8 },
    { name: "Revenue", dataType: "Decimal", isMeasure: true },
    { name: "Notes", dataType: "String", isMeasure: false, distinctCount: 400 },
];

describe("captureComponentRoles", () => {
    it("marks only the columns the code reads by name as required", () => {
        const { roles, readsByPosition } = captureComponentRoles(BAR_BY_NAME, SAVED);
        expect(readsByPosition).toBe(false);
        expect(roles.map(r => [r.name, r.kind, r.required])).toEqual([
            ["Region", "category", true], ["Revenue", "measure", true], ["Notes", "category", false]]);
    });

    it("requires every column when the code reads by role or position", () => {
        const { roles, readsByPosition } = captureComponentRoles(BY_POSITION, SAVED);
        expect(readsByPosition).toBe(true);
        expect(roles.every(r => r.required)).toBe(true);
    });

    it("reads a date, or a year flagged temporal, as a temporal role", () => {
        const { roles } = captureComponentRoles("d.Day; d.Year", [
            { name: "Day", dataType: "DateTime" }, { name: "Year", dataType: "Integer", isMeasure: true, isTemporal: true }]);
        expect(roles.map(r => r.kind)).toEqual(["temporal", "temporal"]);
    });
});

describe("matchComponentRoles: the three outcomes", () => {
    const { roles } = captureComponentRoles(BAR_BY_NAME, SAVED);

    it("mapped: the same names", () => {
        const out = matchComponentRoles(roles, [{ name: "revenue", dataType: "Integer", isMeasure: true }, { name: "Region", dataType: "String" }]);
        expect(out.outcome).toBe("mapped");
        expect(out.mapping).toEqual({ Region: "Region", Revenue: "revenue" });
    });

    it("mapped: the only field of each kind, under new names", () => {
        const out = matchComponentRoles(roles, [{ name: "Country", dataType: "String" }, { name: "Sales", dataType: "Decimal", isMeasure: true }]);
        expect(out).toMatchObject({ outcome: "mapped", mapping: { Region: "Country", Revenue: "Sales" }, reasons: { Region: "kind", Revenue: "kind" } });
    });

    it("choose: two measures could play Revenue, best guess first", () => {
        const out = matchComponentRoles(roles, [
            { name: "Country", dataType: "String" },
            { name: "Units", dataType: "Integer", isMeasure: true },
            { name: "Sales", dataType: "Decimal", isMeasure: true }]);
        expect(out.outcome).toBe("choose");
        if (out.outcome !== "choose") return;
        expect(out.choices.Revenue).toEqual(["Units", "Sales"]);
        expect(out.mapping.Revenue).toBe("Units");
        expect(out.mapping.Region).toBe("Country");
    });

    it("choose: the nearest distinct count is the best guess between two categories", () => {
        const out = matchComponentRoles(roles, [
            { name: "Customer", dataType: "String", distinctCount: 900 },
            { name: "Country", dataType: "String", distinctCount: 9 },
            { name: "Sales", dataType: "Decimal", isMeasure: true }]);
        expect(out.outcome).toBe("choose");
        if (out.outcome === "choose") expect(out.choices.Region[0]).toBe("Country");
    });

    it("a matching nature settles it without a choice", () => {
        const r = captureComponentRoles("d.Place; d.Amount", [
            { name: "Place", dataType: "String", valueNature: "GeoCountry" }, { name: "Amount", dataType: "Decimal", isMeasure: true }]).roles;
        const out = matchComponentRoles(r, [
            { name: "Segment", dataType: "String" }, { name: "Nation", dataType: "String", valueNature: "GeoCountry" },
            { name: "Sales", dataType: "Decimal", isMeasure: true }]);
        expect(out).toMatchObject({ outcome: "mapped", mapping: { Place: "Nation", Amount: "Sales" }, reasons: { Place: "nature" } });
    });

    it("missing: no measure in the new table names the role", () => {
        const out = matchComponentRoles(roles, [{ name: "Country", dataType: "String" }, { name: "Segment", dataType: "String" }]);
        expect(out.outcome).toBe("missing");
        if (out.outcome === "missing") expect(out.missing.map(r => r.name)).toEqual(["Revenue"]);
    });

    it("a same-named field of the wrong kind is not taken", () => {
        const out = matchComponentRoles(roles, [{ name: "Revenue", dataType: "String" }, { name: "Region", dataType: "String" }]);
        expect(out.outcome).toBe("missing");
    });

    it("an optional role with no field is left out, not missing", () => {
        const out = matchComponentRoles(roles, [{ name: "Region", dataType: "String" }, { name: "Revenue", dataType: "Decimal", isMeasure: true }]);
        expect(out.outcome).toBe("mapped");
        expect(out.mapping).toEqual({ Region: "Region", Revenue: "Revenue" });
    });

    it("never gives one field two roles", () => {
        const r = captureComponentRoles(BY_POSITION, [{ name: "A", dataType: "Decimal", isMeasure: true }, { name: "B", dataType: "Decimal", isMeasure: true }]).roles;
        const out = matchComponentRoles(r, [{ name: "X", dataType: "Decimal", isMeasure: true }]);
        expect(out.outcome).toBe("missing");
    });
});

describe("rebindComponentRows", () => {
    it("hands the code its own column names, in the saved order, from the mapped fields", () => {
        const { roles } = captureComponentRoles(BY_POSITION, SAVED);
        const out = rebindComponentRows(roles, { Region: "Country", Revenue: "Sales", Notes: "Comment" },
            ["Sales", "Comment", "Country", "Extra"], [[10, "a", "NO", 1], [20, "b", "SE", 2]]);
        expect(out.columns).toEqual(["Region", "Revenue", "Notes"]);
        expect(out.rows).toEqual([["NO", 10, "a"], ["SE", 20, "b"]]);
    });

    it("leaves out an optional role that has no field", () => {
        const { roles } = captureComponentRoles(BAR_BY_NAME, SAVED);
        const out = rebindComponentRows(roles, { Region: "Country", Revenue: "Sales" }, ["Country", "Sales"], [["NO", 1]]);
        expect(out.columns).toEqual(["Region", "Revenue"]);
    });
});

describe("readComponentRecord", () => {
    const ok: ComponentRecord = {
        v: COMPONENT_RECORD_VERSION, name: "Regional bars", version: 1, code: BAR_BY_NAME, lang: "d3", chartType: "Bar chart",
        roles: captureComponentRoles(BAR_BY_NAME, SAVED).roles, readsByPosition: false, picture: "icon", savedAt: "2026-12-15T12:00:00Z",
    };

    it("reads a well-formed record, including after a JSON round trip", () => {
        expect(readComponentRecord(JSON.parse(JSON.stringify(ok)))).toEqual(ok);
    });

    it("refuses what it can't trust", () => {
        for (const bad of [null, "x", { ...ok, v: 2 }, { ...ok, name: " " }, { ...ok, code: "" }, { ...ok, version: 0 },
            { ...ok, roles: [] }, { ...ok, roles: [{ name: "A", dataType: "String", kind: "shape", required: true }] },
            { ...ok, picture: "photo" }, { ...ok, readsByPosition: "no" }]) {
            expect(readComponentRecord(bad)).toBeNull();
        }
    });
});
