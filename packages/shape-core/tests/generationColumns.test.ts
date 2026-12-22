import { describe, it, expect } from "vitest";
import {
    serializeGenerationColumns, parseGenerationColumns, generationColumnsAnswerInLocale, columnsNeverGeneratedOn,
    columnsChangedSideSinceGeneration, generationSideOf,
    GENERATION_COLUMNS_MAX_CHARS,
} from "../src/index";

// The columns a chart was generated on, kept by the host beside the saved code. Two columns of a Spanish session - a plain
// column and an automatic sum - the shape a chart generated in one Power BI language carries into a viewer's other one.
const COLS = [
    { n: "Riesgo", q: "Sheet1.Riesgo" },
    { n: "Suma de Actividades", q: "Sum(Sheet1.Actividades)" },
];

describe("serializeGenerationColumns / parseGenerationColumns", () => {
    it("round-trips the columns and the locale", () => {
        const text = serializeGenerationColumns(COLS, "es-ES");
        expect(text).toBe('{"v":1,"l":"es-ES","c":[{"n":"Riesgo","q":"Sheet1.Riesgo"},{"n":"Suma de Actividades","q":"Sum(Sheet1.Actividades)"}]}');
        expect(parseGenerationColumns(text)).toEqual({ v: 1, l: "es-ES", c: COLS });
    });

    it("a column without a query name keeps \"\"; one without a name is left out", () => {
        const text = serializeGenerationColumns([{ n: "A" }, { n: "", q: "T.B" }, { n: 5 as any, q: "T.C" }], null);
        expect(parseGenerationColumns(text)).toEqual({ v: 1, l: "", c: [{ n: "A", q: "" }] });
    });

    it("nothing to store stores \"\"", () => {
        expect(serializeGenerationColumns([], "en-US")).toBe("");
        expect(serializeGenerationColumns(null, "en-US")).toBe("");
        expect(serializeGenerationColumns({ length: 1 } as any, "en-US")).toBe("");
    });

    it("a list over the cap stores \"\"", () => {
        const many = Array.from({ length: 400 }, (_, i) => ({ n: `Column number ${i} with a long name`, q: `Sum(Table.Column number ${i})` }));
        expect(JSON.stringify({ v: 1, l: "en-US", c: many }).length).toBeGreaterThan(GENERATION_COLUMNS_MAX_CHARS);
        expect(serializeGenerationColumns(many, "en-US")).toBe("");
    });

    it("anything unusable reads as unknown (null), never as an empty list", () => {
        for (const raw of ["", "x", "[]", "{}", '{"v":2,"l":"en-US","c":[{"n":"A","q":""}]}', '{"v":1,"l":"en-US","c":[]}',
            '{"v":1,"l":"en-US","c":[{"q":"T.A"}]}', "x".repeat(GENERATION_COLUMNS_MAX_CHARS + 1), null, undefined, 7]) {
            expect(parseGenerationColumns(raw as any), String(raw).slice(0, 40)).toBeNull();
        }
    });
});

describe("generationColumnsAnswerInLocale - stored names stand in only in another locale", () => {
    const gen = (l: string) => ({ v: 1 as const, l, c: COLS });
    it("the same locale, in any case, withholds them", () => {
        expect(generationColumnsAnswerInLocale(gen("es-ES"), "ES-es")).toBe(false);
        expect(generationColumnsAnswerInLocale(gen("es-ES"), " es-ES ")).toBe(false);
    });
    it("another locale allows them", () => {
        expect(generationColumnsAnswerInLocale(gen("es-ES"), "en-US")).toBe(true);
    });
    it("an unknown locale on either side allows them", () => {
        expect(generationColumnsAnswerInLocale(gen(""), "en-US")).toBe(true);
        expect(generationColumnsAnswerInLocale(gen("es-ES"), "")).toBe(true);
        expect(generationColumnsAnswerInLocale(gen("es-ES"), undefined)).toBe(true);
    });
    it("no stored columns allows nothing", () => {
        expect(generationColumnsAnswerInLocale(null, "en-US")).toBe(false);
    });
});

describe("columnsNeverGeneratedOn", () => {
    it("names the gone columns the chart was never generated on", () => {
        const gen = parseGenerationColumns(serializeGenerationColumns(COLS, "es-ES"));
        expect(columnsNeverGeneratedOn(["Extra", "Riesgo"], gen)).toEqual(["Extra"]);
        expect(columnsNeverGeneratedOn([], gen)).toEqual([]);
    });
    it("unknown generation columns withhold nothing", () => {
        expect(columnsNeverGeneratedOn(["Extra", "Riesgo"], null)).toEqual([]);
    });
});

