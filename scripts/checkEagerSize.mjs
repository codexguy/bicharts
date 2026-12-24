// Measure what a consumer of @bicharts/chart-host EAGERLY downloads.
//
// Naively checking the size of dist/index.mjs proves nothing: the build uses code
// splitting, so index.mjs is a 1.8 KB re-export shim in front of ~1.6 MB of chunks.
// The number that matters is the transitive closure of STATIC imports — dynamic
// import() is what geoLazy.ts uses to keep the ~1.3 MB of map geometry off the wire
// for the vast majority of charts, which are not maps.
//
// So: walk `import`/`export ... from` (static) and stop at `import(...)` (lazy).
//
// Usage: node scripts/checkEagerSize.mjs [entry] [limitKB]

import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname, join } from "node:path";

// The default is a TRIPWIRE for geometry reaching the eager path, not a size target. Most of
// the closure is the place-name gazetteer, which is eager by design and grows as the tables
// improve; the smallest map asset is ~228 KB, so any ceiling below (closure + 228) still
// catches one being statically imported. Keep the headroom generous — a budget that goes red
// on ordinary growth stops being read, and a gate nobody reads catches nothing.
//
// ─────────────────────────────────────────────────────────────────────────────────────────
// 2026-09-17, item 637: THAT LAST SENTENCE CAME TRUE AND NOBODY WAS READING.
//
// This check went red at 0.5.103 and stayed red for ELEVEN consecutive runs, through 0.5.113,
// every one of them published anyway — because `Release` and `CI` are separate workflows on
// the same push and the publishing one never consulted the other.
//
// The cause was measured before the limit was touched, which is the order that matters:
//   * the closure carries NO map geometry. The three geometry chunks (885 KB / 279 KB /
//     223 KB) sit outside it, behind loadGeo(); the eager closure is four files, dominated by
//     the gazetteer (geoPointCities.generated.ts alone is 324 KB of source). The invariant
//     this guard exists for HOLDS, and held on every one of those eleven runs.
//   * what crossed 600 KB was 0.5.103 adding pendingGenerate.ts — 305 lines — to a closure
//     already within a few KB of the line. Ordinary growth, exactly as the note above predicts.
//
// So the limit moves, deliberately, and TWO things change so that a moved limit is not the
// whole answer:
//   (a) the invariant is now asserted BY NAME below, not inferred from a total. A geometry
//       module reaching the eager path fails instantly and says which one, at any size, and
//       that check cannot be defeated by gazetteer growth.
//   (b) the budget keeps its meaning: at ~625 KB of closure, the smallest map asset would take
//       it to ~848 KB, so a 700 KB ceiling still catches one with room to spare while leaving
//       ~75 KB of headroom for ordinary growth. Both numbers are asserted in
//       tests/eagerLoadBudget.test.ts so this reasoning cannot rot silently.
//
// 2026-10-03: 700 -> 710 KB, deliberately, as ordinary growth. The ~75 KB of headroom above was
// spent by real features over the following weeks (selection, filters, notes, id scoping, a
// dark landmass); two earlier crossings were absorbed by compacting code instead of moving the
// line. This one is the note badges learning to sit on the visible part of a zoomed map (about
// 4.5 KB), measured first, with a duplicated clip-window reader shared rather than copied. No
// geometry is in the closure. The rule still holds: closure (~703 KB) + the smallest map asset
// (223 KB) is ~926 KB, far above 710, so a statically imported map still trips this check.
//
// 710 -> 720 KB, deliberately, as ordinary growth, measured first. With the clipped-text census
// the closure stood at ~709 KB, one short of the line. A chart's declared selection rule
// (selectionRuleOf, planSelectionPaint, nextClickedMarks and the host's paint and click wiring)
// adds ~4 KB: it runs on every selection paint, so it cannot sit behind a dynamic import. No
// geometry is in the closure. The rule still holds: closure (~713 KB) + the smallest map asset
// (223 KB) is ~936 KB, far above 720, so a statically imported map still trips this check.
//
// 720 -> 770 KB, deliberately, as ordinary growth, measured first. The closure stood within a few KB of the
// line, and the host lasso (lasso.ts, about 22 KB compiled) took it to 745 KB. It is eager on purpose: it is
// installed in the render's own post-render pass, which is synchronous, and a lazy chunk would draw the first
// frame of a lasso-capable chart without it and restore a kept lasso a frame late. No geometry is in the
// closure. The rule still holds: closure (~745 KB) + the smallest map asset (223 KB) is ~968 KB, far above 770,
// so a statically imported map still trips this check.
//
// 770 -> 780 KB, deliberately, as ordinary growth, measured first. Badge placement now measures the chart's text
// and keeps a note's badge off it (a tile's centred code, a row's values), about 5 KB compiled, which took the
// closure to 771 KB. No geometry is in the closure; closure (~771 KB) + the smallest map asset (223 KB) is ~994 KB,
// far above 780, so a statically imported map still trips this check.
//
// 780 -> 800 KB, deliberately, as ordinary growth, measured first. Spreadsheet and CSV export of a chart's rows,
// the share-rate line and the contract's newer host services take the closure to about 794 KB. No geometry is in
// the closure; closure (~794 KB) + the smallest map asset (223 KB) is ~1017 KB, far above 800, so a statically
// imported map still trips this check.
//
// 800 -> 820 KB, deliberately, as ordinary growth, measured first. A note's badge now follows a box that scrolls
// inside the chart, and a chart type can ask for a small dot instead, about 3 KB, which took the closure to 802 KB.
// No geometry is in the closure; closure (~802 KB) + the smallest map asset (223 KB) is ~1025 KB, far above 820.
// Province maps stay off this entry: "@bicharts/chart-host/provinces" carries the geometry and the admin-1 lookup loader,
// and a host hands a province binding its join; what remains here is the point cascade's lookup tiers.
//
// 820 -> 840 KB, deliberately, as ordinary growth, measured first: 818 KB before, 831 KB after. A reader's view state
// survives an options change, a chart's own redraw keeps the host's layers, marks that select nothing are drawn inert,
// a scrolled-out row's badge hides, focus and caret survive a redraw, and a stamped chart works from the keyboard
// (about 13 KB together). Each runs in the synchronous render or click path, so none can sit behind a dynamic import.
// No geometry is in the closure; closure (~831 KB) + the smallest map asset (223 KB) is ~1054 KB, far above 840.
//
// 840 -> 850 KB, deliberately, as ordinary growth, measured first: 839 KB before, 841 KB after. The row-growth notice
// (the one rule and its sentence in rowGrowth.ts, and the host's check after every render, about 1.5 KB) runs in the
// synchronous render path of every host, so it cannot sit behind a dynamic import. No geometry is in the closure;
// closure (~841 KB) + the smallest map asset (223 KB) is ~1064 KB, far above 850.
//
// 850 -> 860 KB, deliberately, as ordinary growth, measured first: 841 KB before, 850.4 KB after. The selection
// marker (the outline a selected area mark gets when the dim alone can't show it, the map and neutral-centre-ramp
// traits that choose it, and the shared follower that keeps it on a mark that pans or zooms; about 9 KB together)
// paints on every selection change, so it cannot sit behind a dynamic import. No geometry is in the closure;
// closure (~850 KB) + the smallest map asset (223 KB) is ~1073 KB, far above 860.
//
// 860 -> 870 KB, deliberately, as ordinary growth, measured first: 859.7 KB before, 860.2 KB after. The paint yield
// (one frame between a host raising its busy indicator and a synchronous render, about 0.5 KB, compacted before the
// line was moved) runs before every render, so it cannot sit behind a dynamic import. The closure had 0.3 KB of
// headroom left, so any addition would have crossed. No geometry is in the closure; closure (~860 KB) + the smallest
// map asset (223 KB) is ~1083 KB, far above 870.
//
// 870 -> 1120 KB, deliberately, as ordinary growth, measured first: 1097 KB now, and about 840 KB in the published
// 0.6.124 (shape-core's chunk was 435 KB and is 693 KB now). The whole increase is that chunk: the chart-type names
// in the other Tier 1 languages (the chooser filter finds a type by a name in any of them) are read synchronously by
// every host that lists or filters chart types, so they sit in the closure. No geometry is in the closure; closure
// (~1097 KB) + the smallest map asset (223 KB) is ~1320 KB, far above 1120. Moving the names behind a dynamic import
// would bring the closure back near 840 KB; that is a possible later change, not part of this one.
//
// 1120 -> 1130 KB, deliberately, as ordinary growth, measured first: 1115 KB before, 1121 KB after. The right-to-left
// reading (the language list's `dir`, about 3.5 KB with the list it reads, the Latin-digit culture beside it, about
// 1 KB, and the placeholder isolation in hostText) runs in resolveOptions on every render and in every sentence the
// card words, so it cannot sit behind a dynamic import. No geometry is in the closure; closure (~1121 KB) + the
// smallest map asset (223 KB) is ~1344 KB, far above 1130.
//
// 1130 -> 1160 KB, deliberately, as ordinary growth, measured first: 1128 KB built from the previous release's tree,
// 1135 KB now. The increase is the chart-type names (four more types, each named in every supported language, about
// 1.7 KB a type), which the chooser filter reads synchronously, as above. No geometry is in the closure; closure
// (~1135 KB) + the smallest map asset (223 KB) is ~1358 KB, far above 1160. The same dynamic import of the names
// noted above would bring the closure back near 890 KB.
//
// 1160 -> 1170 KB, deliberately, as ordinary growth, measured first: 1153 KB built from main, 1163 KB with country flags. The
// increase is the country-column reading (shape-core detectGeo and the country names), run synchronously when a table is
// drawn; the flag pictures themselves load late. No geometry is in the closure; closure (~1163 KB) + the smallest map asset
// (223 KB) is ~1386 KB, far above 1170.
//
// 1170 -> 1180 KB, deliberately, as ordinary growth, measured first: 1171 KB built from main. The increase is shape-core's
// made-up sample rows for a kept component's picture (built from its roles only) and one more chart-type name in every
// supported language. No geometry is in the closure; closure (~1171 KB) + the smallest map asset (223 KB) is ~1394 KB, far
// above 1180.
//
// 1180 -> 1200 KB, deliberately, as ordinary growth, measured first: 1170 KB built from the last release, 1194 KB now, and no one
// piece of it is large. Province names and codes read with their country, and a click's card that says what its mark says of itself,
// about 10 KB; a style's own background and text color, about 5 KB; the plate that keeps a label readable, about 6 KB; the one
// color a chart is judged on and the call that loads the logo plate, about 3 KB (the plate itself loads late). All of it runs in a
// render or a click. No geometry is in the closure; closure (~1194 KB) + the smallest map asset (223 KB) is ~1417 KB, far above 1200.
// ─────────────────────────────────────────────────────────────────────────────────────────
const entry = resolve(process.argv[2] ?? "packages/chart-host/dist/index.mjs");
const limitKB = Number(process.argv[3] ?? 1200);

