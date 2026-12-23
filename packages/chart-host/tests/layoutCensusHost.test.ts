// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { createChartHost } from "../src/host";
import * as main from "../src/index";
import * as census from "../src/layoutCensus";

// The host reports the layout census after every render when asked, from a file it loads on first use; a host that draws outside
// createChartHost takes it from "@bicharts/chart-host/layout-census". The main entry exports only its types, so a host that
// doesn't ask pays nothing for it in its eager load.
const pkgRoot = resolve(__dirname, "..");
const srcRoot = resolve(pkgRoot, "src");

const CODE = `
function render(container, data, options) {
  container.replaceChildren();
  const svg = container.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "svg");
  container.appendChild(svg);
  data.rows.forEach((r, i) => {
    const c = container.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "circle");
    c.setAttribute("class", "d3-mark");
    c.setAttribute("data-row-idx", String(i));
    svg.appendChild(c);
  });
}`;
const DATA = { columns: [{ name: "Value" }, { name: "__rowIdx__" }], rows: [[1, 0], [2, 1], [3, 2]] };

describe("createChartHost - onLayoutCensus", () => {
    it("reports after a render, and a callback that throws breaks nothing", async () => {
        const container = document.createElement("div");
        document.body.appendChild(container);
        // jsdom lays nothing out, so every box is one stand-in rectangle.
        (Element.prototype as any).getBoundingClientRect = () => ({ left: 0, top: 0, right: 100, bottom: 80, width: 100, height: 80 });
        const seen: census.LayoutCensus[] = [];
        createChartHost(container, { data: DATA, code: CODE, onLayoutCensus: (c: census.LayoutCensus) => { seen.push(c); throw new Error("a bad logger"); } } as any).render();
        await vi.waitFor(() => expect(seen.length).toBeGreaterThan(0));
        expect(seen[seen.length - 1]).toMatchObject({ laidOut: true, marks: 3, usedWidthPct: 100 });
        expect(container.querySelectorAll(".d3-mark").length).toBe(3);
    });
});

describe("the layout-census entry", () => {
    it("is exported by package.json, built by build.mjs, and in the main entry as types only", () => {
        const pkg = JSON.parse(readFileSync(resolve(pkgRoot, "package.json"), "utf8"));
        expect(pkg.exports["./layout-census"]).toEqual({
            types: "./dist/types/layoutCensus.d.ts", import: "./dist/layout-census.mjs", default: "./dist/layout-census.mjs",
        });
        expect(readFileSync(resolve(pkgRoot, "build.mjs"), "utf8")).toMatch(/"layout-census":\s*join\(here,\s*"src\/layoutCensus\.ts"\)/);
        expect(Object.keys(census).filter(name => name in main)).toEqual([]);
    });

    it("no module imports it at load time", () => {
        const files = (dir: string): string[] => readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) ? [p] : []; });
        const eager = files(srcRoot).filter(f => /^\s*(import|export)\s+(?!type\b)[^;]*?from\s+["'][^"']*layoutCensus["']/m.test(readFileSync(f, "utf8")));
        expect(eager.map(f => relative(srcRoot, f))).toEqual([]);
    });
});
