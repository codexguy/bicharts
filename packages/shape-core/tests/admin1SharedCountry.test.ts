import { describe, it, expect, beforeEach } from "vitest";
import { registerAdmin1Lookup, clearAdmin1LookupForTests, type Admin1LookupDoc } from "../src/admin1Lookup";
import { buildGeoPointColumns } from "../src/geoPoint";
import { buildProvinceIsoColumn, measureAdmin1Columns } from "../src/admin1Signals";

// A province name that fits several countries is settled by the country the table's other names share, and stays open where they share none.
const PROVINCES: Record<string, string[]> = {
    BR: ["bahia", "ceara", "parana", "pernambuco", "amazonas", "santa catarina", "federal district"],
    CO: ["antioquia", "boyaca", "narino", "amazonas"],
    AR: ["mendoza", "salta", "federal district"],
    CV: ["santa catarina"],
    RW: ["kigali", "eastern province"],
    KE: ["eastern province"],
};
const codes = Object.entries(PROVINCES).flatMap(([cc, names]) => names.map((n, i) => ({ cc, n, code: `${cc}.${i + 1}`, pid: `${cc}-${i + 1}` })));
const DOC: Admin1LookupDoc = {
    version: 1,
    cities: "salvador|BR|1|2900|-12.97|-38.50||BR-1",
    admin1: codes.map(c => `${c.code}|${c.n}|`).join("\n"),
    crosswalk: codes.map(c => `${c.code}|${c.pid}`).join("\n"),
};
const id = (cc: string, name: string) => codes.find(c => c.cc === cc && c.n === name)!.pid;
const place = (names: string[], country?: string) => buildProvinceIsoColumn(names.map(province => ({ province, country })), { provinceKind: "admin1-name" });
const BRAZIL = ["Bahia", "Ceará", "Paraná", "Pernambuco", "Amazonas", "Santa Catarina", "Federal District"];

describe("a province name that fits several countries", () => {
    beforeEach(() => { clearAdmin1LookupForTests(); registerAdmin1Lookup(DOC); });

    it("goes to the country every clear name shares, as with a country column", () => {
        const alone = place(BRAZIL);
        expect(alone.iso).toEqual(place(BRAZIL, "Brazil").iso);
        expect(alone.unmatched).toEqual([]);
        expect(alone.matchedRows).toBe(7);
        expect(alone.shared).toBeUndefined();
    });

    it("counts as a match when the column is measured", () => {
        const s = measureAdmin1Columns([{ name: "State" }], BRAZIL.map(b => [b])).get(0)!;
        expect(s).toMatchObject({ kind: "admin1-name", matchPct: 100, regionCount: 7, countryCount: 1 });
        expect(s.ambiguous).toBeUndefined();
    });

    it("stays unmatched where the clear names are of two countries", () => {
        const two = place([...BRAZIL, "Antioquia"]);
        expect(two.unmatched).toEqual(["Amazonas", "Santa Catarina", "Federal District"]);
        expect(two.iso[7]).toBe(id("CO", "antioquia"));
    });

    it("stays unmatched where an open name isn't in that country: the table holds another one", () => {
        expect(place(["Bahia", "Ceará", "Paraná", "Pernambuco", "Amazonas", "Eastern Province"]).unmatched).toEqual(["Amazonas", "Eastern Province"]);
    });

    it("stays unmatched where too few names are clear", () => {
        expect(place(["Kigali", "Eastern Province"]).unmatched).toEqual(["Eastern Province"]);
        expect(place(["Bahia", "Ceará", "Amazonas"]).unmatched).toEqual(["Amazonas"]);
        expect(place(["Bahia", "Bahia", "Bahia", "Amazonas"]).unmatched, "one name three times is one name").toEqual(["Amazonas"]);
        expect(place(["Bahia", "Ceará", "Paraná", "Amazonas", "Santa Catarina", "Federal District"]).unmatched, "no more clear names than open ones").toHaveLength(3);
    });

    it("stays unmatched where the map doesn't know as many names as it is sure of", () => {
        const known = ["Bahia", "Ceará", "Paraná", "Pernambuco", "Amazonas"];
        expect(place([...known, "North", "South", "Inland"]).iso[4]).toBe(id("BR", "amazonas"));
        expect(place([...known, "North", "South", "Inland", "Coast"]).iso[4]).toBeNull();
    });

    it("leaves a row's own country the last word", () => {
        const rows = [...BRAZIL.map(province => ({ province, country: null as string | null })), { province: "Amazonas", country: "Brazil" }];
        expect(buildProvinceIsoColumn(rows, { provinceKind: "admin1-name" }).matchedRows).toBe(8);
        rows[7] = { province: "Amazonas", country: "Colombia" };
        const r = buildProvinceIsoColumn(rows, { provinceKind: "admin1-name" });
        expect(r.iso[7]).toBe(id("CO", "amazonas"));
        expect(r.iso[4], "a second country in the table leaves the name open").toBeNull();
    });
});

describe("a bubble map placed by province names", () => {
    beforeEach(() => {
        clearAdmin1LookupForTests();
        registerAdmin1Lookup({ ...DOC, centers: codes.map((c, i) => `${c.pid}|${-60 + i}|${-10 + i / 2}`).join("\n") } as Admin1LookupDoc);
    });

    it("places a name several countries have in the one the others share, and leaves it open where they share none", () => {
        const at = (names: string[], country?: string) => buildGeoPointColumns(names.map(state => ({ state, country })), "world" as any);
        const alone = at(BRAZIL), named = at(BRAZIL, "Brazil");
        expect(alone.lat).toEqual(named.lat);
        expect(alone.lat.every(v => v !== null)).toBe(true);
        expect(at([...BRAZIL, "Antioquia"]).lat[4]).toBeNull();
    });
});
