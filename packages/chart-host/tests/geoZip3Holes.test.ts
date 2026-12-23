import { describe, it, expect } from "vitest";
import { geoArea } from "d3-geo";
import { US_ZIP3 } from "../src/geoUsZip3.generated";

// ZIP-3 INTERIOR RINGS. ZCTA3 boundaries follow populated areas, so a region with an
// unpopulated middle (the Big Island's volcanic centre being the obvious one) arrives as a
// polygon with a hole. On a choropleth that hole reads as missing data or a broken render,
// and it is neither — so scripts/cleanZip3Asset.mjs removes the empty ones.
//
// It does NOT remove all of them, and that distinction is the whole reason this file exists.
// 104 holes contain another ZIP-3: fill one of those and the enclave is painted with its
// neighbour's colour, which is a WRONG VALUE disguised as a styling choice. Nothing about
// that failure is visible in a screenshot — the map looks fine and reports the wrong number.

function rings(f: any): { ext: number[][][]; inner: number[][][] } {
    const g = f?.geometry, co = g?.coordinates ?? [];
    const ext: number[][][] = [], inner: number[][][] = [];
    if (g?.type === "Polygon") { if (co.length) { ext.push(co[0]); inner.push(...co.slice(1)); } }
    else if (g?.type === "MultiPolygon") for (const p of co) if (p?.length) { ext.push(p[0]); inner.push(...p.slice(1)); }
    return { ext, inner };
}
const inside = ([x, y]: number[], ring: number[][]) => {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-15) + xi) hit = !hit;
    }
    return hit;
};
/** A point strictly inside a ring. A vertex won't do: an enclave's border is the hole's edge, so its vertices sit on the ring tested. */
function innerPoint(ring: number[][]): number[] | null {
    const ys = [...new Set(ring.map(p => p[1]))].sort((a, b) => a - b);
    const i = Math.floor((ys.length - 1) / 2);
    const y = (ys[Math.min(i, ys.length - 2)] + ys[Math.min(i, ys.length - 2) + 1]) / 2, xs: number[] = [];
    for (let k = 0; k + 1 < ring.length; k++) {
        const [x0, y0] = ring[k], [x1, y1] = ring[k + 1];
        if ((y0 > y) !== (y1 > y)) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
    }
    xs.sort((a, b) => a - b);
    return xs.length > 1 ? [(xs[0] + xs[1]) / 2, y] : null;
}
const reps: [string, number[]][] = (US_ZIP3.features as any[]).flatMap((f: any) =>
    rings(f).ext.map(innerPoint).filter(Boolean).map((p: any) => [f.id, p] as [string, number[]]));

