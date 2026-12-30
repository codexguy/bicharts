// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createSelectionCards, type SelectionCards } from "../src/selectionCardChrome";
import { searchable, searchHits, searchWords } from "../src/rowsSearch";
import { chartHostStrings } from "../src/strings";
import type { RowSource } from "../src/rowsPanel";

describe("the rules of the search", () => {
    it("words, a quoted phrase, no case, accents or punctuation; a word inside another adds nothing", () => {
        expect(searchWords(' Zürich "New York" new  $1,234 ')).toEqual(["newyork", "zurich", "1234"]);
        expect(searchWords("$ - ,")).toEqual([]);
        expect(searchable("Straße 50.0%")).toBe("strasse500");
    });
    it("finds the words in the text as it is drawn", () => {
        const cut = (t: string, q: string) => searchHits(t, searchWords(q)).map(([a, b]) => t.slice(a, b));
        expect(cut("$1,234.50", "1234")).toEqual(["1,234"]);
        expect(cut("São Paulo, Sao Tome", "sao")).toEqual(["São", "Sao"]);
        expect(cut("Straße", "ss")).toEqual(["ß"]);
        expect(cut("Cafe\u0301 au lait", "cafe")).toEqual(["Cafe\u0301"]);
    });
});

const col = (name: string, dataType: string, isMeasure = false) => ({ name, dataType, isMeasure });
const CITIES = ["Denver", "Miami", "Malmö"];
const table = (n: number) => ({ columns: [col("City", "String"), col("Revenue", "Double", true), col("__rowIdx__", "Int64")],
                               rows: Array.from({ length: n }, (_, i) => [CITIES[i % 3], 1000 + i, i]) });
let container: HTMLElement, cards: SelectionCards, payload: any, went: number[][];
const q = <E extends HTMLElement = HTMLElement>(s: string) => container.querySelector<E>(s);
const box = () => q<HTMLInputElement>(".lch-rows-search")!;
const said = () => q(".lch-rows-said")!.textContent;
const rows = () => Array.from(container.querySelectorAll(".lch-rows tbody tr")).map(r => r.textContent);
const totals = () => container.querySelectorAll(".lch-rows tfoot tr").length;
const type = (t: string) => { box().value = t; box().dispatchEvent(new Event("input", { bubbles: true })); vi.advanceTimersByTime(60); };
const key = (e: Element, k: string) => e.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
function open(n: number, source: Partial<RowSource> = {}, lang?: string) {
    payload = table(n);
    container.replaceChildren();
    const m = document.createElement("i"); m.setAttribute("data-row-idx", payload.rows.map((r: any) => r[2]).join(",")); container.append(m);
    cards?.destroy();
    cards = createSelectionCards({ container, getPayload: () => payload, getAggregation: () => "sum", getEnabled: () => true, getPinLimit: () => 3, strings: lang ? chartHostStrings(lang) : null,
        rows: { enabled: () => true, facts: () => ({ marksNameAll: true, complete: true, grain: "row", filteredOut: 0 }), ...source } });
    cards.onSelect(payload.rows.map((r: any) => r[2]));
    q(".lch-selcard-show-rows")!.click();
    vi.advanceTimersByTime(800);
}
beforeEach(() => { vi.useFakeTimers(); went = []; container = document.createElement("div"); document.body.append(container); });
afterEach(() => { cards?.destroy(); container.remove(); vi.useRealTimers(); });
const sheet = { place: (r: number) => r + 2, goTo: async (r: number[]) => { went.push(r); return "found" as const; } };

