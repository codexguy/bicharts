// A PLATE STAYS WITH ITS WORDS.
//
// Where a label lies over two surfaces no single color reads on, the label pass paints a page-colored plate under it. The
// pass runs once, after the draw; a chart that then moves its own labels (a sunburst zooming to the slice a reader
// clicked, an animation's next step) left every plate where the words had been, lying across other words. And a label
// the chart was keeping hidden got a plate too: an empty box, on screen, under nothing.
//
// So the labels that have a plate, and the hidden ones that would have had one, are watched:
//   - while the words move, fade or go, the plate does the same;
//   - once they have been still for a moment, those labels are judged again where they now are, from the chart's own
//     color, and get a plate only if they need one there.
// A chart with neither kind of label is not watched at all.

/** Writes on a label that move it, hide it or change its size. Not its color: that one is the pass's own. */
const WATCHED = ["transform", "x", "y", "dx", "dy", "font-size", "font-weight", "text-anchor", "style", "display", "visibility", "opacity", "fill-opacity"];
const MOVES_ITS_BOX = /^(x|y|dx|dy|font-size|font-weight|text-anchor|style)$/;
/** How long the words have to be still before they are judged again, in ms. */
export const LABEL_SETTLE_MS = 250;
/** A pass slower than this, in ms, is not run again for a chart that keeps moving: its plates still follow their words. */
export const LABEL_REJUDGE_MAX_MS = 60;

const PAINTS = ["fill", "stroke"] as const;
interface Paint { was: string | null; now: string | null }
interface Kept { plate: Element | null; paints: { [k: string]: Paint } }

/** What a label's own attributes and style leave of it: 0 is a label nobody can see. */
export function ownStrength(tx: Element): number {
    const st = (tx as any).style as CSSStyleDeclaration | undefined;
    const said = (name: string) => (st && st.getPropertyValue && st.getPropertyValue(name)) || tx.getAttribute(name) || "";
    if (said("display") === "none" || /^(hidden|collapse)$/.test(said("visibility"))) return 0;
    const share = (v: string) => { const n = parseFloat(v); return !isFinite(n) ? 1 : Math.max(0, Math.min(1, /%\s*$/.test(v) ? n / 100 : n)); };
    return share(said("opacity")) * share(said("fill-opacity"));
}

/** A plate's place under its words: the text's box in its own user space, with the text's own transform. */
export function placePlate(plate: Element, tx: SVGGraphicsElement, measure = true): boolean {
    if (measure) {
        const bb = typeof (tx as any).getBBox === "function" ? (tx as any).getBBox() : null;
        if (!bb || !(bb.width > 0) || !(bb.height > 0)) return false;
        const px = Math.max(2, bb.height * 0.2), py = 1;
        plate.setAttribute("x", String(+(bb.x - px).toFixed(2)));
        plate.setAttribute("y", String(+(bb.y - py).toFixed(2)));
        plate.setAttribute("width", String(+(bb.width + 2 * px).toFixed(2)));
        plate.setAttribute("height", String(+(bb.height + 2 * py).toFixed(2)));
    }
    const tf = tx.getAttribute("transform");
    if (tf) plate.setAttribute("transform", tf); else plate.removeAttribute("transform");
    return true;
}

class Plates {
    private kept = new Map<Element, Kept>();
    private observer: MutationObserver | null = null;
    private timer: any = null;
    private slow = false;
    private again = false;   // a pass this class started, on the chart it already knows
    constructor(private win: any, private doneAttr: string, public rejudge: () => void) { }

    /** A pass starts. The container outlives its charts: with no label left of the one before, nothing it was still counts. */
    begin(): void {
        if (this.again) return;
        this.forgetGone();
        if (this.kept.size) return;
        this.slow = false;
        if (this.timer !== null) { this.win.clearTimeout(this.timer); this.timer = null; }
    }

