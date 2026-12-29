import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { JSDOM } from "jsdom";
import { applyLabelContrast, LABEL_CONTRAST_DONE_ATTR } from "../src/labelContrastDom";
import { createChartHost } from "../src/host";
import { DARK_TEXT, LIGHT_TEXT } from "../src/labelContrast";

/*
    THE LABELS ON THE MARKS CAN BE READ, IN EVERY HOST.

    Ported from the Power BI visual when the pass moved into this package, plus the cases only
    the shared entry point can have. The defect these exist for is not a Power BI defect: a
    generated chart colours an in-mark label from the mark's NOMINAL hue, the mark's ACTUAL
    rendered fill is something else, and only a post-render read of the real DOM knows it. Until
    this moved, the Excel add-in and a React page shipped every such label unreadable.

    jsdom has no layout engine: every box is zero and there is no isPointInFill. So the DOM tests
    below stub getBoundingClientRect on the shapes and texts directly, and where a case needs
    the GEOMETRIC backing (a ring's hole, the majority rule) they stub isPointInFill too. That is
    honest for what is being tested - the resolution and the decisions - not the browser's
    layout. The real-Chromium control set lives beside the visual and is re-run there.
*/

let dom: JSDOM;
let doc: Document;
let container: any;

const box = (x: number, y: number, w: number, h: number) =>
    ({ x, y, width: w, height: h, top: y, left: x, right: x + w, bottom: y + h }) as DOMRect;

function svg(tag: string, attrs: Record<string, string> = {}, rect?: DOMRect) {
    const el = doc.createElementNS("http://www.w3.org/2000/svg", tag) as any;
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (rect) el.getBoundingClientRect = () => rect;
    return el;
}

function text(content: string, attrs: Record<string, string>, rect: DOMRect) {
    const t = svg("text", attrs, rect);
    t.textContent = content;
    return t;
}

// A pass that takes long isn't run again for a chart that moves, so a busy machine changes the outcome. The clock stands
// still here: every pass takes no time, except where a test says otherwise.
beforeEach(() => { const now = Date.now(); vi.spyOn(Date, "now").mockImplementation(() => now); });
afterEach(() => { vi.restoreAllMocks(); });

beforeEach(() => {
    dom = new JSDOM("<!doctype html><html><body><div id='c'><svg id='s'></svg></div></body></html>");
    doc = dom.window.document as any;
    container = doc.getElementById("c");
    // jsdom's <svg> has no createSVGPoint; the geometric cases below need one on the REAL owner
    // element, because ownerSVGElement is a getter and cannot be stubbed on the shapes.
    (doc.getElementById("s") as any).createSVGPoint = () =>
        ({ x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } });
});

const root = () => doc.getElementById("s")!;

