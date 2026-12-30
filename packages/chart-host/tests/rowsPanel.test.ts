// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createSelectionCards, type SelectionCards, type SelectionCardsDeps, type RowSource, type GoToRows } from "../src/card";
import { CONTAINER_SLOT_CLICKED_MARKS, CONTAINER_SLOT_GEO } from "../src/contract";
import { chartHostStrings } from "../src/strings";

const whole = { marksNameAll: true, grain: "row", complete: true, filteredOut: 0 } as const;
let container: HTMLElement, cards: SelectionCards, payload: any, logs: [string, unknown][];

function table(n: number) {
    return {
        columns: [{ name: "City", dataType: "String", isMeasure: false }, { name: "Revenue", dataType: "Double", isMeasure: true },
                  { name: "__rowIdx__", dataType: "Int64", isMeasure: false }],
        rows: Array.from({ length: n }, (_, i) => ["Denver", i + 1, i]),
    };
}
function mount(rows?: Partial<RowSource>, over: Partial<SelectionCardsDeps> = {}) {
    cards?.destroy();
    logs = [];
    cards = createSelectionCards({
        container, getPayload: () => payload, getAggregation: () => "sum", getEnabled: () => true, getPinLimit: () => 3,
        log: (t, d) => { logs.push([t, d]); },
        ...(rows ? { rows: { enabled: () => true, facts: () => whole, ...rows } } : {}), ...over,
    });
}
const q = (s: string) => container.querySelector(s) as HTMLElement | null;
const show = () => q(".lch-selcard-show-rows") as HTMLButtonElement | null;
const panel = () => q(".lch-rows");
const text = (cls: string) => q(`.lch-rows-${cls}`)!.textContent;
const lines = () => Array.from(container.querySelectorAll<HTMLElement>(".lch-rows tbody tr"));
const goto = (i: number) => lines()[i].querySelector<HTMLButtonElement>(".lch-rows-goto")!;
/** A host with a sheet offers a single row too: its number and the way to it are new there. */
const withSheet = { goTo: async () => "found" as const };
const open = (idx: number[]) => { cards.onSelect(idx); show()!.click(); };
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve(); };

beforeEach(() => {
    vi.useFakeTimers();
    payload = table(6);
    container = document.createElement("div");
    document.body.append(container);
    // The chart: one mark over every row a test may draw.
    const chart = document.createElement("i"); chart.setAttribute("data-row-idx", Array.from({ length: 700 }, (_, i) => i).join(",")); container.append(chart);
});
afterEach(() => { cards.destroy(); container.remove(); vi.useRealTimers(); });

describe("the heading on a narrow chart", () => {
    it("keeps the count and its word on one line, in either reading direction", () => {
        const kept = () => q(".lch-rows-title-count")!;
        mount({}); open([1, 3]);
        expect(kept().textContent).toBe("2 rows");
        expect(kept().style.whiteSpace).toBe("nowrap");
        mount({}, { strings: chartHostStrings("ar") }); open([1, 3]);
        expect(text("title")!.endsWith(kept().textContent!)).toBe(true);
        expect(kept().textContent!.startsWith("\u20682\u2069")).toBe(true);
    });
    it("gives a name of more than two lines a line of its own, with the controls below it", () => {
        const wide: Record<string, number> = { "lch-rows-all": 94, "lch-rows-text": 24, "lch-rows-close": 24, "lch-rows-search-open": 24 };
        const width = (e: HTMLElement) => Object.entries(wide).find(([c]) => e.classList.contains(c))?.[1] ?? 0;
        const spies = (lines: number) => [
            vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(318),
            vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) { return width(this); }),
            vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
                return !this.classList.contains("lch-rows-title") ? 0 : this.style.flexBasis === "100%" ? 16 : Math.round(lines * 16.2);
            })];
        const basis = (lines: number) => {
            payload = table(12);
            const on = spies(lines);
            try { mount({ ...withSheet, asText: () => true }); open(Array.from({ length: 12 }, (_, i) => i)); return q(".lch-rows-title")!.style.flexBasis; }
            finally { on.forEach(s => s.mockRestore()); }
        };
        expect(basis(2)).toBe("96px");
        expect(basis(3)).toBe("100%");
    });
});

