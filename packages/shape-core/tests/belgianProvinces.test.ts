import { describe, it, expect, beforeAll, afterAll } from "vitest";
import * as fs from "node:fs";
import { registerAdmin1Lookup, clearAdmin1LookupForTests } from "../src/admin1Lookup";
import { buildProvinceIsoColumn, measureAdmin1Columns } from "../src/admin1Signals";
import { buildGeoPointColumns } from "../src/geoPoint";

// Read from the served lookup, which is far too big to keep here (BIC_ADMIN1_LOOKUP=<path to a served admin1 lookup>).
const HOSTED = process.env.BIC_ADMIN1_LOOKUP;
const doc = HOSTED && fs.existsSync(HOSTED) ? JSON.parse(fs.readFileSync(HOSTED, "utf8")) : null;

const FRENCH = "Anvers;Brabant flamand;Brabant wallon;Flandre-Occidentale;Flandre-Orientale;Hainaut;Liège;Limbourg;Luxembourg;Namur".split(";");
const DUTCH = "Antwerpen;Vlaams-Brabant;Waals-Brabant;West-Vlaanderen;Oost-Vlaanderen;Henegouwen;Luik;Limburg;Luxemburg;Namen".split(";");
const ENGLISH = "Antwerp;Flemish Brabant;Walloon Brabant;West Flanders;East Flanders;Hainaut;Liège;Limburg;Luxembourg;Namur".split(";");
const GERMAN = "Antwerpen;Flämisch-Brabant;Wallonisch-Brabant;Westflandern;Ostflandern;Hennegau;Lüttich;Limburg;Luxemburg;Namur".split(";");

describe.skipIf(!doc)("Belgian provinces, which the map doesn't draw", () => {
    beforeAll(() => { clearAdmin1LookupForTests(); registerAdmin1Lookup(doc); });
    afterAll(() => clearAdmin1LookupForTests());
    const join = (names: string[], country: string | null = null) => buildProvinceIsoColumn(names.map(province => ({ province, country })), { provinceKind: "admin1-name" });
    it.each([["French", FRENCH], ["Dutch", DUTCH], ["English", ENGLISH], ["German", GERMAN]] as const)(
        "never puts the province of Luxembourg on the country, nor Limburg on the Dutch province (%s names)", (_, names) => {
            const r = join([...names]);
            expect(r.iso).toEqual(names.map(() => null));
            expect(r.unmatched).toEqual(names);
        });

    it("does the same for the five Walloon provinces alone, and for names that say Province", () => {
        expect(join(["Hainaut", "Liège", "Luxembourg", "Namur", "Brabant wallon"]).iso).toEqual([null, null, null, null, null]);
        expect(join(["Province de Namur", "Province de Liège", "Luxembourg"]).iso).toEqual([null, null, null]);
    });

    it("puts no bubble on the country either", () => {
        const at = buildGeoPointColumns(["Hainaut", "Namur", "Luxembourg", "Limburg"].map(state => ({ state })), "world", "europe");
        expect(at.lat).toEqual([null, null, null, null]);
        expect(at.unmatched).toEqual(["Hainaut", "Namur", "Luxembourg", "Limburg"]);
        const byCity = buildGeoPointColumns([["Mons", "Hainaut"], ["Namur", "Namur"], ["Arlon", "Luxembourg"]].map(([city, state]) => ({ city, state })), "world", "europe");
        expect(byCity.precisions[2]).toBe("city");      // Arlon is a Belgian town: its row was turned away for lying outside the country Luxembourg
    });

    it("doesn't count the two names as matched when it asks whether a column holds provinces", () => {
        const seen = (names: string[]) => measureAdmin1Columns([{ name: "Province" }], names.map(n => [n])).get(0);
        expect(seen(ENGLISH)?.regionCount ?? 0).toBe(0);
        expect(seen(["Limburg", "Noord-Brabant", "Gelderland", "Utrecht"])?.regionCount).toBe(4);
    });

    it("keeps both names where the rows beside them aren't Belgian provinces", () => {
        expect(join(["Luxembourg"]).iso).toEqual(["LU-L"]);
        expect(join(["Luxembourg", "Diekirch", "Grevenmacher"]).iso).toEqual(["LU-L", "LU-D", "LU-G"]);
        expect(join(["Limburg", "Noord-Brabant", "Gelderland", "Utrecht"]).iso).toEqual(["NL-LI", "NL-NB", "NL-GE", "NL-UT"]);
        expect(join(["Bruxelles", "Wallonie", "Luxembourg"]).iso[2]).toBe("LU-L");     // Belgium's regions, not its provinces
    });

    it("needs only one Belgian province where a region of Belgium, or both shared names, stand beside it", () => {
        const colored = (names: string[]) => names.filter((_, i) => join(names).iso[i] !== null);
        expect(colored(["Antwerp", "Brussels", "Limburg"])).toEqual(["Brussels"]);
        expect(colored(["Namur", "Bruxelles-Capitale", "Luxembourg"])).toEqual(["Bruxelles-Capitale"]);
        expect(colored(["Antwerpen", "Limburg", "Luxemburg"])).toEqual([]);
        expect(colored(["Hainaut", "Vlaanderen", "Limbourg"])).toEqual(["Vlaanderen"]);
        expect(colored(["Antwerp", "Utrecht", "Gelderland", "Limburg"])).toEqual(["Utrecht", "Gelderland", "Limburg"]);     // one Belgian name among Dutch ones
        expect(colored(["Flanders", "Wallonia", "Limburg", "Luxembourg"])).toEqual(["Flanders", "Wallonia", "Limburg", "Luxembourg"]);
    });

    it("still goes by the country where a row names it", () => {
        const names = ["Hainaut", "Namur", "Luxembourg", "Limburg"], countries = ["Belgium", "Belgium", "Luxembourg", "Netherlands"];
        expect(buildProvinceIsoColumn(names.map((province, i) => ({ province, country: countries[i] })), { provinceKind: "admin1-name" }).iso).toEqual([null, null, "LU-L", "NL-LI"]);
    });
});
