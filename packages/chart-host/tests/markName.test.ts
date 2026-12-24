// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { createChartHost } from "../src/host";
import { chartHostStrings } from "../src/strings";
import { renderText } from "../src/hostText";
import { KEYBOARD_STAMP, markNameOf, rowNameOf } from "../src/keyboardMarks";

// WHAT A SCREEN READER CALLS A MARK THAT STANDS FOR SEVERAL ROWS. It was read as the first of them, so a flow chart's node
// "San Francisco" was called "Dallas, San Francisco, 32.9, -97.04" and a histogram's bar was called after one of its people.

const DATA = {
    columns: [{ name: "From" }, { name: "To" }, { name: "Carrier" }, { name: "Seats", dataType: "Int64" }],
    rows: [
        ["Dallas", "San Francisco", "Delta", 120],
        ["Boston", "San Francisco", "Delta", 138],
        ["San Francisco", "Miami", "United", 90],
        ["Boston", "Miami", "United", 1200],
    ],
};
const SVG = "http://www.w3.org/2000/svg";

let els: HTMLElement[] = [];
afterEach(() => { els.forEach(e => e.remove()); els = []; });

/** A stamped chart whose body draws into `container` with `svg(tag, attrs, text, parent)`. */
function draw(body: string, extra: Record<string, unknown> = {}, data: unknown = DATA) {
    const el = document.createElement("div");
    document.body.appendChild(el);
    els.push(el);
    const code = `${KEYBOARD_STAMP}
function render(container, data, options) {
  const doc = container.ownerDocument, root = doc.createElementNS("${SVG}", "svg");
  container.appendChild(root);
  const svg = (tag, attrs, text, parent) => {
    const e = doc.createElementNS("${SVG}", tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text != null) e.appendChild(doc.createTextNode(text));
    (parent || root).appendChild(e);
    return e;
  };
  ${body}
}`;
    const host = createChartHost(el, { code, d3: {}, data, ...extra } as any);
    host.render();
    return { el, host, names: () => Array.from(el.querySelectorAll("[class~=d3-mark]")).map(m => m.getAttribute("aria-label")) };
}
const M = (rows: string) => `{ class: "d3-mark", "data-row-idx": "${rows}" }`;

describe("a mark for several rows", () => {
    it("is read by the words drawn in it", () => {
        expect(draw(`svg("text", ${M("0,1,2")}, "San Francisco  348");`).names()).toEqual(["San Francisco 348"]);
        expect(draw(`const g = svg("g", ${M("0,1")}); svg("rect", {}, null, g); svg("text", {}, "Delta", g); svg("text", {}, "258", g);`).names())
            .toEqual(["Delta, 258"]);
    });

    it("is read whole when its label is cut to its room", () => {
        expect(draw(`const t = svg("text", ${M("0,1,2")}, "San Fr\\u2026348"); t.__llmFullLabel = "San Francisco  348";`).names())
            .toEqual(["San Francisco 348"]);
        expect(draw(`const g = svg("g", ${M("0,1,2")}); const t = svg("text", {}, "San Fr\\u2026", g); svg("title", {}, "San Francisco", t);`).names())
            .toEqual(["San Francisco"]);
    });

    it("is read by the chart's label for the same rows when it draws none itself", () => {
        const { names } = draw(`svg("rect", ${M("0,1,2")}); svg("text", { "data-row-idx": "0,1,2" }, "San Francisco"); svg("text", { "data-row-idx": "2,3" }, "Miami");`);
        expect(names()).toEqual(["San Francisco"]);
    });

    it("is read by what all its rows share, a figure beside it after that", () => {
        expect(draw(`svg("path", ${M("0,1")});`).names()).toEqual(["San Francisco, Delta"]);
        expect(draw(`svg("rect", ${M("2,3")}); svg("text", { "data-row-idx": "2,3" }, "1.3K");`).names()).toEqual(["Miami, United, 1.3K"]);
    });

    it("a figure and its unit are no name, in any language", () => {
        for (const w of ["12 days", "1,234 USD", "1,2 Mio.", "1.2\u4e07", "\u20ac 1.2K"])
            expect(draw(`const g = svg("g", ${M("0,1")}); svg("text", {}, ${JSON.stringify(w)}, g);`).names()).toEqual([`San Francisco, Delta, ${w}`]);
        for (const w of ["2 of 4 stores", "Delta 12"])
            expect(draw(`const g = svg("g", ${M("0,1")}); svg("text", {}, ${JSON.stringify(w)}, g);`).names()).toEqual([w]);
    });

    it("is read by how many rows it holds when they share nothing, never as one of them", () => {
        const { names } = draw(`svg("rect", ${M("0,2")});`);
        expect(names()).toEqual(["2 of 4 rows"]);
        const text = renderText(chartHostStrings("de-DE"));
        expect(draw(`svg("rect", ${M("0,2")});`, { options: { cultureCode: "de-DE", text } }).names()).toEqual(["2 von 4 Zeilen"]);
    });

    it("keeps the name the chart gave it", () => {
        expect(draw(`svg("rect", { class: "d3-mark", "data-row-idx": "0,1", "aria-label": "Into San Francisco" });`).names()).toEqual(["Into San Francisco"]);
        const tip = JSON.stringify(JSON.stringify({ name: "Two flights", lines: [["Seats", "258"]] }));
        expect(draw(`svg("rect", { class: "d3-mark", "data-row-idx": "0,1", "data-llm-tip": ${tip} });`).names()).toEqual(["Two flights"]);
        const { el } = draw(`const r = svg("rect", ${M("0,1")}); svg("title", {}, "Into San Francisco: 258", r);`);
        expect(el.querySelector(".d3-mark")!.hasAttribute("aria-label")).toBe(false);          // its own title is its name
    });

    it("leaves out what is not drawn", () => {
        const { names } = draw(`const g = svg("g", ${M("0,1")}); svg("text", { style: "display:none" }, "Hidden", g); svg("text", { "aria-hidden": "true" }, "Icon", g); svg("text", {}, "\\u25C0", g);`);
        expect(names()).toEqual(["San Francisco, Delta"]);
    });
});

