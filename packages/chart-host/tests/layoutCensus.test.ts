// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { censusLayout, layoutCensusLine } from "../src/layoutCensus";

// jsdom has no layout, so every box is written on the element itself (data-box="left,top,width,height") and read back here: the
// census is arithmetic over rectangles, and a real page is where its numbers were checked. Both overflow directions are written out,
// because jsdom doesn't split the shorthand as a browser does.
type R = [number, number, number, number];
const NONE = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
function rectOf(el: Element | null): any {
    const v = el?.getAttribute?.("data-box");
    if (!v) return NONE;
    const [l, t, w, h] = v.split(",").map(Number);
    return { left: l, top: t, right: l + w, bottom: t + h, width: w, height: h };
}
beforeEach(() => {
    document.body.innerHTML = "";
    (Element.prototype as any).getBoundingClientRect = function () { return rectOf(this); };
    // Words in HTML are measured by a range over their text node: data-ink on the parent, else its own box.
    (Range.prototype as any).getBoundingClientRect = function () {
        const p = this.startContainer.parentElement as Element;
        const ink = p.getAttribute("data-ink");
        if (!ink) return rectOf(p);
        const [l, t, w, h] = ink.split(",").map(Number);
        return { left: l, top: t, right: l + w, bottom: t + h, width: w, height: h };
    };
});
function draw(html: string, frame: R = [0, 0, 400, 300]): HTMLElement {
    const c = document.createElement("div");
    c.setAttribute("data-box", frame.join(","));
    c.innerHTML = html;
    document.body.appendChild(c);
    return c;
}
const NO_LIMIT = { budgetMs: 1e9 };
const text = (s: string, r: R, attrs = "") => `<text data-box="${r}" ${attrs}>${s}</text>`;
const svg = (inner: string, style = "overflow-x:hidden;overflow-y:hidden") => `<svg data-box="0,0,400,300" style="${style}">${inner}</svg>`;
const dot = (x: number, y: number) => `<circle class="d3-mark" data-row-idx="1" data-box="${x},${y},4,4"></circle>`;