describe("applyLabelContrast - the decisions the visual made, now shared", () => {
    it("recolours a dark label sitting wholly on a dark tile to white", () => {
        root().appendChild(svg("rect", { fill: "#12239e" }, box(0, 0, 300, 200)));
        const t = text("Qingdao", { fill: "#252423" }, box(120, 90, 60, 20));
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.scanned).toBe(1);
        expect(r.fixed).toBe(1);
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);
        expect(t.getAttribute(LABEL_CONTRAST_DONE_ATTR)).toBe("1");
    });

    it("composites a low-opacity band over the page - the pale header that started the pass", () => {
        // A header band at fill-opacity 0.18 over white READS pale; the code picked white text
        // from the nominal dark hue. Against the composite, white fails and black is chosen.
        root().appendChild(svg("rect", { fill: "#12239e", "fill-opacity": "0.18" }, box(0, 0, 300, 40)));
        const t = text("Channel", { fill: "#ffffff" }, box(10, 10, 80, 20));
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.fixed).toBe(1);
        expect(t.getAttribute("fill")).toBe(DARK_TEXT);
    });

    it("leaves a label that is on no shape alone - axis, legend, title, caption", () => {
        root().appendChild(svg("rect", { fill: "#12239e" }, box(0, 0, 100, 100)));
        const t = text("Axis title", { fill: "#252423" }, box(150, 150, 60, 20));
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.scanned).toBe(0);
        expect(r.fixed).toBe(0);
        expect(t.getAttribute("fill")).toBe("#252423");
    });

    it("counts a clipped shape only where its clip lets it paint - a zoomed map beside its key", () => {
        const clip = svg("clipPath", { id: "frame" }), hole = svg("rect");
        hole.getBBox = () => ({ x: 130, y: 0, width: 300, height: 200 });
        clip.appendChild(hole);
        const map = svg("g", { "clip-path": "url(#frame)" }), zoomed = svg("g");
        map.getScreenCTM = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
        map.appendChild(zoomed);
        zoomed.appendChild(svg("path", { fill: "#4aa3ff" }, box(-400, -200, 900, 700)));   // runs on under the key, unseen
        const note = text("1 region unmatched", { fill: "#f3f2f1" }, box(8, 90, 100, 12));
        const name = text("Katanga", { fill: "#f3f2f1" }, box(200, 90, 60, 12));
        root().append(clip, map, note, name);
        const r = applyLabelContrast(container, { pageBg: "#1f1f1f" });
        expect([r.scanned, note.getAttribute("fill"), name.getAttribute("fill")]).toEqual([1, "#f3f2f1", DARK_TEXT]);
        expect(container.querySelectorAll(".lch-label-pill")).toHaveLength(0);
    });

    describe("rows of a scrolling table, cut off above its total", () => {
        /** A scroller of 0..200, one row's bar and number drawn in its own svg at `top`, and a total under the scroller at 200..240. */
        const table = (top: number, cut: string) => {
            const scroller = doc.createElement("div"), total = doc.createElement("div");
            scroller.setAttribute("style", cut);
            scroller.getBoundingClientRect = () => box(0, 0, 400, 200);
            const drawn = (host: HTMLElement, words: string, bar: DOMRect, at: DOMRect) => {
                const s = svg("svg"), t = text(words, { fill: "#252423" }, at);
                s.append(svg("rect", { fill: "#252423" }, bar), t);
                host.appendChild(s);
                return t;
            };
            const row = drawn(scroller, "-704.2K", box(20, top + 10, 180, 20), box(205, top + 12, 60, 16));
            const sum = drawn(total, "+1.4M", box(200, 210, 180, 20), box(140, 212, 55, 16));
            container.replaceChildren(scroller, total);
            return { row, sum };
        };
        it.each(["overflow: auto", "overflow-y: scroll", "overflow: hidden"])("a bar that scrolled out of sight is nobody's background (%s)", cut => {
            const { row, sum } = table(200, cut);
            const r = applyLabelContrast(container);
            expect([sum.getAttribute("fill"), row.getAttribute("fill"), r.fixed]).toEqual(["#252423", "#252423", 0]);
        });
        it("a row half out of sight counts for the half that shows", () => {
            const { row, sum } = table(185, "overflow: auto");   // its bar ends at 215, the total's number starts at 212
            applyLabelContrast(container);
            expect([sum.getAttribute("fill"), row.getAttribute("fill")]).toEqual(["#252423", "#252423"]);
        });
        it("without a scroller two layers still judge each other: a label layer over a layer of marks", () => {
            const { sum } = table(200, "overflow: visible");
            applyLabelContrast(container);
            expect(sum.getAttribute("fill")).toBe(LIGHT_TEXT);
        });
        it("a label on its own bar is fixed wherever its row stands", () => {
            const { row } = table(300, "overflow: auto");
            row.getBoundingClientRect = () => box(40, 312, 60, 16);
            applyLabelContrast(container);
            expect(row.getAttribute("fill")).toBe(LIGHT_TEXT);
        });
        it("a layer of labels over a layer of marks in ONE scroller scrolls with it, so a label out of sight is fixed too", () => {
            const scroller = doc.createElement("div"), marks = svg("svg"), labels = svg("svg");
            scroller.setAttribute("style", "overflow: auto");
            scroller.getBoundingClientRect = () => box(0, 0, 400, 200);
            const seen = text("in sight", { fill: "#252423" }, box(40, 52, 60, 16)), below = text("below", { fill: "#252423" }, box(40, 312, 60, 16));
            marks.append(svg("rect", { fill: "#252423" }, box(20, 50, 180, 20)), svg("rect", { fill: "#252423" }, box(20, 310, 180, 20)));
            labels.append(seen, below);
            scroller.append(marks, labels);
            container.replaceChildren(scroller);
            applyLabelContrast(container);
            expect([seen.getAttribute("fill"), below.getAttribute("fill")]).toEqual([LIGHT_TEXT, LIGHT_TEXT]);
        });
        describe("a bar in a positioned box", () => {
            /** A dark bar at 250..270 in a box inside a scroller of 0..200, and a label over it from another part of the page. */
            const over = (position: string, scroller: string, between = "", mid: Element = doc.createElement("div")) => {
                const cut = doc.createElement("div"), hung = doc.createElement("div"), other = doc.createElement("div"), s = svg("svg"), l = svg("svg"), t = text("Total", { fill: "#252423" }, box(40, 252, 60, 16));
                cut.setAttribute("style", "overflow: hidden; " + scroller); mid.setAttribute("style", between); hung.setAttribute("style", position);
                cut.getBoundingClientRect = () => box(0, 0, 400, 200);
                s.append(svg("rect", { fill: "#252423" }, box(20, 250, 180, 20))); l.append(t);
                hung.append(s); mid.append(hung); cut.append(mid); other.append(l); container.replaceChildren(cut, other);
                applyLabelContrast(container);
                return t.getAttribute("fill");
            };
            it.each([
                ["position: absolute", "", ""], ["position: fixed", "", ""], ["position: fixed", "position: relative", ""], ["position: fixed", "", "position: absolute"],
            ])("isn't cut by a scroller it doesn't hang on, and shows (%s in %s, %s)", (position, scroller, between) => {
                expect(over(position, scroller, between)).toBe(LIGHT_TEXT);
            });
            it.each([
                ["", "", ""], ["position: relative", "", ""], ["position: absolute", "position: relative", ""], ["position: absolute", "transform: translate(0)", ""], ["position: fixed", "transform: translate(0)", ""],
                ["position: absolute", "", "position: relative"], ["position: fixed", "", "transform: translate(0)"], ["position: fixed", "contain: paint", ""], ["position: fixed", "", "will-change: transform"],
                ["position: absolute", "translate: 1px", ""], ["position: fixed", "", "rotate: 1deg"], ["position: absolute", "scale: 1.01", ""],
                ["position: absolute", "transform-style: preserve-3d", ""], ["position: fixed", "content-visibility: auto", ""], ["position: absolute", "will-change: translate", ""],
            ])("is cut by the one it hangs on, or that holds what it hangs on (%s in %s, %s)", (position, scroller, between) => {
                expect(over(position, scroller, between)).toBe("#252423");
            });
            it.each(["position: absolute", "position: fixed"])("is cut by the scroller round a drawing whose foreignObject holds it (%s)", position => {
                expect(over(position, "", "", svg("foreignObject"))).toBe("#252423");
            });
            it.each(["container-type: inline-size", "will-change: opacity", "contain: size"])("isn't held by a style that holds nothing (%s)", between => {
                expect(over("position: absolute", "", between)).toBe(LIGHT_TEXT);
            });
        });
        it("a scroller inside the one they share still hides: a table with its total, in a page that scrolls", () => {
            const { row, sum } = table(200, "overflow: auto");
            const page = doc.createElement("div");
            page.setAttribute("style", "overflow: auto");
            page.getBoundingClientRect = () => box(0, 0, 400, 205);   // the total itself is still below the page's edge
            page.append(...Array.from(container.children));
            container.replaceChildren(page);
            applyLabelContrast(container);
            expect([sum.getAttribute("fill"), row.getAttribute("fill")]).toEqual(["#252423", "#252423"]);
        });
    });

    describe("a shape is only where its clip-path shows it", () => {
        /** A map group clipped to 0..200: its area reaches 0..300, so a label at 220 is beside the map, on the page. */
        const clippedMap = (fill: string) => {
            const defs = svg("defs"), cp = svg("clipPath", { id: "frame" }), hole = svg("rect");
            hole.getBBox = () => box(0, 0, 200, 200);
            cp.appendChild(hole); defs.appendChild(cp); root().appendChild(defs);
            const map = svg("g", { "clip-path": "url(#frame)" });
            map.getScreenCTM = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
            const area = svg("path", { fill, d: "M0,0H300V200H0Z" }, box(0, 0, 300, 200));
            area.getScreenCTM = () => ({ inverse: () => ({}) });
            area.isPointInFill = (p: { x: number; y: number }) => p.x >= 0 && p.x <= 300 && p.y >= 0 && p.y <= 200;
            map.appendChild(area); root().appendChild(map);
        };
        it("leaves a name beside a clipped map alone: the hidden part of an area is not behind it", () => {
            clippedMap("#e66c37");
            const t = text("Rep 7", { fill: "#ffffff" }, box(220, 90, 40, 14));
            root().appendChild(t);
            const r = applyLabelContrast(container, { pageBg: "#0B1F3A" });
            expect(t.getAttribute("fill")).toBe("#ffffff");
            expect(r.fixed).toBe(0);
        });
        it("still judges a name inside the window against the area", () => {
            clippedMap("#e66c37");
            const t = text("Rep 8", { fill: "#ffffff" }, box(100, 90, 40, 14));
            root().appendChild(t);
            applyLabelContrast(container, { pageBg: "#0B1F3A" });
            expect(t.getAttribute("fill")).toBe(DARK_TEXT);
        });
        it("counts only the shown part of an area under a name on the window's edge", () => {
            clippedMap("#e66c37");
            const t = text("Rep 9", { fill: "#ffffff" }, box(190, 90, 40, 14));   // a quarter of it on the map
            root().appendChild(t);
            const r = applyLabelContrast(container, { pageBg: "#0B1F3A" });
            expect(t.getAttribute("fill")).toBe("#ffffff");
            expect(r.pageMajority).toBe(1);
        });
    });

    it("takes the box right under the words, not a shaded area further down", () => {
        // A map: the land, a region shaded over it, the name's own white box over both.
        root().appendChild(svg("path", { fill: "#f3f4f6" }, box(0, 0, 400, 300)));
        const area = svg("path", { fill: "#7c3aed", "fill-opacity": "0.28" }, box(40, 40, 300, 200)), plate = svg("rect", { fill: "#ffffff", "fill-opacity": "0.82" }, box(100, 80, 100, 40));
        const name = text("Jordan", { fill: "#7c3aed" }, box(120, 90, 60, 20));
        root().append(area, plate, name);
        applyLabelContrast(container);
        expect([area.getAttribute("fill-opacity"), plate.getAttribute("fill-opacity")]).toEqual(["0.28", "0.9"]);
        expect(name.getAttribute("fill")).not.toBe(LIGHT_TEXT);
    });

    it("boosts a translucent pill above the tile and judges against the boosted stack", () => {
        root().appendChild(svg("rect", { fill: "#e66c37" }, box(0, 0, 300, 200)));
        const pill = svg("rect", { fill: "#ffffff", "fill-opacity": "0.18" }, box(100, 80, 100, 40));
        root().appendChild(pill);
        const t = text("42.0", { fill: "#252423" }, box(130, 90, 40, 20));
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.pillsBoosted).toBe(1);
        expect(pill.getAttribute("fill-opacity")).toBe("0.9");
        expect(t.getAttribute("fill")).toBe(DARK_TEXT);
    });

    describe("our own controls: the tint is the design", () => {
        const run = (pageBg?: string) => applyLabelContrast(container, { pageBg } as any);
        const page = (fill = "#ffffff") => root().appendChild(svg("rect", { fill }, box(0, 0, 300, 200)));
        const inGroup = (cls: string, ...els: Element[]) => { const g = svg("g", { class: cls }, box(0, 0, 300, 200)); els.forEach(e => g.appendChild(e)); root().appendChild(g); };

        it("leaves the summary card's tint and its readable text alone over a page-wide background", () => {
            page();
            const card = svg("rect", { fill: "#118DFF", "fill-opacity": "0.06", class: "lch-card-bg" }, box(10, 10, 280, 60));
            const label = text("Revenue", { fill: "#252423", "fill-opacity": "0.75" }, box(20, 15, 60, 14));
            inGroup("lch-card", card, label);
            const r = run();
            expect(r.pillsBoosted).toBe(0);
            expect(card.getAttribute("fill")).toBe("#118DFF");
            expect(card.getAttribute("fill-opacity")).toBe("0.06");
            expect(label.getAttribute("fill")).toBe("#252423");
            expect(label.getAttribute("fill-opacity")).toBe("0.75");
        });

        it("reads the same when the chart paints no background of its own", () => {
            const card = svg("rect", { fill: "#118DFF", "fill-opacity": "0.06" }, box(10, 10, 280, 60));
            const label = text("Revenue", { fill: "#252423", "fill-opacity": "0.75" }, box(20, 15, 60, 14));
            inGroup("lch-card", card, label); run();
            expect([card.getAttribute("fill-opacity"), label.getAttribute("fill"), label.getAttribute("fill-opacity")]).toEqual(["0.06", "#252423", "0.75"]);
        });

        it("leaves the chosen chip's tint alone", () => {
            page("#0B1F3A");
            const chip = svg("rect", { fill: "#118DFF", "fill-opacity": "0.18" }, box(10, 10, 60, 20));
            const word = text("All", { fill: "#ffffff" }, box(30, 13, 20, 14));
            inGroup("lch-slicer lch-control", chip, word);
            expect(run("#0B1F3A").pillsBoosted).toBe(0);
            expect(chip.getAttribute("fill-opacity")).toBe("0.18");
            expect(word.getAttribute("fill")).toBe("#ffffff");
        });

        it("drops a fade that can't be read on the tint, and keeps the color", () => {
            page("#A0A0A0");
            const card = svg("rect", { fill: "#252423", "fill-opacity": "0.06" }, box(10, 10, 280, 60));
            const label = text("Revenue", { fill: "#252423", "fill-opacity": "0.75" }, box(20, 15, 60, 14));
            inGroup("lch-card", card, label);
            run("#A0A0A0");
            expect(card.getAttribute("fill-opacity")).toBe("0.06");
            expect(label.getAttribute("fill-opacity")).toBe("1");
            expect(label.getAttribute("fill")).toBe("#252423");
        });

        it("changes the text, never the tint, when the color itself can't be read", () => {
            page();
            const card = svg("rect", { fill: "#118DFF", "fill-opacity": "0.06" }, box(10, 10, 280, 60));
            const label = text("Revenue", { fill: "#F2E9A0" }, box(20, 15, 60, 14));
            inGroup("lch-card", card, label);
            run();
            expect(card.getAttribute("fill-opacity")).toBe("0.06");
            expect(label.getAttribute("fill")).toBe(DARK_TEXT);
        });

        // The page is the backing in all three (circles and unfilled lines are never collected, and the ocean is under
        // more of the label than a small country), so "the backing is the page" must not be what spares a box.
        const labelBox = () => {
            const pill = svg("rect", { fill: "#ffffff", "fill-opacity": "0.3" }, box(100, 80, 100, 40));
            root().appendChild(pill); root().appendChild(text("42.0", { fill: "#252423" }, box(130, 90, 40, 20)));
            return pill;
        };
        it("still boosts a label's box over a bubble", () => {
            page(); root().appendChild(svg("circle", { fill: "#12239e" }, box(90, 60, 120, 120)));
            const pill = labelBox(); run(); expect(pill.getAttribute("fill-opacity")).toBe("0.9");
        });
        it("still boosts a label's box over a line", () => {
            page(); root().appendChild(svg("path", { fill: "none", stroke: "#12239e", "stroke-width": "12" }, box(0, 90, 300, 20)));
            const pill = labelBox(); run(); expect(pill.getAttribute("fill-opacity")).toBe("0.9");
        });
        it("still boosts a label's box half over a dark country", () => {
            page("#d6eaf8"); root().appendChild(svg("path", { fill: "#12239e" }, box(150, 60, 60, 80)));
            const pill = labelBox(); run(); expect(pill.getAttribute("fill-opacity")).toBe("0.9");
        });
    });

    it("never adopts an alpha-0 hit target as a backdrop - the black-box legend incident", () => {
        root().appendChild(svg("path", { fill: "#1f77b4" }, box(0, 0, 300, 200)));
        const hit = svg("rect", { fill: "transparent" }, box(100, 80, 100, 40));
        root().appendChild(hit);
        const t = text("Canada", { fill: "#252423" }, box(120, 90, 60, 20));
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.pillsBoosted).toBe(0);
        expect(hit.getAttribute("fill")).toBe("transparent");
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);
    });

    it("keeps an author colour that already reads on a deck PANEL, and still rescues an illegible one", () => {
        root().appendChild(svg("rect", { fill: "#f4f4f4", class: "lch-deck-panel" }, box(0, 0, 300, 200)));
        const good = text("+12%", { fill: "#0b6e4f" }, box(20, 20, 60, 20));    // teal on near-white: reads
        const bad = text("vs median", { fill: "#eeeeee" }, box(20, 60, 80, 20)); // pale on near-white: not
        root().appendChild(good); root().appendChild(bad);
        const r = applyLabelContrast(container);
        expect(good.getAttribute("fill")).toBe("#0b6e4f");
        expect(bad.getAttribute("fill")).toBe(DARK_TEXT);
        expect(r.fixed).toBe(1);
    });

    it("is idempotent within a render", () => {
        root().appendChild(svg("rect", { fill: "#12239e" }, box(0, 0, 300, 200)));
        const t = text("Qingdao", { fill: "#252423" }, box(120, 90, 60, 20));
        root().appendChild(t);
        expect(applyLabelContrast(container).fixed).toBe(1);
        expect(applyLabelContrast(container).fixed).toBe(0);
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);
    });

    it("measures against the host's page background, not white, when one is named", () => {
        // A dark canvas: a dark label on a mid-tone tile reads there where white would not.
        root().appendChild(svg("rect", { fill: "#444444", "fill-opacity": "0.5" }, box(0, 0, 300, 200)));
        const t = text("Q3", { fill: "#ffffff" }, box(120, 90, 30, 20));
        root().appendChild(t);
        applyLabelContrast(container, { pageBg: "#101010" });
        expect(t.getAttribute("fill")).toBe("#ffffff"); // composite is dark; white already reads
    });

    it("declines, and says why, on a container with too many shapes", () => {
        for (let i = 0; i < 20; i++) root().appendChild(svg("rect", { fill: "#12239e" }, box(i, 0, 10, 10)));
        root().appendChild(text("x", { fill: "#000" }, box(0, 0, 10, 10)));
        const r = applyLabelContrast(container, { cap: 10 });
        expect(r.skipped).toBe("too-many-shapes");
        expect(r.fixed).toBe(0);
    });

    it("returns an empty report rather than throwing on a missing container", () => {
        const r = applyLabelContrast(null);
        expect(r.skipped).toBe("no-container");
        expect(r.scanned).toBe(0);
    });
});

