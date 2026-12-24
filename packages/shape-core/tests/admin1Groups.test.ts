import { describe, it, expect, beforeEach } from "vitest";
import { registerAdmin1Lookup, clearAdmin1LookupForTests, provinceGroup, provinceIdForIsoCode, isKnownProvinceId, provinceCenter } from "../src/admin1Lookup";
import { buildProvinceIsoColumn } from "../src/admin1Signals";

// One division that is several whole shapes (England), and one shape several divisions share (Katanga, since split).
const DOC = {
    version: 1,
    cities: ["leeds|GB|ENG|536|53.8|-1.55||GB-X-york", "kolwezi|CD|LU|418|-10.7|25.47||CD-KA", "lubumbashi|CD|HK|1786|-11.66|27.48||CD-KA"].join("\n"),
    admin1: ["GB.ENG|england|", "GB.SCT|scotland|", "GB.GLA|greater london|", "CD.HK|haut katanga|upper katanga", "CD.LU|lualaba|", "CD.KN|kinshasa|"].join("\n"),
    crosswalk: ["CD.HK|CD-KA", "CD.LU|CD-KA", "CD.KN|CD-KN", "GB.GLA|GB-X-london"].join("\n"),
    groups: "GB-G-eng|England|GB.ENG|GB-ENG|-1.5|52.9|GB-X-york;GB-X-london",
};
const join = (values: string[], kind = "admin1-name", more: object[] = []) =>
    buildProvinceIsoColumn([...values.map(province => ({ province })), ...more], { provinceKind: kind });

describe("a name that means several whole shapes", () => {
    beforeEach(() => { clearAdmin1LookupForTests(); registerAdmin1Lookup(DOC as any); });

    it("joins by its name and its ISO code, as one id with its shapes", () => {
        for (const [v, kind] of [["England", "admin1-name"], ["GB-ENG", "admin1-code"]]) {
            const c = join([v], kind);
            expect(c.iso).toEqual(["GB-G-eng"]);
            expect(c.groups).toEqual({ "GB-G-eng": { name: "England", members: ["GB-X-york", "GB-X-london"] } });
            expect(c.shared).toBeUndefined();
        }
        expect(provinceIdForIsoCode("gb-eng")).toBe("GB-G-eng");
        expect(isKnownProvinceId("GB-G-eng")).toBe(true);
        expect(provinceCenter("GB-G-eng")).toBeTruthy();
    });

    it("keeps a shape inside it apart, and leaves a name with no shape uncounted as placed", () => {
        const c = join(["England", "Greater London", "Scotland"]);
        expect(c.iso).toEqual(["GB-G-eng", "GB-X-london", null]);
        expect(c.unmatched).toEqual(["Scotland"]);
    });

    it("reports nothing extra for ordinary provinces, or a lookup that has no groups", () => {
        expect(join(["Kinshasa"])).not.toHaveProperty("groups");
        clearAdmin1LookupForTests();
        registerAdmin1Lookup({ ...DOC, groups: undefined } as any);
        expect(join(["England"]).iso).toEqual([null]);
        expect(provinceGroup("GB-G-eng")).toBeNull();
    });
});

describe("a shape several divisions share", () => {
    beforeEach(() => { clearAdmin1LookupForTests(); registerAdmin1Lookup(DOC as any); });

    it("names each division once, however often and however it is spelled", () => {
        expect(join(["Haut-Katanga", "Lualaba", "Upper Katanga", "Haut-Katanga", "Kinshasa"]).shared).toEqual({ "CD-KA": ["Haut-Katanga", "Lualaba"] });
    });

    it("is not shared by one division, or by the cities rolled into it", () => {
        expect(join(["Lualaba", "Lualaba"]).shared).toBeUndefined();
        expect(join(["Lualaba"], "admin1-name", [{ city: "Lubumbashi", country: "CD" }]).shared).toBeUndefined();
    });

    // Katanga is no division today, so its row is the whole. Volta still is one, on a shape it shares with Oti. Dubay is Dubai.
    const SPLIT = { ...DOC,
        admin1: [DOC.admin1, "CD.~KA|katanga|", "GH.08|volta|", "GH.16|oti|", "AE.03|dubai|", "AE.~DU|dubay|", "LB.10|bekaa|", "LB.11|baalbek hermel|", "LB.~BI|beqaa|"].join("\n"),
        crosswalk: [DOC.crosswalk, "CD.~KA|CD-KA", "GH.08|GH-TV", "GH.16|GH-TV", "AE.03|AE-DU", "AE.~DU|AE-DU", "LB.10|LB-BI", "LB.11|LB-BI", "LB.~BI|LB-BI"].join("\n"), isoCodes: ["CD-HK|CD-KA", "CD-LU|CD-KA"].join("\n") };
    const split = (values: string[], kind?: string) => { clearAdmin1LookupForTests(); registerAdmin1Lookup(SPLIT as any); const { shared, wholes } = join(values, kind); return { shared, wholes }; };

    it("says which of the names is the whole, by name and by its retired code", () => {
        expect(split(["Lualaba", "Katanga"])).toEqual({ shared: { "CD-KA": ["Lualaba", "Katanga"] }, wholes: { "CD-KA": "Katanga" } });
        expect(split(["cd-ka", "CD-HK", "CD-KA"], "admin1-code")).toEqual({ shared: { "CD-KA": ["cd-ka", "CD-HK"] }, wholes: { "CD-KA": "cd-ka" } });
        expect(split(["Lualaba", "Haut-Katanga"]).wholes).toBeUndefined();
        expect(split(["Katanga", "Katanga"])).toEqual({ shared: undefined, wholes: undefined });
    });

    it("never calls a division of today the whole because the shape has its name", () => {
        expect(split(["Volta", "Oti"])).toEqual({ shared: { "GH-TV": ["Volta", "Oti"] }, wholes: undefined });
        expect(split(["Beqaa", "Baalbek-Hermel"])).toEqual({ shared: { "LB-BI": ["Beqaa", "Baalbek-Hermel"] }, wholes: undefined });
    });

    it("counts the map's own spelling of its one division once", () => {
        expect(split(["Dubai", "Dubay"])).toEqual({ shared: undefined, wholes: undefined });
    });
});
