import { describe, it, expect } from "vitest";
import { DIACRITIC_RANGES, DIACRITIC_UNICODE_VERSION, stripDiacritics } from "../src/diacritics";
import { normalizePlaceName } from "../src/geoCountryNames";
import { looseNameKey } from "../src/knownNameKey";
import { normalizeMonthKey } from "../src/monthNames";

// A name keys the same on every runtime. The keys used to strip the live \p{Diacritic} class, which follows the runtime's
// Unicode version: three Hebrew points (U+05A2, U+05C5, U+05C7) joined Diacritic in Unicode 17, so "aׅb" keyed "ab"
// on Node 26 and "a b" on Node 24, and the gazetteer tables keyed by the generator's fixed list missed on one of them.

describe("the diacritic table", () => {
    it("is sorted, disjoint and well formed", () => {
        let prev = -1;
        for (const [lo, hi] of DIACRITIC_RANGES) {
            expect(lo).toBeGreaterThan(prev);
            expect(hi).toBeGreaterThanOrEqual(lo);
            expect(hi).toBeLessThanOrEqual(0x10ffff);
            prev = hi;
        }
    });

    it("equals the runtime's own property when the runtime is on the table's Unicode version", () => {
        const runtime = (process.versions as Record<string, string | undefined>).unicode;
        if (runtime !== DIACRITIC_UNICODE_VERSION) return;   // other runtimes are what the fixed table is for
        const live: Array<[number, number]> = [];
        let lo = -1, prev = -2;
        for (let cp = 0; cp <= 0x10ffff; cp++) {
            if (cp >= 0xd800 && cp <= 0xdfff) continue;
            if (!/\p{Diacritic}/u.test(String.fromCodePoint(cp))) continue;
            if (cp === prev + 1) { prev = cp; continue; }
            if (lo >= 0) live.push([lo, prev]);
            lo = prev = cp;
        }
        live.push([lo, prev]);
        expect(DIACRITIC_RANGES.map(r => [r[0], r[1]])).toEqual(live);
    });

    it("strips the marks and keeps everything else", () => {
        expect(stripDiacritics("Hà Nội")).toBe("Ha Noi");
        expect(stripDiacritics("Hawaiʻi")).toBe("Hawaii");
        expect(stripDiacritics("plain ascii 123")).toBe("plain ascii 123");
        expect(stripDiacritics("^`")).toBe("");
        expect(stripDiacritics("東京 القاهرة")).toBe("東京 القاهرة");
    });
});

describe("a name keys the same on every runtime", () => {
    for (const mark of ["֢", "ׅ", "ׇ"]) {
        const cp = mark.codePointAt(0)!.toString(16).toUpperCase();
        it(`the Unicode 17 mark U+0${cp} is stripped by every key`, () => {
            expect(normalizePlaceName(`a${mark}b`)).toBe("ab");
            expect(looseNameKey(`a${mark}b`)).toBe("ab");
            expect(normalizeMonthKey(`a${mark}b`)).toBe("ab");
        });
    }
});