describe("the search over the rows of a mark", () => {
    it("is there from ten rows on", () => {
        open(9); expect(box()).toBeNull();
        open(10); expect(q(".lch-rows-search-hint")!.textContent).toBe("Search");
    });
    it("reads every row, also those not drawn yet, and never passes for the whole list", () => {
        open(620);
        expect(rows()).toHaveLength(50);
        type("1601");
        expect(rows()).toEqual(["Miami1,601"]);
        expect(said()).toBe("Showing 1 of 620 rows.");
        expect(q(".lch-rows-title")!.textContent).toContain("620 rows");
    });
    it("more hits than are drawn: the count of the mark stays, and Show more brings the next hits", () => {
        open(620); type("miami");
        expect(said()).toBe("Showing 50 of 620 rows.");
        q(".lch-rows-more")!.click();
        expect(rows()).toHaveLength(100);
        expect(rows().every(r => r!.startsWith("Miami"))).toBe(true);
        expect(container.querySelectorAll(".lch-rows mark")).toHaveLength(100);
    });
    it("takes the total away, and brings it back with the whole list", () => {
        open(12); expect(totals()).toBe(1);
        type("malmo"); expect([totals(), rows().length, q(".lch-rows mark")!.textContent]).toEqual([0, 4, "Malmö"]);
        type(""); expect([totals(), rows().length, said()]).toEqual([1, 12, "All 12 rows behind this mark."]);
        expect(q(".lch-rows mark")).toBeNull();
    });
    it("Select in sheet selects what is listed; with nothing found it can't be pressed", async () => {
        open(12, sheet); type("denver 100");
        q(".lch-rows-all")!.click(); await Promise.resolve();
        expect(went).toEqual([[0, 3, 6, 9]]);
        type("oslo");
        expect(q<HTMLButtonElement>(".lch-rows-all")!.disabled).toBe(true);
        expect([rows(), said(), q(".lch-rows-none")!.textContent, q(".lch-rows-none")!.style.display]).toEqual([[], "Showing 0 of 12 rows.", "No rows match the search", "block"]);
    });
    it("keeps every caution the list has", () => {
        open(12, { facts: () => ({ marksNameAll: true, complete: false, sentRows: 12, sourceRows: 90, grain: "group", filtered: true }) }); type("miami");
        expect(said()).toBe("Showing 4 of 12 lines. This chart was drawn from 12 of 90 rows. Rows beyond that aren't listed here. Each line is a total as the report grouped it, not a single record. A filter is on. Rows it hides aren't in the chart or in this list.");
        expect(q(".lch-rows-sign")).not.toBeNull();
        type("oslo"); expect(q(".lch-rows-none")!.textContent).toBe("No matches");
    });
    it("Esc clears the search first and closes second, wherever the focus is", () => {
        open(12); type("miami"); key(box(), "Escape");
        expect([rows().length, box().value]).toEqual([12, ""]);
        type("miami"); key(document.body, "Escape");
        expect(rows()).toHaveLength(12);
        key(box(), "Escape"); expect(q(".lch-rows")).toBeNull();
    });
    it("the clear button empties it, and is there only while there is something to clear", () => {
        open(12); const clear = q(".lch-rows-search-clear")!;
        expect(clear.style.display).toBe("none");
        type("miami"); expect(clear.style.display).toBe("block");
        clear.click(); expect([rows().length, clear.style.display, document.activeElement]).toEqual([12, "none", box()]);
    });
    it("is new for the next mark", () => {
        open(12); type("miami"); cards.onSelect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); q(".lch-selcard-show-rows")!.click();
        expect([box().value, rows().length]).toEqual(["", 10]);
    });
    it("a long list is read in slices, and every row all the same", () => {
        open(40000); type("40999");
        for (let i = 0; i < 400; i++) vi.advanceTimersByTime(10);
        expect(rows()).toEqual(["Malmö40,999".replace("Malmö", CITIES[39999 % 3])]);
    });
    it("speaks the reader's language with the table's own words", () => {
        open(12, {}, "de"); expect(q(".lch-rows-search-hint")!.textContent).toBe("Suchen");
        type("oslo"); expect(q(".lch-rows-none")!.textContent).toBe("Keine Zeilen passen zur Suche");
    });
});

