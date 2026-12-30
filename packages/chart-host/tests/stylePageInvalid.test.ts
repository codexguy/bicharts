// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { createChartHost } from "../src/host";
import { STYLE_PAGE_ATTR, STYLE_PAGE_STAMP } from "../src/stylePage";

// A chart that says it can't draw this data (an INVALID sentinel the host handles) leaves an empty frame. The frame gets the
// page's own background back, and the next chart drawn there has the style's again.

const NAVY = "#0B2A4A", PAINTED = "rgb(11, 42, 74)", PAGE = "rgb(250, 240, 230)";
const REFUSES = `if (!data.rows.length) throw new Error('INVALID:no rows to draw');`;
const DRAWS = `container.appendChild(document.createElement('p'));`;
const table = (n: number) => ({ columns: [{ name: "A", dataType: "String" }], rows: Array.from({ length: n }, (_v, i) => [`a${i}`]) });

const hosts: { destroy(): void }[] = [];
afterEach(() => { hosts.splice(0).forEach(h => h.destroy()); document.body.innerHTML = ""; });

const make = (rows: number, body: string) => {
    const el = document.createElement("div");
    el.style.backgroundColor = PAGE;
    document.body.appendChild(el);
    const said: string[] = [];
    const host = createChartHost(el, {
        d3: {} as any, code: `${STYLE_PAGE_STAMP} bg=${NAVY}\n${body}`, data: table(rows) as any,
        options: { themeBg: "#ffffff", themeFg: "#1b1b1b" } as any, onInvalidSentinel: s => { said.push(s.reason); },
    });
    hosts.push(host);
    return { el, host, said, bg: () => el.style.backgroundColor };
};

describe.each([
    ["at once", `function render(container, data) { ${REFUSES} ${DRAWS} }`],
    ["after a wait", `async function render(container, data) { await null; ${REFUSES} ${DRAWS} }`],
])("a chart that says %s that it can't draw", (_when, body) => {
    it("gives the page its own background back, and the next draw has the style's", async () => {
        const c = make(3, body);
        c.host.render();
        await c.host.rendered;
        expect(c.bg()).toBe(PAINTED);
        c.host.setData(table(0) as any);
        await c.host.rendered;
        expect(c.said).toEqual(["no rows to draw"]);
        expect(c.el.childElementCount).toBe(0);
        expect(c.bg()).toBe(PAGE);
        expect(c.el.hasAttribute(STYLE_PAGE_ATTR)).toBe(false);
        c.host.setData(table(2) as any);
        await c.host.rendered;
        expect(c.el.querySelector("p")).not.toBeNull();
        expect(c.bg()).toBe(PAINTED);
    });
    it("on the first draw too, and destroy leaves the page's own", async () => {
        const c = make(0, body);
        c.host.render();
        await c.host.rendered;
        expect(c.bg()).toBe(PAGE);
        c.host.destroy();
        expect(c.bg()).toBe(PAGE);
    });
});

describe("a background the page sets between two draws", () => {
    it("isn't painted over by the next draw", () => {
        const c = make(3, `function render(container) { ${DRAWS} }`);
        c.host.render();
        c.el.style.backgroundColor = "rgb(1, 2, 3)";
        c.host.setData(table(2) as any);
        expect(c.bg()).toBe("rgb(1, 2, 3)");
    });
});
