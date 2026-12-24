import { describe, it, expect } from "vitest";
import { resolveOptions } from "../src/defaults";
import { renderText } from "../src/hostText";
import { chartHostStrings, HOST_TEXT_CATALOGS } from "../src/strings";

// A chart with nothing left to draw says so with options.noDataText, or with an English sentence of its own when the host
// sent none. A host that knows the reader's language but not this one sentence therefore showed English over an empty chart
// inside a page that was otherwise translated. The sentence is the package's own, so every host, and every chart saved
// before this, gets it without a new chart.

describe("an empty chart's sentence is in the reader's language", () => {
    const textFor = (culture: string) => renderText(chartHostStrings(culture));

    it("a host that sends the reader's language and no sentence of its own gets the translated one", () => {
        expect(resolveOptions({ text: textFor("de-DE") }).noDataText).toBe("Keine Daten zum Anzeigen");
        expect(resolveOptions({ text: textFor("es") }).noDataText).toBe("No hay datos para mostrar");
        expect(resolveOptions({ text: textFor("ja-JP"), noDataText: "" }).noDataText).toBe("表示するデータがありません");
        expect(resolveOptions({ text: textFor("fr-CA"), noDataText: "   " }).noDataText).toBe("Aucune donnée à afficher");
    });

    it("the author's own sentence wins in every language", () => {
        expect(resolveOptions({ text: textFor("de-DE"), noDataText: "Nichts gefunden" }).noDataText).toBe("Nichts gefunden");
        expect(resolveOptions({ text: textFor("en-US"), noDataText: "Nothing matched" }).noDataText).toBe("Nothing matched");
    });

    it("an English reader, and a host that sends no language, are left exactly as they were", () => {
        // Undefined, not the English sentence: the chart then draws its own fallback, which may say more than this one.
        expect(resolveOptions({ text: textFor("en-GB") }).noDataText).toBeUndefined();
        expect(resolveOptions({}).noDataText).toBeUndefined();
        expect(resolveOptions({ noDataText: "" }).noDataText).toBe("");
    });

    it("a text function that throws or answers with nothing costs the reader nothing", () => {
        expect(resolveOptions({ text: () => { throw new Error("broken source"); } }).noDataText).toBeUndefined();
        expect(resolveOptions({ text: () => "" }).noDataText).toBeUndefined();
        expect(resolveOptions({ text: () => 7 as unknown as string }).noDataText).toBeUndefined();
    });

    it("every language the package carries words it, none in English", () => {
        for (const [lang, cat] of Object.entries(HOST_TEXT_CATALOGS)) {
            expect(typeof cat["chart.no_data"], lang).toBe("string");
            expect(cat["chart.no_data"], lang).not.toBe("No data to display");
        }
    });
});
