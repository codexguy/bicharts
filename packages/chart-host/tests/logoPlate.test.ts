import { describe, it, expect } from "vitest";
import { colorsOf, drawnBox, lostShare, needsPlate, plateBox, type LogoColors } from "../src/logoPlate";

// The rules of the white plate behind a logo. What a browser is needed for (reading the pixels, what is really under the logo,
// where the plate lands) is measured in real Chromium by the hosts' own scenes.
const DARK: [number, number, number] = [30, 30, 30], WHITE: [number, number, number] = [255, 255, 255];
const solid = (...c: [[number, number, number], number][]): LogoColors => c.map(([rgb, share]) => ({ rgb, share }));

describe("which logo needs the plate", () => {
    const brand = solid([[31, 95, 75], 0.5], [[60, 72, 98], 0.35], [[224, 98, 38], 0.15]);   // green mark, slate lettering, orange
    it("dark lettering: on a dark page yes, on a light page no", () => {
        expect(needsPlate(brand, [DARK])).toBe(true);
        expect(needsPlate(brand, [WHITE])).toBe(false);
    });
    it("a white logo: never on a dark page, and no useless plate on a light one", () => {
        expect(needsPlate(solid([WHITE, 1]), [DARK])).toBe(false);
        expect(needsPlate(solid([WHITE, 1]), [WHITE])).toBe(false);
        expect(needsPlate(solid([WHITE, 1]), [[238, 238, 238]])).toBe(false);
    });
    it("a fifth of the logo is the line", () => {
        expect(needsPlate(solid([WHITE, 0.81], [[20, 20, 20], 0.19]), [DARK])).toBe(false);
        // Mostly white with a fifth lost: white would lose more, so it stays as it is.
        expect(needsPlate(solid([WHITE, 0.79], [[20, 20, 20], 0.21]), [DARK])).toBe(false);
        expect(needsPlate(solid([[230, 90, 30], 0.79], [[20, 20, 20], 0.21]), [DARK])).toBe(true);
    });
    it("mid-gray on mid-gray gets it", () => {
        expect(needsPlate(solid([[110, 110, 110], 1]), [[90, 90, 90]])).toBe(true);
    });
    it("what is under each part counts: a logo half over a dark card", () => {
        expect(needsPlate(solid([[20, 20, 20], 1]), [WHITE, WHITE, DARK])).toBe(true);
        expect(needsPlate(solid([[20, 20, 20], 1]), [])).toBe(false);
        expect(needsPlate([], [DARK])).toBe(false);
    });
    it("only pixels that show count, and their shares sum to 1", () => {
        const c = colorsOf([0, 0, 0, 255, 0, 0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 60, 1, 1, 1, 200]);
        expect(c.map(x => x.share).sort()).toEqual([1 / 3, 2 / 3]);
        expect(lostShare(c, WHITE)).toBeCloseTo(1 / 3);
        expect(colorsOf([0, 0, 0, 0])).toEqual([]);
    });
});

describe("where the plate goes", () => {
    it("around the picture as drawn, not around a wider box it is centered or right-aligned in", () => {
        const box = { x: 100, y: 10, w: 200, h: 40 }, pic = { width: 300, height: 100 };
        expect(drawnBox(box, pic, null)).toEqual({ x: 140, y: 10, w: 120, h: 40 });
        expect(drawnBox(box, pic, "xMaxYMid meet")).toEqual({ x: 180, y: 10, w: 120, h: 40 });
        expect(drawnBox(box, pic, "xMinYMin")).toEqual({ x: 100, y: 10, w: 120, h: 40 });
        expect(drawnBox({ x: 0, y: 0, w: 90, h: 60 }, pic, "xMinYMax meet")).toEqual({ x: 0, y: 30, w: 90, h: 30 });
        expect(drawnBox(box, pic, "none")).toEqual(box);
    });
    const frame = { x: 0, y: 0, w: 600, h: 400 };
    it("8 at the sides and 6 above and below", () => {
        expect(plateBox({ x: 100, y: 50, w: 120, h: 40 }, frame, [])).toEqual({ x: 92, y: 44, w: 136, h: 52 });
    });
    it("never past the chart's edge, and the opposite side gives the same", () => {
        expect(plateBox({ x: 478, y: 2, w: 120, h: 40 }, frame, [])).toEqual({ x: 476, y: 0, w: 124, h: 44 });
    });
    it("never over text beside it, and the logo stays in the middle", () => {
        expect(plateBox({ x: 478, y: 10, w: 100, h: 40 }, frame, [{ x: 300, y: 12, w: 175, h: 16 }, { x: 480, y: 53, w: 60, h: 12 }]))
            .toEqual({ x: 475, y: 7, w: 106, h: 46 });
    });
});
