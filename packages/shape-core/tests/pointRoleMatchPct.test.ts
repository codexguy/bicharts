import { describe, it, expect, beforeEach } from "vitest";
import { registerAdmin1Lookup, clearAdmin1LookupForTests, type Admin1LookupDoc } from "../src/admin1Lookup";
import { IndexedText } from "../src/indexedText";
import { pointRoleMatchPct, resolvePointRoles } from "../src/geoPointRoles";
import { ROLE_MATCH_PCT } from "../src/matchQuality";
import type { LLMColumnWithValue } from "../src/models";

// The profile carries the HOST's own match percent for a state/province or ZIP column, so the server can refuse a point
// map the host would then fail to place (a continent bubble map offered on India's states drew a blank canvas).

// India's 36 states and union territories as a gallery dataset names them; the lookup here knows 34 of them, the way the
// hosted one misses two long union-territory names. 34 / 36 = 94.4%, under the 95% role bar.
const INDIA = ["Andaman and Nicobar", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
    "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
    "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
    "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal"];
const INDIA_UNKNOWN = new Set(["Andaman and Nicobar", "Dadra and Nagar Haveli and Daman and Diu"]);
const BRAZIL = ["Acre", "Alagoas", "Amapa", "Amazonas", "Bahia", "Ceara", "Distrito Federal", "Espirito Santo", "Goias",
    "Maranhao", "Mato Grosso", "Mato Grosso do Sul", "Minas Gerais", "Para", "Paraiba", "Parana", "Pernambuco", "Piaui",
    "Rio de Janeiro", "Rio Grande do Norte", "Rio Grande do Sul", "Rondonia", "Roraima", "Santa Catarina", "Sao Paulo",
    "Sergipe", "Tocantins"];

const slug = (s: string) => s.toLowerCase();
const DOC: Admin1LookupDoc = {
    crosswalk: "",
    version: 1,
    cities: "",
    admin1: [
        ...INDIA.filter(n => !INDIA_UNKNOWN.has(n)).map((n, i) => `IN.${String(i + 1).padStart(2, "0")}|${slug(n)}|`),
        ...BRAZIL.map((n, i) => `BR.${String(i + 1).padStart(2, "0")}|${slug(n)}|`),
    ].join("\n"),
};
// Every province id the doc knows has its ISO 3166-2 code, the way the hosted build stamps it.
DOC.crosswalk = DOC.admin1.split("\n").map(l => l.split("|")[0]).map(id => `${id}|${id.replace(".", "-")}`).join("\n");

function profile(stateCol: string, values: Array<string | number>, isMeasure = false) {
    const t = new IndexedText();
    t.setColumns([{ name: stateCol, dataType: typeof values[0] === "number" ? "Int64" : "String", isMeasure } as LLMColumnWithValue,
                  { name: "Value", dataType: "Decimal", isMeasure: true } as LLMColumnWithValue]);
    values.forEach((v, i) => t.addRow([v, i + 1]));
    return t.getColumnsWithStats("10").find(c => c.name === stateCol)!;
}

describe("pointRoleMatchPct - the host's own match percent on the profile", () => {
    beforeEach(() => { clearAdmin1LookupForTests(); registerAdmin1Lookup(DOC); });

    it("India's states: 94.4, under the role bar, and the host refuses the same column as a state role", () => {
        const c = profile("State", INDIA);
        expect(c.geoKind).toBe("admin1-name");
        expect(c.pointRoleMatchPct).toBe(94.4);
        expect(c.pointRoleMatchPct!).toBeLessThan(ROLE_MATCH_PCT);
        const res = resolvePointRoles(["State"], INDIA.map(s => ({ State: s, Value: 1 })), { state: "State" });
        expect(res.bind?.state).toBeUndefined();
        expect(res.facts.some(f => f.kind === "refused" && f.role === "state")).toBe(true);
    });

    it("Brazil's states: 100, and the host accepts the same column as a state role", () => {
        const c = profile("State", BRAZIL);
        expect(c.geoKind).toBe("admin1-name");
        expect(c.pointRoleMatchPct).toBe(100);
        const res = resolvePointRoles(["State"], BRAZIL.map(s => ({ State: s, Value: 1 })), { state: "State" });
        expect(res.bind?.state).toBe("State");
    });

    it("US state codes from the bundled table carry it too", () => {
        const c = profile("StateCode", ["CA", "TX", "NY", "WA", "FL", "IL", "OH", "GA"]);
        expect(c.geoKind).toBe("us-state-code");
        expect(c.pointRoleMatchPct).toBe(100);
    });

    it("a numeric Revenue column the caller declared a measure carries no geo kind and so no point-role percent", () => {
        const c = profile("Revenue", [10234, 20871, 33512, 41290, 55008, 60911, 72345, 81002], true);
        expect(c.geoKind).toBeFalsy();
        expect(c.pointRoleMatchPct).toBeUndefined();
    });

    it("is absent on every kind that is not a state/province or ZIP kind (the server reads absent as unknown)", () => {
        expect(pointRoleMatchPct("country-name", ["France", "Germany"])).toBeUndefined();
        expect(pointRoleMatchPct("us-county-fips", ["06037"])).toBeUndefined();
        expect(pointRoleMatchPct(undefined, ["CA"])).toBeUndefined();
        const c = profile("Country", ["France", "Germany", "Spain", "Italy", "Poland", "Austria", "Belgium", "Sweden"]);
        expect(c.geoKind).toMatch(/^country/);
        expect(c.pointRoleMatchPct).toBeUndefined();
    });

    it("a ZIP column reads zipMatchPct", () => {
        expect(pointRoleMatchPct("us-zip5", ["02134", "10001", "90210", "60601"])).toBe(100);
        expect(pointRoleMatchPct("us-zip5", ["02134", "10001", "90210", "hello"])).toBe(75);
    });
});
