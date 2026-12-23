import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { registerAdmin1Lookup, clearAdmin1LookupForTests, provinceCenter, provinceIdForIsoCode, isKnownProvinceId, resolveProvinceValue, type Admin1LookupDoc } from "../src/admin1Lookup";
import { buildProvinceIsoColumn, measureAdmin1Columns } from "../src/admin1Signals";

// A CODE IN THE DATA IS NOT A SHAPE'S ID. ISO reissues codes and the shapes keep the ids they were built with, so a map
// keyed by code drew East Azerbaijan's value on Ardabil, Moscow's on the region around it, and nothing for New South Wales.
const DOC: Admin1LookupDoc = {
    version: 1, cities: "",
    admin1: ["IR.33|east azerbaijan|", "IR.32|ardabil|", "RU.48|moscow|", "RU.47|moscow oblast|", "AU.02|new south wales|", "MA.~04|oriental|"].join("\n"),
    crosswalk: ["IR.33|IR-01", "IR.32|IR-03", "RU.48|RU-MOS", "RU.47|RU-MOW", "AU.02|AU-X-new-south-wales", "MA.~04|MA-04"].join("\n"),
    centers: ["IR-01|46.3|38", "IR-03|48.3|38.2", "MA-04|-2|33"].join("\n"),
    isoCodes: ["IR-03|IR-01", "IR-24|IR-03", "RU-MOW|RU-MOS", "RU-MOS|RU-MOW", "AU-NSW|AU-X-new-south-wales", "MA-02|MA-04", "MA-04|"].join("\n"),
};

describe("a province code means the province ISO gives it to today", () => {
    beforeEach(() => { clearAdmin1LookupForTests(); registerAdmin1Lookup(DOC); });
    afterAll(() => clearAdmin1LookupForTests());

    it("a code and its own name reach the same shape", () => {
        for (const [code, name] of [["IR-03", "East Azerbaijan"], ["IR-24", "Ardabil"], ["RU-MOW", "Moscow"], ["RU-MOS", "Moscow Oblast"], ["AU-NSW", "New South Wales"], ["MA-02", "Oriental"]])
            expect(resolveProvinceValue(code), code).toEqual(resolveProvinceValue(name));
        expect(provinceIdForIsoCode(" au-nsw ")).toBe("AU-X-new-south-wales");
    });

    it("a code whose area isn't drawn matches nothing, never the shape that has it as an id", () => {
        expect(provinceIdForIsoCode("MA-04")).toBeNull();
        expect(isKnownProvinceId("MA-04")).toBe(false);
        expect(resolveProvinceValue("MA-04")).toEqual({ status: "unmatched" });
    });

    it("a code the table doesn't list is its own shape's id, and a shape's center is still found by its id", () => {
        expect(provinceIdForIsoCode("IR-01")).toBe("IR-01");
        expect(provinceIdForIsoCode("XX-1")).toBeNull();
        expect([provinceCenter("IR-03"), provinceCenter("MA-04")]).toEqual([[48.3, 38.2], [-2, 33]]);
    });

    it("a map's join column carries the shape's id as the geometry spells it", () => {
        const c = buildProvinceIsoColumn([{ province: "IR-03" }, { province: "AU-NSW" }, { province: "MA-04" }], { provinceKind: "admin1-code" });
        expect(c.iso).toEqual(["IR-01", "AU-X-new-south-wales", null]);
        expect(c.unmatched).toEqual(["MA-04"]);
    });

    it("a column of codes that had no shape is now read as province codes", () => {
        const s = measureAdmin1Columns([{ name: "Code" } as any, { name: "Sales", isMeasure: true } as any], [["AU-NSW", 1], ["IR-24", 2], ["RU-MOW", 3]]).get(0);
        expect(s).toMatchObject({ kind: "admin1-code", matchPct: 100, regionCount: 3 });
    });

    it("a lookup served before the table existed still reads a code as an id", () => {
        clearAdmin1LookupForTests(); const { isoCodes: _, ...old } = DOC; registerAdmin1Lookup(old);
        expect([provinceIdForIsoCode("IR-03"), provinceIdForIsoCode("AU-NSW")]).toEqual(["IR-03", null]);
    });
});
