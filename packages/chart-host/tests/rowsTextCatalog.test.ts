import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { HOST_TEXT_CATALOGS, ROWS_TEXT_CATALOGS, chartHostStrings } from "../src/strings";
import { hostText } from "../src/hostText";

// THE ROWS BEHIND A MARK IN EVERY LANGUAGE. The English is read from the call sites, so a sentence added or reworded there
// without its translations fails here. A counted key carries exactly the language's plural categories.

const SRC = ["rowsPanel.ts", "selectionCardChrome.ts"].map(f => readFileSync(resolve(__dirname, "../src", f), "utf8")).join("\n");
type Value = string | Record<string, string>;
const ENGLISH: Record<string, Value> = {};
for (const m of SRC.matchAll(/"(rows\.[a-z_.]+)", (?:"([^"]*)"|\{ one: "([^"]*)", other: "([^"]*)" \})/g))
    ENGLISH[m[1]] = m[2] !== undefined ? m[2] : { one: m[3], other: m[4] };

const names = (s: string) => [...new Set(s.match(/\{[a-z][a-z0-9_]*\}/g) ?? [])].sort().join(",");
const LANGS = Object.keys(HOST_TEXT_CATALOGS).sort();

describe("the rows text catalogs", () => {
    it("reads every key off the call sites, and covers the languages the card has", () => {
        expect(Object.keys(ENGLISH).length).toBe(new Set(SRC.match(/"rows\.[a-z_.]+"/g)).size);
        expect(Object.keys(ENGLISH).length).toBeGreaterThan(25);
        expect(Object.keys(ROWS_TEXT_CATALOGS).sort()).toEqual(LANGS);
    });

    for (const lang of LANGS) {
        it(`${lang}: every key, its placeholders, the language's plural forms`, () => {
            const cat = ROWS_TEXT_CATALOGS[lang] as Record<string, Value>;
            const rules = new Intl.PluralRules(lang);
            const cats = rules.resolvedOptions().pluralCategories.slice().sort();
            expect(Object.keys(cat).sort()).toEqual(Object.keys(ENGLISH).sort());
            // A "one" form that also stands for 21 or 101 has to say the number: "the only row" would be false there.
            const oneIsOnlyOne = Array.from({ length: 300 }, (_, i) => i + 2).every(n => rules.select(n) !== "one");
            for (const [key, en] of Object.entries(ENGLISH)) {
                const v = cat[key];
                if (typeof en === "string") { expect(typeof v, key).toBe("string"); expect(names(v as string), key).toBe(names(en)); continue; }
                expect(Object.keys(v as object).sort(), key).toEqual(cats);
                for (const [form, text] of Object.entries(v as Record<string, string>)) {
                    const bare = form === "one" && oneIsOnlyOne && names(text) === names(en.one);
                    if (!bare) expect(names(text), `${key} ${form}`).toBe(names(en.other));
                }
            }
        });

        it(`${lang}: reaches the reader through chartHostStrings, beside the card's own words`, () => {
            const s = chartHostStrings(lang)!;
            expect(hostText(s, "rows.show", "Show rows")).not.toBe("Show rows");
            expect(s.get("card.pin")).toBe(HOST_TEXT_CATALOGS[lang]["card.pin"]);
            // The button on the card and the title over the list say "rows" with a number in it.
            const t = hostText(s, "rows.title", ENGLISH["rows.title"] as any, { name: "Comedy", n: "21" }, 21);
            expect(t).toContain("Comedy"); expect(t).toContain("21"); expect(t).not.toMatch(/\{|\}/);
        });
    }

    it("adds no key the other catalogs already word", () => {
        for (const lang of LANGS) expect(Object.keys(ROWS_TEXT_CATALOGS[lang]).filter(k => k in HOST_TEXT_CATALOGS[lang]), lang).toEqual([]);
    });
});
