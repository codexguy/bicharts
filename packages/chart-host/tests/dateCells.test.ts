// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { buildRenderPayload } from "../src/payload";
import { codeReadsDatesInLocalTime, vegaSpecReadsDatesInLocalTime } from "../src/dateCells";
import { resolveOptions } from "../src/defaults";
import { createChartHost } from "../src/host";

const iso = (y: number, m: number, d: number) =>
    `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}T00:00:00.000Z`;

describe("codeReadsDatesInLocalTime - the never-worse guard", () => {
    it("calls UTC-only code clean", () => {
        expect(codeReadsDatesInLocalTime(
            "function render(c, data, options) { const f = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' });"
            + " return data.rows.map(r => f.format(new Date(r[0])) + new Date(r[0]).getUTCDate()); }")).toBe(false);
        expect(codeReadsDatesInLocalTime("const x = d3.scaleUtc(); const f = d3.utcFormat('%b'); new Date(Date.UTC(2020, 0, 1));")).toBe(false);
        expect(codeReadsDatesInLocalTime("")).toBe(false);
    });

    it("calls every local read local", () => {
        for (const code of [
            "new Date(r[0]).getMonth()",
            "d.setHours(0, 0, 0, 0)",
            "d3.timeFormat('%b')",
            "d3.scaleTime()",
            "d3.timeMonth.every(1)",
            "new Date(2020, 0, 1)",
            "new Intl.DateTimeFormat('en', { month: 'short' })",
            "new Date(r[0]).toLocaleDateString('en')",
        ]) expect(codeReadsDatesInLocalTime(code), code).toBe(true);
    });

    it("does not mistake the UTC-offset read a date shim uses for a local read", () => {
        expect(codeReadsDatesInLocalTime("var local = t - new Date(t).getTimezoneOffset() * 60000;")).toBe(false);
    });
});

// A shared helper the server installs ahead of the chart (a top-level `d3.llmX = ...` statement) is not the chart:
// its own local-time tokens (a language's date names, rewrapping d3.timeFormat) and its own `timeZone` must not decide
// what the chart body reads. Synthetic preamble, shaped like the installed source: flattened lines, strings and a
// regex holding braces and semicolons, a member assignment, a statement with no semicolon.
const PREAMBLE = [
    "// a helper's words, in the reader's language",
    "d3.llmWords = function (key, english) {",
    "var s = '}; d3.timeFormat(' + \"{\" + `;${key}}`; var re = /[{};]/g;",
    "return (english || '').replace(re, '') + s;",
    "};",
    "d3.llmWords._lang = null;",
    "d3.llmWords.dates = function (lang) {",
    "try {",
    "var o = { timeFormat: d3.timeFormat, scaleTime: d3.scaleTime };",
    "var mk = function (opts) { var x = { timeZone: 'UTC' }; return new Intl.DateTimeFormat(lang, x); };",
    "var wk = d3.timeSunday; /* ; } */",
    "d3.timeFormat = d3.timeFormatLocale({}).format; d3.scaleTime = o.scaleTime;",
    "} catch (e) {}",
    "}",
    "d3.llmWords.use = function (lang, catalog) { d3.llmWords._lang = lang; }",
].join("\n");

describe("codeReadsDatesInLocalTime - the shared-helper preamble is not the chart", () => {
    it("calls a chart clean when only its helper preamble reads local time", () => {
        const body = "\nfunction render(c, data, options) { const x = d3.scaleUtc(); return d3.utcFormat('%b')(new Date(data.rows[0][0])) + d3.llmWords('k', 'x'); }";
        expect(codeReadsDatesInLocalTime(PREAMBLE + body)).toBe(false);
    });

    it("still calls the chart body's own local read local", () => {
        for (const body of [
            "\nfunction render(c, data) { return new Date(data.rows[0][0]).getMonth(); }",
            "\nvar f = d3.timeFormat('%b');",
            "\nd3.llmWords('k', d3.scaleTime());",
        ]) expect(codeReadsDatesInLocalTime(PREAMBLE + body), body).toBe(true);
    });

    it("does not let the preamble's timeZone excuse the body's formatter that has none", () => {
        const utcHelper = "d3.llmCells = function (lang) { return new Intl.DateTimeFormat(lang, { timeZone: 'UTC' }); };";
        expect(codeReadsDatesInLocalTime(utcHelper + "\nvar t = new Date(r).toLocaleDateString('en');")).toBe(true);
        expect(codeReadsDatesInLocalTime(utcHelper + "\nvar t = d3.llmCells('en').format(new Date(r));")).toBe(false);
    });

    it("does not read comments, the helper's or the chart's", () => {
        const commented = "// this helper wraps d3.timeFormat and d3.scaleTime\nd3.llmCells = function () { return 1; };\n";
        expect(codeReadsDatesInLocalTime(commented + "/* not getMonth() */ var x = d3.utcFormat('%b');")).toBe(false);
        const tzInComment = "// formats with timeZone: 'UTC'\nd3.llmCells = function () { return 1; };\n";
        expect(codeReadsDatesInLocalTime(tzInComment + "var f = new Intl.DateTimeFormat('en');")).toBe(true);
    });

    it("never lets a helper statement swallow the chart", () => {
        const read = "\nfunction render() { return new Date(0).getHours(); }";
        for (const helper of [
            "d3.llmA = function () { return 1; }\n!function () { var t = 0; }();",            // no ';', then a statement that starts with !
            "d3.llmA = function () { return 1; }\n~function () { var t = 0; }();",
            "d3.llmA = function (s) { if (s) /\\{/.test(s); return 1; };",                    // a regex after ')' read as division
            "d3.llmA = function () { if (x) { return 1; ",                                     // never closed
        ]) expect(codeReadsDatesInLocalTime(helper + read), helper).toBe(true);
    });

    // A standing guard over the real helper sources, when the caller points at them (they are not part of this repo).
    it.skipIf(!process.env.BIC_D3_HELPERS_JSON)("keeps a chart's own local read behind every real helper, and reads none from the helpers", async () => {
        const fs = await import("node:fs");
        const helpers = JSON.parse(fs.readFileSync(process.env.BIC_D3_HELPERS_JSON!, "utf-8")) as Record<string, unknown>;
        const sources = Object.entries(helpers).filter(([k, v]) => !k.startsWith("//") && typeof v === "string").map(([, v]) => v as string);
        const all = sources.join("\n");
        expect(codeReadsDatesInLocalTime(all + "\nfunction render() { return d3.utcFormat('%b'); }")).toBe(false);
        for (const src of sources) {
            expect(codeReadsDatesInLocalTime(src + "\nfunction render() { return new Date(0).getHours(); }")).toBe(true);
            expect(codeReadsDatesInLocalTime(src.replace(/;\s*$/, "") + "\nfunction render() { return new Date(0).getHours(); }")).toBe(true);
        }
    });

    it("keeps an assignment to a helper inside the chart's own function, and a comparison, as chart code", () => {
        expect(codeReadsDatesInLocalTime("function render() { d3.llmMine = function (d) { return d.getMonth(); }; }")).toBe(true);
        expect(codeReadsDatesInLocalTime("if (d3.llmWords == null) { new Date(2020, 0, 1); }")).toBe(true);
    });
});

