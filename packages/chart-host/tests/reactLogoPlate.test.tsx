// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { BicChart } from "../src/react";

// <BicChart logoPlate> and onLogoPlate pass through to createChartHost: on by default, off when the page says so. What the pass
// draws is logoPlateHost.test.ts's; jsdom lays nothing out, so here only that it ran is read.

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const CODE = `function render(c) { c.innerHTML = '<svg width="600" height="400"><image href="data:image/png;base64,AAAA" x="460" y="10" width="120" height="40"></image></svg>'; }`;
const DATA = { columns: [{ name: "Region" }], rows: [["East"]] } as any;
const D3 = {};

let el: HTMLDivElement;
let root: Root;
beforeEach(() => { el = document.createElement("div"); document.body.appendChild(el); root = createRoot(el); });
afterEach(async () => { await act(async () => root.unmount()); el.remove(); });

describe("<BicChart logoPlate>", () => {
    it("reports the pass on a chart that carries a picture, and the page's `false` turns it off", async () => {
        const on: any[] = [], off: any[] = [];
        await act(async () => { root.render(createElement(BicChart, { code: CODE, data: DATA, d3: D3, onLogoPlate: r => { on.push(r); } })); });
        await vi.waitFor(() => expect(on.length).toBeGreaterThan(0));
        const seen = on.length;
        await act(async () => { root.render(createElement(BicChart, { code: CODE, data: DATA, d3: D3, logoPlate: false, onLogoPlate: r => { off.push(r); } })); });
        await new Promise(r => setTimeout(r, 50));
        expect(off).toEqual([]);
        expect(on.length).toBe(seen);
    });
});
