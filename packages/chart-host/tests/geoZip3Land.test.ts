import { describe, it, expect } from "vitest";
import { geoArea, geoContains } from "d3-geo";
import { US_ZIP3 } from "../src/geoUsZip3.generated";

// THE LAND UNDER THE ZIP-3 AREAS. ZCTAs leave out land with no ZIP code, so much of the West drew as holes or sea. The
// collection carries the country's outline beside its features, as `land`, and a map draws it under them.
describe("the ZIP-3 collection's land", () => {
    const land = (US_ZIP3 as any).land;

    it("is one outline beside the areas, never one of them", () => {
        expect(land?.type).toBe("MultiPolygon");
        expect((US_ZIP3 as any).features).toHaveLength(896);
        expect((US_ZIP3 as any).features.every((f: any) => /^\d{3}$/.test(f.id))).toBe(true);
    });

    it("is wound for d3: every part smaller than half the globe", () => {
        for (const p of land.coordinates) expect(geoArea({ type: "Polygon", coordinates: p } as any)).toBeLessThan(0.3);
        const all = geoArea(land), areas = geoArea(US_ZIP3 as any);
        expect(all).toBeGreaterThan(areas);           // it holds the areas and the land between them
        expect(all).toBeLessThan(0.26);               // the United States is about 0.23 sr
    });

    it("holds land no ZIP area covers, and no open sea", () => {
        const covered = (pt: [number, number]) => (US_ZIP3 as any).features.some((f: any) => geoContains(f, pt));
        const nevadaRange: [number, number] = [-115.9, 37.3];
        expect(geoContains(land, nevadaRange)).toBe(true);
        expect(covered(nevadaRange)).toBe(false);
        for (const sea of [[-72, 36], [-90, 27], [-125.5, 40], [-87, 44]] as [number, number][]) expect(geoContains(land, sea)).toBe(false);
    });

    it("stays small beside the areas", () => {
        expect(JSON.stringify(land).length).toBeLessThan(JSON.stringify(US_ZIP3).length * 0.12);
    });
});