describe("the edge the rows scroll out at", () => {
    it("lies under the sentence above it, which nothing in the list is drawn over", () => {
        mount({}, {}); open([0, 1, 2]);
        const said = q(".lch-rows-status")!, z = (e: HTMLElement) => Number(e.style.zIndex || 0);
        expect(parseFloat(q(".lch-rows-scroll")!.style.marginTop)).toBeLessThanOrEqual(-3);
        expect(said.style.position).toBe("relative");
        expect(Math.max(...Array.from(q(".lch-rows-scroll")!.querySelectorAll<HTMLElement>("*")).map(z))).toBeLessThan(z(said));
        expect(["", "transparent"]).not.toContain(said.style.background || said.style.backgroundColor);
    });
});

describe("the card's way to the rows", () => {
    it("is absent without a source, and while the source is off, and the card is then as it was", () => {
        mount(); cards.onSelect([0, 1]);
        const before = q(".lch-selcard")!.outerHTML;
        expect(show()).toBeNull();
        expect(cards.rowsPossible()).toBe(false);
        mount({ enabled: () => false }); cards.onSelect([0, 1]);
        expect(cards.rowsPossible()).toBe(true);
        expect(q(".lch-selcard")!.outerHTML).toBe(before);
    });
    it("lists exactly the mark's rows, with the card's figure under them", () => {
        mount({}); open([1, 3]);
        expect(lines().map(l => l.textContent)).toEqual(["Denver2", "Denver4"]);
        expect(text("title")).toBe("Denver: 2 rows");
        expect(text("said")).toBe("All 2 rows behind this mark.");
        expect(q(".lch-rows tfoot")!.textContent).toBe("Sum of Revenue6");
    });
});

describe("a card for one mark of many rows is called what its list calls it", () => {
    const header = () => q(".lch-selcard-title")!.textContent;
    const pick = (idx: number[], keys: string[]) => { (container as any).__lchClickedMarks = { keys, selection: idx }; cards.onSelect(idx); };
    beforeEach(() => {
        payload = { columns: [{ name: "Day", dataType: "String", isMeasure: false }, { name: "Team", dataType: "String", isMeasure: false },
                              { name: "Cost", dataType: "Double", isMeasure: true }, { name: "__rowIdx__", dataType: "Int64", isMeasure: false }],
                    rows: Array.from({ length: 12 }, (_, i) => [`d${i % 6}`, i < 6 ? "Strategy" : i % 2 ? "Legal" : "Sales", i, i]) };
    });
    it("one mark by the value its rows share, with the rows on or off", () => {
        for (const rows of [{}, undefined]) { mount(rows); pick([0, 1, 2, 3, 4, 5], ["a"]); expect(header()).toBe("Strategy"); }
        mount({}); pick([0, 1, 2, 3, 4, 5], ["a"]); show()!.click();
        expect(text("title")).toBe("Strategy: 6 rows");
    });
    it("one mark whose rows share nothing is counted in rows, and nothing is guessed", () => {
        mount({}); pick([0, 1, 2, 3, 4, 6, 7], ["a"]);
        expect(header()).toBe("7 rows");
        show()!.click();
        expect(text("title")).toBe("7 rows");
    });
    it("several marks, and a pick nobody pressed, keep the count of marks", () => {
        mount({}); pick([0, 1, 2, 3, 4, 5], ["a", "b"]);
        expect(header()).toBe("2 marks");
        expect(q(".lch-selcard-rows")!.textContent).toContain("6 of 12 rows");
        delete (container as any).__lchClickedMarks; cards.onSelect([0, 1, 2, 3]);
        expect(header()).toBe("4 marks");
    });
});

