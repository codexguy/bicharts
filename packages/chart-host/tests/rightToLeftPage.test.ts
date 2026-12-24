// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { createChartHost } from "../src/host";
import { HOST_CONTAINER_CLASS } from "../src/contract";

// A CHART IN A RIGHT-TO-LEFT PAGE. A chart's text is placed by hand for a left-to-right page: a name ends at its axis, a
// figure starts after its bar. An inherited direction hangs each one from its other side, so the names print over the bars.
// The host's stylesheet keeps its container left to right. A table does turn around for a reader of Arabic or Hebrew, by
// setting the container itself, and the next chart in that container must not inherit the turn.

const DATA = { columns: [{ name: "Team" }, { name: "Hours" }], rows: [["Legal", 12], ["Finance", 28]] };
const chart = (c: HTMLElement) => { c.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "svg")); };
/** The lines d3.llmGrid runs for a right-to-left reader before it draws. */
const table = (c: HTMLElement) => {
    if (!c.hasAttribute("data-lch-grid-rtl")) c.setAttribute("data-lch-grid-rtl", c.getAttribute("dir") || "");
    c.setAttribute("dir", "rtl"); c.style.direction = "rtl";
    c.appendChild(document.createElement("table"));
};
function mount(dir?: string) {
    document.documentElement.setAttribute("dir", "rtl");
    const el = document.createElement("div");
    if (dir) el.setAttribute("dir", dir);
    document.body.appendChild(el);
    return el;
}
const draw = (el: HTMLElement, renderFn: (c: HTMLElement) => void) => {
    const host = createChartHost(el, { renderFn: renderFn as any, data: DATA, options: { width: 300, height: 200 } } as any);
    host.render();
    return host;
};
const directionOf = (el: HTMLElement) => getComputedStyle(el).direction;
const turnOf = (el: HTMLElement) => [el.getAttribute("dir"), el.style.direction, el.hasAttribute("data-lch-grid-rtl")];
afterEach(() => { document.documentElement.removeAttribute("dir"); document.body.innerHTML = ""; });

describe("a chart in a right-to-left page", () => {
    it("reads left to right before its code runs, also when the container itself says rtl", () => {
        for (const own of [undefined, "rtl"]) {
            const el = mount(own), seen: string[] = [];
            const host = draw(el, c => { seen.push(directionOf(c)); chart(c); });
            expect(el.classList.contains(HOST_CONTAINER_CLASS)).toBe(true);
            expect(seen, String(own)).toEqual(["ltr"]);
            host.destroy();
        }
    });

    it("gets no attribute and no inline style for it: the page's own dir stays as it was", () => {
        for (const own of [undefined, "rtl", "auto"]) {
            const el = mount(own), host = draw(el, chart);
            expect(turnOf(el), String(own)).toEqual([own ?? null, "", false]);
            host.destroy();
            expect(turnOf(el), String(own)).toEqual([own ?? null, "", false]);
        }
    });

    it("lets go of the container when the host is destroyed, so the page's own words there read its way", () => {
        const el = mount("rtl"), old = createChartHost(el, { renderFn: chart as any, data: DATA } as any), host = createChartHost(el, { renderFn: chart as any, data: DATA } as any);
        old.destroy();
        host.render();
        expect(directionOf(el)).toBe("ltr");
        host.destroy();
        expect(el.classList.contains(HOST_CONTAINER_CLASS)).toBe(false);
        expect(directionOf(el)).not.toBe("ltr");      // jsdom gives no direction for a dir attribute; a browser gives rtl
    });
});

describe("a table that turned its container for a right-to-left reader", () => {
    it("stays right to left, also after a redraw", () => {
        const el = mount(), host = draw(el, table);
        expect(directionOf(el)).toBe("rtl");
        host.render();
        expect(directionOf(el)).toBe("rtl");
        expect(turnOf(el)).toEqual(["rtl", "rtl", true]);
        host.destroy();
    });

    it("does not leave its turn to the chart drawn next, or on the container when the host goes", () => {
        for (const own of [undefined, "ltr"]) {
            let turn = true;
            const el = mount(own), host = draw(el, c => (turn ? table : chart)(c));
            turn = false;
            host.render();
            expect(turnOf(el), String(own)).toEqual([own ?? null, "", false]);
            expect(directionOf(el), String(own)).toBe("ltr");
            turn = true;
            host.render();
            host.destroy();
            expect(turnOf(el), String(own)).toEqual([own ?? null, "", false]);
        }
    });
});
