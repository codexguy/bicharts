import { describe, it, expect, beforeEach } from "vitest";
import { JSDOM } from "jsdom";
import { ensureCrossfilterHitTargets } from "../src/hitTargets";
import { MARK_CLASS, LEGEND_MARK_CLASS, ROW_IDX_ATTR } from "../src/contract";

// THE CLICK AREA IS OURS, THE LABEL IS THE CHART'S. A chart that redraws in place (a 3D chart being turned) finds the
// parts of its own label again by tag: g.select("rect") for the background, g.select("text") for the name. A click area
// that answers to one of those tags is moved in place of the chart's own part, which stays behind and covers the marks.

const NS = "http://www.w3.org/2000/svg";
let doc: Document;
let container: any;

// A label as such a chart draws it: a background and a name, neither taking clicks. The box is what a browser would
// answer: the union of what the group draws now, without anything hidden.
function label(cls = MARK_CLASS) {
    const g = doc.createElementNS(NS, "g") as any;
    g.setAttribute("class", cls);
    g.setAttribute(ROW_IDX_ATTR, "0");
    const back = doc.createElementNS(NS, "rect") as any;
    const name = doc.createElementNS(NS, "text") as any;
    for (const part of [back, name]) { part.style.pointerEvents = "none"; g.appendChild(part); }
    g.getBBox = () => {
        const boxes = [{ x: +back.getAttribute("x"), y: +back.getAttribute("y"), width: 60, height: 16 }];
        const hit = g.querySelector("[data-lch-hit]");
        if (hit && hit.style.display !== "none") boxes.push(boxOf(hit));
        const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
        return { x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x, height: Math.max(...boxes.map(b => b.y + b.height)) - y };
    };
    container.appendChild(g);
    return { g, back, name, moveTo: (x: number, y: number) => {
        // the chart's own redraw, written the way generated code writes it
        const r = g.querySelector("rect"); r.setAttribute("x", String(x)); r.setAttribute("y", String(y));
    } };
}

