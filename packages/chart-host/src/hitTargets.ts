// A MARK THAT IS TAGGED BUT NOT CLICKABLE IS NOT A MARK.
//
// Generated code declares a cross-filter target by stamping a class and a row-index
// attribute on an element. Two habits leave that element unable to RECEIVE a click, and
// the symptom is identical in every host: the chart looks right, the mark is tagged, and
// clicking it does nothing.
//
//   (a) The class sits on a bare <g> — a transform container with no geometry of its own
//       — whose only painted children are pointer-events:none. The canonical legend
//       swatch: <g class=d3-legend-mark><rect pe:none/><text pe:none/></g>. A click falls
//       straight THROUGH the group, so `closest()` never sees the class.
//   (b) The class sits on a painted element that is itself pointer-events:none.
//
// This pass heals both, and it matters most for the FURNITURE — legend swatches and axis
// / group headers — because those are exactly the elements a chart tends to draw as an
// inert label, and they are the ones a reader is most likely to try to click.
//
// It is purely ADDITIVE and IDEMPOTENT (an injected click area carries data-lch-hit), and it only
// ever makes clickable something the chart ALREADY declared a cross-filter mark. It
// cannot turn an untagged element into a target, so it cannot regress a working chart.
// Correctness, not polish — run it after every render.

import { MARK_CLASS, LEGEND_MARK_CLASS, AXIS_FILTER_CLASS, ROW_IDX_ATTR } from "./contract";

const SVG_NS = "http://www.w3.org/2000/svg";
const HIT_ATTR = "data-lch-hit";

// Beyond this many tagged elements the pass is skipped: a chart with thousands of marks
// is a density plot whose marks are painted shapes anyway, and the getBBox() per element
// is the expensive part.
const ELEMENT_CAP = 5000;

// THE CLICK AREA IS A POLYGON, NOT A RECT. A chart that redraws in place finds the parts of its own label by tag
// (`g.select("rect")` for the background). A rect of ours, the first child, answered in its place: the chart moved ours
// and left its own background behind, over the marks.
//
// AND IT FOLLOWS ITS LABEL. Such a redraw removes nothing, so no host runs this pass again; the area would keep taking
// clicks where the label used to be. One observer per container watches the healed groups only, and measures them again
// once the redraw has been quiet for a moment, so a drag that repaints sixty times a second costs one measurement. A chart
// that never goes quiet is measured now and then all the same.
const FOLLOW_QUIET_MS = 50;
const FOLLOW_LONGEST_MS = 250;
const FOLLOWED_ATTRIBUTES = ["x", "y", "dx", "dy", "width", "height", "cx", "cy", "r", "rx", "ry", "x1", "y1", "x2", "y2",
    "d", "points", "transform", "style", "class", "display", "font-size", "text-anchor", "href"];

interface Follower {
    container: any;
    view: any;
    groups: Set<any>;
    changes: any;
    /** Groups that could not be measured because nothing of them is rendered now, and who tells when one is again. */
    unseen: Set<any>;
    shown: any;
    timer: any;
    since: number;
}
const followers = new WeakMap<object, Follower>();

/** The group's OWN click area. A mark may hold another mark, whose area is not this one's. */
function hitAreaOf(g: any): any {
    for (const kid of Array.from(g.children ?? []) as any[]) if (kid.getAttribute?.(HIT_ATTR) === "1") return kid;
    return null;
}

function cornersOf(bb: any): string {
    if (!bb || !(bb.width > 0) || !(bb.height > 0)) return "";
    const l = bb.x, t = bb.y, r = bb.x + bb.width, b = bb.y + bb.height;
    return `${l},${t} ${r},${t} ${r},${b} ${l},${b}`;
}

function isRendered(el: any): boolean {
    try { return el.getClientRects().length > 0; } catch { return false; }
}

/** Put each group's click area over what the group draws now, and answer the groups that could not be measured. Ours is
 *  hidden while the box is read, or an old place would stay part of the answer. All are hidden, then all read, then all
 *  written: one layout, not one per group.
 *
 *  AN EMPTY BOX HAS TWO MEANINGS. The chart emptied the label: then nothing may take clicks there. Or nothing here is
 *  rendered, because a host or the chart hid it: then the area stays as it is, since showing it again changes nothing in
 *  the group and nobody would come back to an area emptied here. */
function refreshHitAreas(groups: any[]): any[] {
    const found = groups.map(g => ({ g, hit: hitAreaOf(g), points: "" })).filter(f => f.hit);
    for (const f of found) f.hit.style.display = "none";
    for (const f of found) { try { f.points = cornersOf(f.g.getBBox?.()); } catch { f.points = ""; } }
    for (const f of found) f.hit.style.removeProperty("display");
    const empty = found.filter(f => f.points === "");
    const unseen = new Set(empty.filter(f => !isRendered(f.hit)).map(f => f.g));
    for (const f of found) {
        if (!unseen.has(f.g) && f.hit.getAttribute("points") !== f.points) f.hit.setAttribute("points", f.points);
    }
    return Array.from(unseen);
}