    /** Keep this label: with its plate, or (null) as one that is hidden now. `before` is its paint before the pass wrote it. */
    keep(tx: Element, plate: Element | null, before: { [k: string]: string | null }): void {
        const paints: Kept["paints"] = {};
        for (const p of PAINTS) paints[p] = { was: before[p], now: tx.getAttribute(p) };
        this.kept.set(tx, { plate, paints });
    }

    /** After a pass: watch what it kept, and drop the records of its own writes. */
    watch(tookMs: number): void {
        this.slow = this.slow || tookMs > LABEL_REJUDGE_MAX_MS;
        this.forgetGone();
        const MO = this.win?.MutationObserver as typeof MutationObserver | undefined;
        if (!MO) return;
        this.observer?.disconnect();
        if (!this.kept.size) return;
        this.observer = this.observer ?? new MO(r => { try { this.moved(r); } catch { /* a plate must never break a chart */ } });
        const parents = new Set<Node>();
        this.kept.forEach((_, tx) => {
            this.observer!.observe(tx, { attributes: true, attributeFilter: WATCHED, childList: true, characterData: true, subtree: true });
            if (tx.parentNode) parents.add(tx.parentNode);
        });
        parents.forEach(p => this.observer!.observe(p, { childList: true }));   // the chart takes a label away
    }

    private forgetGone(): boolean {
        let any = false;
        this.kept.forEach((k, tx) => { if (!tx.isConnected) { k.plate?.parentNode?.removeChild(k.plate); this.kept.delete(tx); any = true; } });
        return any;
    }

    private moved(records: MutationRecord[]): void {
        const gone = this.forgetGone();
        const touched = new Map<Element, boolean>();   // the label, and whether its box may have changed
        for (const r of records) {
            let tx = r.target as Node | null;
            while (tx && !this.kept.has(tx as Element)) tx = tx.parentNode;
            if (tx) touched.set(tx as Element, !!touched.get(tx as Element) || r.type !== "attributes" || MOVES_ITS_BOX.test(r.attributeName || ""));
        }
        touched.forEach((measure, tx) => {
            const plate = this.kept.get(tx)!.plate;
            if (!plate) return;
            const seen = ownStrength(tx);
            if (seen < 1) plate.setAttribute("opacity", String(+seen.toFixed(3))); else plate.removeAttribute("opacity");
            if (seen > 0) placePlate(plate, tx as SVGGraphicsElement, measure);
        });
        if ((touched.size || gone) && !this.slow) this.settle();
    }

    private settle(): void {
        if (this.timer !== null) this.win.clearTimeout(this.timer);
        this.timer = this.win.setTimeout(() => {
            this.timer = null;
            try {
                this.forgetGone();
                if (!this.kept.size) return;
                // back to the chart's own label, unless the chart has painted it since
                this.kept.forEach((k, tx) => {
                    k.plate?.parentNode?.removeChild(k.plate);
                    for (const p of PAINTS) {
                        const { was, now } = k.paints[p];
                        if (was === now || tx.getAttribute(p) !== now) continue;
                        if (was === null) tx.removeAttribute(p); else tx.setAttribute(p, was);
                    }
                    tx.removeAttribute(this.doneAttr);
                });
                const once = [...this.kept.keys()], own = once.map(tx => ({ fill: tx.getAttribute("fill"), stroke: tx.getAttribute("stroke") }));
                this.kept.clear();
                this.again = true;
                try { this.rejudge(); } finally { this.again = false; }
                // a label that needs no plate here may need one where it goes next (the reader zooms back out)
                once.forEach((tx, i) => { if (!this.kept.has(tx)) this.keep(tx, null, own[i]); });
                this.watch(0);
            } catch { /* the labels stay as they are */ }
        }, LABEL_SETTLE_MS);
    }
}

const OF = new WeakMap<Element, Plates>();
/** The labels kept for this container: one set, however often the pass runs on it. */
export function platesOf(container: Element, doneAttr: string, rejudge: () => void): Plates {
    let p = OF.get(container);
    if (!p) OF.set(container, p = new Plates(container.ownerDocument?.defaultView ?? null, doneAttr, rejudge));
    p.rejudge = rejudge;
    p.begin();
    return p;
}