/*
    THE GEOMETRIC BACKING - a bounding box is not a fill.

    An annulus's box contains its hole, and the hole is canvas; every gauge, donut and progress
    ring puts its headline number there. jsdom cannot answer isPointInFill, so these stub it with
    the ring's real arithmetic and check the two halves of the rule: a label WHOLLY in the hole
    is handed back (offFill), and a label STRADDLING the hole - wider than it, both ends on the
    arc, middle over the page - is handed back too (pageMajority), because the arc holds a
    minority of it and a colour chosen for the arc vanishes over the hole.
*/
describe("applyLabelContrast - a ring's hole is canvas", () => {
    const CX = 150, CY = 100, R_OUT = 70, R_IN = 40;

    function ring(fill: string) {
        const p = svg("path", { fill }, box(CX - R_OUT, CY - R_OUT, 2 * R_OUT, 2 * R_OUT));
        p.isPointInFill = (pt: { x: number; y: number }) => {
            const d = Math.hypot(pt.x - CX, pt.y - CY);
            return d >= R_IN && d <= R_OUT;
        };
        p.getScreenCTM = () => ({ inverse: () => ({}) });
        return p;
    }

    it("hands the centre number back to the chart - wholly inside the hole", () => {
        root().appendChild(ring("#118dff"));
        const t = text("73.4%", { fill: "#252423" }, box(CX - 24, CY - 8, 48, 16));
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.offFill).toBe(1);
        expect(r.scanned).toBe(0);
        expect(t.getAttribute("fill")).toBe("#252423");
    });

    it("hands a sub-label that STRADDLES the hole back too - the arc holds a minority of it", () => {
        root().appendChild(ring("#B46700"));
        // 90px wide at y = +18: the hole's chord there is ~71px, so both ends sit on the arc and
        // the middle floats over the page. Sample columns land at +-30, inside the hole at the
        // top row and on the arc lower down: a minority of the grid is on the arc.
        const t = text("180,000 of 200,000", { fill: "#252423" }, box(CX - 45, CY + 10, 90, 12));
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.pageMajority + r.offFill).toBe(1);
        expect(r.fixed).toBe(0);
        expect(t.getAttribute("fill")).toBe("#252423");
    });

    it("still flips a label that overflows a small tile onto its NEIGHBOURS - the union rule", () => {
        // Three adjacent tiles; the label hangs off the middle one on both sides. No single
        // tile holds a majority, the union holds all of it, and it must still be recoloured.
        const tile = (x: number, fill: string) => {
            const r = svg("rect", { fill }, box(x, 90, 40, 16));
            r.isPointInFill = (pt: { x: number; y: number }) => pt.x >= x && pt.x <= x + 40 && pt.y >= 90 && pt.y <= 106;
            r.getScreenCTM = () => ({ inverse: () => ({}) });
            return r;
        };
        root().appendChild(tile(80, "#e66c37"));
        root().appendChild(tile(120, "#12239e"));
        root().appendChild(tile(160, "#6b007b"));
        const t = text("Qingdao", { fill: "#252423" }, box(110, 92, 60, 12));
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.pageMajority).toBe(0);
        expect(r.fixed).toBe(1);
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);
    });
});

