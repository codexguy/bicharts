// @vitest-environment jsdom
import { watchForcedColors } from "../src/forcedColors";
import { describe, it, expect, afterEach, vi } from "vitest";
import { createChartHost } from "../src/host";
import { contrastRatio, relativeLuminance, toRGBA } from "../src/labelContrast";
import { applyLabelContrast } from "../src/labelContrastDom";
import { applyLogoPlates } from "../src/logoPlate";
import { STYLE_PAGE_ATTR, STYLE_PAGE_STAMP } from "../src/stylePage";

vi.mock("../src/labelContrastDom", async real => {
    const m = await real<typeof import("../src/labelContrastDom")>();
    return { ...m, applyLabelContrast: vi.fn(m.applyLabelContrast) };
});
vi.mock("../src/logoPlate", async real => ({ ...await real<typeof import("../src/logoPlate")>(),
    applyLogoPlates: vi.fn(async () => ({ logos: 1, plated: 0 })) }));

// A browser that forces its colors repaints the page and leaves a chart's own fills alone. jsdom has neither media queries nor
// system colors, so both are played here, the way a browser answers them.
const AQUATIC = { Canvas: "rgb(32, 32, 32)", CanvasText: "rgb(255, 255, 255)", Highlight: "rgb(142, 227, 240)" };
const DESERT = { Canvas: "rgb(255, 250, 239)", CanvasText: "rgb(61, 61, 61)", Highlight: "rgb(144, 57, 9)" };
type Scheme = typeof AQUATIC;

function browser(start: Scheme | null) {
    let scheme = start;
    const lists: { query: string; list: any; on: Set<() => void> }[] = [];
    (window as any).matchMedia = (query: string) => {
        const on = new Set<() => void>();
        const list = {
            get matches() { return query.includes("forced-colors") ? !!scheme : scheme === AQUATIC; },
            addEventListener: (_: string, cb: () => void) => { on.add(cb); },
            removeEventListener: (_: string, cb: () => void) => { on.delete(cb); },
        };
        lists.push({ query, list, on });
        return list;
    };
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element, p?: string | null) => {
        const cs = real(el, p as any);
        const own = (el as HTMLElement).style;
        return new Proxy(cs, { get(t, k) {
            if (k === "getPropertyValue") return (n: string) => n === "forced-color-adjust"
                ? (el.closest("[data-opted-out]") ? "none" : "auto") : t.getPropertyValue(n);
            if (scheme && el.hasAttribute("data-lch-system-colors")) {
                if (k === "backgroundColor") return scheme.Canvas;
                if (k === "color") return scheme.CanvasText;
                if (k === "outlineColor") return scheme.Highlight;
            }
            const v = (t as any)[k as any];
            return typeof v === "function" ? v.bind(t) : v ?? (own as any)[k as any];
        } });
    });
    return {
        /** The browser tells only who asked a question whose answer changed. */
        turn(next: Scheme | null) {
            const was = lists.map(l => l.list.matches);
            scheme = next;
            lists.forEach((l, i) => { if (l.list.matches !== was[i]) for (const cb of [...l.on]) cb(); });
        },
        nudge() { for (const l of lists) for (const cb of [...l.on]) cb(); },
        listeners: () => lists.reduce((n, l) => n + l.on.size, 0),
    };
}

const CODE = `function render(container, data, options) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
  t.textContent = "Revenue"; t.setAttribute("fill", options.themeFg || "#333"); svg.appendChild(t);
  data.rows.forEach((r, i) => { const b = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    b.setAttribute("data-row-idx", String(i)); b.setAttribute("class", "d3-mark"); b.setAttribute("width", "10"); b.setAttribute("height", "10"); svg.appendChild(b); });
  container.appendChild(svg);
}`;
const DATA = { columns: [{ name: "A" }, { name: "__rowIdx__" }], rows: [["x", 0], ["y", 1]] } as any;
const LIGHT = { width: 300, height: 200, backgroundColor: "#ffffff", themeBg: "#ffffff", themeFg: "#252423", themeAccent: "#118dff" };
const lum = (c: string) => { const [r, g, b] = toRGBA(c)!; return relativeLuminance([r, g, b]); };

