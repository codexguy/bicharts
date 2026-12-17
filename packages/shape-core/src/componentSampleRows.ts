// A KEPT COMPONENT DRAWN ON MADE-UP ROWS, so its card shows what it is without the person's data.
//
// THE ROWS COME FROM THE ROLES ONLY (name, kind, type, recorded distinct count), never from the table the chart was made
// on: nothing here can reach that table. Values are plainly not real: categories "A", "B", "C"..., 12 months ending at a
// FIXED month (never today, or the picture would change by itself), smooth positive numbers.
//
// DETERMINISTIC: the numbers come from a seeded generator (componentPictureSeed(component id, version)), so the same
// version always gives the same picture, and a test can pin it.
//
// A REQUIRED ROLE THAT CAN'T BE FAKED HONESTLY (geography, images, free text) means no picture: the caller shows the chart
// type's icon instead. So does a draw that fails or comes out blank (the caller's check). Never an error card.

import type { ComponentRole } from "./componentRecord";

/** The last month of the made-up periods. Fixed, so a picture never changes by itself. */
export const SAMPLE_LAST_MONTH = "2025-12";

export type SampleRows =
    | { ok: true; columns: string[]; rows: unknown[][] }
    | { ok: false; reason: "cannot-fake"; role: string };

const LETTERS = "ABCDEFGH";
const MIN_CATEGORIES = 3, MAX_CATEGORIES = 8, DEFAULT_CATEGORIES = 5, PERIODS = 12;

// Words that mark a column whose made-up values would be a lie (a map with letters for countries, a "comment" reading "A").
const UNFAKEABLE = new Set([
    "lat", "latitude", "lon", "lng", "long", "longitude", "country", "countries", "state", "province", "city", "county",
    "zip", "zipcode", "postal", "postcode", "address", "geo", "geography", "location", "iso2", "iso3", "fips",
    "image", "img", "photo", "picture", "url", "logo", "icon",
    "comment", "comments", "note", "notes", "description", "text", "review", "feedback",
]);

/** The words of a column name: camelCase, snake_case, kebab-case and spaces split apart, lower-cased. */
function wordsOf(name: string): string[] {
    return name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w.toLowerCase());
}

function cannotFake(r: ComponentRole): boolean {
    return r.required && wordsOf(r.name).some(w => UNFAKEABLE.has(w));
}

/** A small seeded generator (mulberry32): the same seed, the same sequence, on every host. */
function seeded(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** The seed for one version of one component: stable, and different for each version. */
export function componentPictureSeed(componentId: number, version: number): number {
    let h = 2166136261;
    for (const n of [componentId, version]) {
        for (let i = 0; i < 4; i++) { h ^= (n >>> (i * 8)) & 0xff; h = Math.imul(h, 16777619); }
    }
    return h >>> 0;
}

function periods(r: ComponentRole): unknown[] {
    const [y, m] = SAMPLE_LAST_MONTH.split("-").map(Number);
    if (r.dataType === "Integer" || r.dataType === "Decimal") {
        // A year stored as a number: the 12 years ending at the fixed year.
        return Array.from({ length: PERIODS }, (_, i) => y - (PERIODS - 1 - i));
    }
    return Array.from({ length: PERIODS }, (_, i) => new Date(Date.UTC(y, m - 1 - (PERIODS - 1 - i), 1)));
}

// Each measure gets its own shape, so two series don't sit on top of each other: rising, a hump, falling, a wave.
const SHAPES: ((t: number) => number)[] = [
    t => 0.35 + 0.65 * t,
    t => 0.3 + 0.7 * Math.sin(Math.PI * t),
    t => 1 - 0.6 * t,
    t => 0.6 + 0.35 * Math.sin(2 * Math.PI * t),
];

/**
 * Made-up rows for a component's roles. Columns are the roles, in the record's order. Rows are every category (a second
 * category nests 2-3 children under each of the first's), crossed with 12 periods when the component has a temporal role.
 */
export function componentSampleRows(roles: readonly ComponentRole[], seed: number): SampleRows {
    const bad = roles.find(cannotFake);
    if (bad) return { ok: false, reason: "cannot-fake", role: bad.name };

    const rnd = seeded(seed);
    const cats = roles.filter(r => r.kind === "category");
    const time = roles.find(r => r.kind === "temporal");
    const timeValues = time ? periods(time) : [null];

    // The category tree: the first category's letters, then each further category nests children under the one before.
    const first = cats[0];
    const nParents = first ? Math.min(MAX_CATEGORIES, Math.max(MIN_CATEGORIES, first.distinctCount ?? DEFAULT_CATEGORIES)) : 1;
    let paths: string[][] = Array.from({ length: nParents }, (_, i) => (first ? [LETTERS[i]] : []));
    for (let c = 1; c < cats.length; c++) {
        paths = paths.flatMap(p => {
            const parent = p[p.length - 1];
            const n = 2 + Math.floor(rnd() * 2);   // 2 or 3 children
            return Array.from({ length: n }, (_, k) => [...p, `${parent}${k + 1}`]);
        });
    }

    const measures = roles.filter(r => r.kind === "measure");
    const scale = measures.map(() => 50 + Math.floor(rnd() * 950));
    const leafWeight = paths.map(() => 0.5 + rnd());

    const rows: unknown[][] = [];
    paths.forEach((path, leaf) => {
        timeValues.forEach((tv, ti) => {
            const t = timeValues.length > 1 ? ti / (timeValues.length - 1) : (paths.length > 1 ? leaf / (paths.length - 1) : 0.5);
            const row: unknown[] = [];
            let ci = 0;
            for (const r of roles) {
                if (r.kind === "category") row.push(path[ci++] ?? LETTERS[0]);
                else if (r.kind === "temporal") row.push(r === time ? tv : timeValues[0]);
                else {
                    const k = measures.indexOf(r);
                    const v = scale[k] * leafWeight[leaf] * SHAPES[k % SHAPES.length](t) * (0.92 + 0.16 * rnd());
                    row.push(r.dataType === "Integer" ? Math.max(1, Math.round(v)) : Math.round(v * 100) / 100);
                }
            }
            rows.push(row);
        });
    });
    return { ok: true, columns: roles.map(r => r.name), rows };
}
