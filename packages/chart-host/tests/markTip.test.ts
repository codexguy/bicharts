// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createSelectionCards, type SelectionCards } from "../src/card";
import { parseMarkTip, selectedMarkName } from "../src/index";

// One map shape can hold four of the data's provinces. The reader clicks one thing, so the card is headed by its name, not "4 marks".
const NAME = "Katanga (4 divisions)";
const TIP = JSON.stringify({ name: NAME, lines: [["Sales", "total 100"]] });
const PROVINCES = ["Haut-Katanga", "Haut-Lomami", "Lualaba", "Tanganyika", "Kinshasa", "Kasai"];

describe("a mark that names itself", () => {
    let box: HTMLElement, cards: SelectionCards;
    const mark = (rows: string, tip?: string) => { const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("class", "d3-mark"); p.setAttribute("data-row-idx", rows); if (tip) p.setAttribute("data-llm-tip", tip); box.append(p); return p; };
    beforeEach(() => {
        box = document.createElement("div"); document.body.append(box);
        cards = createSelectionCards({ container: box, getAggregation: () => "", getEnabled: () => true, getPinLimit: () => 3, getPayload: () => ({
            columns: [{ name: "Province", dataType: "String", isMeasure: false }, { name: "Sales", dataType: "Double", isMeasure: true }, { name: "__rowIdx__", dataType: "Int64", isMeasure: false }],
            rows: PROVINCES.map((p, i) => [p, 10 * (i + 1), i]) }) });
    });
    afterEach(() => { cards.destroy(); box.remove(); });
    const card = (rows: number[]) => { cards.onSelect(rows); const el = box.querySelector(".lch-selcard")!; return { title: el.querySelector(".lch-selcard-title")!.textContent, rest: [...el.children].slice(1).map(c => c.textContent) }; };

    it("heads the card, and changes nothing else on it", () => {
        const shape = mark("0,1,2,3");
        const before = card([0, 1, 2, 3]);
        expect(before.title).toBe("4 marks");
        shape.setAttribute("data-llm-tip", TIP);
        expect(card([3, 1, 0, 2])).toEqual({ title: NAME, rest: before.rest });
    });

    it("lists what it is made of and says its caution under the amount, once each", () => {
        const text = "Katanga: may count twice", list = "Haut-Katanga, Haut-Lomami, Lualaba and 1 more";
        mark("0,1,2,3", JSON.stringify({ name: NAME, lines: [["Sales", "total 100"], ["Province", list]], caution: text }));
        cards.onSelect([0, 1, 2, 3]);
        const el = box.querySelector<HTMLElement>(".lch-selcard")!, kids = [...el.children].map(c => c.className.split(" ").pop());
        expect(kids).toEqual(["lch-selcard-head", "lch-selcard-line", "lch-selcard-caution", "lch-selcard-own", "lch-selcard-rows"]);
        expect(el.querySelector(".lch-selcard-caution")!.textContent).toBe(text);
        expect(el.querySelector(".lch-selcard-own")!.textContent).toBe("Province: " + list);
        cards.onSelect([4]);
        expect(box.querySelector(".lch-selcard-caution, .lch-selcard-own")).toBeNull();
    });

    it("keeps the amount and the caution on the smallest tile, where the other lines go", () => {
        mark("0,1,2,3", JSON.stringify({ name: NAME, lines: [["Province", "a, b"]], caution: "Beware" }));
        Object.defineProperty(box, "clientWidth", { value: 100 }); Object.defineProperty(box, "clientHeight", { value: 100 });
        const was = [Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth")!, Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight")!];
        for (const k of ["offsetWidth", "offsetHeight"]) Object.defineProperty(HTMLElement.prototype, k, { configurable: true, get: () => 90 });
        try { cards.onSelect([0, 1, 2, 3]); }
        finally { Object.defineProperty(HTMLElement.prototype, "offsetWidth", was[0]); Object.defineProperty(HTMLElement.prototype, "offsetHeight", was[1]); }
        expect([...box.querySelector(".lch-selcard")!.children].map(c => c.className.split(" ").pop())).toEqual(["lch-selcard-head", "lch-selcard-line", "lch-selcard-caution"]);
    });

    it("leaves every other selection its heading of today", () => {
        mark("0,1,2,3", TIP); mark("4"); mark("5");
        expect(card([4]).title).toBe("Kinshasa");
        expect(card([4, 5]).title).toBe("Kinshasa, Kasai");
        expect(card([0, 1, 2, 3, 4]).title).toBe("5 marks");     // the shape and another mark: several marks were picked
        expect(card([0, 1, 2]).title).toBe("Haut-Katanga, Haut-Lomami, Lualaba");
    });

    it("reads the mark as it is now, and ignores words it can't read", () => {
        const shape = mark("0,1,2,3", "not json");
        expect(card([0, 1, 2, 3]).title).toBe("4 marks");
        for (const raw of [null, undefined, "", "null", "[]", "{}", '{"name":"","lines":[]}', '{"name":4,"lines":[]}', '{"name":"a","lines":"x"}']) expect(parseMarkTip(raw)).toBeNull();
        expect(parseMarkTip('{"name":" a ","lines":[["b","c"],["b"],["b",3],null,["b",""]]}')).toEqual({ name: "a", lines: [["b", "c"]] });
        shape.setAttribute("data-llm-tip", TIP);
        expect([selectedMarkName(box, [0, 1, 2, 3]), selectedMarkName(box, [])]).toEqual([NAME, null]);
    });
});