/*
    PAINT ORDER - a shape drawn ON TOP of a label is not what the label is read against.

    The incident is a rose chart: grid rings first, each ring's value on a page-coloured plate,
    then the opaque wedges - so the longest wedges cover the first half of "$2,000,000" and
    "$3,000,000". The pass took the covering wedge for the labels' background and repainted both
    #ffffff on a white page, which erased the half a reader can actually see. Inside one <svg>
    document order IS paint order, so the shapes that follow a text are occluders and never
    backings; across two <svg> elements it is CSS stacking, which document order does not decide,
    and the pass keeps the answer it already had. Both halves are pinned below, with the controls
    that must not move: a label drawn after its tile still flips, and a plate drawn after the
    wedges is still the backdrop it was meant to be.
*/
describe("applyLabelContrast - a shape painted OVER a label is not its background", () => {
    it("still recolours a label whose tile was drawn first, each in its own group", () => {
        const marks = svg("g", { class: "marks" });
        marks.appendChild(svg("rect", { fill: "#12239e" }, box(0, 0, 300, 200)));
        const labels = svg("g", { class: "labels" });
        const t = text("Qingdao", { fill: "#252423" }, box(120, 90, 60, 20));
        labels.appendChild(t);
        root().appendChild(marks); root().appendChild(labels);
        const r = applyLabelContrast(container);
        expect(r.fixed).toBe(1);
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);
    });

    it("leaves a label alone when an opaque wedge is drawn OVER it on a white canvas", () => {
        const t = text("$2,000,000", { fill: "#252423" }, box(100, 90, 80, 14));
        root().appendChild(t);
        root().appendChild(svg("path", { class: "d3-mark", fill: "#12239e" }, box(60, 20, 90, 160)));
        const r = applyLabelContrast(container);
        expect(t.getAttribute("fill")).toBe("#252423");
        expect(r.scanned).toBe(0);
        expect(r.fixed).toBe(0);
        expect(r.paintedOver).toBe(1);   // the occluder is counted, so the rule is visible in telemetry
    });

    it("and when the geometry CAN be measured, the same half-covered label is raised above the wedge, never recoloured against it", () => {
        // The twin of the case above with a layout engine: the wedge answers isPointInFill from its box, the label
        // is half under it in the same group, so the label moves after the wedge in paint order - the part a reader
        // could see proves the chart meant to show it. It is then judged over the wedge and the page (a straddle).
        const IDENT = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return this; } };
        const t = text("$2,000,000", { fill: "#252423" }, box(100, 90, 80, 14));
        t.getBBox = () => ({ x: 100, y: 90, width: 80, height: 14 });
        root().appendChild(t);
        const wedge = svg("path", { class: "d3-mark", fill: "#12239e" }, box(60, 20, 90, 160));
        wedge.isPointInFill = (pt: { x: number; y: number }) => pt.x >= 60 && pt.x <= 150 && pt.y >= 20 && pt.y <= 180;
        wedge.getScreenCTM = () => IDENT;
        root().appendChild(wedge);
        const r = applyLabelContrast(container);
        expect(r.raised).toBe(1);
        expect(r.paintedOver).toBe(0);
        expect(root().lastChild).toBe(t);                          // after the wedge in paint order
        expect(r.straddlePills).toBe(1);                            // over the wedge and the page: its own pill
        expect(t.getAttribute("fill")).not.toBe(LIGHT_TEXT);        // never the flip that erased the half on the page
    });

    it("keeps a rose chart's ring values on their plate when the wedges cover half of each", () => {
        // The incident reduced: <g class=grid> holds each ring's plate and its value, and the
        // wedges follow. The wedge box covers the left of both labels; what a reader sees is the
        // right half, on the plate and the page, so the chart's own colour has to survive.
        const grid = svg("g", { class: "grid" });
        const plate = (y: number) => svg("rect", { fill: "#ffffff", "fill-opacity": "0.75" }, box(152, y, 70, 13));
        const ringValue = (s: string, y: number) => text(s, { fill: "#333333" }, box(155, y + 1, 64, 11));
        const t2 = ringValue("$2,000,000", 40);
        const t3 = ringValue("$3,000,000", 70);
        grid.appendChild(plate(40)); grid.appendChild(t2);
        grid.appendChild(plate(70)); grid.appendChild(t3);
        root().appendChild(grid);
        root().appendChild(svg("path", { class: "d3-mark", fill: "#4e79a7" }, box(120, 20, 65, 140)));
        const r = applyLabelContrast(container);
        expect(t2.getAttribute("fill")).toBe("#333333");
        expect(t3.getAttribute("fill")).toBe("#333333");
        expect(r.fixed).toBe(0);
        expect(r.paintedOver).toBe(2);
    });

    it("and when the same chart draws its rings AFTER the wedges, the plate is the backdrop it meant to be", () => {
        root().appendChild(svg("path", { class: "d3-mark", fill: "#4e79a7" }, box(120, 20, 65, 140)));
        const grid = svg("g", { class: "grid" });
        const plate = svg("rect", { fill: "#ffffff", "fill-opacity": "0.75" }, box(152, 40, 70, 13));
        const t = text("$2,000,000", { fill: "#333333" }, box(155, 41, 64, 11));
        grid.appendChild(plate); grid.appendChild(t);
        root().appendChild(grid);
        const r = applyLabelContrast(container);
        expect(r.pillsBoosted).toBe(1);
        expect(plate.getAttribute("fill-opacity")).toBe("0.9");
        expect(t.getAttribute("fill")).toBe(DARK_TEXT);
    });

    it("never boosts a translucent shape drawn OVER the text - the boost would paint on top of it", () => {
        root().appendChild(svg("rect", { fill: "#e66c37" }, box(0, 0, 300, 200)));
        const t = text("42.0", { fill: "#252423" }, box(130, 90, 40, 20));
        root().appendChild(t);
        const veil = svg("rect", { fill: "#ffffff", "fill-opacity": "0.18" }, box(100, 80, 100, 40));
        root().appendChild(veil);
        const r = applyLabelContrast(container);
        expect(r.pillsBoosted).toBe(0);
        expect(veil.getAttribute("fill-opacity")).toBe("0.18");
        expect(t.getAttribute("fill")).toBe(DARK_TEXT); // judged against the tile it really sits on: white reaches 3.2 there
        expect(r.paintedOver).toBe(1);
    });

    it("keeps judging a label against a shape in ANOTHER svg - that order is CSS stacking", () => {
        const t = text("Qingdao", { fill: "#252423" }, box(120, 90, 60, 20));
        root().appendChild(t);
        const second = svg("svg", {});
        second.appendChild(svg("rect", { fill: "#12239e" }, box(0, 0, 300, 200)));
        container.appendChild(second);
        const r = applyLabelContrast(container);
        expect(r.fixed).toBe(1);
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);
    });
});