describe("vegaSpecReadsDatesInLocalTime", () => {
    it("treats a temporal field without a utc scale, a local timeUnit, a time scale and local functions as local", () => {
        for (const spec of [
            '{"encoding":{"x":{"field":"Date","type":"temporal"}}}',
            '{"encoding":{"x":{"field":"Date","type":"temporal","timeUnit":"yearmonth"}}}',
            '{"scales":[{"name":"x","type":"time"}]}',
            '{"signals":[{"name":"m","update":"month(datum.Date)"}]}',
            '{"encoding":{"x":{"field":"Date","type":"ordinal","timeUnit":{"unit":"month"}}}}',
        ]) expect(vegaSpecReadsDatesInLocalTime(spec), spec).toBe(true);
    });

    it("calls a UTC-only spec clean", () => {
        expect(vegaSpecReadsDatesInLocalTime('{"encoding":{"x":{"field":"Date","type":"temporal","scale":{"type":"utc"},"timeUnit":"utcyearmonth"}}}')).toBe(false);
        expect(vegaSpecReadsDatesInLocalTime('{"signals":[{"name":"m","update":"utcmonth(datum.Date)"}]}')).toBe(false);
    });
});

describe("buildRenderPayload opts.utcDays", () => {
    const cols = [{ name: "Period", dataType: "String" }, { name: "Date", dataType: "DateTime" }, { name: "n", dataType: "Integer", isMeasure: true }];
    const rows = () => [{ Period: "P1", Date: new Date(2026, 6, 13), n: 57 }, { Period: "P3", Date: new Date(2026, 7, 1), n: 63 }];

    it("serialises each local-midnight date as the UTC midnight of the day it names, in every zone", () => {
        const p = buildRenderPayload(cols, rows(), null, null, null, { utcDays: true });
        expect(p.rows.map(r => r[1])).toEqual([iso(2026, 6, 13), iso(2026, 7, 1)]);
        expect(p.dateCellsAreUtcDays).toBe(true);
        expect(Array.isArray(p.utcDayColumns)).toBe(true);
    });

    it("is byte-identical to before when utcDays is not asked for", () => {
        const r = rows();
        const p = buildRenderPayload(cols, r, null, null, null);
        expect(p.rows.map(x => x[1])).toEqual(r.map(x => x.Date.toISOString()));
        expect("dateCellsAreUtcDays" in p).toBe(false);
        expect("utcDayColumns" in p).toBe(false);
    });

    it("never touches a real timestamp column", () => {
        const withTime = [{ Date: new Date(2026, 6, 13, 9, 12), n: 1 }, { Date: new Date(2026, 6, 14), n: 2 }];
        const p = buildRenderPayload([{ name: "Date", dataType: "DateTime" }, { name: "n", dataType: "Integer" }], withTime, null, null, null, { utcDays: true });
        expect(p.rows.map(r => r[0])).toEqual(withTime.map(x => x.Date.toISOString()));
        expect(p.utcDayColumns).toEqual([]);
    });
});

describe("dateCellsAreUtcDays reaches the chart", () => {
    it("resolveOptions passes the host fact through", () => {
        expect(resolveOptions({ width: 1, height: 1, palette: [], dateCellsAreUtcDays: true }).dateCellsAreUtcDays).toBe(true);
        expect(resolveOptions({ width: 1, height: 1, palette: [] }).dateCellsAreUtcDays).toBeUndefined();
    });

    it("createChartHost promotes it from the payload, like geoPoint", () => {
        const container = document.createElement("div");
        document.body.appendChild(container);
        let seen: any = "unset";
        const code = "function render(container, data, options) { window.__seen = options.dateCellsAreUtcDays; }";
        const payload = buildRenderPayload([{ name: "Date", dataType: "DateTime" }], [{ Date: new Date(2026, 6, 13) }], null, null, null, { utcDays: true });
        createChartHost(container, { data: payload, code, d3: {} }).render();
        seen = (window as any).__seen;
        container.remove();
        expect(seen).toBe(true);
    });
});