describe("censusLayout: texts", () => {
    it("counts a label the svg's edge cuts, and not one an svg with visible overflow lets out", () => {
        const labels = text("inside", [10, 10, 40, 12]) + text("past the right edge", [380, 50, 60, 12]);
        expect(censusLayout(draw(svg(labels)), NO_LIMIT)).toMatchObject({ laidOut: true, texts: 2, cut: 1, shortened: 0 });
        expect(censusLayout(draw(svg(labels, "overflow-x:visible;overflow-y:visible")), NO_LIMIT).cut).toBe(0);
    });

    it("a title turned on its side is cut when the tops of its letters are, not when only the room above them is", () => {
        const side = (left: number, words: string, b: number) => {
            const c = draw(svg(text(words, [left, 60, 15, 90], 'class="s"')));
            (c.querySelector(".s") as any).getScreenCTM = () => ({ a: 0, b, c: -b, d: 0 });
            return censusLayout(c, NO_LIMIT).cut;
        };
        // The frame ends at 400. Read downwards, the letters' tops point right: 3 px past is empty, 6 px past takes them.
        expect([379, 388, 391].map(l => side(l, "Cumulative share", 1))).toEqual([0, 0, 1]);
        // Read upwards, the tops point left, and the descender of a "y" points right with no room to spare.
        expect(side(-3, "Complaints", -1)).toBe(0);
        expect(side(-6, "Complaints", -1)).toBe(1);
        expect([side(388, "Revenue", -1), side(388, "Quantity", -1)]).toEqual([0, 1]);
    });

    it("the same room above a level title, and none for an accented capital or along the words", () => {
        const at = (words: string, r: R) => censusLayout(draw(svg(text(words, r))), NO_LIMIT).cut;
        expect([at("Sales", [10, -3, 40, 15]), at("Sales", [10, -5, 40, 15]), at("\u00c9tat", [10, -3, 40, 15])]).toEqual([0, 1, 1]);
        expect([at("Sales", [363, 50, 40, 15]), at("Sales", [-3, 50, 40, 15])]).toEqual([1, 1]);
    });

    it("the sliver of room beside the last letter is not a letter: under an eighth of the line past the edge is whole", () => {
        const at = (words: string, r: R) => censusLayout(draw(svg(text(words, r))), NO_LIMIT).cut;
        // A number set flush right in a table cell, its box 1.6 px past the cell: every digit shows.
        expect([at("412K", [373.6, 50, 28, 16]), at("412K", [374.5, 50, 28, 16]), at("-44K", [-1.6, 50, 28, 16]), at("\u25bc -44K", [361.6, 50, 40, 16])]).toEqual([0, 1, 0, 0]);
        // A script that can fill its box gets no such room.
        expect(at("\u65e5\u672c", [373.6, 50, 28, 16])).toBe(1);
    });

    it("counts an ellipsis as shortened, whether the chart wrote it or the browser drew it", () => {
        const c = draw(svg(text("A long na…", [10, 10, 60, 12])) + `<div style="overflow-x:hidden;overflow-y:hidden;text-overflow:ellipsis" data-box="0,100,60,14" data-ink="0,100,140,14">a long cell</div>`);
        expect(censusLayout(c, NO_LIMIT)).toMatchObject({ texts: 2, shortened: 2, cut: 0 });
    });

    const table = (bodyX: string) => `<div class="head" style="overflow-x:hidden;overflow-y:hidden" data-box="0,0,400,20"><b data-box="450,2,80,14">Last column</b></div>
        <div class="body" style="overflow-x:${bodyX};overflow-y:auto" data-box="0,20,400,200"><i data-box="10,30,40,14">Atlanta</i><i data-box="450,30,60,14">1,204</i><i data-box="10,500,60,14">below the fold</i></div>`;
    function wide(c: HTMLElement) {
        for (const e of Array.from(c.querySelectorAll(".head,.body"))) {
            Object.defineProperty(e, "scrollWidth", { value: 560 }); Object.defineProperty(e, "clientWidth", { value: 400 });
        }
        return c;
    }
    it("a table column the reader can't scroll to is cut, its header too", () => {
        expect(censusLayout(wide(draw(table("hidden"))), NO_LIMIT)).toMatchObject({ cut: 2 });
    });
    it("the same column in a table that scrolls sideways is not, and neither is the header that moves with it", () => {
        expect(censusLayout(wide(draw(table("auto"))), NO_LIMIT)).toMatchObject({ cut: 0, overlapping: 0 });
    });

    it("leaves out what no reader sees: a tooltip at opacity 0, and a line for screen readers", () => {
        const c = draw(svg(text("Atlanta", [10, 10, 60, 12])) + `<div style="opacity:0"><span data-box="10,10,60,12">tooltip</span></div>
            <span style="overflow-x:hidden;overflow-y:hidden" data-box="10,10,1,1" data-ink="10,10,80,14">12 rows match</span>`);
        expect(censusLayout(c, NO_LIMIT)).toMatchObject({ texts: 1, cut: 0, overlapping: 0 });
    });

    it("counts labels on top of each other, not neighbours that touch, a halo, or a row half under the fold", () => {
        expect(censusLayout(draw(svg(text("CO", [10, 10, 40, 14]) + text("SO2", [12, 18, 40, 14]))), NO_LIMIT).overlapping).toBe(2);
        expect(censusLayout(draw(svg(text("Jan 2024", [10, 10, 44, 14]) + text("Feb 2024", [50, 10, 44, 14]))), NO_LIMIT).overlapping).toBe(2);
        // A label and its value set close together: their boxes share a third of a line, and the words are clear of each other.
        expect(censusLayout(draw(svg(text("+5.0%", [10, 105, 40, 14]) + text("112K", [10, 114.6, 40, 14]))), NO_LIMIT).overlapping).toBe(0);
        expect(censusLayout(draw(svg(text("CO", [10, 10, 40, 14]) + text("SO2", [10, 23, 40, 14]))), NO_LIMIT).overlapping).toBe(0);
        expect(censusLayout(draw(svg(text("CO", [10, 10, 40, 14]) + text("CO", [10, 10, 40, 14]))), NO_LIMIT).overlapping).toBe(0);
        const fold = `<div style="overflow-y:auto;overflow-x:hidden" data-box="0,0,400,200"><i data-box="10,192,60,16">Row 9</i></div><span data-box="10,201,90,14">rows 1 to 9</span>`;
        expect(censusLayout(draw(fold), NO_LIMIT).overlapping).toBe(0);
    });

    it("a label's own hover text is not part of the label", () => {
        const hover = (shown: string, tip: string, r: R) => `<text data-box="${r}">${shown}<title>${tip}</title></text>`;
        expect(censusLayout(draw(svg(hover("A long na\u2026", "A long name", [10, 10, 60, 12]))), NO_LIMIT)).toMatchObject({ texts: 1, shortened: 1 });
        expect(censusLayout(draw(svg(hover("36.7K", "7K, of the quarry", [40, 0, 320, 160]) + text("Total cost", [150, 136, 90, 16]))), NO_LIMIT).overlapping).toBe(0);
        expect(censusLayout(draw(svg(`<text data-box="10,10,60,12"><title>only a tip</title></text>`)), NO_LIMIT).texts).toBe(0);
    });

    it("a small label in the empty room of a very large one is clear of it, and one across its digits isn't", () => {
        const card = (y: number, big = "4.32K") => censusLayout(draw(svg(text(big, [40, 0, 320, 160]) + text("Total cost", [150, y, 90, 16]))), NO_LIMIT).overlapping;
        // The digits stand from 35 to 125; the box runs from 0 to 160.
        expect([card(4), card(136), card(70), card(112)]).toEqual([0, 0, 2, 2]);
        // A comma or a descender reaches down into that room.
        expect(card(136, "4,320")).toBe(2);
    });

    it("doesn't compare slanted labels, whose upright boxes cross while the words don't", () => {
        const c = draw(svg(text("January", [10, 10, 40, 40], 'class="s"') + text("February", [20, 10, 40, 40], 'class="s"')));
        for (const t of Array.from(c.querySelectorAll(".s"))) (t as any).getScreenCTM = () => ({ a: 0.7, b: -0.7, c: 0.7, d: 0.7 });
        expect(censusLayout(c, NO_LIMIT).overlapping).toBe(0);
    });
});