// The map GEOMETRY modules — the thing this guard is actually about.
//
// MATCHED ON CONTENT, NOT ON FILENAME, and the first draft of this check got that wrong. esbuild
// emits geometry into content-hashed chunks (chunk-ABGDJ3NJ.mjs) whose names carry no stem at
// all, so a filename test silently matched nothing and passed an entry whose closure is 223 KB of
// world geometry. What IS stable is the module-path comment esbuild writes at the top of each
// chunk — `// src/geoWorld110m.generated.ts` — which survives hashing and minification-off builds
// and names the real source. Proved both ways before shipping: the three geometry chunks each
// match, and the eager chunk matches zero times.
//
// The GAZETTEER (place names, country names, ZIP-3 prefixes) is deliberately NOT listed: it is
// eager by design, and listing it would make this check fail on the thing it must tolerate.
const GEOMETRY_STEMS = ["geoWorld110m", "geoUsStates", "geoUsZip3", "geoUsCounties", "geoNorthAmerica"];
const GEOMETRY_RX = new RegExp(String.raw`//\s*src/(${GEOMETRY_STEMS.join("|")})[\w.-]*`, "g");

if (!existsSync(entry)) {
    console.error(`no build at ${entry} — run \`npm run build\` first`);
    process.exit(1);
}