/*
    IT REACHES A HOST THROUGH createChartHost, with no option to remember. The failure mode being
    guarded is silent, so this asserts the DOM and the report, never the absence of a throw.
*/
describe("createChartHost runs the pass after every render", () => {
    const DARK_TILE_CHART = `
function render(container, data, options) {
  var doc = container.ownerDocument;
  var NS = "http://www.w3.org/2000/svg";
  var svg = doc.createElementNS(NS, "svg");
  var r = doc.createElementNS(NS, "rect");
  r.setAttribute("fill", "#12239e"); r.setAttribute("class", "d3-mark"); r.setAttribute("data-row-idx", "0");
  r.getBoundingClientRect = function () { return { x:0, y:0, width:300, height:200, top:0, left:0, right:300, bottom:200 }; };
  var t = doc.createElementNS(NS, "text");
  t.setAttribute("fill", "#252423"); t.textContent = String(data.rows[0][0]);
  t.getBoundingClientRect = function () { return { x:120, y:90, width:60, height:20, top:90, left:120, right:180, bottom:110 }; };
  svg.appendChild(r); svg.appendChild(t); container.appendChild(svg);
}`;
    const payload = { columns: [{ name: "City" }], rows: [["Qingdao"]] };

    it("recolours by default and reports what it did", () => {
        const reports: any[] = [];
        const host = createChartHost(container, {
            data: payload, code: DARK_TILE_CHART, d3: {},
            fit: false,
            onLabelContrast: r => reports.push(r),
        });
        host.render();
        const t = container.querySelector("text")!;
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);
        expect(reports).toHaveLength(1);
        expect(reports[0]).toMatchObject({ scanned: 1, fixed: 1 });
        host.destroy();
    });

    it("stays out of the way when the host says so", () => {
        const host = createChartHost(container, {
            data: payload, code: DARK_TILE_CHART, d3: {},
            fit: false, labelContrast: false,
        });
        host.render();
        expect(container.querySelector("text")!.getAttribute("fill")).toBe("#252423");
        host.destroy();
    });

    it("takes the page background from the resolved options when the host names none", () => {
        // On a dark themed canvas the same dark tile composites to something white text wins on
        // either way - the point is that backgroundColor REACHES the pass, proven by a colour it
        // changes: a pale tile at half opacity over black is dark, so the dark label must flip.
        const PALE = DARK_TILE_CHART.replace("#12239e", "#dddddd").replace('r.setAttribute("class"', 'r.setAttribute("fill-opacity","0.5"); r.setAttribute("class"');
        const host = createChartHost(container, {
            data: payload, code: PALE, d3: {},
            fit: false, options: { backgroundColor: "#000000" } as any,
        });
        host.render();
        expect(container.querySelector("text")!.getAttribute("fill")).toBe(LIGHT_TEXT);
        host.destroy();
    });
});