function measureAgain(f: Follower, groups: any[]): void {
    const unseen = new Set(refreshHitAreas(groups));
    for (const g of groups) {
        if (unseen.has(g) === f.unseen.has(g)) continue;
        if (unseen.has(g)) { f.unseen.add(g); f.shown?.observe(g); } else { f.unseen.delete(g); f.shown?.unobserve(g); }
    }
    f.changes.takeRecords();   // our own writes are no redraw
}

/** Let go of the groups the chart has thrown away. The container outlives its charts, and a chart that never redraws in
 *  place never wakes the observer, so every pass does this, also one with nothing to heal. */
function letGo(f: Follower): void {
    const here = Array.from(f.groups).filter(g => f.container.contains(g));
    if (here.length === f.groups.size) return;
    const changed = f.changes.takeRecords().length > 0;
    f.changes.disconnect();
    f.groups.clear();
    watch(f, here);
    for (const g of Array.from(f.unseen)) if (!f.groups.has(g)) { f.unseen.delete(g); f.shown?.unobserve(g); }
    if (changed && here.length > 0) wake(f);
}

function wake(f: Follower): void {
    const now = Date.now();
    if (f.timer !== null) f.view.clearTimeout(f.timer); else f.since = now;
    f.timer = f.view.setTimeout(() => {
        f.timer = null;
        try { letGo(f); measureAgain(f, Array.from(f.groups)); } catch { /* an affordance repair is never worth an error on a chart that drew */ }
    }, Math.max(0, Math.min(FOLLOW_QUIET_MS, f.since + FOLLOW_LONGEST_MS - now)));
}

function watch(f: Follower, groups: any[]): void {
    for (const g of groups) {
        if (f.groups.has(g)) continue;
        f.groups.add(g);
        f.changes.observe(g, { attributes: true, attributeFilter: FOLLOWED_ATTRIBUTES, childList: true, characterData: true, subtree: true });
    }
}

function followerOf(container: any, ownerDoc: any): Follower | null {
    const known = followers.get(container);
    if (known) return known;
    const view = ownerDoc?.defaultView;
    if (!view?.MutationObserver) return null;
    const f: Follower = { container, view, groups: new Set(), changes: null, unseen: new Set(), shown: null, timer: null, since: 0 };
    f.changes = new view.MutationObserver(() => wake(f));
    // An SVG group's size is its box, and one that is not rendered has none, so this speaks when it is on screen again.
    if (view.ResizeObserver) {
        f.shown = new view.ResizeObserver((entries: any[]) => {
            try { measureAgain(f, entries.map(e => e.target).filter(g => f.unseen.has(g))); } catch { /* as above */ }
        });
    }
    followers.set(container, f);
    return f;
}

// DOES THIS ENGINE PAINT WHAT ITS COMPUTED STYLE SAYS? Every browser engine maps an SVG
// presentation attribute (fill="none") into computed style, so there the computed fill IS what
// is painted - including when CSS overrides the attribute, in either direction. jsdom maps none
// of them, so there an attribute-only fill computes as the initial black and only the attribute
// tells the truth. Asked once per document, with a probe added and removed at once, and cached.
const mapsPresentationAttributes = new WeakMap<object, boolean>();

function engineMapsPresentationAttributes(ownerDoc: any, view: any): boolean {
    if (!ownerDoc || typeof ownerDoc !== "object") return false;
    const known = mapsPresentationAttributes.get(ownerDoc);
    if (known !== undefined) return known;
    let maps = false;
    try {
        const host = ownerDoc.documentElement;
        const probe = ownerDoc.createElementNS(SVG_NS, "svg");
        const shape = ownerDoc.createElementNS(SVG_NS, "rect");
        shape.setAttribute("fill", "none");
        probe.appendChild(shape);
        host.appendChild(probe);
        try {
            maps = String(view.getComputedStyle(shape).fill ?? "").trim().toLowerCase() === "none";
        } finally {
            host.removeChild(probe);
        }
    } catch { maps = false; }
    mapsPresentationAttributes.set(ownerDoc, maps);
    return maps;
}

export interface HitTargetReport {
    /** tagged elements examined */
    tagged: number;
    /** transparent click areas injected into inert <g> marks */
    hitRects: number;
    /** painted elements flipped off pointer-events:none */
    peFlips: number;
    /** of those, how many were UNFILLED and so got 'stroke' rather than 'all' */
    peStrokeOnly: number;
}

/**
 * Make every declared cross-filter mark inside `container` actually hittable.
 * Safe to call repeatedly; returns what it changed (all zeros = nothing needed doing).
 */