describe("the panel's own look", () => {
    const paint = (background: string, text: string, highContrast?: boolean) => {
        open(12, { colors: () => ({ background, text, highContrast }) });
        const p = q(".lch-rows")!;
        return { paper: p.style.background, band: q(".lch-rows-head")!.style.background, border: p.style.border || p.style.borderBottom, shadow: p.style.boxShadow, radius: p.style.borderRadius };
    };
    it("is a sheet of its own on a light and a dark page", () => {
        for (const [b, t] of [["#ffffff", "#1f2937"], ["#1f2937", "#e5e7eb"], ["#fff8dc", "#333"]]) {
            const l = paint(b, t);
            expect(new Set([l.paper, l.band, b]).size).toBe(3);
            expect(l.shadow).toContain("6px"); expect(l.radius).toContain("6px");
        }
    });
    const parts = (l: { paper: string; band: string }) => [l.paper, l.band, q(".lch-rows tfoot td")!.style.background];
    it("is a light gray on a light page, and a step a dark page can show", () => {
        expect(parts(paint("#ffffff", "#1f2937"))).toEqual(["rgb(251, 251, 251)", "rgb(244, 244, 245)", "rgb(244, 244, 245)"]);
        expect(q(".lch-rows tbody td")!.style.borderBottom).toContain("12%");
        expect(parts(paint("#1e1e1e", "#e8e8e8"))).toEqual(["rgb(42, 42, 42)", "rgb(50, 50, 50)", "rgb(50, 50, 50)"]);
        expect(q(".lch-rows tbody td")!.style.borderBottom).toContain("22%");
    });
    it("is solid over a page that is see-through", () => {
        expect(paint("transparent", "#1f2937").paper).toMatch(/^rgb\(/);
    });
    it("gives up its tint before the text gets hard to read", () => {
        expect(paint("#ffffff", "#767676").paper).toBe("rgb(255, 255, 255)");
    });
    // What the eye gets, by WCAG's own arithmetic: the panel's is not asked.
    const rgb = (s: string) => s.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const light = (c: number[]) => { const [r, g, b] = c.map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a: number[], b: number[]) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    const drawn = (background: string, text: string, highContrast = false) => {
        open(12, { colors: () => ({ background, text, highContrast }) });
        const bar = ((q(".lch-rows-scroll")!.style as any).scrollbarColor ?? "").match(/rgb\([^)]*\)/g) ?? [], faint = q(".lch-rows-search-hint")!.style.opacity;
        const paper = rgb(q(".lch-rows")!.style.background || "rgb(0,0,0)"), ink = [1, 3, 5].map(i => parseInt(text.slice(i, i + 2), 16));
        return { bar, faint, paper, hint: paper.map((v, i) => v + (ink[i] - v) * Number(faint || 1)) };
    };
    it.each([["#ffffff", "#1f2937"], ["#252423", "#f3f2f1"], ["#1b1a19", "#c8c6c4"], ["#ffffff", "#666666"]])("on %s with %s the hint is weaker than a word and the scrollbar is the panel's own", (background, text) => {
        const d = drawn(background, text);
        expect(ratio(d.hint, d.paper)).toBeGreaterThanOrEqual(4.45);
        expect(Number(d.faint || 1)).toBeLessThanOrEqual(text === "#666666" ? 1 : 0.8);
        const [thumb, track] = d.bar.map(rgb);
        expect(track).toEqual(rgb(q(".lch-rows-head")!.style.background));
        expect(ratio(thumb, track)).toBeGreaterThanOrEqual(2.95);
        expect(ratio(thumb, track)).toBeLessThan(ratio([1, 3, 5].map(i => parseInt(text.slice(i, i + 2), 16)), track));
    });
    it("a high-contrast theme keeps the system's scrollbar and a full hint", () => {
        const d = drawn("#000000", "#ffff00", true);
        expect([d.bar.length, d.faint]).toEqual([0, ""]);
    });
    it("in a high-contrast theme it is a box in the theme's two colors", () => {
        const l = paint("#000000", "#ffff00", true);
        expect(l.shadow).toBe("none"); expect(l.border).toContain("2px"); expect(l.paper).toBe(l.band);
    });
});