let hosts: { destroy(): void }[] = [];
function draw(options: Record<string, unknown> = LIGHT, more: Record<string, unknown> = {}) {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const host = createChartHost(el, { code: CODE, data: DATA, options: options as any, ...more } as any);
    hosts.push(host);
    host.render();
    const textOn = (page: string) => contrastRatio(lum(el.querySelector("text")!.getAttribute("fill")!), lum(page));
    return { el, host, textOn };
}
afterEach(() => {
    hosts.forEach(h => h.destroy()); hosts = [];
    vi.restoreAllMocks(); vi.mocked(applyLabelContrast).mockClear(); delete (window as any).matchMedia; document.body.innerHTML = "";
});

describe("a browser that forces its colors, and a caller that says nothing about it", () => {
    it("the chart's text can be read on the forced page", () => {
        for (const scheme of [AQUATIC, DESERT]) {
            browser(scheme);
            for (const options of [LIGHT, { width: 300, height: 200 }]) {
                const c = draw(options);
                expect(c.textOn(scheme.Canvas), JSON.stringify(options)).toBeGreaterThanOrEqual(7);
            }
            vi.restoreAllMocks();
        }
    });

    it("the chart is told: high contrast, the forced page under both names, its text and its selected color", () => {
        browser(AQUATIC);
        const { host } = draw({ ...LIGHT, geoLandColor: "#eeeeee" });
        expect(host.options).toMatchObject({ isHighContrast: true, backgroundColor: "#202020", themeBg: "#202020", themeFg: "#ffffff",
            themeAccent: "#8ee3f0" });
        // The land it named was for the page that is gone: a map gets the dark page's own land, not the white page's and not none.
        expect(host.options.geoLandColor).toBe("#484848");
    });

    it("a selected color that can't be seen on the page gives way to the text color", () => {
        browser({ ...AQUATIC, Highlight: "rgb(40, 40, 40)" });
        expect(draw().host.options.themeAccent).toBe("#ffffff");
    });

    it("no color of the caller's palette is nearly hidden by the page, and one that reads stays as it is", () => {
        browser({ ...AQUATIC, Canvas: "rgb(0, 0, 0)" });
        const { host } = draw({ ...LIGHT, palette: ["#118DFF", "#12239E", "#1B1B1B", "#6B007B"] });
        const drawn = host.options.palette as string[];
        expect(drawn[0]).toBe("#118DFF");
        for (const c of drawn) expect(contrastRatio(lum(c), 0), c).toBeGreaterThanOrEqual(3);
    });

    it("a card named for the page that is gone takes the page's color; one not named stays the chart's own", () => {
        browser(AQUATIC);
        expect(draw({ ...LIGHT, cardBackgroundColor: "#ffffff" }).host.options.cardBackgroundColor).toBe("#202020");
        expect(draw().host.options.cardBackgroundColor).toBeUndefined();
    });

    it("a style's own background isn't painted, as in any high contrast", () => {
        browser(AQUATIC);
        const { el } = draw(LIGHT, { code: `${STYLE_PAGE_STAMP} bg=#0B2A4A ink=#FFFFFF\n${CODE}` });
        expect(el.hasAttribute(STYLE_PAGE_ATTR)).toBe(false);
    });

    it("the label pass measures against the forced page, not the one the caller named", () => {
        browser(AQUATIC);
        draw(LIGHT, { labelContrast: { pageBg: "#ffffff" } });
        expect(vi.mocked(applyLabelContrast).mock.lastCall![1]).toMatchObject({ pageBg: "#202020" });
    });

    it("so does the plate behind a logo", async () => {
        browser(AQUATIC);
        draw(LIGHT, { labelContrast: { pageBg: "#ffffff" }, code: CODE.replace("container.appendChild(svg);",
            `container.appendChild(svg); const g = document.createElementNS("http://www.w3.org/2000/svg", "image");
             g.setAttribute("href", "data:image/png;base64,AAAA"); svg.appendChild(g);`) });
        await vi.waitFor(() => expect(applyLogoPlates).toHaveBeenCalled());
        expect(vi.mocked(applyLogoPlates).mock.lastCall![1]).toMatchObject({ pageBg: "#202020" });
    });
});