describe("ZIP-3 interior rings", () => {
    it("no area is painted over by another", () => {
        // An enclave whose host lost its hole lies under the host's colour, or over it, by drawing order alone. Every part of
        // every area is checked, so a missing hole fails here whichever area it belongs to.
        const parts = (US_ZIP3.features as any[]).flatMap((f: any) =>
            (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).map((p: any) => {
                const xs = p[0].map((c: number[]) => c[0]), ys = p[0].map((c: number[]) => c[1]);
                return { id: f.id, p, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
            }));
        const covers = (o: any, c: number[]) => c[0] >= o.x0 && c[0] <= o.x1 && c[1] >= o.y0 && c[1] <= o.y1
            && inside(c, o.p[0]) && !o.p.slice(1).some((h: number[][]) => inside(c, h));
        const covered: string[] = [];
        for (const q of parts) {
            const c = innerPoint(q.p[0]);
            if (!c || q.p.slice(1).some((h: number[][]) => inside(c, h))) continue;   // the point fell in its own hole
            for (const o of parts) if (o.id !== q.id && covers(o, c)) covered.push(`${q.id} under ${o.id}`);
        }
        expect(covered).toEqual([]);
    });

    it("EVERY surviving hole still contains another ZIP-3 — none is merely decorative", () => {
        const orphans: string[] = [];
        for (const f of US_ZIP3.features as any[]) {
            for (const h of rings(f).inner) {
                const holds = reps.some(([id, p]) => id !== f.id && inside(p, h));
                if (!holds) orphans.push(f.id);
            }
        }
        expect(orphans, `these holes are empty and should have been dissolved: ${orphans.join(", ")}`)
            .toEqual([]);
    });

    it("dissolved the empty ones — the asset is not simply untouched", () => {
        // Without the pass there are over 300. If someone regenerates the asset from source
        // and forgets to run the script, this catches it.
        const total = (US_ZIP3.features as any[]).reduce((n, f) => n + rings(f).inner.length, 0);
        expect(total).toBe(104);
    });

    it("carries no geometry-less entry — a silent hole in the id space", () => {
        // The source shipped ZIP-3 111 (Long Island City NY) as an empty MultiPolygon. A row
        // binding to it joined an id that EXISTS, so the unmatched counter stayed quiet and
        // the value simply never drew. Removing the shell makes the join report it instead.
        const empty = (US_ZIP3.features as any[]).filter(f => rings(f).ext.length === 0);
        expect(empty.map(f => f.id), "an entry with no drawable geometry loses data silently")
            .toEqual([]);
    });

    it("covers every ZIP-3 in the Census file", () => {
        // Five small urban regions are the ones a coarse simplification or rounding drops first:
        // 111 (Long Island City NY), 202/204/205 (Washington DC federal) and 753 (Dallas TX).
        expect(US_ZIP3.features.length).toBe(896);
        for (const id of ["111", "202", "204", "205", "753"]) {
            const f = US_ZIP3.features.find((x: any) => x.id === id);
            expect(f, `ZIP-3 ${id} is missing — the simplification pass dropped it again`).toBeTruthy();
            expect(rings(f).ext.length, `${id} has no drawable ring`).toBeGreaterThan(0);
        }
    });

    it("puts the recovered regions where they actually are", () => {
        // A polygon that draws but sits in the wrong place is worse than one that is absent,
        // so the recovered five are checked against their real locations, not merely for
        // existence. Winding matters here too: a ring reversed the wrong way reads as
        // >2*pi steradians to d3.geoPath and floods the whole canvas.
        const centroid = (id: string) => {
            const r = rings(US_ZIP3.features.find((f: any) => f.id === id)).ext[0];
            return [r.reduce((s, c) => s + c[0], 0) / r.length, r.reduce((s, c) => s + c[1], 0) / r.length];
        };
        const near = (id: string, lon: number, lat: number, tol = 0.5) => {
            const [x, y] = centroid(id);
            expect(Math.abs(x - lon), `${id} longitude`).toBeLessThan(tol);
            expect(Math.abs(y - lat), `${id} latitude`).toBeLessThan(tol);
        };
        near("111", -73.92, 40.75);    // Long Island City, western Queens
        near("202", -77.02, 38.88);    // Washington DC
        near("204", -77.05, 38.89);
        near("205", -77.01, 38.87);
        near("753", -96.84, 32.81);    // Dallas
    });

    it("left the exterior boundaries alone", () => {
        for (const f of US_ZIP3.features as any[]) {
            const { ext } = rings(f);
            expect(ext.length, `${f.id} lost its exterior ring`).toBeGreaterThan(0);
            for (const r of ext) {
                expect(r.length).toBeGreaterThanOrEqual(4);
                expect(r[0]).toEqual(r[r.length - 1]);   // closed
            }
        }
    });

    it("the Big Island keeps its outline and loses its crater", () => {
        // Part of ZIP-3 967; its interior is volcano with no ZCTA. (967 does keep the hole on Oahu that holds 968, Honolulu.)
        const hi = US_ZIP3.features.find((f: any) => f.id === "967");
        const parts = hi.geometry.type === "Polygon" ? [hi.geometry.coordinates] : hi.geometry.coordinates;
        const big = parts.find((p: any) => p[0].some(([x, y]: number[]) => x > -155.5 && x < -155 && y < 20));
        expect(big, "the Big Island is missing from 967").toBeTruthy();
        expect(big.length, "the Big Island has a hole").toBe(1);
    });

    it("draws city areas at their true size", () => {
        // One simplification level for the whole country drew Manhattan at 4% of its size and the Bronx at 1%, and every other
        // test here passed. Land areas in km2, measured on the full Census file.
        for (const [id, km2] of [["100", 56], ["104", 108], ["112", 180], ["606", 584], ["900", 571], ["941", 129]] as [string, number][]) {
            const drawn = geoArea(US_ZIP3.features.find((f: any) => f.id === id)) * 6371.0088 ** 2;
            expect(drawn / km2, `${id} is drawn at ${drawn.toFixed(0)} km2, Census says ${km2}`).toBeGreaterThan(0.85);
            expect(drawn / km2, `${id} is drawn at ${drawn.toFixed(0)} km2, Census says ${km2}`).toBeLessThan(1.15);
        }
    });
});
