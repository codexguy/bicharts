// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import * as main from "../src/index";
import { applyLogoPlates, logosIn, LOGO_PLATE_CLASS } from "../src/logoPlate";

// jsdom draws nothing, so the boxes are given; the pass itself is the real one.
const LOGO = "data:image/png;base64,AAAA";
const SVGE = (globalThis as any).SVGElement;
const saved: Record<string, any> = {};
const boxes = new WeakMap<Element, number[]>();
beforeAll(() => {
    const P = SVGE.prototype;
    for (const k of ["getBoundingClientRect", "getScreenCTM", "isPointInFill"]) saved[k] = Object.getOwnPropertyDescriptor(P, k);
    P.getBoundingClientRect = function () {
        const g = (k: string) => parseFloat(this.getAttribute(k) || "0");
        const [x, y, w, h] = boxes.get(this) ?? [g("x"), g("y"), g("width"), g("height")];
        return { x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h };
    };
    P.getScreenCTM = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return this; } });
    P.isPointInFill = function (p: any) { const r = this.getBoundingClientRect(); return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom; };
    (globalThis as any).DOMPoint = class { constructor(public x: number, public y: number) {} matrixTransform() { return this; } };
    for (const k of ["x", "y", "width", "height"])
        Object.defineProperty(P, k, { configurable: true, get() { return { baseVal: { value: parseFloat(this.getAttribute(k) || "0") } }; } });
});
afterAll(() => {
    const P = SVGE.prototype;
    for (const k of Object.keys(saved)) { if (saved[k]) Object.defineProperty(P, k, saved[k]); else delete P[k]; }
    for (const k of ["x", "y", "width", "height"]) delete P[k];
    delete (globalThis as any).DOMPoint;
});

let n = 0;
/** A fresh picture each time, so one test's decoded answer isn't another's. */
const chart = (inner: (href: string) => string) => {
    const href = `${LOGO}${"A".repeat(4 * ++n)}`, c = document.createElement("div");
    c.innerHTML = `<svg width="600" height="400">${inner(href)}</svg>`;
    document.body.appendChild(c);
    return c;
};
const logo = (href: string, more = "") => `<image href="${href}" x="460" y="10" width="120" height="40" ${more}></image>`;
const dark = { width: 300, height: 100, colors: [{ rgb: [20, 20, 40] as [number, number, number], share: 1 }] };
const read = vi.fn(async () => dark);

