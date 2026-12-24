// HOW DID THE DRAWING COME OUT? Counts of what only a real page can show: text that was cut, labels on top of each other, a plot
// that is mostly empty, and one extreme value that flattens everything else. Code checks run on made-up rows and estimate text
// widths; this measures the finished drawing on the reader's own rows, in the reader's own font.
//
// COUNTS ONLY. No text, no value, no field name leaves this function, so a host may log the result as it is.
//
// It only reads. All the reads happen together, so the browser lays the page out once at most, and both a limit on the texts and
// marks measured and a time limit keep a very large chart from stalling: a census that stopped early says so (`partial`).

import { MARK_CLASS, LEGEND_MARK_CLASS, ROW_IDX_ATTR } from "./contract";

export interface LayoutCensus {
    /** False when nothing was laid out (no layout engine, or a 0x0 frame): nothing was measured, and that is not a pass. */
    laidOut: boolean;
    /** Visible texts measured, in SVG and HTML alike. */
    texts: number;
    /** Texts that end in an ellipsis, drawn by the chart or by the browser. */
    shortened: number;
    /** Texts cut off, in part or whole, by a box or an SVG that hides them and can't be scrolled to them. */
    cut: number;
    /** Texts whose letters run into another text's, side by side or one above the other. */
    overlapping: number;
    /** Data marks measured. A chart with more than the limit has an even sample of them measured, which is not `partial`. */
    marks: number;
    /** The width and the height the marks cover, as whole percents of the frame; -1 with no marks to measure. */
    usedWidthPct: number;
    usedHeightPct: number;
    /**
     * How much of the marks' own range the middle 80% of them takes, as a whole percent, in the direction where it is smallest.
     * Small means a few extreme marks set the scale and the rest are squeezed together. -1 with too few marks to say.
     */
    middleSpreadPct: number;
    /** The limit on texts, or the time limit, was reached: the counts cover part of the chart. */
    partial: boolean;
    /** Whole milliseconds the census took. */
    ms: number;
}

export interface LayoutCensusOptions {
    /** Most texts, and most marks, to measure. */
    limit?: number;
    /** Stop after this many milliseconds. */
    budgetMs?: number;
}

export const LAYOUT_CENSUS_LIMIT = 1500;
export const LAYOUT_CENSUS_BUDGET_MS = 40;
/** Fewer marks than this can't show that a few of them flatten the rest. */
export const MIN_MARKS_FOR_SPREAD = 8;

const TOLERANCE_PX = 1;
// A text's box holds the room above and below its letters, so two lines set close together share a third of it and read well. The
// letters themselves meet at about four tenths.
const OVERLAP_HEIGHT_SHARE = 0.38;
const OVERLAP_MIN_WIDTH_PX = 2;
// Capitals start about a fifth of the way down their line.
const LETTER_ROOM_SHARE = 0.22;
// Plain letters and digits leave a sliver of their box empty at each end, so a number set flush in a cell can pass its edge whole.
const SIDE_ROOM_SHARE = 0.12;
// From here up, the empty room of the larger of two texts can hold the whole of the smaller one.
const MUCH_LARGER = 1.5;
const UNSEEN_TAGS = new Set(["title", "desc", "script", "style", "defs", "option", "select", "textarea"]);

interface Box { l: number; t: number; r: number; b: number; }
interface TextBox extends Box { el: any; text: string; whole: boolean; }

const now = (): number => (typeof performance !== "undefined" ? performance.now() : Date.now());

function boxOf(el: any): Box | null {
    const r = el?.getBoundingClientRect?.();
    if (!r || !(r.width > 0) || !(r.height > 0)) return null;
    return { l: r.left, t: r.top, r: r.right, b: r.bottom };
}