describe("a list that isn't whole says so", () => {
    it.each([
        [{ marksNameAll: true }, "The only row the chart has for this mark."],
        [{ ...whole, complete: false }, "This chart was drawn from part of the table. Rows beyond that aren't listed here."],
        [{ ...whole, complete: false, sentRows: 30000, sourceRows: 120000 }, "This chart was drawn from 30,000 of 120,000 rows. Rows beyond that aren't listed here."],
        [{ ...whole, grain: "group" }, "Each line is a total as the report grouped it, not a single record."],
        [{ ...whole, filteredOut: 4 }, "A filter is on. Rows it hides aren't in the chart or in this list."],
        [{ ...whole, columnsWithheld: true }, "Only the columns sent to the chart are listed."],
    ] as any[])("%j", (facts, said) => {
        mount({ facts: () => facts, ...withSheet }); open([0]);
        expect(text("said")).toBe(said);
    });
    it("isn't offered at all for a chart whose marks aren't declared to name all their rows", () => {
        for (const facts of [{}, { ...whole, marksNameAll: undefined }, { ...whole, marksNameAll: false }]) for (const chip of [false, true]) {
            mount({ facts: () => facts }, { chip }); cards.onSelect([1, 3]);
            expect(show()).toBeNull();
            expect(!!q(".lch-selcard")).toBe(!chip);
        }
    });
    it("is offered only when the drawn marks together name every row of the chart", () => {
        const mark = (idx: string, calculated = false) => { const m = document.createElement("i"); m.setAttribute("data-row-idx", idx); if (calculated) m.setAttribute("data-lch-calculated", "1"); container.append(m); return m; };
        container.replaceChildren(); mount({});
        mark("0,1"); mark("2,3,4"); mark("0,1,2,3,4,5", true); cards.onSelect([0, 1]);
        expect(show()).toBeNull();
        expect(cards.rowsPossible()).toBe(false);
        mark("5"); open([0, 1]);
        expect(text("said")).toBe("All 2 rows behind this mark.");
    });
    it("a row with no place on the map keeps no list back; a row that has one does", () => {
        const draw = (idx: string) => { const m = document.createElement("i"); m.setAttribute("data-row-idx", idx); container.replaceChildren(m); mount({}); return cards.rowsPossible(); };
        const map = (names: string[], cells: unknown[][]) => {
            payload = { columns: [{ name: "Place", dataType: "String" }, { name: "__rowIdx__", dataType: "Int64" }, ...names.map(name => ({ name, dataType: "String" }))], rows: cells.map((c, i) => ["x", i, ...c]) };
        };
        const geo = (...ids: string[]) => { (container as any)[CONTAINER_SLOT_GEO] = ids.length ? { type: "FeatureCollection", features: ids.map(id => ({ id, properties: {} })) } : null; };
        map(["__geoIso__"], [["FRA"], [null], [""], ["BRA"]]);
        expect(draw("0")).toBe(false);                       // no geometry known: Brazil may be on it
        geo("FRA", "DEU"); expect(draw("0")).toBe(true);     // a map of Europe has no Brazil
        geo("FRA", "BRA"); expect(draw("0")).toBe(false);
        expect(draw("0,3")).toBe(true);
        expect(draw("99")).toBe(false);                      // no mark names a row at all
        map(["__geoIso__"], [["33101"], ["99999"], ["10001"]]); geo("331", "100");
        expect(draw("0")).toBe(false);
        expect(draw("0,2")).toBe(true);
        map(["__geoLat__", "__geoLon__"], [["1", "2"], [null, "2"], ["1", ""], ["0", "0"]]); geo("FRA");
        expect(draw("0")).toBe(false);
        expect(draw("0,3")).toBe(true);
    });
    it("a chart can say which rows no mark names, or that the rest are on other pages; anything else it says counts as nothing", () => {
        const draw = (said: string) => { const m = document.createElement("i"), t = document.createElement("b"); m.setAttribute("data-row-idx", "0,1,2,3"); t.setAttribute("data-lch-rows-unmarked", said); container.replaceChildren(m, t); mount({}); return cards.rowsPossible(); };
        expect([draw("4,5"), draw("paged"), draw("4, 5")]).toEqual([true, true, true]);
        for (const said of ["4", "", "all", "4,5,x", "4;5"]) expect(draw(said), said).toBe(false);
    });
    it("one line has no figure under it: the line is the figure", () => {
        mount(withSheet); open([1]);
        expect(q(".lch-rows tfoot")!.textContent).toBe("");
    });
    it("the figure under the list is the card's own, whatever the card works out", () => {
        mount({}, { getAggregation: () => "average" }); cards.onSelect([1, 3]);
        const card = q(".lch-selcard")!.textContent!;
        show()!.click();
        const under = q(".lch-rows tfoot")!;
        expect(under.textContent).toBe("Average of Revenue3");
        for (const part of Array.from(under.querySelectorAll("div"))) expect(card).toContain(part.textContent!);
    });
    it("signs only what a reader could go wrong without", () => {
        for (const [facts, sign] of [[{ marksNameAll: true }, false], [whole, false], [{ ...whole, grain: "group" }, false], [{ ...whole, columnsWithheld: true }, false],
                                     [{ ...whole, filteredOut: 1 }, true], [{ ...whole, complete: false }, true]] as any[]) {
            mount({ facts: () => facts, ...withSheet }); open([0]);
            expect(!!q(".lch-rows-sign"), JSON.stringify(facts)).toBe(sign);
        }
    });
    it("draws 50 at a time to 500, keeps the full count in the heading, and gives no total before the last row", () => {
        payload = table(620); mount({}); open(payload.rows.map((r: any) => r[2]));
        expect(lines()).toHaveLength(50);
        expect(text("title")).toBe("Denver: 620 rows");
        expect(text("said")).toBe("Showing 50 of 620 rows.");
        expect(q(".lch-rows tfoot")!.textContent).toBe("");
        for (let i = 0; i < 9; i++) (q(".lch-rows-more") as HTMLButtonElement).click();
        expect(lines()).toHaveLength(500);
        expect(q(".lch-rows-more")).toBeNull();
        expect(text("said")).toBe("Showing 500 of 620 rows.");
        payload = table(60); open(payload.rows.map((r: any) => r[2]));
        (q(".lch-rows-more") as HTMLButtonElement).click();
        expect(lines()).toHaveLength(60);
        expect(q(".lch-rows tfoot")!.textContent).toBe("Sum of Revenue1,830");
    });
});

