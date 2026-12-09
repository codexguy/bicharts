// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { FLAG_SET, FLAG_SVGS } from "../src/flags.generated";
// @ts-expect-error - a plain .mjs build script, no types
import { sanitizeFlagSvg } from "../scripts/flagSanitize.mjs";
import { resolveOptions } from "../src/defaults";

// THE VENDORED FLAGS. Each one is a picture a table draws from a data address, so nothing in it may reach outside itself
// or run: the generated file must hold exactly what the allow-list rebuilds, and the allow-list must refuse what a
// hostile or careless upstream release could add.
describe("the vendored flag set", () => {
    it("is the pinned set, with a flag for every common country", () => {
        expect(FLAG_SET).toBe("country-flag-icons@1.6.20");
        const codes = Object.keys(FLAG_SVGS);
        expect(codes.length).toBeGreaterThanOrEqual(240);
        for (const c of ["US", "CA", "MX", "GB", "DE", "FR", "JP", "CN", "IN", "BR", "AU", "ZA", "XK"]) expect(codes, c).toContain(c);
        expect(codes.every(c => /^[A-Z]{2}$/.test(c))).toBe(true);
    });

    it("every flag is already in the allow-list's own form (sanitizing it again changes nothing)", () => {
        for (const [c, svg] of Object.entries(FLAG_SVGS)) expect(sanitizeFlagSvg(svg, c), c).toBe(svg);
    });

    it("no flag holds a script, a handler, a link, a style, a url() or foreign content", () => {
        for (const [c, svg] of Object.entries(FLAG_SVGS)) {
            expect(svg, c).not.toMatch(/<script|<style|<foreignObject|<image|<use|<a[\s>]|\son\w+\s*=|href|url\(|javascript:|<!|<\?/i);
            expect(svg.startsWith("<svg ") && svg.slice(0, svg.indexOf(">")).includes('xmlns="http://www.w3.org/2000/svg"'), c).toBe(true);
        }
    });

    it("the allow-list refuses what it does not name", () => {
        const ok = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><path fill="#fff" d="M0 0h3v2H0z"/></svg>';
        expect(sanitizeFlagSvg(ok)).toBe(ok);
        const bad = [
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><script>alert(1)</script></svg>',
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" onload="alert(1)"></svg>',
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><path fill="url(#g)" d="M0 0h3v2H0z"/></svg>',
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><path style="fill:red" d="M0 0h3v2H0z"/></svg>',
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><use href="https://x.test/a.svg#a"/></svg>',
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><foreignObject></foreignObject></svg>',
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><!-- note --><path d="M0 0h3v2H0z"/></svg>',
            '<svg viewBox="0 0 3 2"><path d="M0 0h3v2H0z"/></svg>',
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><g><path d="M0 0h3v2H0z"/></svg>',
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"></svg><svg xmlns="http://www.w3.org/2000/svg"></svg>',
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2">text</svg>',
        ];
        for (const b of bad) expect(() => sanitizeFlagSvg(b), b).toThrow();
    });
});

describe("Decorative Icons in the options", () => {
    it("showDecorations is on unless the host says false, and countryFlags passes through as built", () => {
        expect(resolveOptions({}).showDecorations).toBe(true);
        expect(resolveOptions({ showDecorations: false }).showDecorations).toBe(false);
        expect(resolveOptions({ showDecorations: "no" }).showDecorations).toBe(true);
        const cf = { Country: { Canada: "data:image/svg+xml,x" } };
        expect(resolveOptions({ countryFlags: cf }).countryFlags).toBe(cf);
        expect(resolveOptions({ countryFlags: ["x"] }).countryFlags).toBeUndefined();
    });
});

// THE HOST: a table whose column names countries gets its flags with no work from the page. The set loads late, only
// for such a table, and the chart is drawn again once it is in; the setting off, high contrast, or a table with no
// country column never loads it and never hands a chart the option.
describe("createChartHost hands a table its country flags", () => {
    let container: HTMLElement;
    beforeEach(() => { vi.resetModules(); container = document.createElement("div"); document.body.appendChild(container); });
    afterEach(() => { container.remove(); });

    const COUNTRIES = { columns: [{ name: "Country" }, { name: "Sales", isMeasure: true }],
        rows: [["Canada", 1], ["United States", 2], ["Germany", 3], ["Japan", 4], ["Brazil", 5], [null, 6]] };
    const STATES = { columns: [{ name: "State" }, { name: "Sales", isMeasure: true }],
        rows: [["California", 1], ["Texas", 2], ["Ohio", 3], ["Florida", 4], ["Georgia", 5]] };

    async function mount(data: any, options: any = {}) {
        const { createChartHost } = await import("../src/host");
        const lazy = await import("../src/flagsLazy");
        const seen: any[] = [];
        const host = createChartHost(container, { data, d3: {}, options, renderFn: (_c: any, _d: any, o: any) => { seen.push(o.countryFlags); } });
        host.render();
        return { host, seen, lazy };
    }
    const settle = () => new Promise(r => setTimeout(r, 30));

    it("a country column: drawn first without, then again with a flag per country once the set is in", async () => {
        const { seen, lazy } = await mount(COUNTRIES);
        expect(seen[0]).toBeUndefined();
        await lazy.loadFlags(); await settle();
        const last = seen[seen.length - 1];
        expect(seen.length).toBeGreaterThanOrEqual(2);
        expect(Object.keys(last)).toEqual(["Country"]);
        expect(Object.keys(last.Country).sort()).toEqual(["Brazil", "Canada", "Germany", "Japan", "United States"]);
        expect(last.Country.Canada).toMatch(/^data:image\/svg\+xml;charset=utf-8,%3Csvg/);
        expect(decodeURIComponent(last.Country.Canada.split(",").slice(1).join(","))).toBe(FLAG_SVGS.CA);
    });

    it("the setting off: no flags, and the set never loads for it", async () => {
        const { seen, lazy } = await mount(COUNTRIES, { showDecorations: false });
        await settle();
        expect(seen.every(o => o === undefined)).toBe(true);
        expect(lazy.flagsLoaded()).toBe(false);
    });

    it("high contrast: no flags", async () => {
        const { seen, lazy } = await mount(COUNTRIES, { isHighContrast: true });
        await settle();
        expect(seen.every(o => o === undefined)).toBe(true);
        expect(lazy.flagsLoaded()).toBe(false);
    });

    it("a table with no country column never loads the set", async () => {
        const { seen, lazy } = await mount(STATES);
        await settle();
        expect(seen.every(o => o === undefined)).toBe(true);
        expect(lazy.flagsLoaded()).toBe(false);
    });

    it("a chart that never draws flags (no table helper, no countryFlags) is not drawn twice and never loads the set", async () => {
        const { createChartHost } = await import("../src/host");
        const lazy = await import("../src/flagsLazy");
        let draws = 0;
        createChartHost(container, { data: COUNTRIES, d3: {}, renderFn: () => { draws++; } }).render();
        await settle();
        expect(draws).toBe(1);
        expect(lazy.flagsLoaded()).toBe(false);
    });

    it("a host that passes its own countryFlags is never second-guessed", async () => {
        const own = { Country: { Canada: "data:image/svg+xml,own" } };
        const { seen, lazy } = await mount(COUNTRIES, { countryFlags: own });
        await settle();
        expect(seen[0]).toBe(own);
        expect(lazy.flagsLoaded()).toBe(false);
    });

    it("turning the setting off after the flags are in draws without them", async () => {
        const { host, seen, lazy } = await mount(COUNTRIES);
        await lazy.loadFlags(); await settle();
        expect(seen[seen.length - 1]).toBeTruthy();
        host.setOptions({ showDecorations: false });
        expect(seen[seen.length - 1]).toBeUndefined();
    });
});
