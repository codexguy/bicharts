// Build the ZIP-3 map shapes from the US Census Bureau's own ZCTA file, then everything derived from them.
//
// SOURCE: cb_2020_us_zcta520_500k.zip (2020 cartographic boundary file, 1:500,000), from
//   https://www2.census.gov/geo/tiger/GENZ2020/shp/cb_2020_us_zcta520_500k.zip
// Census's terms, in the file's own metadata: "These products are free to use in a product or publication, however
// acknowledgement must be given to the U.S. Census Bureau as the source." NOTICE carries that acknowledgement.
//
//   npm i --no-save mapshaper@0.8.26
//   node scripts/buildZip3Asset.mjs <folder with the unzipped .shp>
//   node scripts/buildZip3Asset.mjs --centres      the centres alone, from the shapes already in the repo
//   node scripts/buildZip3Asset.mjs --land         the land under the areas alone, from the state shapes already in the repo
//
// It writes, in order:
//   packages/chart-host/src/geoUsZip3.generated.ts          the shapes (then cleanZip3Asset.mjs drops the empty holes)
//                                                           and the land under them (--land rewrites that alone)
//   packages/shape-core/src/geoUsZip3Prefixes.generated.ts  their ids (buildZip3PrefixSet.mjs)
//   packages/shape-core/src/geoPointTables.generated.ts     the ZIP3 row alone: each shape's centre
// UNPOPULATED LAND STAYS BLANK. ZCTAs cover delivery areas, not the whole country, so gaps BETWEEN areas are never handed to a
// neighbour: that would shade land no ZIP code covers. Only an empty hole INSIDE one area is filled, and hairline gaps under
// 1 km2 between neighbours, which are drawing error in the source.
// DETAIL FOLLOWS SIZE. One simplification level for the whole country squashes the small city areas (the shapes this replaced
// drew Manhattan at 4% of its size), so a small area keeps a larger share of its points.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { geoArea } from "d3-geo";

const here = dirname(fileURLToPath(import.meta.url));
const SHAPES = join(here, "..", "packages", "chart-host", "src", "geoUsZip3.generated.ts");
const STATES = join(here, "..", "packages", "chart-host", "src", "geoUsStates.generated.ts");
const POINTS = join(here, "..", "packages", "shape-core", "src", "geoPointTables.generated.ts");
const NAME = "cb_2020_us_zcta520_500k";
const SHP_SHA256 = "95e3395a492f39ebabc638f1c114309b1dd72223282d95f2a2f83977d4c58acf";
const EXPECTED = 896;
/** The share of its points an area keeps, by its size in m2. */
const DETAIL = "this.area < 1e7 ? 1 : this.area < 3e8 ? 0.2 : this.area < 2e9 ? 0.05 : 0.01";
const MARK = "export const US_ZIP3: any = ";
const LAND_DETAIL = "50%";   // of the state shapes' own points: 79 KB more to parse, 25 KB more to download

const partsOf = (f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates);

function inRing([x, y], ring) {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
}
const inPart = (pt, rings) => inRing(pt, rings[0]) && !rings.slice(1).some((r) => inRing(pt, r));

/** Whether a [lon, lat] point falls on the area itself: inside one of its parts and in none of that part's holes. */
export const inArea = (pt, f) => partsOf(f).some((rings) => inPart(pt, rings));

/** The point of one part that is furthest from its border: a grid over the part, then two finer grids around the best so far. */
function deepest(rings) {
    const xs = rings[0].map((p) => p[0]), ys = rings[0].map((p) => p[1]);
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const k = Math.cos(((y0 + y1) / 2) * (Math.PI / 180));
    const depth = ([x, y]) => {
        let d = Infinity;
        for (const r of rings) for (let i = 0; i + 1 < r.length; i++) {
            const ax = (r[i][0] - x) * k, ay = r[i][1] - y, bx = (r[i + 1][0] - x) * k, by = r[i + 1][1] - y;
            const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
            d = Math.min(d, Math.hypot(ax + t * dx, ay + t * dy));
        }
        return d;
    };
    const N = 48;
    let best = null, bestDepth = -1;
    for (let pass = 0; pass < 3; pass++) {
        const w = (x1 - x0) / N, h = (y1 - y0) / N;
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
            const pt = [x0 + (i + 0.5) * w, y0 + (j + 0.5) * h];
            if (!inPart(pt, rings)) continue;
            const d = depth(pt);
            if (d > bestDepth) { best = pt; bestDepth = d; }
        }
        if (!best) return null;
        [x0, x1, y0, y1] = [best[0] - 2 * w, best[0] + 2 * w, best[1] - 2 * h, best[1] + 2 * h];
    }
    return best;
}

/**
 * The ZIP3 table's rows: "id|lon|lat". The centre is the area centroid of the shape's largest part when that lands on the
 * area, else (a crescent, a ring round a city) the point of that part furthest from its border, so a bubble never sits on a
 * neighbour. Two decimals, about 1 km; an area too small for that gets the decimals it needs to stay inside.
 */
export function packCentres(features) {
    const centre = (rings) => {
        let a = 0, cx = 0, cy = 0;
        const ring = rings[0];
        for (let i = 0; i + 1 < ring.length; i++) {
            const [x0, y0] = ring[i], [x1, y1] = ring[i + 1], c = x0 * y1 - x1 * y0;
            a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
        }
        return Math.abs(a) < 1e-12 ? null : { at: [cx / (3 * a), cy / (3 * a)], size: Math.abs(a), rings };
    };
    return features.map((f) => {
        const best = partsOf(f).map(centre).filter(Boolean).reduce((m, c) => (!m || c.size > m.size ? c : m), null);
        if (!best) throw new Error(`${f.id}: no part with an area, so no centre`);
        for (const at of [best.at, deepest(best.rings)]) for (const digits of [2, 3, 4]) {
            const pt = at && at.map((v) => +v.toFixed(digits));
            if (pt && inArea(pt, f)) return `${f.id}|${pt[0]}|${pt[1]}`;
        }
        throw new Error(`${f.id}: no centre inside the area`);
    }).join(",");
}

