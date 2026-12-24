// @vitest-environment happy-dom
// A chart is also drawn where there is no browser: an MCP tool draws it in happy-dom to check it. That DOM refuses some
// selectors a browser takes, and a selector it refuses throws inside the render, so every chart failed there while the jsdom
// tests passed. These draw through the host, and draw the plate itself, in that DOM.
import { describe, it, expect, vi } from "vitest";
import * as main from "../src/index";
import { applyLogoPlates, LOGO_PLATE_CLASS } from "../src/logoPlate";

const HREF = "data:image/png;base64,AAAA";
const DATA = { columns: [{ name: "a" }], rows: [["x"]] };
const XLINK = "http://www.w3.org/1999/xlink";
/** A chart with one mark and, when asked, a logo whose address is set the way `how` says. */
const code = (how: string) => `function render(c) {
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), m = document.createElementNS(NS, "circle");
    m.setAttribute("class", "d3-mark"); m.setAttribute("data-row-idx", "0"); s.appendChild(m); c.appendChild(s);
    const draw = () => { s.querySelectorAll("image").forEach(e => e.remove()); const i = document.createElementNS(NS, "image"); ${how}; s.appendChild(i); };
    if (${JSON.stringify(how)}) { draw(); c.addEventListener("redraw", draw); }
}`;
const hosted = (how: string) => {
    const c = document.createElement("div"), seen: any[] = [], failed: any[] = [];
    document.body.appendChild(c);
    const host = main.createChartHost(c as any, { data: DATA, code: code(how), onLogoPlate: (r: any) => seen.push(r), onError: (e: any) => failed.push(e) } as any);
    host.render();
    return { c, seen, failed, host };
};

describe("in a DOM without a browser", () => {
    it("a chart with no logo draws, and no plate pass runs", async () => {
        const { c, seen, failed } = hosted("");
        expect(c.querySelectorAll(".d3-mark").length).toBe(1);
        await new Promise(r => setTimeout(r, 30));
        expect(seen).toEqual([]);
        expect(failed).toEqual([]);
    });
    it.each([
        ["href", `i.setAttribute("href", "${HREF}")`],
        ["xlink:href", `i.setAttribute("xlink:href", "${HREF}")`],
        ["href in the xlink namespace", `i.setAttributeNS("${XLINK}", "xlink:href", "${HREF}")`],
    ])("a logo set by %s is found, and found again after the chart redraws itself", async (_name, how) => {
        const { c, seen, failed } = hosted(how);
        await vi.waitFor(() => expect(seen.length).toBe(1));
        c.dispatchEvent(new Event("redraw"));
        await vi.waitFor(() => expect(seen.length).toBe(2));
        expect(failed).toEqual([]);
    });
    it("a picture fetched from elsewhere is no logo", async () => {
        const { seen, failed } = hosted(`i.setAttribute("href", "https://example.com/a.png")`);
        await new Promise(r => setTimeout(r, 30));
        expect(seen).toEqual([]);
        expect(failed).toEqual([]);
    });
    it("the plate itself is drawn, right under the logo", async () => {
        const c = document.createElement("div");
        c.innerHTML = `<svg width="600" height="400"><image href="${HREF}" x="460" y="10" width="120" height="40"></image></svg>`;
        document.body.appendChild(c);
        const svg = c.querySelector("svg") as any, img = c.querySelector("image") as any;
        const at = (x: number, y: number, w: number, h: number) => () => ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h });
        svg.getBoundingClientRect = at(0, 0, 600, 400);
        img.getBoundingClientRect = at(460, 10, 120, 40);
        for (const el of [svg, img]) el.getScreenCTM = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return this; } });
        for (const [k, v] of Object.entries({ x: 460, y: 10, width: 120, height: 40 })) Object.defineProperty(img, k, { configurable: true, value: { baseVal: { value: v } } });
        const read = async () => ({ width: 300, height: 100, colors: [{ rgb: [20, 20, 40] as [number, number, number], share: 1 }] });
        expect(await applyLogoPlates(c as any, { pageBg: "#1e1e1e", read })).toEqual({ logos: 1, plated: 1 });
        expect(img.previousElementSibling.getAttribute("class")).toBe(LOGO_PLATE_CLASS);
    });
});