describe("going to the rows", () => {
    it("the way back stands before the way to the sheet", () => {
        mount(withSheet); open([1, 3]);
        expect(Array.from(q(".lch-rows-head")!.children).map(c => c.className.replace("lch-rows-", ""))).toEqual(["title", "back", "all", "close"]);
    });
    const sheet = (answer: GoToRows) => { const goTo = vi.fn(async () => answer); mount({ goTo, place: r => r + 2 }); return goTo; };
    it("offers it only where there is a sheet", () => {
        mount({}); open([0, 1]);
        expect(q(".lch-rows-all")).toBeNull();
        expect(q(".lch-rows th")!.textContent).toBe("City");
    });
    it("numbers the lines as the sheet does, and goes to one or to all", async () => {
        const goTo = sheet("found"); open([1, 3]);
        expect(lines().map(l => l.firstElementChild!.textContent)).toEqual(["3", "5"]);
        vi.advanceTimersByTime(800);
        goto(1).click(); await flush();
        q(".lch-rows-all")!.click(); await flush();
        expect(goTo.mock.calls).toEqual([[[3]], [[1, 3]]]);
    });
    it("the way to one row is its number: a button that says where it goes, one Tab stop; the line itself is text", async () => {
        const goTo = sheet("found"); open([1, 3]); vi.advanceTimersByTime(800);
        expect(goto(0).getAttribute("aria-label")).toBe("Go to row 3 in the sheet");
        expect([goto(0).tabIndex, goto(1).tabIndex]).toEqual([0, -1]);
        lines()[0].click(); (lines()[0].lastElementChild as HTMLElement).click(); await flush();
        expect(goTo).not.toHaveBeenCalled();
    });
    it("a line whose sheet row isn't known has nothing to press", () => {
        mount({ goTo: async () => "found", place: r => (r === 3 ? null : r + 2) }); open([1, 3]);
        expect(goto(0)).not.toBeNull(); expect(goto(1)).toBeNull();
    });
    it("takes no press in the first moment", async () => {
        const goTo = sheet("found"); open([1]);
        vi.advanceTimersByTime(300); goto(0).click(); await flush();
        expect(goTo).not.toHaveBeenCalled();
    });
    it("says when the table changed, and stops offering", async () => {
        const goTo = sheet("changed"); open([1]);
        vi.advanceTimersByTime(800); goto(0).click(); await flush();
        expect(text("said")).toBe("The table has changed since this chart was drawn. Redraw the chart to go to the rows.");
        expect((q(".lch-rows-all") as HTMLButtonElement).disabled).toBe(true);
        goto(0).click(); await flush();
        expect(goTo).toHaveBeenCalledTimes(1);
    });
    it("moves by arrow keys and goes on Enter", async () => {
        const goTo = sheet("found"); open([1, 3]);
        vi.advanceTimersByTime(800);
        goto(0).focus(); key(goto(0), "ArrowDown");
        expect(document.activeElement).toBe(goto(1));
        goto(1).click(); await flush();
        expect(goTo.mock.calls).toEqual([[[3]]]);
    });
});