/** What an SVG label shows: its words without the hover text (`<title>`) some charts put inside it. */
function wordsOf(t: any): string {
    if (!t.firstElementChild) return String(t.textContent ?? "").trim();
    const say = (n: any): string => {
        if (n.nodeType === 3) return n.nodeValue ?? "";
        if (n.nodeType !== 1 || UNSEEN_TAGS.has(n.localName)) return "";
        let s = "";
        for (let c = n.firstChild; c; c = c.nextSibling) s += say(c);
        return s;
    };
    return say(t).trim();
}

/** Is the element drawn at all? A tooltip waiting at opacity 0 is not a label. */
function seen(el: any, view: any): boolean {
    if (typeof el.checkVisibility === "function") {
        return el.checkVisibility({ opacityProperty: true, visibilityProperty: true, checkOpacity: true, checkVisibilityCSS: true });
    }
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
        const s = view?.getComputedStyle?.(n);
        if (s && (s.display === "none" || s.visibility === "hidden" || s.opacity === "0")) return false;
    }
    return true;
}

/** Text drawn at a slant: its upright box is far larger than its ink, so two such boxes can cross while the words don't. */
function slanted(el: any): boolean {
    const m = el?.getScreenCTM?.();
    if (!m) return false;
    const flat = Math.abs(m.b) < 0.02 && Math.abs(m.c) < 0.02;
    const upright = Math.abs(m.a) < 0.02 && Math.abs(m.d) < 0.02;
    return !flat && !upright;
}

/**
 * How far a text's box can pass an edge on each side before a letter does: the empty room above plain capitals and digits,
 * below words with no descender, and a sliver at each end. It turns with the text. An accent, or a script that fills its line,
 * gets no such room.
 */
function roomAround(el: any, b: Box, words: string): Box {
    const room: Box = { l: TOLERANCE_PX, t: TOLERANCE_PX, r: TOLERANCE_PX, b: TOLERANCE_PX };
    if (!/^[\x20-\x7e\u2010-\u2026\u2212\u25a0-\u25ff]*$/.test(words)) return room;
    const m = el.ownerSVGElement ? el.getScreenCTM?.() : null;
    const onSide = !!m && Math.abs(m.a) < 0.02 && Math.abs(m.d) < 0.02;
    if (m && !onSide && !(m.a > 0 && Math.abs(m.b) < 0.02 && Math.abs(m.c) < 0.02)) return room;
    const line = onSide ? b.r - b.l : b.b - b.t;
    const above = Math.max(TOLERANCE_PX, line * LETTER_ROOM_SHARE);
    const below = /[gjpqy,;()[\]{}|_@$Q]/.test(words) ? TOLERANCE_PX : above;
    const ends = Math.max(TOLERANCE_PX, line * SIDE_ROOM_SHARE);
    if (onSide) room.t = room.b = ends; else room.l = room.r = ends;
    if (!onSide) { room.t = above; room.b = below; }
    // Turned clockwise, the tops of the letters point right; turned the other way, left.
    else if (m.b > 0) { room.r = above; room.l = below; }
    else { room.l = above; room.r = below; }
    return room;
}

type Side = "open" | "hides" | "scrolls";
/** What an element does with content that doesn't fit it, in each direction. */
interface Edge { el: any; box: Box | null; x: Side; y: Side; dots: boolean; }

const sideOf = (v: string): Side => (v === "hidden" || v === "clip" ? "hides" : v === "auto" || v === "scroll" ? "scrolls" : "open");

/** Follows one text up through the boxes around it. The first box that scrolls settles that direction: the reader can get there. */
class Edges {
    private known = new Map<any, Edge>();
    /** Texts cut by each box that hides, kept apart so a header that moves with a scrolling body can be let off at the end. */
    private cutBy = new Map<any, number>();
    private cutBySvg = 0;
    constructor(private container: any, private view: any) {}

    private of(el: any): Edge {
        let e = this.known.get(el);
        if (!e) {
            const s = this.view?.getComputedStyle?.(el);
            const x = sideOf(s?.overflowX ?? ""), y = sideOf(s?.overflowY ?? "");
            const box = x === "open" && y === "open" ? null : boxOf(el);
            e = { el, box, x, y, dots: s?.textOverflow === "ellipsis" };
            this.known.set(el, e);
        }
        return e;
    }