describe("censusLayout: the plot", () => {
    it("says how much of the frame the marks use, and leaves legend marks out", () => {
        const c = draw(svg(dot(100, 60) + dot(296, 146) + `<rect class="d3-mark d3-legend-mark" data-box="0,0,10,10"></rect>`));
        expect(censusLayout(c, NO_LIMIT)).toMatchObject({ marks: 2, usedWidthPct: 50, usedHeightPct: 30, middleSpreadPct: -1 });
        expect(censusLayout(draw(svg("")), NO_LIMIT)).toMatchObject({ marks: 0, usedWidthPct: -1, usedHeightPct: -1 });
    });

    it("sees one extreme value squeeze the rest, in dots and in bars that stand on one line", () => {
        const xs = Array.from({ length: 20 }, (_, i) => i);
        const even = xs.map(i => dot(i * 19, 280 - i * 14)).join("");
        expect(censusLayout(draw(svg(even)), NO_LIMIT).middleSpreadPct).toBeGreaterThan(75);
        const squeezed = xs.map(i => dot(i * 19, i === 19 ? 5 : 280 - (i % 5))).join("");
        expect(censusLayout(draw(svg(squeezed)), NO_LIMIT).middleSpreadPct).toBeLessThan(10);
        const bars = xs.map(i => { const h = i === 0 ? 280 : 8 + (i % 4); return `<rect class="d3-mark" data-box="${i * 19},${290 - h},15,${h}"></rect>`; }).join("");
        expect(censusLayout(draw(svg(bars)), NO_LIMIT).middleSpreadPct).toBeLessThan(10);
    });

    it("has nothing to say about marks in one row", () => {
        expect(censusLayout(draw(svg(Array.from({ length: 12 }, () => dot(100, 100)).join(""))), NO_LIMIT).middleSpreadPct).toBe(-1);
    });
});