describe("the columns while a search is on", () => {
    // jsdom lays nothing out: a column is as wide as the lines on it ask for, and the list is higher than its frame while it holds many.
    afterEach(() => vi.restoreAllMocks());
    let ask = 100;
    const lay = () => {
        ask = 100;
        const many = () => container.querySelectorAll(".lch-rows tbody tr").length > 5;
        vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
            const least = parseFloat(this.style.minWidth) || 0;
            // One row, past those drawn at first in a long list, asks for more.
            const long = container.querySelector(".lch-rows tbody")?.textContent?.includes("1,119");
            return { left: 0, right: 0, top: 0, bottom: 0, height: 0, width: this.tagName === "TH" ? Math.max(least, long ? 140 : many() ? ask : 60) : 0 } as DOMRect;
        });
        vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(() => many() ? 500 : 50);
        vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(() => 100);
    };
    const wide = () => Array.from(container.querySelectorAll<HTMLElement>(".lch-rows th")).map(h => h.getBoundingClientRect().width);
    it("stay where the whole list put them, and so does the scrollbar's room", () => {
        lay(); open(12, sheet);
        const before = wide(), bar = () => q(".lch-rows-scroll")!.style.overflowY;
        expect([before, bar()]).toEqual([[100, 100, 100], "scroll"]);
        type("miami"); expect([rows().length, wide(), bar()]).toEqual([4, before, "scroll"]);
        type("oslo"); expect([rows().length, wide(), bar()]).toEqual([0, before, "scroll"]);
        type(""); expect([rows().length, wide()]).toEqual([12, before]);
    });
    it("a column that got wider for a later row stays that wide", () => {
        lay(); open(120, sheet);
        expect(wide()).toEqual([100, 100, 100]);
        type("1119"); expect([rows().length, wide()]).toEqual([1, [140, 140, 140]]);
        type(""); expect(wide()).toEqual([140, 140, 140]);
        q(".lch-rows-more")!.click(); expect(wide()).toEqual([140, 140, 140]);
    });
    it("a text column the edge cuts shows no letters either: its heading says there is more", () => {
        open(12, sheet);
        // A frame 200 px wide: Row and City whole, Revenue renamed to a text column that needs 80 and has 60.
        const box = (left: number, width: number) => ({ left, width, right: left + width, top: 0, bottom: 100, height: 100 }) as DOMRect;
        const s = q(".lch-rows-scroll")!, th = Array.from(container.querySelectorAll<HTMLElement>(".lch-rows th"));
        const at = [box(0, 40), box(40, 100), box(140, 80)];
        vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) { const i = th.indexOf(this); return i < 0 ? box(0, 200) : at[i]; });
        vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(220);
        vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(200);
        const letters = (i: number) => (q(`.lch-rows tbody tr td:nth-child(${i + 1})`)!.firstElementChild as HTMLElement).style.getPropertyValue("-webkit-text-fill-color");
        s.dispatchEvent(new Event("scroll"));
        expect([q(".lch-rows-cut-end")!.textContent, letters(1), letters(2)]).toEqual(["…", "", "transparent"]);
        at[1] = box(-20, 160); at[2] = box(140, 40);        // on the way: City, a text, is cut at the other end
        s.dispatchEvent(new Event("scroll"));
        expect([q(".lch-rows-cut-start")!.textContent, letters(1), letters(2)]).toEqual(["…", "transparent", ""]);
    });
    it("a new width of the frame has them worked out anew, also when it came during a search", () => {
        let tell = () => { /* the observer's */ }, across = 400;
        vi.stubGlobal("ResizeObserver", class { constructor(f: () => void) { tell = f; } observe() { /* jsdom has none */ } disconnect() { /* nor this */ } });
        try {
            lay(); vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => across);
            open(12, sheet); expect(wide()).toEqual([100, 100, 100]);
            ask = 80; across = 300; tell(); expect(wide()).toEqual([80, 80, 80]);
            type("miami"); ask = 70; across = 250; tell(); expect(wide()).toEqual([80, 80, 80]);
            type(""); expect(wide()).toEqual([70, 70, 70]);
        } finally { vi.unstubAllGlobals(); }
    });
    it("a list that never needed a scrollbar shows none", () => {
        lay(); open(4, sheet); expect(q(".lch-rows-scroll")!.style.overflowY).not.toBe("scroll");
    });
    it("the row numbers and their heading stand on the same side", () => {
        open(12, sheet);
        expect([q(".lch-rows th")!.textContent, q(".lch-rows th")!.style.textAlign, q(".lch-rows tbody td")!.style.textAlign]).toEqual(["Row", "end", "end"]);
    });
});