describe("a caller that says something keeps the last word", () => {
    it("false: its own colors, also after the reader switches", () => {
        const b = browser(AQUATIC);
        const { host } = draw({ ...LIGHT, isHighContrast: false });
        expect(host.options).toMatchObject({ isHighContrast: false, themeFg: "#252423", backgroundColor: "#ffffff" });
        const before = host.options;
        b.turn(null); b.turn(DESERT);
        expect(host.options).toBe(before);
    });
    it("true: its own colors, not the browser's", () => {
        browser(AQUATIC);
        const own = { ...LIGHT, isHighContrast: true, themeFg: "#ffff00", backgroundColor: "#000000", themeBg: "#000000" };
        expect(draw(own).host.options).toMatchObject({ isHighContrast: true, themeFg: "#ffff00", themeBg: "#000000", themeAccent: "#118dff" });
    });
    it("a page that opted its part out of forced colors is left as it is", () => {
        browser(AQUATIC);
        document.body.setAttribute("data-opted-out", "");
        expect(draw().host.options).toMatchObject({ themeFg: "#252423", backgroundColor: "#ffffff" });
        expect(draw().host.options.isHighContrast).toBeUndefined();
        document.body.removeAttribute("data-opted-out");
    });
});

describe("the reader switches the mode while the page is open", () => {
    it("the chart follows on, to another scheme, and off again to the caller's own colors", () => {
        const b = browser(null);
        const { host, textOn } = draw();
        expect(host.options).toMatchObject({ themeFg: "#252423", backgroundColor: "#ffffff" });
        b.turn(AQUATIC);
        expect(textOn(AQUATIC.Canvas)).toBeGreaterThanOrEqual(7);
        b.turn(DESERT);
        expect(textOn(DESERT.Canvas)).toBeGreaterThanOrEqual(7);
        b.turn(null);
        expect(host.options).toMatchObject({ themeFg: "#252423", backgroundColor: "#ffffff", themeAccent: "#118dff" });
        expect(host.options.isHighContrast).toBeUndefined();
    });

    it("keeps the selection, the control state and the focus, and tells nobody the selection changed", () => {
        const b = browser(null);
        const { el, host } = draw(LIGHT, { code: CODE.replace("container.appendChild(svg);",
            'container.appendChild(svg); const i = document.createElement("input"); i.setAttribute("aria-label", "year"); container.appendChild(i);') });
        host.selection.highlight([1]);
        const lit = () => Array.from(el.querySelectorAll("rect")).map(r => r.outerHTML.replace(/ data-row-idx="[^"]*"/, ""));
        const before = lit();
        expect(before[0]).not.toBe(before[1]);
        host.options.setUiState?.({ year: 2025 });
        el.querySelector("input")!.focus();
        const told = vi.fn();
        host.selection.onChange(told);
        const was = el.querySelector("input");
        b.turn(AQUATIC);
        expect(el.querySelector("input")).not.toBe(was);   // drawn anew
        expect(document.activeElement).toBe(el.querySelector("input"));
        expect(lit()).toEqual(before);
        expect(host.options.uiState).toEqual({ year: 2025 });
        expect(told).not.toHaveBeenCalled();
    });

    it("a chart off the page isn't drawn at the switch, and has the right colors when it is drawn next", () => {
        const b = browser(null);
        const { el, host } = draw();
        const svg = el.querySelector("svg");
        el.remove();
        b.turn(AQUATIC);
        expect(el.querySelector("svg")).toBe(svg);
        document.body.appendChild(el);
        host.render();
        expect(el.querySelector("text")!.getAttribute("fill")).toBe("#ffffff");
    });

    it("a chart moved into a part of the page that opted out gets its caller's colors at the next draw", () => {
        browser(AQUATIC);
        const { el, host } = draw();
        expect(host.options.themeFg).toBe("#ffffff");
        const part = document.body.appendChild(document.createElement("div"));
        part.setAttribute("data-opted-out", "");
        part.appendChild(el);
        host.render();
        expect(host.options).toMatchObject({ themeFg: "#252423", backgroundColor: "#ffffff" });
        expect(host.options.isHighContrast).toBeUndefined();
    });

    it("many charts share one pair of listeners, and a chart made again on the same element is the one that follows", () => {
        const b = browser(null);
        const first = draw();
        for (let i = 0; i < 5; i++) draw();
        expect(b.listeners()).toBe(2);
        const again = createChartHost(first.el, { code: CODE, data: DATA, options: LIGHT } as any);
        hosts.push(again);
        again.render();
        const old = vi.spyOn(first.host, "render"), now = vi.spyOn(again, "render");
        first.host.selection.onChange(() => {});
        b.turn(AQUATIC);
        expect(old).not.toHaveBeenCalled();
        expect(now).toHaveBeenCalledTimes(1);
        expect(b.listeners()).toBe(2);
    });

    it("an element watched again and again is asked once, by the newest", () => {
        const b = browser(null);
        const el = document.body.appendChild(document.createElement("div"));
        const asked: number[] = [];
        let stop = () => {};
        for (let i = 0; i < 4; i++) stop = watchForcedColors(el, () => { asked.push(i); });
        b.turn(AQUATIC);
        expect(asked.length).toBeGreaterThan(0);
        expect(new Set(asked)).toEqual(new Set([3]));
        expect(asked.length).toBeLessThanOrEqual(2);     // one for each question whose answer changed
        stop();
        expect(b.listeners()).toBe(0);
    });

    it("on paper the page color the chart was drawn on is printed behind it, and only while the browser forces it", () => {
        const b = browser(null);
        const { el, host } = draw();
        const css = [...document.querySelectorAll("style")].map(s => s.textContent).join("\n");
        const rule = /@media print \{ (\S+) \{ background-color: var\((--[\w-]+)\) !important;[^}]* print-color-adjust: exact !important/.exec(css)!;
        expect(rule).not.toBeNull();
        const [, box, color] = rule;
        expect(el.matches(box)).toBe(false);
        b.turn(AQUATIC);
        expect(el.matches(box)).toBe(true);
        expect(el.style.getPropertyValue(color)).toBe(host.options.backgroundColor);
        expect(el.style.backgroundColor).toBe("");
        b.turn(null);
        expect(el.matches(box)).toBe(false);
        expect(el.style.getPropertyValue(color)).toBe("");
        b.turn(AQUATIC);
        host.destroy();
        expect(el.matches(box)).toBe(false);
        expect(el.style.getPropertyValue(color)).toBe("");
        expect(el.getAttributeNames().filter(n => n.includes("forced"))).toEqual([]);
    });

    it("an event that changes nothing draws nothing", () => {
        const b = browser(AQUATIC);
        const { el } = draw();
        const svg = el.querySelector("svg");
        b.nudge();
        expect(el.querySelector("svg")).toBe(svg);
    });

    it("draws nothing before the first draw, and lets go of the browser when destroyed", () => {
        const b = browser(null);
        const el = document.body.appendChild(document.createElement("div"));
        const host = createChartHost(el, { code: CODE, data: DATA, options: LIGHT } as any);
        b.turn(AQUATIC);
        expect(el.querySelector("svg")).toBeNull();
        host.render();
        expect(el.querySelector("text")!.getAttribute("fill")).toBe("#ffffff");
        expect(b.listeners()).toBeGreaterThan(0);
        host.destroy();
        expect(b.listeners()).toBe(0);
        b.turn(null);
        expect(el.querySelector("svg")).toBeNull();
    });
});

describe("where the browser can't be asked", () => {
    it("the chart draws as before: no matchMedia, one that throws, one that can't be watched", () => {
        expect(draw().host.options).toMatchObject({ themeFg: "#252423" });
        (window as any).matchMedia = () => { throw new Error("no"); };
        expect(draw().host.options).toMatchObject({ themeFg: "#252423" });
        (window as any).matchMedia = () => ({ matches: true });
        // Forced, but the system colors can't be read: the caller's stay.
        expect(draw().host.options).toMatchObject({ themeFg: "#252423", backgroundColor: "#ffffff" });
    });
});