describe("the plate in a chart", () => {
    it("on a dark page it sits right under the logo, white, and is no mark", async () => {
        const c = chart(h => logo(h));
        expect(await applyLogoPlates(c, { pageBg: "#1e1e1e", read })).toEqual({ logos: 1, plated: 1 });
        const p = c.querySelector("image")!.previousElementSibling as SVGPolygonElement;
        expect(p.getAttribute("class")).toBe(LOGO_PLATE_CLASS);
        expect(p.tagName).toBe("polygon");               // never a rect: a chart may update every rect it has
        const at = p.getAttribute("points")!.split(" ").map(q => q.split(",").map(Number)), xs = at.map(q => q[0]), ys = at.map(q => q[1]);
        expect([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]).toEqual([452, 4, 588, 56]);
        expect(at.some(([x, y]) => x < 453 && y < 5)).toBe(false);          // the corner is round
        expect(p.style.fill).toMatch(/#ffffff|rgb\(255, 255, 255\)/);
        expect(p.style.pointerEvents).toBe("none");
        expect(c.querySelector("image")!.outerHTML).toBe(logo(c.querySelector("image")!.getAttribute("href")!).replace(" >", ">"));
    });
    it("on a light page there is none, and it goes when the page turns light; a picture seen before is answered at once", async () => {
        const c = chart(h => logo(h));
        await applyLogoPlates(c, { read });
        expect(c.querySelector(`.${LOGO_PLATE_CLASS}`)).toBeNull();
        read.mockClear();
        void applyLogoPlates(c, { pageBg: "#1e1e1e", read });
        expect(c.querySelectorAll(`.${LOGO_PLATE_CLASS}`).length).toBe(1);
        void applyLogoPlates(c, { pageBg: "#1e1e1e", read });
        expect(c.querySelectorAll(`.${LOGO_PLATE_CLASS}`).length).toBe(1);
        void applyLogoPlates(c, { read });
        expect(c.querySelector(`.${LOGO_PLATE_CLASS}`)).toBeNull();
        expect(read).not.toHaveBeenCalled();
    });
    it("the chart's own card under the logo counts, one drawn after it doesn't", async () => {
        const c = chart(h => `<rect x="0" y="0" width="600" height="60" style="fill:rgb(17, 34, 51);fill-opacity:1;opacity:1"></rect>${logo(h)}`);
        expect((await applyLogoPlates(c, { read })).plated).toBe(1);
        const after = chart(h => `${logo(h)}<rect x="0" y="0" width="600" height="60" style="fill:rgb(17, 34, 51);fill-opacity:1;opacity:1"></rect>`);
        expect((await applyLogoPlates(after, { read })).plated).toBe(0);
    });
    it("a texture, a watermark, a pattern's picture, a fetched one and a table of icons aren't logos", () => {
        expect(logosIn(chart(h => logo(h))).length).toBe(1);
        expect(logosIn(chart(h => `<image href="${h}" x="0" y="0" width="600" height="400"></image>`))).toEqual([]);
        expect(logosIn(chart(h => logo(h, 'opacity="0.1"')))).toEqual([]);
        expect(logosIn(chart(h => `<defs><pattern>${logo(h)}</pattern></defs>`))).toEqual([]);
        expect(logosIn(chart(() => logo("https://example.com/a.png")))).toEqual([]);
        expect(logosIn(chart(h => logo(h).repeat(13)))).toEqual([]);
    });
    it("a picture that can't be read, or is gone by then, changes nothing", async () => {
        const c = chart(h => logo(h));
        expect(await applyLogoPlates(c, { pageBg: "#000000", read: async () => { throw new Error("x"); } })).toEqual({ logos: 1, plated: 0 });
        const gone = chart(h => logo(h));
        const p = applyLogoPlates(gone, { pageBg: "#000000", read });
        gone.replaceChildren();
        expect((await p).plated).toBe(0);
        expect(await applyLogoPlates(null)).toEqual({ logos: 0, plated: 0 });
    });
});

describe("createChartHost", () => {
    const CODE = (href: string) => `function render(c) { c.innerHTML = '<svg width="600" height="400"><image href="${href}" x="460" y="10" width="120" height="40"></image></svg>'; }`;
    const DATA = { columns: [{ name: "a" }], rows: [["x"]] };
    it("runs it for a chart that carries a picture, and not when the host says no", async () => {
        const seen: any[] = [], c = document.createElement("div");
        document.body.appendChild(c);
        main.createChartHost(c, { data: DATA, code: CODE(LOGO), onLogoPlate: (r: any) => seen.push(r) } as any).render();
        await vi.waitFor(() => expect(seen.length).toBe(1));
        expect(seen[0].logos).toBe(1);
        const off: any[] = [], d = document.createElement("div");
        document.body.appendChild(d);
        main.createChartHost(d, { data: DATA, code: CODE(LOGO), logoPlate: false, onLogoPlate: (r: any) => off.push(r) } as any).render();
        await new Promise(r => setTimeout(r, 50));
        expect(off).toEqual([]);
    });
});

describe("a chart that redraws itself", () => {
    // The header click of a generated table: it empties its container and draws again, and the host never hears of a render.
    const CODE = (href: string) => `function render(c) { const draw = () => { c.innerHTML = '<svg width="600" height="400"><image href="${href}" x="460" y="10" width="120" height="40"></image></svg>'; }; draw(); c.addEventListener("click", draw); }`;
    it("gets its plate pass again, once for each redraw, with nothing selected and no keyboard", async () => {
        const seen: any[] = [], c = document.createElement("div");
        document.body.appendChild(c);
        const host = main.createChartHost(c, { data: { columns: [{ name: "a" }], rows: [["x"]] }, code: CODE(LOGO), onLogoPlate: (r: any) => seen.push(r) } as any);
        host.render();
        await vi.waitFor(() => expect(seen.length).toBe(1));
        c.click();
        await vi.waitFor(() => expect(seen.length).toBe(2));
        await new Promise(r => setTimeout(r, 50));
        expect(seen.length).toBe(2);
        host.destroy();
        c.innerHTML = "";
        await new Promise(r => setTimeout(r, 20));
        expect(seen.length).toBe(2);
    });
});

describe("its own entry", () => {
    const root = resolve(__dirname, "..");
    it("package.json exports ./logo-plate, build.mjs builds it, and nothing loads it eagerly", () => {
        const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
        expect(pkg.exports["./logo-plate"]).toEqual({ types: "./dist/types/logoPlate.d.ts", import: "./dist/logo-plate.mjs", default: "./dist/logo-plate.mjs" });
        expect(readFileSync(resolve(root, "build.mjs"), "utf8")).toMatch(/"logo-plate":\s*join\(here,\s*"src\/logoPlate\.ts"\)/);
        expect("applyLogoPlates" in main).toBe(false);
        for (const f of readdirSync(resolve(root, "src")).filter(x => x.endsWith(".ts") && x !== "logoPlate.ts"))
            expect(readFileSync(resolve(root, "src", f), "utf8"), f).not.toMatch(/^(?:import|export) (?!type\b)[^\n]*"\.\/logoPlate"/m);
        expect(existsSync(resolve(root, "src/logoPlate.ts"))).toBe(true);
    });
});