describe("where the search stands", () => {
    // jsdom lays nothing out: the heading's width and its buttons' are given.
    const sizes = (frame: number, width: number, name = 17) => {
        vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) { return this.className === "lch-rows-title" ? name : 0; });
        const of = (e: HTMLElement) => e.hidden || e.style.display === "none" ? 0 : ({ "lch-rows-all": 86, "lch-rows-back": 79, "lch-rows-close": 26, "lch-rows-search-open": 24 } as Record<string, number>)[e.className] ?? 0;
        vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (this: HTMLElement) { return this.className === "lch-rows-head" ? width - 2 : 0; });
        vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) { return of(this); });
        vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) { return this === container ? frame : 0; });
    };
    afterEach(() => vi.restoreAllMocks());
    const seen = (s: string) => { const e = q(s)!; return !e.hidden && e.style.display !== "none"; };
    const place = () => ({ field: seen(".lch-rows-find"), button: seen(".lch-rows-search-open") });

    it("in the heading from 457 on, and the close control last", () => {
        sizes(480, 457); open(12, sheet);
        expect(place()).toEqual({ field: true, button: false });
        expect(q(".lch-rows-head")!.lastElementChild!.className).toBe("lch-rows-close");
        // The name keeps its place and nothing wraps: 455 less the name, the two buttons, the gaps and the padding.
        expect(parseFloat(q(".lch-rows-find")!.style.flexBasis)).toBeLessThanOrEqual(455 - 96 - 86 - 26 - 3 * 8 - 16);
    });
    it("behind a button also where the field would leave the name three lines", () => {
        sizes(480, 457, 33); open(12, sheet); expect(place()).toEqual({ field: true, button: false });
        sizes(480, 457, 49); open(12, sheet); expect(place()).toEqual({ field: false, button: true });
    });
    it("behind a button in a narrow frame; pressing it again ends the search", () => {
        sizes(480, 320); open(12, sheet);
        expect(place()).toEqual({ field: false, button: true });
        const b = q(".lch-rows-search-open")!;
        b.click();
        expect([place(), b.getAttribute("aria-expanded"), document.activeElement]).toEqual([{ field: true, button: true }, "true", box()]);
        type("miami"); expect(rows()).toHaveLength(4);
        b.click();
        expect([place(), b.getAttribute("aria-expanded"), rows().length, box().value]).toEqual([{ field: false, button: true }, "false", 12, ""]);
    });
    it("in a frame that is all panel the wider way back counts, and a narrow one gives the name a line of its own", () => {
        sizes(200, 440); open(12, sheet); expect(place()).toEqual({ field: false, button: true });
        expect(q(".lch-rows-title")!.style.flexBasis).toBe("96px");
        sizes(200, 320); open(12, sheet); expect(q(".lch-rows-title")!.style.flexBasis).toBe("100%");
        sizes(200, 457); open(12); expect(place()).toEqual({ field: true, button: false });
    });
    it("the hint is there while the field is empty", () => {
        open(12); expect(seen(".lch-rows-search-hint")).toBe(true);
        type("mia"); expect(seen(".lch-rows-search-hint")).toBe(false);
        q(".lch-rows-search-clear")!.click(); expect(seen(".lch-rows-search-hint")).toBe(true);
    });
});
