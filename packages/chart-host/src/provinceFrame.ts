// THE GEOMETRY ONE DRAW OF A PROVINCE MAP USES: the continent's own shapes, changed only where the data asks for it.
//
//   * A NAME THAT MEANS SEVERAL WHOLE SHAPES (England is nine) becomes one shape: its members' outline with the borders between
//     them gone, so it is one mark to hover, click, label and read out, in every chart, saved ones included. A member the data also
//     names (Greater London) stays, after it, so the smaller area is drawn on top and can always be reached.
//   * A SHAPE SEVERAL DIVISIONS SHARE (Congo's Katanga, since split in four) says so: properties.divisions holds their names,
//     and properties.whole the one of them that names the shape itself ("Katanga" in the same data), whose value the parts repeat.
//
// Neighbors in the served files share their border points exactly, so a border between two members is the same edge walked once
// each way. Those pairs cancel and what is left is the outline: no geometry library, and nothing new to serve.

import type { GeoProvinceReport } from "./payload";

/** What a frame reads of the render payload: the province report, and the join column for the shapes that have rows. */
export interface ProvinceFrameData { columns?: ReadonlyArray<any>; rows?: ReadonlyArray<ReadonlyArray<any>>; geoProvince?: GeoProvinceReport }

type Pt = [number, number];
const key = (p: Pt) => p[0] + "," + p[1];
const area = (r: Pt[]) => { let a = 0; for (let i = 0; i + 1 < r.length; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return a; };

function holds(ring: Pt[], [x, y]: Pt): boolean {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
}

/** Several shapes as one MultiPolygon, the edges two of them share left out. */
export function mergeShapes(geometries: ReadonlyArray<any>): { type: "MultiPolygon"; coordinates: Pt[][][] } {
    const next = new Map<string, Pt[]>();      // each remaining edge, from its start
    const drop = (from: Pt, to: Pt): boolean => {
        const out = next.get(key(from)), at = out ? out.findIndex(p => key(p) === key(to)) : -1;
        if (at < 0) return false;
        out!.splice(at, 1);
        return true;
    };
    for (const g of geometries) for (const poly of g?.type === "Polygon" ? [g.coordinates] : g?.type === "MultiPolygon" ? g.coordinates : [])
        for (const ring of poly as Pt[][]) for (let i = 0; i + 1 < ring.length; i++) {
            const a = ring[i], b = ring[i + 1];
            if (key(a) === key(b) || drop(b, a)) continue;
            const out = next.get(key(a));
            if (out) out.push(b); else next.set(key(a), [b]);
        }
    const rings: Pt[][] = [];
    next.forEach((outs, start) => {
        while (outs.length) {
            // Walk from this point until it comes back; a point the walk meets twice closes a ring of its own there.
            const path: Pt[] = [start.split(",").map(Number) as Pt], seen = new Map([[start, 0]]);
            for (;;) {
                const to = next.get(key(path[path.length - 1]))?.pop();
                if (!to) break;
                const at = seen.get(key(to));
                path.push(to);
                if (at === undefined) { seen.set(key(to), path.length - 1); continue; }
                const ring = path.splice(at);
                if (ring.length > 3) rings.push(ring);
                for (const p of ring.slice(1, -1)) seen.delete(key(p));
                if (!path.length && !outs.length) break;
                path.push(to);
            }
        }
    });
    // d3 wants an outline clockwise and its holes the other way; the files are wound so, and dropping edges keeps the direction.
    const outer = rings.filter(r => area(r) < 0).map(r => [r]);
    for (const hole of rings.filter(r => area(r) > 0)) {
        const home = outer.filter(p => holds(p[0], [(hole[0][0] + hole[1][0]) / 2, (hole[0][1] + hole[1][1]) / 2]))
            .sort((a, b) => Math.abs(area(a[0])) - Math.abs(area(b[0])))[0];
        if (home) home.push(hole);
    }
    return { type: "MultiPolygon", coordinates: outer };
}

const made = new WeakMap<object, Map<string, any>>();   // geometry -> group id -> its shape: a filter redraws without merging again

/** The geometry for this draw, or `geo` itself when the data asks for nothing. Never changes the geometry it is given, and
 *  framing twice is framing once: a second pass finds no members left to merge. */
export function provinceFrame(geo: any, data: ProvinceFrameData | null | undefined): any {
    const report = data?.geoProvince, groups = Object.entries(report?.groups ?? {}), shared = report?.shared ?? {};
    if (!Array.isArray(geo?.features) || (!groups.length && !Object.keys(shared).length)) return geo;
    const byId = new Map<string, any>(geo.features.filter((f: any) => f?.properties?.kind !== "border").map((f: any) => [String(f.id), f]));
    const join = (data!.columns ?? []).findIndex((c: any) => c?.name === "__geoIso__");
    const named = new Set((join < 0 ? [] : data!.rows ?? []).map(r => String(r[join])));   // shapes with a value of their own
    let cache = made.get(geo);
    if (!cache) made.set(geo, cache = new Map());
    const areas: any[] = [], gone = new Set<string>();
    for (const [id, { name, members }] of groups) {
        const parts = members.map(m => byId.get(m));
        if (parts.some(p => !p)) continue;     // another continent's name, or older shapes: never drawn as a part of itself
        let f = cache.get(id);
        if (!f) cache.set(id, f = { type: "Feature", id, properties: { ...parts[0].properties, name, members }, geometry: mergeShapes(parts.map(p => p.geometry)) });
        areas.push(f);
        for (const m of members) if (!named.has(m)) gone.add(m);
    }
    // The larger area first, then every other shape: a member with a value of its own lies on top of it.
    const features = [...areas, ...geo.features.filter((f: any) => !gone.has(String(f?.id)))].map((f: any) => {
        const names = f?.properties?.kind === "border" ? undefined : shared[String(f?.id)];
        if (!names) return f;
        const whole = report?.wholes?.[String(f.id)];
        return { ...f, properties: { ...f.properties, divisions: names, ...(whole ? { whole } : {}) } };
    });
    return { ...geo, features };
}
