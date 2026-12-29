import { describe, it, expect } from "vitest";
import { clearSpot, type Box, type Surroundings } from "../src/clearSpot";

// THE LINE BESIDE A CLICK NEVER HIDES WHAT WAS CLICKED OR HALF OF A FIGURE.

const box = (left: number, top: number, w: number, h: number): Box => ({ left, top, right: left + w, bottom: top + h });
const SIZE = { w: 164, h: 30 };
/** Horizontal bars with a name before and a figure after each; bar `n` is clicked in its middle. */
function bars(w: number, h: number, n: number, widths = [686, 636, 556, 506, 397, 29]): Surroundings {
    const step = (h - 24) / widths.length, scale = (w - 154) / 686;
    const marks = widths.map((x, i) => box(74, 12 + i * step + step * 0.12, x * scale, step * 0.76));
    const texts = marks.flatMap(m => [box(24, (m.top + m.bottom) / 2 - 8, 42, 16), box(m.right + 8, (m.top + m.bottom) / 2 - 8, 34, 16)]);
    const m = marks[n];
    return { frame: { w, h }, size: SIZE, at: { x: 74 + Math.min(60, (m.right - m.left) / 2), y: (m.top + m.bottom) / 2 }, picked: [m], texts, tips: [], others: marks.filter(x => x !== m) };
}
const first = (s: Surroundings) => ({ x: Math.min(s.at.x + 12, s.frame.w - s.size.w - 6), y: Math.min(s.at.y + 12, s.frame.h - s.size.h - 6) });
const hits = (p: { x: number; y: number }, bs: Box[]) => bs.filter(b => p.x < b.right && p.x + SIZE.w > b.left && p.y < b.bottom && p.y + SIZE.h > b.top).length;

describe("clearSpot", () => {
    it.each([[840, 600], [630, 480], [457, 284], [457, 200], [320, 480]])("bars at %dx%d: off the clicked bar by 4, off every figure, inside the frame", (w, h) => {
        for (let n = 0; n < 6; n++) {
            const s = bars(w, h, n), p = clearSpot(first(s), s), m = s.picked[0];
            expect(hits(p, [box(m.left - 3, m.top - 3, m.right - m.left + 6, m.bottom - m.top + 6)])).toBe(0);
            expect(hits(p, s.texts)).toBe(0);
            expect(p.x >= 6 && p.y >= 6 && p.x + SIZE.w <= w - 6 && p.y + SIZE.h <= h - 6).toBe(true);
        }
    });
    it("takes empty plot over a neighbor's bar when there is some", () => {
        const s = bars(840, 600, 3);
        expect(hits(clearSpot(first(s), s), s.others)).toBe(0);
    });
    it("leaves a clear place as it is", () => {
        const s = { ...bars(840, 600, 3), picked: [], texts: [], others: [] };
        expect(clearSpot({ x: 300, y: 300 }, s)).toEqual({ x: 300, y: 300 });
    });
    it("a mark that spans the frame is cleared only where it was pressed", () => {
        const s: Surroundings = { frame: { w: 600, h: 400 }, size: SIZE, at: { x: 300, y: 200 }, picked: [box(20, 20, 560, 360)], texts: [], tips: [], others: [] };
        expect(clearSpot({ x: 312, y: 212 }, s)).toEqual({ x: 312, y: 212 });
        const over = clearSpot({ x: 250, y: 190 }, s);
        expect(hits(over, [box(297, 197, 6, 6)])).toBe(0);
    });
    it("hides texts rather than the clicked mark when it can't keep clear of both", () => {
        // A tile 60 high: the only places off the mark lie over three texts.
        const mark = box(290, 20, 14, 14), texts = [box(10, 4, 60, 52), box(74, 4, 60, 52), box(138, 4, 60, 52)];
        const s: Surroundings = { frame: { w: 312, h: 60 }, size: SIZE, at: { x: 297, y: 27 }, picked: [mark], texts: [...texts, box(202, 4, 60, 52)], tips: [], others: [] };
        expect(hits(clearSpot({ x: 142, y: 24 }, s), [mark])).toBe(0);
    });
    it("covers least when nothing is free, and never leaves a frame too small for it", () => {
        const wall: Surroundings = { frame: { w: 300, h: 100 }, size: SIZE, at: { x: 150, y: 50 }, picked: [box(140, 40, 20, 20)], texts: [box(0, 0, 300, 100)], tips: [], others: [] };
        const p = clearSpot({ x: 130, y: 62 }, wall);
        expect(p.x >= 6 && p.y >= 6 && p.x + SIZE.w <= 294 && p.y + SIZE.h <= 94).toBe(true);
        expect(clearSpot({ x: 6, y: 6 }, { ...wall, frame: { w: 120, h: 30 } })).toEqual({ x: 6, y: 6 });
    });
});
