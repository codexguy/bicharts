import { describe, it, expect } from "vitest";
import { valuesWithheldWholeField, dataCompletenessFields, type LLMClientHints, type WithheldValues } from "../src/index";

// A row cap that erases a group whole says which column lost it and how many, and never the group's name.
describe("valuesWithheldWholeField - what a cut erased whole, as the request states it", () => {
    const weekday: WithheldValues = { column: "Dia da Semana", count: 1, values: ["Terça-feira"] };

    it.each([undefined, 0, 10, 20, 30, 99])("no value travels at privacy level %s, a weekday included", level => {
        expect(valuesWithheldWholeField([weekday], level)).toEqual({ valuesWithheldWhole: [{ column: "Dia da Semana", count: 1 }] });
    });

    it.each([
        ["names", ["Ana Marlow", "Ben Okafor"]],
        ["phone numbers", ["555-0101", "555-0102"]],
        ["short codes", ["J-01", "J-02"]],
    ])("%s stay with the host", (_what, values) => {
        const sent = valuesWithheldWholeField([{ column: "Contact", count: 2, values }], 30);
        expect(sent).toEqual({ valuesWithheldWhole: [{ column: "Contact", count: 2 }] });
    });

    it("the count is the true count, however many values the host lists", () => {
        const many = Array.from({ length: 14 }, (_, i) => `v${i}`);
        expect(valuesWithheldWholeField([{ column: "Store", count: 14, values: many }]).valuesWithheldWhole![0].count).toBe(14);
    });

    it("an entry with no count is dropped; nothing left means no field at all (absent = none known)", () => {
        expect(valuesWithheldWholeField([{ column: "A", count: 0, values: [] }])).toEqual({});
        expect(valuesWithheldWholeField([{ column: "A", count: -1 }, { column: "B", count: 2.5 }])).toEqual({});
        expect(valuesWithheldWholeField([])).toEqual({});
        expect(valuesWithheldWholeField(null)).toEqual({});
        expect(valuesWithheldWholeField(undefined)).toEqual({});
        expect(JSON.stringify({ a: 1, ...valuesWithheldWholeField(null), b: 2 })).toBe('{"a":1,"b":2}');
    });

    it("a nameless column is dropped", () => {
        expect(valuesWithheldWholeField([{ column: "", count: 1, values: ["x"] }])).toEqual({});
    });

    it("the caller's entries are never changed", () => {
        const entry: WithheldValues = { column: "A", count: 2, values: ["x", "y"] };
        valuesWithheldWholeField([entry], 20);
        expect(entry).toEqual({ column: "A", count: 2, values: ["x", "y"] });
    });

    it("the request's client hints carry it beside the completeness fields", () => {
        const hints: LLMClientHints = {
            ...dataCompletenessFields(false, 73414),
            ...valuesWithheldWholeField([weekday]),
        } as LLMClientHints;
        expect(hints.valuesWithheldWhole).toEqual([{ column: "Dia da Semana", count: 1 }]);
        expect(hints.rowsWithheld).toBe(73414);
    });
});
