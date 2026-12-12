import { describe, it, expect, beforeEach } from "vitest";
import { JSDOM } from "jsdom";
import { createChartHost } from "../src/host";

// A choropleth's note names at most eight unmatched places. The payload also counts every distinct one
// (geoUnmatchedDistinct), and the host hands that count to the chart as options.geoUnmatched.distinct, so the
// note can say "Dalian, Ningbo, Yantian and 9 more" instead of "8 or more".

const DATA = { columns: [{ name: "Region" }, { name: "Orders" }], rows: [["Dalian", 1]] };
const CODE = `
function render(container, data, options) {
  container.setAttribute('data-unmatched', JSON.stringify(options.geoUnmatched || null));
}`;
const UNMATCHED = { count: 13, examples: ["A", "B", "C", "D", "E", "F", "G", "H"] };

let container: HTMLElement;
beforeEach(() => {
    const dom = new JSDOM("<!doctype html><html><body><div id='c'></div></body></html>");
    container = dom.window.document.getElementById("c") as unknown as HTMLElement;
});
const read = () => JSON.parse(container.getAttribute("data-unmatched")!);

describe("geoUnmatched carries the distinct count", () => {
    it("reaches the chart beside count and examples", () => {
        createChartHost(container, { code: CODE, data: { ...DATA, geoUnmatched: UNMATCHED, geoUnmatchedDistinct: 12 } as any, d3: {} }).render();
        expect(read()).toEqual({ ...UNMATCHED, distinct: 12 });
    });

    it("is left off when the payload has no count (an older payload), and the rest is unchanged", () => {
        createChartHost(container, { code: CODE, data: { ...DATA, geoUnmatched: UNMATCHED } as any, d3: {} }).render();
        expect(read()).toEqual(UNMATCHED);
    });

    it("never overrides what the host set itself", () => {
        createChartHost(container, {
            code: CODE, data: { ...DATA, geoUnmatched: UNMATCHED, geoUnmatchedDistinct: 12 } as any, d3: {},
            options: { geoUnmatched: { count: 1, examples: ["X"] } } as any,
        }).render();
        expect(read()).toEqual({ count: 1, examples: ["X"] });
    });
});
