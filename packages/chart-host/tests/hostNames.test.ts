// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { compileRenderFn } from "../src/host";

// In the Excel add-in and the Google Sheets pane a chart runs in the same page as Office.js or the Sheets bridge. The
// compiled chart is handed those names as undefined, so a bare `Excel.run(...)` or `google.script.run` reaches nothing.
describe("compileRenderFn: the host page's own APIs are not reachable by name", () => {
    const g = globalThis as any;
    const planted = { Office: { context: "workbook" }, Excel: { run: () => "ran" }, OfficeExtension: {}, OfficeRuntime: {}, google: { script: {} } };

    it("hands Office, Excel, OfficeExtension, OfficeRuntime, google, globalThis and eval in as undefined", () => {
        Object.assign(g, planted);
        try {
            const fn = compileRenderFn(
                "function render() { return [typeof Office, typeof Excel, typeof OfficeExtension, typeof OfficeRuntime, typeof google, typeof globalThis, typeof eval].join(','); }",
                window, document, {});
            expect((fn as any)()).toBe("undefined,undefined,undefined,undefined,undefined,undefined,undefined");
        } finally {
            for (const k of Object.keys(planted)) delete g[k];
        }
    });

    it("still compiles code that declares one of those names itself, at its top level, and strict code", () => {
        const a = compileRenderFn("const google = { label: 'g' }; let Excel = 2; function render() { return google.label + Excel; }", window, document, {});
        expect((a as any)()).toBe("g2");
        const b = compileRenderFn("'use strict';\nfunction render() { return typeof this; }", window, document, {});
        expect((b as any)()).toBe("undefined");
    });

    it("keeps window, document and d3 as handed", () => {
        const d3 = { tag: "d3" };
        const fn = compileRenderFn("function render() { return [window === w, document === doc, d3.tag].join(','); }",
            window, document, d3);
        (globalThis as any).w = window; (globalThis as any).doc = document;
        try { expect((fn as any)()).toBe("true,true,d3"); } finally { delete (globalThis as any).w; delete (globalThis as any).doc; }
    });
});
