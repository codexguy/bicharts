// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { createChartHost, DARK_PAGE_CLASS, isDarkPage, markPageTone, MARK_HOVER_FILTER, MARK_HOVER_FILTER_DARK } from "../src/index";

const shade = (f: string) => Number(/brightness\(([\d.]+)\)/.exec(f)![1]);

describe("the mark under the pointer", () => {
    it("gets darker on a light page and brighter on a dark one", () => {
        expect(shade(MARK_HOVER_FILTER)).toBeLessThan(1);
        expect(shade(MARK_HOVER_FILTER_DARK)).toBeGreaterThan(1);
    });

    it("knows a dark page by its opaque background, else by its light text, else calls it light", () => {
        expect([["#ffffff"], ["#e0e0e0"], ["", "#fff"], ["transparent", "#ffffff"], [], [null, undefined, "nonsense"]].map(b => isDarkPage(b))).toEqual(Array(6).fill(false));
        expect([["#1f1f1f"], ["#000"], ["rgba(255,255,255,0)", "#1f1f1f"], ["", "#0b1a3a"]].map(b => isDarkPage(b))).toEqual(Array(4).fill(true));
        expect([isDarkPage([""], "#f3f2f1"), isDarkPage([""], "#252423"), isDarkPage(["#ffffff"], "#f3f2f1")]).toEqual([true, false, false]);
        expect(() => markPageTone(null, ["#000"])).not.toThrow();
    });

    it("is styled by the host for the page of each draw", () => {
        const box = document.createElement("div");
        document.body.append(box);
        const code = "function render(c) { c.innerHTML = '<svg><rect class=\"d3-mark\" data-row-idx=\"0\" width=\"9\" height=\"9\"/></svg>'; }";
        const data = { columns: [{ name: "a", dataType: "String", isMeasure: false }], rows: [["x"]] } as any;
        const host = createChartHost(box, { code, data, d3: {} as any, options: { width: 100, height: 100, backgroundColor: "#1f1f1f" } });
        const draw = (o: object) => { host.setOptions(o); return box.classList.contains(DARK_PAGE_CLASS); };
        host.render();
        expect(box.classList.contains(DARK_PAGE_CLASS)).toBe(true);
        expect([draw({ backgroundColor: "#ffffff" }), draw({ backgroundColor: "", themeBg: "#111111" })]).toEqual([false, true]);
        const css = document.getElementById("bic-chart-host-affordances")!.textContent!;
        expect(css).toContain(`:hover { filter: ${MARK_HOVER_FILTER} !important; }`);
        expect(css).toContain(`.${DARK_PAGE_CLASS} .d3-mark:not([data-row-idx=""]):hover { filter: ${MARK_HOVER_FILTER_DARK} !important; }`);
        host.destroy();
        expect(box.classList.contains(DARK_PAGE_CLASS)).toBe(false);
        box.remove();
    });
});