describe("closing", () => {
    it("Esc closes the panel first and the card next, and the focus goes back to the control", () => {
        mount(withSheet); open([0]);
        expect(document.activeElement).toBe(q(".lch-rows-title"));
        key(document.activeElement!, "Escape");
        expect(panel()).toBeNull();
        expect(document.activeElement).toBe(show());
        key(document.body, "Escape");
        expect(q(".lch-selcard")).toBeNull();
    });
    it("goes with the selection, with another mark and with a redraw", () => {
        mount(withSheet); open([0]); cards.onSelect([]);
        expect(panel()).toBeNull();
        open([0]); cards.onSelect([1]);
        expect(panel()).toBeNull();
        show()!.click(); cards.clear();
        expect(panel()).toBeNull();
    });
    it("keeps its presses from the chart under it", () => {
        mount(withSheet); const heard = vi.fn(); container.addEventListener("click", heard);
        open([0]); heard.mockClear();
        q(".lch-rows-status")!.click();
        expect(heard).not.toHaveBeenCalled();
    });
});

describe("a calculated mark", () => {
    const mark = (attrs: Record<string, string>) => { const m = document.createElement("i"); for (const k in attrs) m.setAttribute(k, attrs[k]); container.append(m); };
    it("says so and offers no list, though it carries rows", () => {
        mark({ "data-row-idx": "0,1,2", "data-lch-calculated": "1" }); mount({}); cards.onSelect([0, 1, 2]);
        expect(show()).toBeNull();
        expect(q(".lch-selcard-rows")!.textContent).toBe("Calculated from the data; it has no rows of its own.");
        mount({}, { chip: true }); cards.onSelect([0, 1, 2]);
        expect(q(".lch-selcard")).toBeNull();
    });
    it("leaves the marks beside it alone, also one over the same rows that was clicked by its own key", () => {
        mark({ "data-row-idx": "0,1,2", "data-lch-calculated": "1" }); mount(withSheet);
        cards.onSelect([0]);
        expect(show()).not.toBeNull();
        (container as any).__lchClickedMarks = { keys: ["bar-1"], selection: [0, 1, 2] };
        cards.onSelect([0, 1, 2]);
        expect(show()).not.toBeNull();
    });
    it("changes nothing while the rows are off", () => {
        mark({ "data-row-idx": "0", "data-lch-calculated": "1" }); mount(); cards.onSelect([0]);
        expect(q(".lch-selcard-rows")!.textContent).toBe("1 of 6 rows");
    });
});

describe("a chart that gives its marks other rows without a new drawing", () => {
    const settle = async () => { await Promise.resolve(); await Promise.resolve(); };
    const chart = (...idx: string[]) => { container.replaceChildren(...idx.map(v => { const m = document.createElement("i"); m.setAttribute("data-row-idx", v); return m; })); return Array.from(container.children); };
    for (const chip of [false, true]) it(`${chip ? "the line" : "the card"} and the list go when the picked mark gets other rows, or is taken away`, async () => {
        const begin = async (listed: boolean) => {
            const marks = chart("0,1", "2,3,4,5"); mount({}, { chip }); cards.onSelect([0, 1]);
            if (listed) { vi.advanceTimersByTime(800); show()!.click(); expect(panel()).not.toBeNull(); }
            await settle(); expect(show()).not.toBeNull();
            return marks;
        };
        for (const listed of [false, true]) {
            for (const move of [(m: Element) => m.setAttribute("data-row-idx", "2,3"), (m: Element) => m.setAttribute("data-row-idx", "0"), (m: Element) => m.remove()]) {
                const [mark] = await begin(listed);
                move(mark); await settle();
                expect([panel(), q(".lch-selcard")]).toEqual([null, null]);
            }
        }
    });
    it("they stay when another mark changes, and when the mark is drawn afresh with the same rows", async () => {
        const [mark, other] = chart("0,1", "2,3,4,5"); mount({}); open([0, 1]);
        other.setAttribute("data-row-idx", "2,3"); await settle();
        mark.replaceWith(mark.cloneNode(true)); await settle();
        expect(panel()).not.toBeNull();
    });
    it("a pinned card stays: it says what was clicked then", async () => {
        const [mark] = chart("0,1", "2,3,4,5"); mount({}); cards.onSelect([0, 1]);
        q(".lch-selcard-btn")!.click(); mark.remove(); await settle();
        expect(q(".lch-selcard--pinned")).not.toBeNull();
    });
});

