// Build the ZIP-3 map shapes from the US Census Bureau's own ZCTA file, then everything derived from them.
//
// SOURCE: cb_2020_us_zcta520_500k.zip (2020 cartographic boundary file, 1:500,000), from
//   https://www2.census.gov/geo/tiger/GENZ2020/shp/cb_2020_us_zcta520_500k.zip
// Census's terms, in the file's own metadata: "These products are free to use in a product or publication, however
// acknowledgement must be given to the U.S. Census Bureau as the source." NOTICE carries that acknowledgement.
//
//   npm i --no-save mapshaper@0.8.26
//   node scripts/buildZip3Asset.mjs <folder with the unzipped .shp>
//
// It writes, in order:
//   packages/chart-host/src/geoUsZip3.generated.ts          the shapes (then cleanZip3Asset.mjs drops the empty holes)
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
const POINTS = join(here, "..", "packages", "shape-core", "src", "geoPointTables.generated.ts");
const NAME = "cb_2020_us_zcta520_500k";
const SHP_SHA256 = "95e3395a492f39ebabc638f1c114309b1dd72223282d95f2a2f83977d4c58acf";
const EXPECTED = 896;
/** The share of its points an area keeps, by its size in m2. */
const DETAIL = "this.area < 1e7 ? 1 : this.area < 3e8 ? 0.2 : this.area < 2e9 ? 0.05 : 0.01";
const MARK = "export const US_ZIP3: any = ";

/** The ZIP3 table's rows: "id|lon|lat", the area centroid of each shape's largest part, to 2 decimals. */
export function packCentres(features) {
    const f2 = (x) => x.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
    const centre = (ring) => {
        let a = 0, cx = 0, cy = 0;
        for (let i = 0; i + 1 < ring.length; i++) {
            const [x0, y0] = ring[i], [x1, y1] = ring[i + 1], c = x0 * y1 - x1 * y0;
            a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
        }
        return Math.abs(a) < 1e-12 ? null : { lon: cx / (3 * a), lat: cy / (3 * a), size: Math.abs(a) };
    };
    return features.map((f) => {
        const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
        const best = polys.map((p) => centre(p[0])).filter(Boolean).reduce((m, c) => (!m || c.size > m.size ? c : m), null);
        if (!best) throw new Error(`${f.id}: no part with an area, so no centre`);
        return `${f.id}|${f2(best.lon)}|${f2(best.lat)}`;
    }).join(",");
}

export function readShapes(text = readFileSync(SHAPES, "utf8")) {
    return JSON.parse(text.slice(text.indexOf(MARK) + MARK.length, text.lastIndexOf(";")));
}

async function main() {
    const args = process.argv.slice(2);
    if (args.length !== 1) throw new Error("usage: node scripts/buildZip3Asset.mjs <folder with the unzipped .shp>");
    const shp = join(args[0], NAME + ".shp");
    const sha = createHash("sha256").update(readFileSync(shp)).digest("hex");
    if (sha !== SHP_SHA256) throw new Error(`${shp} is not the Census file this was built from (sha256 ${sha})`);

    const tmp = mkdtempSync(join(tmpdir(), "zip3-"));
    const out = join(tmp, "zip3.json");
    try {
        const bin = join(dirname(createRequire(import.meta.url).resolve("mapshaper/package.json")), "bin", "mapshaper");
        execFileSync(process.execPath, ["--max-old-space-size=6000", bin, "-i", shp, "-each", "zip3=ZCTA5CE20.slice(0,3)", "-dissolve", "zip3",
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

    const table = readFileSync(POINTS, "utf8");
    const next = table.replace(/export const ZIP3_PACKED = "[^"]*";/, () => `export const ZIP3_PACKED = "${packCentres(readShapes().features)}";`);
    if (!next.includes("ZIP3_PACKED")) throw new Error("ZIP3_PACKED not found in geoPointTables.generated.ts");
    writeFileSync(POINTS, next);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