// A same-name field swapped across the number/category line (an Integer measure replaced by Min() of a text column)
// is caught on reopen only if the map the code was written against kept each column's side.
describe("the column's side", () => {
    const SIDED = [{ n: "Riesgo", q: "Sheet1.Riesgo", s: "c" as const }, { n: "Valor", q: "Sum(Sheet1.Valor)", s: "n" as const }];

    it("a side round-trips; a column without one serializes exactly as before", () => {
        const text = serializeGenerationColumns(SIDED, "es-ES");
        expect(text).toBe('{"v":1,"l":"es-ES","c":[{"n":"Riesgo","q":"Sheet1.Riesgo","s":"c"},{"n":"Valor","q":"Sum(Sheet1.Valor)","s":"n"}]}');
        expect(parseGenerationColumns(text)).toEqual({ v: 1, l: "es-ES", c: SIDED });
        expect(serializeGenerationColumns([{ n: "A", q: "T.A", s: undefined }], "en-US")).toBe('{"v":1,"l":"en-US","c":[{"n":"A","q":"T.A"}]}');
    });

    it("a side that is not n or c is dropped, on write and on read", () => {
        expect(parseGenerationColumns(serializeGenerationColumns([{ n: "A", q: "", s: "x" }], "")))
            .toEqual({ v: 1, l: "", c: [{ n: "A", q: "" }] });
        expect(parseGenerationColumns('{"v":1,"l":"","c":[{"n":"A","q":"","s":7}]}')).toEqual({ v: 1, l: "", c: [{ n: "A", q: "" }] });
    });

    it("names a bound column now on the other side of the line from when the code was written", () => {
        const gen = parseGenerationColumns(serializeGenerationColumns(SIDED, "es-ES"));
        expect(columnsChangedSideSinceGeneration(gen, [{ n: "Riesgo", s: "c" }, { n: "Valor", s: "c" }])).toEqual(["Valor"]);
        expect(columnsChangedSideSinceGeneration(gen, [{ n: "Riesgo", s: "c" }, { n: "Valor", s: "n" }])).toEqual([]);
    });

    it("a side either map doesn't know never counts: an older map, a new column, or a host that didn't say", () => {
        const old = parseGenerationColumns(serializeGenerationColumns(COLS, "es-ES"));
        expect(columnsChangedSideSinceGeneration(old, [{ n: "Riesgo", s: "n" }])).toEqual([]);
        const gen = parseGenerationColumns(serializeGenerationColumns(SIDED, "es-ES"));
        expect(columnsChangedSideSinceGeneration(gen, [{ n: "Extra", s: "n" }, { n: "Valor" }])).toEqual([]);
        expect(columnsChangedSideSinceGeneration(null, [{ n: "Valor", s: "c" }])).toEqual([]);
    });
});

describe("sides and the cap", () => {
    // Column names sized so the side-less map fits under the cap and the sided one does not.
    const wide = (k: number) => Array.from({ length: k }, (_, i) => ({ n: `Column ${String(i).padStart(4, "0")} name`, q: "", s: "n" as const }));
    const sizeOf = (cols: { n: string; q: string }[]) => JSON.stringify({ v: 1, l: "en-US", c: cols.map(e => ({ n: e.n, q: e.q })) }).length;

    it("a map that fits only without sides is stored without them, never dropped", () => {
        let k = 1;
        while (sizeOf(wide(k + 1)) <= GENERATION_COLUMNS_MAX_CHARS) k++;
        const cols = wide(k);
        expect(JSON.stringify({ v: 1, l: "en-US", c: cols }).length).toBeGreaterThan(GENERATION_COLUMNS_MAX_CHARS);
        const text = serializeGenerationColumns(cols, "en-US");
        expect(text).toBe(JSON.stringify({ v: 1, l: "en-US", c: cols.map(e => ({ n: e.n, q: e.q })) }));
        expect(parseGenerationColumns(text)!.c.length).toBe(k);
        expect(serializeGenerationColumns(wide(k + 1), "en-US")).toBe("");
    });
});

describe("generationSideOf - the one side rule", () => {
    it("Integer and Decimal are numbers; other types are categories; no type, no side", () => {
        expect(generationSideOf("Integer")).toBe("n");
        expect(generationSideOf("Decimal")).toBe("n");
        for (const t of ["String", "DateTime", "Boolean", "Date"]) expect(generationSideOf(t), t).toBe("c");
        for (const t of [undefined, null, "", "  "]) expect(generationSideOf(t as any), String(t)).toBeUndefined();
    });
});