describe("where there is no sheet, the rows are offered only when they tell more than the mark does", () => {
    const hover = (words: string[]) => { const tip = document.createElement("div"); tip.append(...words.map(w => { const p = document.createElement("p"); p.textContent = w; return p; }));
        Object.assign(tip.style, { position: "absolute", pointerEvents: "none" }); tip.getBoundingClientRect = () => ({ left: 1, top: 1, right: 9, bottom: 9, width: 8, height: 8 }) as DOMRect; container.append(tip); return tip; };
    beforeEach(() => {
        Object.defineProperty(container, "clientWidth", { value: 600 }); Object.defineProperty(container, "clientHeight", { value: 400 });
        payload = { columns: [{ name: "City", dataType: "String" }, { name: "Revenue", dataType: "Double", isMeasure: true }, { name: "Region", dataType: "String" }, { name: "__rowIdx__", dataType: "Int64" }],
                    rows: [["Denver", 1450, "West", 0], ["Miami", 7, "", 1], ["Boston", 12, "North", 2]] };
    });
    const line = (idx: number[]) => { mount({}, { chip: true }); cards.onSelect(idx); return !!show(); };
    it("one line: only for a column the hover box doesn't carry, by its name or its value", () => {
        const tip = hover(["Denver", "Revenue: 1,450"]);
        expect(line([0])).toBe(true);                    // the region is nowhere on screen
        tip.append("West"); expect(line([0])).toBe(false);
        tip.textContent = "Miami, Revenue 7"; expect(line([1])).toBe(false);   // an empty cell tells nothing
        tip.textContent = "Boston, 112, North"; expect(line([2])).toBe(true);  // 112 is not 12
    });
    it("two lines always; one line with no hover box when the data has more than a name and an amount", () => {
        expect(line([0, 1])).toBe(true);
        expect([line([0]), line([1])]).toEqual([true, false]);
    });
    it("the card counts as seen; with a sheet it is offered all the same", () => {
        mount({}); cards.onSelect([0]);
        expect([!!q(".lch-selcard"), !!show()]).toEqual([true, false]);
        mount(withSheet); cards.onSelect([0]);
        expect(show()).not.toBeNull();
    });
    it("lines a report grouped are counted as lines, in the line, the heading and the window; a host with a sheet says rows", () => {
        const group = () => ({ ...whole, grain: "group" as const });
        mount({ facts: group }, { chip: true }); cards.onSelect([0, 1]);
        expect(q(".lch-selcard span")!.textContent).toMatch(/2 lines$/);
        vi.advanceTimersByTime(800); show()!.click();
        expect(text("title")).toMatch(/2 lines$/);
        payload = table(620); mount({ facts: group }); open(payload.rows.map((r: any) => r[2]));
        expect(text("said")).toContain("Showing 50 of 620 lines.");
        payload = table(6); mount({ facts: group, place: () => null }); open([0, 1]);
        expect(text("title")).toBe("Denver: 2 rows");
    });
});