/*
    A LABEL OVER TWO SURFACES, A PILL THAT STARTS LATE, AND A LABEL HALF UNDER A MARK.

    Three shapes of one defect class, each from a reader's chart. A Pareto's dashed 80% line label
    ran from the page onto the first bar: one colour per text element cannot read on both, and the
    flip to white erased the half on the page. A Bullet chart's value labels sat on backdrops sized
    by a character count, one glyph short, so the first digit stayed on the dark bar. And a Pareto
    that drew its reference label BEFORE the bars had everything after "80%" painted over. The
    geometry is stubbed the way the ring cases above stub it: a rect answers isPointInFill from its
    own box.
*/
describe("applyLabelContrast - straddles, short pills and covered labels", () => {
    const IDENT = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return this; } };
    function solid(fill: string, x: number, y: number, w: number, h: number, extra: Record<string, string> = {}) {
        const r = svg("rect", { fill, x: String(x), y: String(y), width: String(w), height: String(h), ...extra }, box(x, y, w, h));
        r.isPointInFill = (pt: { x: number; y: number }) => pt.x >= x && pt.x <= x + w && pt.y >= y && pt.y <= y + h;
        r.getScreenCTM = () => IDENT;
        return r;
    }
    function label(s: string, fill: string, x: number, y: number, w: number, h: number) {
        const t = text(s, { fill }, box(x, y, w, h));
        t.getBBox = () => ({ x, y, width: w, height: h });
        return t;
    }
    const pills = () => [...container.querySelectorAll("rect.lch-label-pill")];

    it("gives a label that straddles a bar edge a pill of its own instead of flipping it", () => {
        // The bar holds the right five eighths of "80% threshold"; the page holds the rest. The
        // bar is dark enough that normalize would pick white - which vanishes on the page half.
        root().appendChild(solid("#12239e", 124, 0, 200, 300));
        const t = label("80% threshold", "#252423", 100, 100, 64, 14);
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.straddlePills).toBe(1);
        expect(pills()).toHaveLength(1);
        expect(pills()[0].nextSibling).toBe(t);                 // painted directly under the text
        expect(pills()[0].getAttribute("fill")).toBe("rgb(255, 255, 255)");
        expect(t.getAttribute("fill")).not.toBe(LIGHT_TEXT);    // never the flip that erased half of it
        expect(t.getAttribute(LABEL_CONTRAST_DONE_ATTR)).toBe("1");
    });

    // A chart that moves its own labels after the draw: a sunburst zooming to the slice that was clicked. The plates stayed
    // where the words had been, over other words.
    const quiet = (ms: number) => new Promise(r => setTimeout(r, ms));
    /** Waits for what a second look at the labels leaves behind, however long the machine takes to get to it. */
    const settled = (check: () => void) => vi.waitFor(check, { timeout: 4000, interval: 20 });
    const at = (t: any, x: number, y: number, w = 64, h = 14) => {
        t.getBoundingClientRect = () => box(x, y, w, h); t.getBBox = () => ({ x, y, width: w, height: h });
        t.setAttribute("x", String(x)); t.setAttribute("y", String(y));
    };

    it("moves the plate with its words, and takes it away once they rest where they need none", async () => {
        root().appendChild(solid("#12239e", 124, 0, 200, 300));
        const t = label("80% threshold", "#252423", 100, 100, 64, 14);
        root().appendChild(t);
        applyLabelContrast(container);
        expect(pills()).toHaveLength(1);
        at(t, 180, 200);                                         // on its way, wholly over the bar now
        await quiet(20);
        expect(pills()).toHaveLength(1);
        expect(+pills()[0].getAttribute("y")!).toBe(199);        // still under its own words
        await settled(() => expect(pills()).toHaveLength(0));
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);         // judged again, on the dark bar alone
        at(t, 100, 100);                                         // and back
        await settled(() => expect(pills()).toHaveLength(1));
        expect(t.getAttribute("fill")).not.toBe(LIGHT_TEXT);
        expect(+pills()[0].getAttribute("y")!).toBe(99);
    });

    it("paints no plate under a label the chart is hiding, and one when it shows", async () => {
        root().appendChild(solid("#12239e", 124, 0, 200, 300));
        const t = label("80% threshold", "#252423", 100, 100, 64, 14);
        t.setAttribute("fill-opacity", "0");
        root().appendChild(t);
        applyLabelContrast(container);
        expect(pills()).toHaveLength(0);
        t.setAttribute("fill-opacity", "1");
        await settled(() => expect(pills()).toHaveLength(1));
        t.setAttribute("fill-opacity", "0");
        await quiet(20);
        expect(pills().every(p => p.getAttribute("opacity") === "0")).toBe(true);
    });

    it("takes the plate away with a label the chart removes, and doesn't run again on its own writes", async () => {
        root().appendChild(solid("#12239e", 124, 0, 200, 300));
        const t = label("80% threshold", "#252423", 100, 100, 64, 14);
        root().appendChild(t);
        applyLabelContrast(container);
        const first = pills()[0];
        await quiet(400);
        expect(pills()[0]).toBe(first);                          // nothing moved: the same plate, not a new one
        t.remove();
        await quiet(20);
        expect(pills()).toHaveLength(0);
    });

    it("a slow chart isn't judged again while it moves, and the next chart in the same container is", async () => {
        const chart = () => {
            root().replaceChildren();
            root().appendChild(solid("#12239e", 124, 0, 200, 300));
            const t = label("80% threshold", "#252423", 100, 100, 64, 14);
            root().appendChild(t);
            return t;
        };
        const real = Date.now; let clock = 0;
        Date.now = () => (clock += 100);                         // every pass takes 100 ms
        try {
            const t = chart(); applyLabelContrast(container);
            at(t, 180, 200); await quiet(400);
            expect(pills()).toHaveLength(1);                     // too slow to judge again: the plate only follows
            expect(+pills()[0].getAttribute("y")!).toBe(199);
        } finally { Date.now = real; }
        const t = chart(); applyLabelContrast(container);
        at(t, 180, 200);
        await settled(() => expect(pills()).toHaveLength(0));
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);
    });

    it("keeps a color the chart gives the label itself after the draw", async () => {
        root().appendChild(solid("#12239e", 124, 0, 200, 300));
        const t = label("80% threshold", "#eeeeee", 100, 100, 64, 14);
        root().appendChild(t);
        applyLabelContrast(container);
        expect(t.getAttribute("fill")).toBe(DARK_TEXT);
        const first = pills()[0];
        t.setAttribute("fill", "#0b5394");                       // reads on a plate of the page's color
        at(t, 101, 101);
        await settled(() => { expect(pills()).toHaveLength(1); expect(pills()[0]).not.toBe(first); });   // judged again
        expect(t.getAttribute("fill")).toBe("#0b5394");
        expect(pills()).toHaveLength(1);
    });

    it("leaves a straddling label alone when its own colour already reads on both surfaces", () => {
        // A pale bar: dark text reads on it and on the page, so there is nothing to fix - and the
        // normalize rule that would repaint a label wholly on the bar does not get to repaint this one.
        root().appendChild(solid("#c8d7f0", 124, 0, 200, 300));
        const t = label("80% threshold", "#111111", 100, 100, 64, 14);
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.straddlePills).toBe(0);
        expect(r.fixed).toBe(0);
        expect(pills()).toHaveLength(0);
        expect(t.getAttribute("fill")).toBe("#111111");
    });

    it("still flips a label wholly on one dark bar - one surface is not a straddle", () => {
        root().appendChild(solid("#12239e", 0, 0, 300, 300));
        const t = label("Qingdao", "#252423", 100, 100, 60, 14);
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.straddlePills).toBe(0);
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);
    });

    it("grows an adopted pill that starts one glyph late so it backs the whole label", () => {
        // Right-aligned "50%" at the end of a navy bar; the chart's backdrop begins 8px inside the text.
        root().appendChild(solid("#1f2d5c", 0, 90, 200, 30));
        const pill = solid("#ffffff", 178, 96, 22, 18, { "fill-opacity": "0.75" });
        root().appendChild(pill);
        const t = label("50%", "#252423", 170, 98, 26, 14);
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(r.pillsBoosted).toBe(1);
        expect(r.pillsExtended).toBe(1);
        const x = parseFloat(pill.getAttribute("x")!), w = parseFloat(pill.getAttribute("width")!);
        expect(x).toBeLessThanOrEqual(169);                      // starts before the first glyph
        expect(x + w).toBeGreaterThanOrEqual(200);               // and never shrinks
        expect(t.getAttribute("fill")).toBe(DARK_TEXT);
    });

    it("raises a label half under a bar drawn after it in the same group, and judges it there", () => {
        const g = svg("g", {});
        const t = label("80% threshold", "#252423", 100, 100, 64, 14);
        g.appendChild(t);
        const bar = solid("#12239e", 124, 0, 200, 300, { class: "d3-mark" });
        g.appendChild(bar);
        root().appendChild(g);
        const r = applyLabelContrast(container);
        expect(r.raised).toBe(1);
        expect(r.paintedOver).toBe(0);
        expect(g.lastChild).toBe(t);                              // after the bar in paint order
        expect(r.straddlePills).toBe(1);                          // and then it straddles the bar
        expect(t.getAttribute("fill")).not.toBe(LIGHT_TEXT);
    });

    it("never raises a label covered WHOLLY, or one whose occluder is in another group", () => {
        const g = svg("g", {});
        const hidden = label("hidden", "#252423", 150, 100, 40, 14);
        g.appendChild(hidden);
        g.appendChild(solid("#12239e", 124, 0, 200, 300));
        root().appendChild(g);
        const grid = svg("g", {});
        const ring = label("$2,000,000", "#333333", 330, 100, 64, 14);
        grid.appendChild(ring);
        root().appendChild(grid);
        root().appendChild(solid("#4e79a7", 350, 0, 100, 300));
        const r = applyLabelContrast(container);
        expect(r.raised).toBe(0);
        expect(g.firstChild).toBe(hidden);
        expect(grid.firstChild).toBe(ring);
        expect(ring.getAttribute("fill")).toBe("#333333");
        expect(r.paintedOver).toBe(2);
    });
});