    /** "away": out of sight by design (scrolled off, or a line only a screen reader gets), so neither cut nor on top of anything.
     *  "dots": its end is replaced by an ellipsis. Narrows `b` to the part of the text that shows. */
    judge(el: any, b: Box, words: string): "whole" | "dots" | "cut" | "away" {
        let xOpen = true, yOpen = true, room: Box | null = null;
        for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
            const svgPart = n.ownerSVGElement && n.localName !== "svg";
            if (!svgPart) {
                const e = this.of(n);
                if (e.box) {
                    if (e.box.r - e.box.l <= 2 || e.box.b - e.box.t <= 2) return "away";
                    const inside = b.l >= e.box.l && b.r <= e.box.r && b.t >= e.box.t && b.b <= e.box.b;
                    if (!inside) room ??= roomAround(el, b, words);
                    const pastX = !!room && (b.l < e.box.l - room.l || b.r > e.box.r + room.r);
                    const pastY = !!room && (b.t < e.box.t - room.t || b.b > e.box.b + room.b);
                    const outX = b.r <= e.box.l || b.l >= e.box.r, outY = b.b <= e.box.t || b.t >= e.box.b;
                    if ((xOpen && e.x === "scrolls" && outX) || (yOpen && e.y === "scrolls" && outY)) return "away";
                    if ((xOpen && e.x === "hides" && pastX) || (yOpen && e.y === "hides" && pastY)) {
                        if (e.dots && !outX) return "dots";
                        if (n.localName === "svg") this.cutBySvg++; else this.cutBy.set(n, (this.cutBy.get(n) ?? 0) + 1);
                        return "cut";
                    }
                    if (xOpen && e.x === "scrolls") { b.l = Math.max(b.l, e.box.l); b.r = Math.min(b.r, e.box.r); xOpen = false; }
                    if (yOpen && e.y === "scrolls") { b.t = Math.max(b.t, e.box.t); b.b = Math.min(b.b, e.box.b); yOpen = false; }
                }
            }
            if (n === this.container || (!xOpen && !yOpen)) break;
        }
        return "whole";
    }

    /** All the cut texts, less those of a header kept in step with a body of the same width that does scroll sideways. */
    cutCount(): number {
        const widths = Array.from(this.known.values()).filter(e => e.x === "scrolls" && e.el.scrollWidth > e.el.clientWidth + TOLERANCE_PX).map(e => e.el.scrollWidth);
        let cut = this.cutBySvg;
        this.cutBy.forEach((n, el) => { if (!widths.some(w => Math.abs(w - el.scrollWidth) <= 24)) cut += n; });
        return cut;
    }
}

function overlapCount(boxes: TextBox[], outOfTime: () => boolean): { count: number; stopped: boolean } {
    const byTop = boxes.filter(b => b.whole).sort((a, b) => a.t - b.t);
    const hit = new Set<number>();
    const slants = new Map<number, boolean>();
    const slant = (i: number): boolean => {
        let v = slants.get(i);
        if (v === undefined) { v = slanted(byTop[i].el); slants.set(i, v); }
        return v;
    };
    for (let i = 0; i < byTop.length; i++) {
        if ((i & 63) === 0 && outOfTime()) return { count: hit.size, stopped: true };
        const a = byTop[i];
        for (let j = i + 1; j < byTop.length && byTop[j].t < a.b; j++) {
            if (hit.has(i) && hit.has(j)) continue;
            const b = byTop[j];
            const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - b.t;
            const ha = a.b - a.t, hb = b.b - b.t;
            if (w <= OVERLAP_MIN_WIDTH_PX || h < OVERLAP_HEIGHT_SHARE * Math.min(ha, hb)) continue;
            // A big number's box holds a small label above or below its digits: only the digits can be in the label's way.
            if (Math.max(ha, hb) >= MUCH_LARGER * Math.min(ha, hb)) {
                const [big, small] = ha > hb ? [a, b] : [b, a];
                const room = roomAround(big.el, big, big.text);
                if (Math.min(big.b - room.b, small.b) - Math.max(big.t + room.t, small.t) < OVERLAP_HEIGHT_SHARE * Math.min(ha, hb)) continue;
            }
            // A halo is the same words drawn twice in one place.
            if (a.text === b.text && Math.abs(a.l - b.l) < 2 && Math.abs(a.t - b.t) < 2) continue;
            if (a.el.contains?.(b.el) || b.el.contains?.(a.el)) continue;
            if (slant(i) || slant(j)) continue;
            hit.add(i); hit.add(j);
        }
    }
    return { count: hit.size, stopped: false };
}

