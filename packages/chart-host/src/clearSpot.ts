// WHERE A SMALL BOX CAN LIE ON A CHART WITHOUT HIDING WHAT WAS CLICKED: pure geometry, all boxes in the frame's own pixels.

export interface Box { left: number; top: number; right: number; bottom: number }

export interface Surroundings {
    /** The frame's size, and the size of the box to place. */
    frame: { w: number; h: number };
    size: { w: number; h: number };
    /** Where the reader pressed. */
    at: { x: number; y: number };
    /** The picked marks. One that spans the frame (a line, a lone wide bar) can't be kept clear, so only the pressed place in it is. */
    picked: Box[];
    /** Words and figures: one cut in half reads as another figure. */
    texts: Box[];
    /** The chart's own hover boxes. */
    tips: Box[];
    /** The other marks: covered only when nothing else is free. */
    others: Box[];
}

const GAP = 12, EDGE = 6, CLEAR = 4, SPAN = 0.25, STEP = 24;
/** A place over the picked mark, a text or a hover box is taken only when every place is. */
const NEVER = 4000;
/** Where every place covers something, the clicked mark is the last to be hidden: it weighs more than a few texts together. */
const PICKED = 10;

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
const grown = (b: Box, by: number): Box => ({ left: b.left - by, top: b.top - by, right: b.right + by, bottom: b.bottom + by });
const apart = (a: Box, b: Box) => Math.hypot(Math.max(0, b.left - a.right, a.left - b.right), Math.max(0, b.top - a.bottom, a.top - b.bottom));

/** The nearest place that is clear, `first` when that already is; else the one that covers least. */
export function clearSpot(first: { x: number; y: number }, s: Surroundings): { x: number; y: number } {
    const { frame, size, at } = s, press: Box = { left: at.x, top: at.y, right: at.x, bottom: at.y };
    const spans = (b: Box) => (b.right - b.left) * (b.bottom - b.top) > SPAN * frame.w * frame.h;
    const small = s.picked.filter(b => !spans(b)), others = s.others.filter(b => !spans(b));
    const mark = (small.length ? small : [press]).map(b => grown(b, CLEAR));
    const keep = [...s.texts.map(b => grown(b, 2)), ...s.tips.map(b => grown(b, CLEAR))];
    const near = small.length ? small : [press];
    const boxAt = (x: number, y: number): Box => ({ left: x, top: y, right: x + size.w, bottom: y + size.h });
    const hidden = (b: Box, ks: Box[], weight: number) => ks.reduce((sum, k) => { const o = overlap(b, k); return o > 0 ? sum + weight * NEVER + o : sum; }, 0);
    const covers = (b: Box) => hidden(b, mark, PICKED) + hidden(b, keep, 1) + 0.5 * others.reduce((sum, k) => sum + overlap(b, k), 0);
    const maxX = frame.w - size.w - EDGE, maxY = frame.h - size.h - EDGE;
    const start = covers(boxAt(first.x, first.y));
    if (!start || maxX < EDGE || maxY < EDGE) return first;

    const xs = [first.x, at.x + GAP, at.x - GAP - size.w], ys = [first.y, at.y + GAP, at.y - GAP - size.h, at.y - size.h / 2];
    for (const b of [...small.slice(0, 8), ...s.tips]) {
        xs.push(b.right + 8, b.left - 8 - size.w);
        ys.push(b.bottom + 8, b.top - 8 - size.h, (b.top + b.bottom - size.h) / 2);
    }
    // Past a figure that stands at the end of the mark, on its own line.
    for (const t of s.texts) if (small.some(b => t.top < b.bottom && t.bottom > b.top)) xs.push(t.right + 8, t.left - 8 - size.w);
    for (let x = EDGE; x <= maxX; x += STEP) xs.push(x);
    for (let y = EDGE; y <= maxY; y += STEP) ys.push(y);

    const cost = (x: number, y: number, c: number) => { const b = boxAt(x, y); return c + 2 * Math.min(...near.map(n => apart(b, n))) + 0.5 * apart(b, press); };
    let best = first, least = cost(first.x, first.y, start);
    const inside = (vs: number[], max: number) => [...new Set(vs.map(Math.round))].filter(v => v >= EDGE && v <= max).slice(0, 120);
    for (const y of inside(ys, maxY)) for (const x of inside(xs, maxX)) {
        if (cost(x, y, 0) >= least) continue;          // too far to win, whatever it covers
        const c = cost(x, y, covers(boxAt(x, y)));
        if (c < least) { least = c; best = { x, y }; }
    }
    return best;
}