describe("a mark for one row", () => {
    it("is read as its row, whatever it draws", () => {
        const { names } = draw(`svg("text", ${M("1")}, "Bos\\u2026"); svg("rect", ${M("3")});`);
        expect(names()).toEqual(["Boston, San Francisco, Delta, 138", "Boston, Miami, United, 1,200"]);
        const m = document.createElement("div");
        m.setAttribute("data-row-idx", "1,1");
        expect(markNameOf(m, DATA)).toBe(rowNameOf(DATA.columns, DATA.rows[1]));                // the same row twice is one row
        m.setAttribute("data-row-idx", "9");
        expect(markNameOf(m, DATA)).toBeNull();
    });
});

it("a mark the chart moves to other rows is named again, and a name the chart changed is kept", () => {
    const { el, names } = draw(`svg("rect", ${M("0,1")}); svg("rect", ${M("2,3")});`);
    expect(names()).toEqual(["San Francisco, Delta", "Miami, United"]);
    const [a, b] = Array.from(el.querySelectorAll(".d3-mark"));
    a.setAttribute("data-row-idx", "2,3");
    b.setAttribute("data-row-idx", "0,1"); b.setAttribute("aria-label", "The chart's own");
    b.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(names()).toEqual(["Miami, United", "The chart's own"]);
});

it("a figure or a short value they share is read with its column's name", () => {
    const m = document.createElement("div");
    m.setAttribute("data-row-idx", "0,1");
    const columns = [{ name: "Player" }, { name: "Position" }, { name: "Age" }, { name: "Injured" }, { name: "Team" }];
    const rows = [["Ann", "C", 17, false, "Milwaukee"], ["Bo", "C", 17, false, "Milwaukee"], ["Cy", "G", 20, true, "Boston"]];
    expect(markNameOf(m, { columns, rows })).toBe("Position: C, Age: 17, Injured: false, Milwaukee");
});

it("a group over part of the table's dates says which, so one week's candle is told from the next", () => {
    const columns = [{ name: "Day", dataType: "DateTime" }, { name: "Ticker" }, { name: "Close" }];
    const rows = Array.from({ length: 30 }, (_, i) => [`2024-01-${String(i + 1).padStart(2, "0")}T00:00:00.000Z`, "AAPL Inc", 100 + i]);
    const m = document.createElement("div");
    const named = (idx: number[], r: unknown[][] = rows) => { m.setAttribute("data-row-idx", idx.join(",")); return markNameOf(m, { columns, rows: r, culture: "en-US" }); };
    expect(named([0, 1, 2, 3])).toBe("Jan 1, 2024 \u2013 Jan 4, 2024, AAPL Inc");
    expect(named([9, 7, 8])).toBe("Jan 8, 2024 \u2013 Jan 10, 2024, AAPL Inc");
    expect(named(rows.map((_, i) => i))).toBe("AAPL Inc");
    expect(named([0, 29])).toBe("AAPL Inc");
    // a first row with no date of its own, and dates given as Date objects
    const some = rows.map((r, i) => [i === 3 ? null : new Date(r[0] as string), r[1], r[2]]);
    expect(named([1, 2, 3], some)).toBe("Jan 2, 2024 \u2013 Jan 3, 2024, AAPL Inc");
    expect(named([3, 1, 2], some)).toBe("AAPL Inc");
});

it("dates the rows share are read as the reader's date", () => {
    const rows = [["2024-03-01T00:00:00.000Z", "A", 1], ["2024-03-01T00:00:00.000Z", "B", 2]];
    const m = document.createElement("div");
    m.setAttribute("data-row-idx", "0,1");
    const columns = [{ name: "Day", dataType: "DateTime" }, { name: "Who" }, { name: "N" }];
    expect(markNameOf(m, { columns, rows, culture: "en-US" })).toBe("Mar 1, 2024");
    expect(markNameOf(m, { columns, rows: rows.map(r => [new Date(r[0] as string), r[1], r[2]]), culture: "en-US" })).toBe("Mar 1, 2024");
});
