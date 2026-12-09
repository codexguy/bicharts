import { describe, it, expect } from "vitest";
import { countryFlagColumns } from "../src/countryFlags";

// WHICH COLUMNS ARE COUNTRY COLUMNS, for a picture beside the name. The rule is strict on purpose: a column gets flags
// only when EVERY non-blank distinct value resolves to a country, so a column with "Other" or "Europe" in it gets none
// rather than flags beside some rows and not others; and only when the column reads as a country column at all, so a
// short roster of names that happen to be countries, or a column of state codes that collide with country codes, gets
// none either.
const col = (name: string, isMeasure = false) => ({ name, isMeasure });

describe("countryFlagColumns", () => {
    it("a column of country names maps each name to its two-letter code", () => {
        const rows = [["Canada", 1], ["United States", 2], ["Germany", 3], ["Japan", 4], ["Brazil", 5], ["Canada", 6]];
        const got = countryFlagColumns([col("Country"), col("Sales", true)], rows);
        expect(Object.keys(got)).toEqual(["Country"]);
        expect(got.Country).toEqual({ Canada: "CA", "United States": "US", Germany: "DE", Japan: "JP", Brazil: "BR" });
    });

    it("code-only cells resolve too, three-letter and two-letter", () => {
        const a3 = countryFlagColumns([col("Country")], [["CAN"], ["USA"], ["DEU"], ["FRA"], ["JPN"]]);
        expect(a3.Country).toEqual({ CAN: "CA", USA: "US", DEU: "DE", FRA: "FR", JPN: "JP" });
        const a2 = countryFlagColumns([col("Country code")], [["CA"], ["US"], ["DE"], ["FR"], ["JP"], ["BR"]]);
        expect(a2["Country code"]).toEqual({ CA: "CA", US: "US", DE: "DE", FR: "FR", JP: "JP", BR: "BR" });
    });

    it("one value that does not resolve takes the whole column's flags away", () => {
        const rows = [["Canada"], ["United States"], ["Germany"], ["Japan"], ["Brazil"], ["Other"]];
        expect(countryFlagColumns([col("Country")], rows)).toEqual({});
        const region = [["Canada"], ["France"], ["Germany"], ["Japan"], ["Brazil"], ["Europe"]];
        expect(countryFlagColumns([col("Country")], region)).toEqual({});
    });

    it("blank cells are not values: the rest keep their flags and the blank has no entry", () => {
        const rows = [["Canada"], [null], [""], ["  "], ["Germany"], ["Japan"], ["Brazil"], ["France"]];
        const got = countryFlagColumns([col("Country")], rows);
        expect(got.Country).toEqual({ Canada: "CA", Germany: "DE", Japan: "JP", Brazil: "BR", France: "FR" });
    });

    it("a state column is not a country column, by name or by code", () => {
        const names = [["California"], ["Texas"], ["Georgia"], ["New York"], ["Florida"], ["Ohio"]];
        expect(countryFlagColumns([col("State")], names)).toEqual({});
        const codes = [["CA"], ["DE"], ["IN"], ["MA"], ["GA"], ["AL"]];
        expect(countryFlagColumns([col("State")], codes)).toEqual({});
    });

    it("a short roster of names that happen to be countries is not a country column", () => {
        expect(countryFlagColumns([col("Name")], [["Chad"], ["Jordan"], ["Georgia"]])).toEqual({});
    });

    it("measures and the host's own columns are never country columns", () => {
        const rows = [["CAN", "CAN", "CAN", 0], ["USA", "USA", "USA", 1], ["DEU", "DEU", "DEU", 2], ["FRA", "FRA", "FRA", 3], ["JPN", "JPN", "JPN", 4]];
        const got = countryFlagColumns([col("Country"), col("Code", true), col("__geoIso__"), col("__rowIdx__")], rows);
        expect(Object.keys(got)).toEqual(["Country"]);
    });

    it("two country columns each get their flags", () => {
        const rows = [["Canada", "Mexico"], ["United States", "Canada"], ["Germany", "France"], ["Japan", "China"], ["Brazil", "Argentina"]];
        const got = countryFlagColumns([col("Origin country"), col("Destination country")], rows);
        expect(Object.keys(got).sort()).toEqual(["Destination country", "Origin country"]);
        expect(got["Destination country"].Mexico).toBe("MX");
    });

    it("a free-text column far wider than the world's countries is not read at all", () => {
        const rows: unknown[][] = [];
        for (let i = 0; i < 2000; i++) rows.push(["note " + i]);
        expect(countryFlagColumns([col("Comment")], rows)).toEqual({});
    });
});