// Static forms only. `import("x")` has a paren after the keyword and is deliberately
// excluded by requiring a quote or a from-clause instead.
const STATIC = /(?:^|[;\n}])\s*(?:import|export)\s+(?:[^"';()]*?\sfrom\s*)?["']([^"']+)["']/g;

const seen = new Set();
const stack = [entry];
let total = 0;
const files = [];

while (stack.length) {
    const file = stack.pop();
    if (seen.has(file)) continue;
    seen.add(file);

    const src = readFileSync(file, "utf8");
    const bytes = Buffer.byteLength(src);
    total += bytes;
    // Record which geometry modules this file carries, read from esbuild's own module-path
    // comments, so the by-name verdict below is about CONTENT rather than a hashed filename.
    const carried = [...new Set([...src.matchAll(GEOMETRY_RX)].map((m) => m[1]))];
    files.push([bytes, file, carried]);

    for (const m of src.matchAll(STATIC)) {
        const spec = m[1];
        if (!spec.startsWith(".")) continue; // bare specifier = peer/external, not our weight
        const next = resolve(dirname(file), spec);
        if (existsSync(next)) stack.push(next);
    }
}

files.sort((a, b) => b[0] - a[0]);
console.log(`eager closure from ${entry}:`);
for (const [b, f] of files.slice(0, 8)) console.log(`  ${String(Math.round(b / 1024)).padStart(6)} KB  ${f.split(/[\\/]/).pop()}`);
console.log(`  ${"-".repeat(30)}`);
console.log(`  ${String(Math.round(total / 1024)).padStart(6)} KB  TOTAL across ${files.length} file(s)`);

// Sanity floor: a walker that resolves nothing would report the 1.8 KB shim and pass
// every threshold forever. If the closure is implausibly small, the walker is broken —
// which is a louder failure than the one it exists to catch.
if (total < 20_000) {
    console.error(`\nFAIL: closure of ${total} bytes is too small to be real — the import walker is not resolving.`);
    process.exit(1);
}

// THE INVARIANT, ASSERTED BY NAME (item 637). The byte budget below is a coarse proxy that
// only notices geometry once it is big enough to move a total; this notices it at ANY size,
// says which module, and keeps saying so however far the gazetteer grows. It is the check the
// header has always described, finally written down as itself.
const geometryInClosure = files
    .filter(([, , carried]) => carried.length)
    .map(([, f, carried]) => `${carried.join(" + ")} (in ${f.split(/[\\/]/).pop()})`);
if (geometryInClosure.length) {
    console.error(`\nFAIL: map GEOMETRY is in the eager closure: ${geometryInClosure.join(", ")}`);
    console.error("Every consumer now downloads it whether or not they draw a map.");
    console.error("Load it through loadGeo() in geoLazy.ts — a dynamic import() — not a top-level import.");
    process.exit(1);
}

if (total > limitKB * 1024) {
    console.error(`\nFAIL: ${Math.round(total / 1024)} KB eagerly loaded, limit ${limitKB} KB.`);
    console.error("Something that should be behind a dynamic import() is now statically imported.");
    console.error("No map GEOMETRY is in the closure (the check above would have named it), so this is");
    console.error("either a large new eager module or ordinary growth. Find what grew before moving the");
    console.error("limit — and if it IS ordinary growth, move it deliberately and say so, keeping the");
    console.error("ceiling under (closure + 223 KB) so a map asset still trips it. See item 637.");
    process.exit(1);
}

console.log(`\nOK: under the ${limitKB} KB eager-load budget.`);