export function readShapes(text = readFileSync(SHAPES, "utf8")) {
    return JSON.parse(text.slice(text.indexOf(MARK) + MARK.length, text.lastIndexOf(";")));
}

function writeCentres() {
    const table = readFileSync(POINTS, "utf8");
    const next = table.replace(/export const ZIP3_PACKED = "[^"]*";/, () => `export const ZIP3_PACKED = "${packCentres(readShapes().features)}";`);
    if (!next.includes("ZIP3_PACKED")) throw new Error("ZIP3_PACKED not found in geoPointTables.generated.ts");
    writeFileSync(POINTS, next);
}

/**
 * THE LAND UNDER THE AREAS. ZCTAs leave out land with no ZIP code, which then reads as holes or sea, so the collection carries the
 * country's outline beside its features: `land`, the state shapes this package already ships, dissolved into one. It is not a feature:
 * nothing joins to it, a map's fit doesn't see it, and a chart written before it existed ignores it.
 */
function writeLand() {
    const states = readFileSync(STATES, "utf8"), mark = "export const US_STATES: any = ";
    const tmp = mkdtempSync(join(tmpdir(), "land-"));
    try {
        const src = join(tmp, "states.json"), out = join(tmp, "land.json");
        writeFileSync(src, states.slice(states.indexOf(mark) + mark.length, states.lastIndexOf(";")));
        execFileSync(process.execPath, [mapshaper(), "-i", src, "-clean", "-dissolve2", "-simplify", "visvalingam", `percentage=${LAND_DETAIL}`, "keep-shapes",
            "-clean", "-o", "precision=0.001", "format=geojson", out], { stdio: "inherit" });
        const land = JSON.parse(readFileSync(out, "utf8")).geometries[0];
        land.coordinates = land.coordinates.map((p) => (geoArea({ type: "Polygon", coordinates: p }) > 2 * Math.PI ? p.map((r) => r.slice().reverse()) : p));
        const text = readFileSync(SHAPES, "utf8"), { type, features } = readShapes(text);
        writeFileSync(SHAPES, text.slice(0, text.indexOf(MARK) + MARK.length) + JSON.stringify({ type, land, features }) + ";\n");
    } finally { rmSync(tmp, { recursive: true, force: true }); }
}

const mapshaper = () => join(dirname(createRequire(import.meta.url).resolve("mapshaper/package.json")), "bin", "mapshaper");

async function main() {
    const args = process.argv.slice(2);
    if (args[0] === "--centres") return writeCentres();
    if (args[0] === "--land") return writeLand();
    if (args.length !== 1) throw new Error("usage: node scripts/buildZip3Asset.mjs <folder with the unzipped .shp>");
    const shp = join(args[0], NAME + ".shp");
    const sha = createHash("sha256").update(readFileSync(shp)).digest("hex");
    if (sha !== SHP_SHA256) throw new Error(`${shp} is not the Census file this was built from (sha256 ${sha})`);

    const tmp = mkdtempSync(join(tmpdir(), "zip3-"));
    const out = join(tmp, "zip3.json");
    try {
        execFileSync(process.execPath, ["--max-old-space-size=6000", mapshaper(), "-i", shp, "-each", "zip3=ZCTA5CE20.slice(0,3)", "-dissolve", "zip3",
            "-clean", "gap-fill-area=1km2", "-simplify", "visvalingam", "variable", `percentage=${DETAIL}`, "keep-shapes", "-o", "precision=0.001", "id-field=zip3", "format=geojson", out], { stdio: "inherit" });
        const features = JSON.parse(readFileSync(out, "utf8")).features.map((f) => {
            // d3 reads a ring wound the GeoJSON way as the whole globe minus the area (geoWinding.test.ts).
            const g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
            if (geoArea(f) > 2 * Math.PI) polys.forEach((p) => p.forEach((r) => r.reverse()));
            if (geoArea(f) > 2 * Math.PI) throw new Error(`${f.id}: rings wound both ways`);
            const id = String(f.id).padStart(3, "0");
            return { type: "Feature", id, properties: { zip3: id }, geometry: g };
        }).sort((a, b) => (a.id < b.id ? -1 : 1));
        if (features.length !== EXPECTED) throw new Error(`${features.length} areas, expected ${EXPECTED}: the simplification dropped some`);
        writeFileSync(SHAPES,
            "// AUTO-GENERATED by scripts/buildZip3Asset.mjs. DO NOT EDIT.\n"
            + "// US 3-digit ZIP areas, keyed by the prefix (feature.id, e.g. \"902\"); a ZIP-5 joins on its first 3 digits.\n"
            + `// Source: U.S. Census Bureau, ${NAME} (2020 ZCTAs), dissolved to 3 digits and simplified.\n`
            + "/* eslint-disable */\n" + MARK + JSON.stringify({ type: "FeatureCollection", features }) + ";\n");
    } finally { rmSync(tmp, { recursive: true, force: true }); }

    for (const s of ["cleanZip3Asset.mjs", "buildZip3PrefixSet.mjs"]) execFileSync(process.execPath, [join(here, s)], { stdio: "inherit" });
    writeLand();
    writeCentres();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