function boxOf(hit: any) {
    const p = String(hit.getAttribute("points")).trim().split(/\s+/).map((s: string) => s.split(",").map(Number));
    const xs = p.map((q: number[]) => q[0]), ys = p.map((q: number[]) => q[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
}

// jsdom lays nothing out, so it calls every element unrendered; a browser gives a drawn element a box.
function rendered(el: any, yes: () => boolean = () => true) { el.getClientRects = () => (yes() ? [{}] : []); }

const settled = () => new Promise(r => setTimeout(r, 150));

beforeEach(() => {
    const dom = new JSDOM("<!doctype html><html><body><svg id='c'></svg></body></html>", { pretendToBeVisual: true });
    doc = dom.window.document as any;
    container = doc.getElementById("c");
});

describe("the click area never stands in for a part of the chart's own label", () => {
    for (const cls of [MARK_CLASS, LEGEND_MARK_CLASS]) {
        it(`a redraw that looks for its rect or its text finds its own (${cls})`, () => {
            const l = label(cls);
            expect(ensureCrossfilterHitTargets(container, doc).hitRects).toBe(1);
            expect(l.g.querySelector("rect")).toBe(l.back);
            expect(l.g.querySelector("text")).toBe(l.name);
            expect(l.g.querySelectorAll("rect").length).toBe(1);
        });
    }

    it("the background goes where the redraw puts it", () => {
        const l = label();
        ensureCrossfilterHitTargets(container, doc);
        l.moveTo(200, 90);
        expect([l.back.getAttribute("x"), l.back.getAttribute("y")]).toEqual(["200", "90"]);
    });
});

describe("the click area follows its label", () => {
    it("after a redraw in place, without a second pass: the old place takes no more clicks", async () => {
        const l = label();
        ensureCrossfilterHitTargets(container, doc);
        const hit = l.g.querySelector("[data-lch-hit]");
        expect(boxOf(hit)).toEqual({ x: 0, y: 0, width: 60, height: 16 });
        l.moveTo(200, 90);
        await settled();
        expect(l.g.querySelector("[data-lch-hit]")).toBe(hit);
        expect(boxOf(hit)).toEqual({ x: 200, y: 90, width: 60, height: 16 });
        l.moveTo(-20, 5);
        await settled();
        expect(boxOf(hit)).toEqual({ x: -20, y: 5, width: 60, height: 16 });
        expect(hit.style.display, "measured while hidden, then shown again").toBe("");
    });

    it("on a second pass as well, which adds nothing", () => {
        const l = label();
        ensureCrossfilterHitTargets(container, doc);
        l.moveTo(40, 30);
        expect(ensureCrossfilterHitTargets(container, doc).hitRects).toBe(0);
        expect(l.g.querySelectorAll("[data-lch-hit]").length).toBe(1);
        expect(boxOf(l.g.querySelector("[data-lch-hit]"))).toEqual({ x: 40, y: 30, width: 60, height: 16 });
    });

    it("a label the redraw emptied takes no clicks until it is drawn again", async () => {
        const l = label();
        ensureCrossfilterHitTargets(container, doc);
        const hit = l.g.querySelector("[data-lch-hit]");
        rendered(hit);
        const box = l.g.getBBox;
        l.g.getBBox = () => ({ x: 0, y: 0, width: 0, height: 0 });
        l.name.setAttribute("x", "3");
        await settled();
        expect(hit.getAttribute("points")).toBe("");
        l.g.getBBox = box;
        l.moveTo(10, 10);
        await settled();
        expect(boxOf(hit)).toEqual({ x: 10, y: 10, width: 60, height: 16 });
    });

    it("its own move does not wake it again", async () => {
        const l = label();
        ensureCrossfilterHitTargets(container, doc);
        let asked = 0;
        const box = l.g.getBBox;
        l.g.getBBox = () => { asked++; return box(); };
        l.moveTo(200, 90);
        await settled(); await settled();
        expect(asked).toBe(1);
    });

    it("while the chart never stops moving, it still catches up now and then", async () => {
        const l = label();
        ensureCrossfilterHitTargets(container, doc);
        const hit = l.g.querySelector("[data-lch-hit]");
        let x = 0;
        const moving = setInterval(() => l.moveTo(x += 5, 0), 10);
        try {
            const until = Date.now() + 2000;
            while (boxOf(hit).x === 0 && Date.now() < until) await new Promise(r => setTimeout(r, 20));
            expect(boxOf(hit).x, "it was never quiet, and the area moved all the same").toBeGreaterThan(0);
        } finally { clearInterval(moving); }
    });
});

describe("a chart that is hidden for a while keeps its click areas", () => {
    function hideable() {
        const seen: any[] = [];
        let fire: () => void = () => {};
        (doc.defaultView as any).ResizeObserver = class {
            constructor(cb: any) { fire = () => cb(seen.splice(0).map(target => ({ target }))); }
            observe(el: any) { seen.push(el); }
            unobserve(el: any) { const i = seen.indexOf(el); if (i >= 0) seen.splice(i, 1); }
            disconnect() { seen.length = 0; }
        };
        const l = label();
        const box = l.g.getBBox;
        let shown = true;
        l.g.getBBox = () => shown ? box() : { x: 0, y: 0, width: 0, height: 0 };
        ensureCrossfilterHitTargets(container, doc);
        const hit = l.g.querySelector("[data-lch-hit]");
        rendered(hit, () => shown);
        return { l, hit, show: (yes: boolean) => { shown = yes; if (yes) fire(); }, waiting: () => seen.length };
    }

    it("a label redrawn while hidden keeps its area, and gets its new place once it is shown", async () => {
        const c = hideable();
        c.show(false);
        c.l.moveTo(70, 20);
        await settled();
        expect(boxOf(c.hit), "not emptied").toEqual({ x: 0, y: 0, width: 60, height: 16 });
        c.show(true);
        await settled();
        expect(boxOf(c.hit)).toEqual({ x: 70, y: 20, width: 60, height: 16 });
        expect(c.waiting(), "nothing is waited for any more").toBe(0);
    });

    it("a second pass on a hidden chart empties nothing", () => {
        const c = hideable();
        c.show(false);
        ensureCrossfilterHitTargets(container, doc);
        expect(boxOf(c.hit)).toEqual({ x: 0, y: 0, width: 60, height: 16 });
    });
});

describe("a chart that is drawn again lets the old one go", () => {
    // The watch is the only thing here that could hold an old chart, so what it watches is what is asked.
    function counted() {
        const watched = new Set<any>();
        const Real = (doc.defaultView as any).MutationObserver;
        (doc.defaultView as any).MutationObserver = class extends Real {
            observe(el: any, o: any) { watched.add(el); super.observe(el, o); }
            disconnect() { watched.clear(); super.disconnect(); }
        };
        return watched;
    }

    it("twenty renders with nothing redrawn in between watch one chart's labels", () => {
        const watched = counted();
        for (let i = 0; i < 20; i++) {
            container.replaceChildren();
            label(); label();
            ensureCrossfilterHitTargets(container, doc);
        }
        expect(watched.size).toBe(2);
        expect([...watched].every(g => container.contains(g))).toBe(true);
    });

    it("and so does a new chart that has nothing to heal, or no marks at all", () => {
        for (const next of [() => container.appendChild(doc.createElementNS(NS, "circle")),
            () => { const c = doc.createElementNS(NS, "circle"); c.setAttribute("class", MARK_CLASS); container.appendChild(c); }]) {
            container = doc.createElementNS(NS, "svg"); doc.body.appendChild(container);
            const watched = counted();
            label();
            ensureCrossfilterHitTargets(container, doc);
            expect(watched.size).toBe(1);
            container.replaceChildren(); next();
            ensureCrossfilterHitTargets(container, doc);
            expect(watched.size).toBe(0);
        }
    });

    it("a label that stays is still followed after another one went", async () => {
        const gone = label(), stays = label();
        ensureCrossfilterHitTargets(container, doc);
        gone.g.remove();
        ensureCrossfilterHitTargets(container, doc);
        stays.moveTo(33, 44);
        await settled();
        expect(boxOf(stays.g.querySelector("[data-lch-hit]"))).toEqual({ x: 33, y: 44, width: 60, height: 16 });
    });
});

describe("a mark inside a mark", () => {
    it("the inner area never takes the outer mark's box", async () => {
        const outer = doc.createElementNS(NS, "g") as any;
        outer.setAttribute("class", MARK_CLASS); outer.setAttribute(ROW_IDX_ATTR, "0,1");
        outer.getBBox = () => ({ x: 0, y: 0, width: 300, height: 200 });
        const shape = doc.createElementNS(NS, "circle") as any;     // takes clicks itself, so the outer group needs no area
        outer.appendChild(shape); container.appendChild(outer);
        const inner = label();
        outer.appendChild(inner.g);
        ensureCrossfilterHitTargets(container, doc);
        ensureCrossfilterHitTargets(container, doc);
        expect(outer.querySelectorAll("[data-lch-hit]").length).toBe(1);
        const hit = inner.g.querySelector("[data-lch-hit]");
        expect(boxOf(hit)).toEqual({ x: 0, y: 0, width: 60, height: 16 });
        inner.moveTo(12, 8);
        await settled();
        expect(boxOf(hit)).toEqual({ x: 12, y: 8, width: 60, height: 16 });
    });
});