/*
    A RECOLOURED LABEL'S HALO FOLLOWS IT. A chart that outlines its labels draws a halo of the
    theme's background around foreground text (`stroke` = background, `paint-order: stroke`). When
    the pass flips that text to the other tone over a dark (or, in a dark theme, a light) cell, the
    halo is now the SAME tone as the letters and every glyph fills in: a solid blob with no letter
    to read. The halo was right for the author's colour and wrong for the new one, so it is
    re-toned to the cell behind the label: the letters were chosen to read on that cell, and a halo
    of the same colour adds nothing to cover them.
*/
describe("applyLabelContrast - a recoloured label's halo follows it", () => {
    it("re-tones a white halo around a label flipped to white over a dark cell", () => {
        root().appendChild(svg("rect", { fill: "#3e4a89" }, box(0, 0, 300, 200)));
        const t = text("Product 2", { fill: "#252423", stroke: "#ffffff", "stroke-width": "3" }, box(120, 90, 60, 20));
        root().appendChild(t);
        const r = applyLabelContrast(container);
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);
        expect(t.getAttribute("stroke")).toBe("rgb(62, 74, 137)");
        expect(r.halosRetoned).toBe(1);
    });

    it("re-tones a halo set in the style attribute too - inline style beats the attribute", () => {
        root().appendChild(svg("rect", { fill: "#3e4a89" }, box(0, 0, 300, 200)));
        const t = text("Product 3", { fill: "#252423", style: "stroke: #ffffff; stroke-width: 3px; paint-order: stroke" }, box(120, 90, 60, 20));
        root().appendChild(t);
        applyLabelContrast(container);
        expect(t.getAttribute("fill")).toBe(LIGHT_TEXT);
        expect((t as any).style.stroke).toBe("rgb(62, 74, 137)");
    });

    it("mirrors it in a dark theme: a dark halo around a label flipped to dark over a pale cell", () => {
        root().appendChild(svg("rect", { fill: "#e8f2a0" }, box(0, 0, 300, 200)));
        const t = text("Alpha", { fill: "#ffffff", stroke: "#1b1a19", "stroke-width": "3" }, box(120, 90, 60, 20));
        root().appendChild(t);
        applyLabelContrast(container, { pageBg: "#1b1a19" });
        expect(t.getAttribute("fill")).toBe(DARK_TEXT);
        expect(t.getAttribute("stroke")).toBe("rgb(232, 242, 160)");
    });

    it("keeps a halo that still separates the new colour, and leaves an unhaloed label's stroke unset", () => {
        root().appendChild(svg("rect", { fill: "#3e4a89" }, box(0, 0, 300, 200)));
        const haloed = text("Beta", { fill: "#252423", stroke: "#000000", "stroke-width": "2" }, box(20, 20, 60, 20));
        const plain = text("Gamma", { fill: "#252423" }, box(120, 90, 60, 20));
        root().appendChild(haloed);
        root().appendChild(plain);
        const r = applyLabelContrast(container);
        expect(haloed.getAttribute("fill")).toBe(LIGHT_TEXT);
        expect(haloed.getAttribute("stroke")).toBe("#000000");
        expect(plain.getAttribute("stroke")).toBeNull();
        expect(r.halosRetoned).toBe(0);
    });
});