describe("censusLayout: safety", () => {
    it("reports numbers only: no label or value is anywhere in the result or its line", () => {
        const r = censusLayout(draw(svg(text("Secret Customer", [380, 10, 60, 12]) + text("Secret Customer 2", [382, 12, 60, 12]) + dot(5, 5))), NO_LIMIT);
        for (const v of Object.values(r)) expect(["number", "boolean"]).toContain(typeof v);
        expect(JSON.stringify(r) + layoutCensusLine(r)).not.toMatch(/secret/i);
        expect(layoutCensusLine(r)).toMatch(/^texts=2 shortened=0 cut=2 overlapping=0 marks=1 used=\d+x\d+ middle=-1 ms=\d+$/);
    });

    it("passes over a table's rows below the frame for one measurement each", () => {
        const rows = Array.from({ length: 100 }, (_, i) => `<div data-box="0,${i * 20},400,20">${[0, 1, 2, 3].map(j => `<i data-box="${j * 90},${i * 20 + 3},60,14">v${i}${j}</i>`).join("")}</div>`).join("");
        const c = draw(rows);
        let measured = 0;
        const was = (Range.prototype as any).getBoundingClientRect;
        (Range.prototype as any).getBoundingClientRect = function () { measured++; return was.call(this); };
        expect(censusLayout(c, NO_LIMIT)).toMatchObject({ texts: 60, cut: 0, overlapping: 0, partial: false });
        expect(measured, "15 rows of 4 are in the frame").toBe(60);
    });

    it("reads a drawing, what follows it, and HTML placed inside one, each once", () => {
        const c = draw(`<p data-box="0,0,80,14">Title</p><div><b data-box="90,0,40,14">Unit</b>` + svg(text("In the chart", [10, 40, 60, 14])
            + `<foreignObject><div data-box="10,60,60,14">Placed</div></foreignObject>`) + `<b data-box="10,100,40,14">Note</b></div><p data-box="0,120,80,14">Footer</p>`);
        expect(censusLayout(c, NO_LIMIT)).toMatchObject({ texts: 6, partial: false });
    });

    it("stops at its limits and says so", () => {
        const many = Array.from({ length: 200 }, (_, i) => text("L" + i, [1 + i, 1 + i, 20, 1])).join("");
        const c = draw(svg(many));
        expect(censusLayout(c, { ...NO_LIMIT, limit: 50 })).toMatchObject({ texts: 50, partial: true });
        expect(censusLayout(c, { budgetMs: -1 }).partial).toBe(true);
        expect(censusLayout(c, NO_LIMIT)).toMatchObject({ texts: 200, partial: false });
    });

    it("says nothing was measured without a layout, and never throws", () => {
        expect(censusLayout(draw("", [0, 0, 0, 0]))).toMatchObject({ laidOut: false, marks: 0 });
        for (const bad of [null, undefined, {}, { getBoundingClientRect() { throw new Error("x"); } }]) expect(censusLayout(bad).laidOut).toBe(false);
        expect(layoutCensusLine(censusLayout(null))).toBe("");
    });

    it("changes nothing on the page", () => {
        const c = draw(svg(text("a", [10, 10, 40, 14]) + dot(1, 1)));
        const before = c.outerHTML;
        censusLayout(c, NO_LIMIT);
        expect(c.outerHTML).toBe(before);
    });
});
