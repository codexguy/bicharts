import { describe, it, expect } from "vitest";
import { geoArea } from "d3-geo";
import { provinceFrame, mergeShapes } from "../src/provinceFrame";
import { provinceBinding } from "../src/provinceHost";
import { geoForData } from "../src/geoLazy";

type Pt = [number, number];
// Clockwise, as the served files are wound.
const box = (x: number, y: number, w = 1, h = 1): Pt[] => [[x, y], [x, y + h], [x + w, y + h], [x + w, y], [x, y]];
const shape = (id: string, ...rings: Pt[][]) => ({ type: "Feature", id, properties: { name: id }, geometry: { type: "Polygon", coordinates: rings } });
const border = { type: "Feature", id: "b", properties: { kind: "border" }, geometry: { type: "LineString", coordinates: [[0, 0], [1, 1]] } };
const GEO = { type: "FeatureCollection", features: [shape("A", box(0, 0)), shape("B", box(1, 0)), shape("C", box(2, 0)), shape("Z", box(5, 5)), border] };
const data = (ids: string[], geoProvince: any) => ({ columns: [{ name: "v" }, { name: "__geoIso__" }], rows: ids.map((id, i) => [i, id]), geoProvince });
const ALL = { groups: { G: { name: "Land", members: ["A", "B", "C"] } } };
const ids = (g: any) => g.features.map((f: any) => f.id);
const size = (rings: Pt[][][]) => rings.flat().reduce((t, r) => t + r.slice(1).reduce((a, p, i) => a + r[i][0] * p[1] - p[0] * r[i][1], 0) / 2, 0);

describe("the geometry one render of a province map draws", () => {
    it("is the same object when the data asks for nothing", () => {
        expect(provinceFrame(GEO, data(["A"], {}))).toBe(GEO);
        expect(provinceFrame(GEO, null)).toBe(GEO);
    });

    it("draws several shapes as one area, with no border left between them", () => {
        const g = provinceFrame(GEO, data(["G", "Z"], ALL));
        expect(ids(g)).toEqual(["G", "Z", "b"]);
        const { geometry, properties } = g.features[0];
        expect(properties.name).toBe("Land");
        expect(geometry.coordinates).toHaveLength(1);
        expect(geometry.coordinates[0]).toHaveLength(1);
        expect(size(geometry.coordinates)).toBe(-3);
        expect(geoArea(g.features[0])).toBeLessThan(0.01);      // wound for d3: the area, not the rest of the globe
        expect(ids(GEO)).toEqual(["A", "B", "C", "Z", "b"]);    // the registered geometry is untouched
    });

    it("keeps a member that has a value of its own, above the larger area", () => {
        expect(ids(provinceFrame(GEO, data(["G", "B"], ALL)))).toEqual(["G", "B", "Z", "b"]);
    });

    it("draws nothing for a name when any of its shapes is missing, never a part of it", () => {
        const g = provinceFrame(GEO, data(["G"], { groups: { G: { name: "Land", members: ["A", "nope"] } } }));
        expect(ids(g)).toEqual(ids(GEO));
    });

    it("writes the names on a shape several divisions share, and framing twice is framing once", () => {
        const d = data(["G", "Z"], { ...ALL, shared: { Z: ["North", "South"] } });
        const g = provinceFrame(GEO, d);
        expect(g.features.find((f: any) => f.id === "Z").properties).toEqual({ name: "Z", divisions: ["North", "South"] });
        expect(provinceFrame(g, d)).toEqual(g);
        const w = provinceFrame(GEO, data(["G", "Z"], { ...ALL, shared: { Z: ["North", "Z"] }, wholes: { Z: "Z" } }));
        expect(w.features.find((f: any) => f.id === "Z").properties).toEqual({ name: "Z", divisions: ["North", "Z"], whole: "Z" });
    });

    it("keeps holes, separate parts and an area that touches itself at a point", () => {
        // A ring of eight boxes leaves the ninth as a hole.
        const ring = [0, 1, 2].flatMap(x => [0, 1, 2].map(y => [x, y])).filter(([x, y]) => x !== 1 || y !== 1);
        const holed = mergeShapes(ring.map(([x, y]) => shape("s", box(x, y)).geometry));
        expect(holed.coordinates.map(p => p.length)).toEqual([2]);
        expect(size(holed.coordinates)).toBe(-8);
        const corner = mergeShapes([box(0, 0), box(1, 1)].map(r => shape("s", r).geometry));
        expect(size(corner.coordinates)).toBe(-2);
        const apart = mergeShapes([box(0, 0), box(4, 4)].map(r => shape("s", r).geometry));
        expect(apart.coordinates).toHaveLength(2);
    });

    it("reaches createChartHost once a host has built a province binding", () => {
        provinceBinding({ geoColumn: "P", geoKind: "admin1-name", geoGrain: "admin1", geoRegion: "europe" }, [], { deriveProvinces: true });
        expect(ids(geoForData(GEO, data(["G"], ALL)))).toEqual(["G", "Z", "b"]);
        expect(geoForData(GEO, data(["A"], undefined))).toBe(GEO);
    });
});
