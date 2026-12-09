// WHICH COLUMNS ARE COUNTRY COLUMNS, for a host that draws a small flag beside a country's name in a table cell.
//
// One rule for every host, so a table never has flags in one host and not in another:
//   - the column reads as a country column at all (detectGeo: a country kind, and not a known code collision such as
//     two-letter state codes that are also country codes), and
//   - EVERY non-blank distinct value resolves to a country through the same tolerant reader the maps use (countryIso3:
//     ISO-3, ISO-2, names in every supported language, the alias overlay).
// A column with one value that does not resolve ("Other", "Europe", a total) gets NO flags: flags beside some rows and not
// others read as a defect. A blank cell (null, empty, spaces) is not a value; it simply has no entry.
//
// The answer maps each cell's text, exactly as the row holds it, to the ISO 3166-1 alpha-2 code a flag set is keyed by.
// Pure: no flag pictures here (a host pairs the codes with its flag set), no rows changed.
import { detectGeo } from "./geoDetector";
import { countryIso3, ISO2_TO_ISO3 } from "./geoCountryNames";

/** Column name -> (cell text -> ISO 3166-1 alpha-2). Only flag columns appear. */
export type CountryFlagColumns = Record<string, Record<string, string>>;

// Well above every spelling of every country a real column holds; a wider column is free text and is not read.
const MAX_DISTINCT = 600;

let iso3To2: Map<string, string> | null = null;
function a2For(iso3: string): string | null {
    if (!iso3To2) {
        iso3To2 = new Map();
        for (const [a2, a3] of ISO2_TO_ISO3) iso3To2.set(a3, a2);
    }
    return iso3To2.get(iso3) ?? null;
}

export function countryFlagColumns(
    columns: ReadonlyArray<{ name: string; isMeasure?: boolean }>,
    rows: ReadonlyArray<ReadonlyArray<unknown>>,
): CountryFlagColumns {
    const out: CountryFlagColumns = {};
    columns.forEach((c, ci) => {
        if (!c || typeof c.name !== "string" || c.isMeasure || c.name.startsWith("__")) return;
        const distinct = new Set<string>();
        for (const r of rows) {
            const v = r ? r[ci] : null;
            if (v === null || v === undefined) continue;
            if (typeof v !== "string") return;            // a number or a date is never a country's name
            if (v.trim() === "") continue;
            distinct.add(v);
            if (distinct.size > MAX_DISTINCT) return;
        }
        if (!distinct.size) return;
        const values = [...distinct];
        const geo = detectGeo(values, c.name);
        if (!geo || !/^country-/.test(geo.geoKind) || geo.geoAmbiguous) return;
        const map: Record<string, string> = {};
        for (const v of values) {
            const a3 = countryIso3(v);
            const a2 = a3 ? a2For(a3) : null;
            if (!a2) return;                                // one value that does not resolve: no flags in this column
            map[v] = a2;
        }
        out[c.name] = map;
    });
    return out;
}