describe("the one line for a host whose click filters the page", () => {
    it("takes the side where it leaves the chart's own hover box in view", () => {
        Object.defineProperty(container, "clientWidth", { value: 600 }); Object.defineProperty(container, "clientHeight", { value: 400 });
        const tip = document.createElement("div");
        tip.textContent = "Orders: 560"; Object.assign(tip.style, { position: "absolute", pointerEvents: "none" });
        tip.getBoundingClientRect = () => ({ left: 212, top: 162, right: 290, bottom: 200, width: 78, height: 38 }) as DOMRect;
        container.append(tip);
        const wide = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(150), high = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(28);
        const at = (hidden: boolean) => { tip.style.opacity = hidden ? "0" : "1"; mount({}, { chip: true }); container.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 200, clientY: 150 })); cards.onSelect([0, 1]); const c = q(".lch-selcard")!; return [c.style.left, c.style.top]; };
        expect(at(true)).toEqual(["212px", "162px"]);
        expect(at(false)).not.toEqual(["212px", "162px"]);
        wide.mockRestore(); high.mockRestore();
    });
    it("opens beside the click, also when the host answers that click on the container itself; without a click, beside the mark", () => {
        const mark = container.querySelector<HTMLElement>("[data-row-idx]")!;
        mark.setAttribute("data-row-idx", "0,1,2,3,4,5");
        Object.defineProperty(container, "clientWidth", { value: 600 }); Object.defineProperty(container, "clientHeight", { value: 400 });
        mark.getBoundingClientRect = () => ({ left: 100, top: 40, width: 20, height: 10 }) as DOMRect;
        container.addEventListener("click", () => cards.onSelect([0, 1, 2, 3, 4, 5]), true);   // the host was there first
        mount({}, { chip: true });
        const at = () => { const c = q(".lch-selcard")!; return [c.style.left, c.style.top]; };
        mark.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 200, clientY: 150 }));
        expect(at()).toEqual(["212px", "162px"]);
        cards.onSelect([0, 1, 2, 3, 4, 5]);
        expect(at()).toEqual(["212px", "162px"]);
        mount({}, { chip: true });
        mark.dispatchEvent(new MouseEvent("click", { bubbles: true }));                         // a key's press has no place
        expect(at()).toEqual(["122px", "57px"]);
    });
    it("says what was clicked and how to see its rows, and opens them after a moment", () => {
        mount({}, { chip: true }); cards.onSelect([1, 3]);
        expect(q(".lch-selcard")!.textContent).toBe("Denver: 2 rowsShow rows");
        show()!.click();
        expect(panel()).toBeNull();
        vi.advanceTimersByTime(800); show()!.click();
        expect(lines()).toHaveLength(2);
        cards.onSelect([]);
        expect(container.childElementCount).toBe(1);   // the chart alone
    });
    it("shows nothing at all while the rows are off", () => {
        mount({ enabled: () => false }, { chip: true }); cards.onSelect([1]);
        expect(container.childElementCount).toBe(1);   // the chart alone
    });
});

it("logs counts and cases only, never a value", async () => {
    payload.rows[0][0] = "Secretville"; mount({ goTo: async () => "found", place: r => r + 2 }); open([0]);
    vi.advanceTimersByTime(800); goto(0).click(); await flush();
    expect(logs.map(l => l[0])).toEqual(["rows-panel", "rows-goto", "rows-panel"]);
    expect(JSON.stringify(logs)).not.toContain("Secretville");
});

it("doesn't call rows marks when there are too many names to give", () => {
    payload.rows.forEach((r: any, i: number) => { r[0] = `City ${i}`; });
    mount({}); open([0, 1, 2, 3, 4]);
    expect(text("title")).toBe("5 rows");
    expect(text("said")).toBe("All 5 rows behind these marks.");
});

it("one clicked mark without a name of its own is still one mark", () => {
    payload.rows.forEach((r: any, i: number) => { r[0] = `City ${i}`; });
    mount({});
    (container as any)[CONTAINER_SLOT_CLICKED_MARKS] = { keys: ["other"], selection: [0, 1, 2, 3, 4] };
    open([0, 1, 2, 3, 4]);
    expect(text("title")).toBe("5 rows");
    expect(text("said")).toBe("All 5 rows behind this mark.");
    (container as any)[CONTAINER_SLOT_CLICKED_MARKS] = null;
});