/** The middle 80% of the marks as a share of all of them, one direction. Bars standing on one line are read at their free end. */
function middleSpread(lo: number[], hi: number[], frame: number): number {
    const span = (v: number[]): number => Math.max(...v) - Math.min(...v);
    const at = span(lo) <= TOLERANCE_PX ? hi : span(hi) <= TOLERANCE_PX ? lo : lo.map((v, i) => (v + hi[i]) / 2);
    const all = span(at);
    // Marks in one row or one column have no range to flatten.
    if (!(all >= frame * 0.2)) return -1;
    const s = at.slice().sort((a, b) => a - b);
    const q = (p: number): number => s[Math.round(p * (s.length - 1))];
    return Math.round(100 * (q(0.9) - q(0.1)) / all);
}

/** Measures the drawing in `container`. Never throws and changes nothing. */
export function censusLayout(container: any, options: LayoutCensusOptions = {}): LayoutCensus {
    const started = now();
    const none: LayoutCensus = {
        laidOut: false, texts: 0, shortened: 0, cut: 0, overlapping: 0, marks: 0,
        usedWidthPct: -1, usedHeightPct: -1, middleSpreadPct: -1, partial: false, ms: 0,
    };
    try {
        const frame = boxOf(container);
        const doc = container?.ownerDocument;
        if (!frame || !doc?.createTreeWalker) return none;
        const view = doc.defaultView;
        const limit = options.limit ?? LAYOUT_CENSUS_LIMIT;
        const budget = options.budgetMs ?? LAYOUT_CENSUS_BUDGET_MS;
        const outOfTime = (): boolean => now() - started > budget;
        const out: LayoutCensus = { ...none, laidOut: true };

        // MARKS FIRST: they are cheap, and a chart full of labels must not use up the time before its plot is measured.
        const markSel = `.${MARK_CLASS}:not(.${LEGEND_MARK_CLASS}),[${ROW_IDX_ATTR}]:not(.${LEGEND_MARK_CLASS})`;
        const marks = container.querySelectorAll(markSel);
        const step = Math.max(1, Math.ceil(marks.length / limit));
        const x0: number[] = [], x1: number[] = [], y0: number[] = [], y1: number[] = [];
        for (let i = 0; i < marks.length; i += step) {
            if ((x0.length & 63) === 63 && outOfTime()) { out.partial = true; break; }
            const b = boxOf(marks[i]);
            if (!b) continue;
            x0.push(b.l); x1.push(b.r); y0.push(b.t); y1.push(b.b);
        }
        out.marks = x0.length;
        if (out.marks > 0) {
            const share = (lo: number[], hi: number[], from: number, to: number): number =>
                Math.max(0, Math.round(100 * (Math.min(to, Math.max(...hi)) - Math.max(from, Math.min(...lo))) / (to - from)));
            out.usedWidthPct = share(x0, x1, frame.l, frame.r);
            out.usedHeightPct = share(y0, y1, frame.t, frame.b);
            if (out.marks >= MIN_MARKS_FOR_SPREAD) {
                const both = [middleSpread(x0, x1, frame.r - frame.l), middleSpread(y0, y1, frame.b - frame.t)].filter(v => v >= 0);
                if (both.length) out.middleSpreadPct = Math.min(...both);
            }
        }

        // TEXTS: one entry per element that holds words of its own; an SVG label counts once however many tspans it has.
        const boxes: TextBox[] = [];
        const edges = new Edges(container, view);
        const ink = doc.createRange?.();
        let looked = 0, late = false;
        const stop = (): boolean => late || (late = (++looked & 31) === 31 && outOfTime());
        const measure = (el: any, b: Box | null, words: string): void => {
            // Off the frame is neither cut nor overlapping.
            if (!b || b.b <= frame.t || b.t >= frame.b || !seen(el, view)) return;
            const how = edges.judge(el, b, words);
            if (how === "away") return;
            if (boxes.length >= limit) { late = true; return; }
            if (how === "dots" || (how === "whole" && /(\u2026|\.\.\.)$/.test(words))) out.shortened++;
            // What is cut away or replaced by dots can't cover anything, so only whole texts are compared.
            boxes.push({ ...b, el, text: words, whole: how === "whole" });
        };
        // An SVG is asked for its labels, never walked: a scatter can hold twenty thousand dots and twenty words.
        const labelsOf = (svg: any): void => {
            for (const t of svg.querySelectorAll("text")) {
                if (stop()) return;
                const words = wordsOf(t);
                if (words) measure(t, boxOf(t), words);
            }
            for (const html of svg.querySelectorAll("foreignObject")) if (!stop()) walk(html);
        };
        const ACCEPT = 1, REJECT = 2, SKIP = 3;
        const walk = (root: any): void => {
            const done = new Set<any>();
            const walker = doc.createTreeWalker(root, 5 /* NodeFilter.SHOW_ELEMENT | SHOW_TEXT */, {
                acceptNode(n: any): number {
                    if (stop()) return REJECT;
                    if (n.nodeType === 3) return ACCEPT;
                    if (UNSEEN_TAGS.has(n.localName)) return REJECT;
                    if (n.localName === "svg") return ACCEPT;
                    if (!(n.childElementCount > 1)) return SKIP;
                    // A table's row off the frame is passed over whole, for one measurement: a long table is mostly rows nobody
                    // has scrolled to.
                    const b = boxOf(n);
                    return b && (b.b <= frame.t || b.t >= frame.b) ? REJECT : SKIP;
                },
            });
            for (let n = walker.nextNode(); n && !late; ) {
                if (n.nodeType === 1) {
                    labelsOf(n);
                    // Past the whole drawing, to whatever follows it.
                    let next = walker.nextSibling();
                    while (!next && walker.parentNode()) next = walker.nextSibling();
                    n = next;
                    continue;
                }
                const el = n.parentElement, words = (n.nodeValue ?? "").trim();
                if (words && el && !done.has(el)) {
                    done.add(el);
                    // In HTML the words are measured, not their box: a cell is wider than what it says.
                    if (ink?.getBoundingClientRect) { ink.selectNodeContents(n); measure(el, boxOf(ink), words); }
                    else measure(el, boxOf(el), words);
                }
                n = walker.nextNode();
            }
        };
        walk(container);
        if (late) out.partial = true;
        out.cut = edges.cutCount();
        out.texts = boxes.length;
        const over = overlapCount(boxes, outOfTime);
        out.overlapping = over.count;
        if (over.stopped) out.partial = true;
        out.ms = Math.round(now() - started);
        return out;
    } catch {
        return { ...none, ms: Math.round(now() - started) };
    }
}

/** One short line for a log, the same in every host: numbers only. "" when nothing was laid out. */
export function layoutCensusLine(c: LayoutCensus): string {
    if (!c.laidOut) return "";
    return `texts=${c.texts} shortened=${c.shortened} cut=${c.cut} overlapping=${c.overlapping} marks=${c.marks}`
        + ` used=${c.usedWidthPct}x${c.usedHeightPct} middle=${c.middleSpreadPct}${c.partial ? " partial" : ""} ms=${c.ms}`;
}