export function ensureCrossfilterHitTargets(container: any, doc?: any): HitTargetReport {
    const report: HitTargetReport = { tagged: 0, hitRects: 0, peFlips: 0, peStrokeOnly: 0 };
    try {
        if (!container || typeof container.querySelectorAll !== "function") return report;
        const known = followers.get(container);
        if (known) letGo(known);
        const els = container.querySelectorAll(
            `.${MARK_CLASS}, .${LEGEND_MARK_CLASS}, .${AXIS_FILTER_CLASS}`);
        report.tagged = els.length;
        if (els.length === 0 || els.length > ELEMENT_CAP) return report;

        const ownerDoc = doc ?? container.ownerDocument;
        const view = ownerDoc?.defaultView;
        const computed = (el: any): any => {
            try { return view?.getComputedStyle ? view.getComputedStyle(el) : null; } catch { return null; }
        };

        const healed: any[] = [], again: any[] = [];
        for (const el of Array.from(els) as any[]) {
            const tag = String(el.tagName || "").toLowerCase();
            if (tag === "g") {
                // Only a <g> that declares its OWN row index is a single mark. Without one
                // it is just a container, and its children carry the marks.
                if (!el.hasAttribute?.(ROW_IDX_ATTR)) continue;
                if (hitAreaOf(el)) { again.push(el); continue; }   // idempotent: only its place is looked at again

                const cls = el.getAttribute?.("class") || "";
                const isFurniture = cls.indexOf(LEGEND_MARK_CLASS) >= 0 || cls.indexOf(AXIS_FILTER_CLASS) >= 0;
                if (!isFurniture) {
                    // A DATA mark group can be packed against its neighbours, and an
                    // oversized transparent rect over its bbox would steal a sibling's
                    // clicks. Stay strictly additive: fill it only when it has no hittable
                    // child at all. If something in there already catches clicks, leave the
                    // group exactly as the chart drew it.
                    let hasHittableChild = false;
                    const kids = el.querySelectorAll?.("*") ?? [];
                    for (const kid of Array.from(kids) as any[]) {
                        const ktag = String(kid.tagName || "").toLowerCase();
                        if (ktag === "g" || ktag === "tspan" || ktag === "title" || ktag === "defs") continue;
                        const cs = computed(kid);
                        // No computed style available (jsdom without a view) — assume the
                        // child IS hittable, which is the choice that changes nothing.
                        if (!cs || cs.pointerEvents !== "none") { hasHittableChild = true; break; }
                    }
                    if (hasHittableChild) continue;
                }

                // Furniture sits in a gutter of its own, so cover the whole bbox: the
                // reader clicks the legend or axis NAME, which is usually the inert part.
                let bb: any = null;
                try { bb = el.getBBox?.(); } catch { bb = null; }
                if (!bb || !(bb.width > 0) || !(bb.height > 0)) continue;
                const hit = ownerDoc.createElementNS(SVG_NS, "polygon");
                hit.setAttribute("points", cornersOf(bb));
                hit.setAttribute("fill", "transparent");
                hit.setAttribute(HIT_ATTR, "1");
                if (hit.style) { hit.style.pointerEvents = "all"; hit.style.cursor = "pointer"; }
                // FIRST child, so it sits behind the real swatches and only fills the gaps
                // and the label rather than covering the paint.
                el.insertBefore(hit, el.firstChild);
                healed.push(el);
                report.hitRects++;
            } else {
                // A painted element carrying the class — just make sure it can be clicked.
                //
                // 'all' FOR A FILLED SHAPE, 'stroke' FOR AN OUTLINE, and the difference is
                // not cosmetic. `pointer-events: all` hit-tests the fill REGION even when
                // fill is 'none', so flipping an unfilled outline turns its whole interior
                // into a hit target. Overlays are drawn last, so that interior then sits on
                // top of the marks it merely outlines and swallows their clicks and hovers
                // — and it carries no <title>, so the native tooltip underneath stops
                // appearing too. Seen on a choropleth whose "above average" overlay drew
                // hundreds of fill:none paths over the region paths. 'stroke' gives the
                // outline the clickability the flip exists for, without inventing a hit
                // area the chart never painted.
                const cs = computed(el);
                if (cs && cs.pointerEvents === "none") {
                    // `fill` is an SVG PRESENTATION ATTRIBUTE as well as a CSS property, and
                    // the attribute is what codegen almost always writes. The outline case is
                    // decided by what the engine PAINTS: the computed fill in an engine that
                    // maps presentation attributes (every browser - there it also sees a CSS
                    // fill that overrides the attribute, and every spelling of transparent
                    // normalised), the attribute first in one that does not (jsdom), where
                    // the computed value would call a fill="none" outline filled.
                    const fill = String((engineMapsPresentationAttributes(ownerDoc, view)
                        ? cs.fill
                        : (el.getAttribute?.("fill") ?? cs.fill)) ?? "").trim().toLowerCase();
                    const unfilled = fill === "none" || fill === "transparent" || fill === "rgba(0, 0, 0, 0)";
                    if (el.style) el.style.pointerEvents = unfilled ? "stroke" : "all";
                    report.peFlips++;
                    if (unfilled) report.peStrokeOnly++;
                }
            }
        }
        if (healed.length + again.length > 0) {
            const f = followerOf(container, ownerDoc);
            if (!f) { refreshHitAreas(again); return report; }
            watch(f, healed.concat(again));
            measureAgain(f, again);
        }
    } catch { /* an affordance repair is never worth failing a render over */ }
    return report;
}