it("in a right-to-left list the headings hold on to the same side as their columns, whatever language a name is in", () => {
    mount({ ...withSheet, place: r => r + 2 }, { cultureCode: "ar", strings: chartHostStrings("ar") }); open([0, 1]);
    const first = [q(".lch-rows th")!, q(".lch-rows td")!];
    expect(first.map(e => [e.style.position, e.style.right, e.style.left])).toEqual([["sticky", "0px", ""], ["sticky", "0px", ""]]);
});

it("covers a column the edge cuts, a number or a text, at either end, and rests on whole columns", () => {
    // Row numbers stay (0-40); then City 40-120, Revenue 120-220, in a view of 200.
    mount({ ...withSheet, place: r => r + 2 }); open([0, 1]);
    const scroller = q(".lch-rows-scroll")!, ths = Array.from(container.querySelectorAll<HTMLElement>(".lch-rows th"));
    const at = (e: HTMLElement, left: number, right: number) => { e.getBoundingClientRect = () => ({ left, right, top: 0, bottom: 100, width: right - left, height: 100 }) as DOMRect; };
    for (const [k, v] of [["clientWidth", 200], ["scrollWidth", 220]] as const) Object.defineProperty(scroller, k, { value: v, configurable: true });
    at(scroller, 0, 200);
    const scrolled = (x: number) => { at(ths[0], 0, 40); at(ths[1], 40 - x, 120 - x); at(ths[2], 120 - x, 220 - x); scroller.dispatchEvent(new Event("scroll")); };
    const end = q(".lch-rows-cut-end")!, start = q(".lch-rows-cut-start")!;
    scrolled(0);
    expect([end.style.display, end.dataset.cut, end.textContent, end.style.left, end.style.width]).toEqual(["block", "covered", "…", "120px", "80px"]);
    // The number itself isn't drawn, in a high-contrast theme either; its words stay.
    const value = container.querySelector<HTMLElement>(".lch-rows tbody tr td:nth-child(3)")!.firstElementChild as HTMLElement;
    expect(value.style.getPropertyValue("-webkit-text-fill-color") + "/" + value.style.getPropertyValue("forced-color-adjust")).toBe("transparent/none");
    expect(value.textContent).toMatch(/\d/);
    expect(start.style.display).toBe("none");
    scrolled(20);
    expect(end.style.display).toBe("none");
    expect([start.style.display, start.dataset.cut, start.textContent]).toEqual(["block", "covered", "…"]);
});

it("takes the whole frame when it would lie over the mark that was picked", () => {
    mount({}); Object.defineProperty(container, "clientHeight", { value: 600, configurable: true });
    const at = (el: Element, top: number) => { el.getBoundingClientRect = () => ({ top, bottom: top + 20, left: 0, right: 20, width: 20, height: 20 }) as DOMRect; };
    const old = HTMLElement.prototype.getBoundingClientRect, h = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight");
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", { value: 20, configurable: true });
    HTMLElement.prototype.getBoundingClientRect = function () { return ({ top: this.classList.contains("lch-rows") ? 400 : 0, bottom: 600, left: 0, right: 600, width: 600, height: 200 }) as DOMRect; };
    try {
        const marks = Array.from(container.querySelectorAll("[data-row-idx]")), one = marks.find(m => m.getAttribute("data-row-idx")!.split(",").includes("0"))!;
        const rows = one.getAttribute("data-row-idx")!.split(",").map(Number);
        marks.forEach(m => at(m, 100)); open(rows);
        expect(q(".lch-rows")!.dataset.size).toBe("docked");
        for (const [top, size] of [[450, "whole"], [394, "whole"], [380, "docked"]] as const) {   // 6 of its 20 pixels left, then all of them
            at(one, top); open(rows);
            expect(q(".lch-rows")!.dataset.size).toBe(size);
        }
        // Its legend entry, higher up, doesn't count as the mark in view.
        const entry = document.createElement("div"); entry.className = "d3-legend-mark"; entry.setAttribute("data-row-idx", one.getAttribute("data-row-idx")!);
        container.append(entry); at(entry, 20); at(one, 450); open(rows);
        expect(q(".lch-rows")!.dataset.size).toBe("whole");
    } finally { HTMLElement.prototype.getBoundingClientRect = old; if (h) Object.defineProperty(HTMLElement.prototype, "offsetHeight", h); }
});
