// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { BicChart } from "../src/react";
import { STOPPED_TEXT, stoppedText } from "../src/stoppedNote";
import { HOST_TEXT_CATALOGS } from "../src/strings";

// A chart that stops itself on a page with no handler of its own says why in its own place: nothing reaches React, so one chart whose
// data lost a column doesn't take the page with it.

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const STOPS = `
function render(container, data, options) {
  container.appendChild(container.ownerDocument.createElement("div"));
  if (!data.columns.some(c => c.name === "Revenue")) throw new Error('INVALID:column "Revenue" not found');
  const p = container.ownerDocument.createElement("p"); p.textContent = "drawn"; container.appendChild(p);
}`;
const LACKS = { columns: [{ name: "Region" }], rows: [["East"]] } as any;
const HAS = { columns: [{ name: "Region" }, { name: "Revenue" }], rows: [["East", 1]] } as any;
const D3 = {};

let el: HTMLDivElement, root: Root, uncaught: unknown[], warn: any;
beforeEach(() => {
    el = document.createElement("div"); document.body.appendChild(el); uncaught = [];
    root = createRoot(el, { onUncaughtError: (e: unknown) => { uncaught.push(e); } });
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(async () => { await act(async () => root.unmount()); el.remove(); warn.mockRestore(); });

const draw = async (props: any) => {
    await act(async () => { root.render(createElement(BicChart, { code: STOPS, d3: D3, ...props })); });
    await act(async () => { await import("../src/stoppedNote"); await new Promise(r => setTimeout(r, 0)); });
};
const notes = () => [...el.querySelectorAll(".bic-chart-stopped")];

describe("<BicChart> on a chart that stops itself, with no handler", () => {
    it("says why in the chart's place, and nothing reaches React", async () => {
        await draw({ data: LACKS });
        expect(uncaught).toEqual([]);
        expect(notes().map(n => n.textContent)).toEqual([`This chart can't draw the current data: column "Revenue" not found.`]);
        expect(notes()[0].getAttribute("role")).toBe("status");
        expect(warn.mock.calls.flat().join(" ")).toContain('column "Revenue" not found');
    });

    it("the next draw takes the sentence away, and a second stop says it once", async () => {
        await draw({ data: LACKS });
        await draw({ data: { ...LACKS, rows: [["West"]] } });
        expect(notes()).toHaveLength(1);
        await draw({ data: HAS });
        expect(notes()).toHaveLength(0);
        expect(el.textContent).toContain("drawn");
    });

    it("the page's language words it, right to left where that is how it reads", async () => {
        await draw({ data: LACKS, options: { cultureCode: "ar-EG" } });
        expect(notes()[0].textContent).toContain("لا يمكن لهذا المخطط");
        expect((notes()[0] as HTMLElement).dir).toBe("rtl");
    });

    it("the page's own words take its place, as a text, a function or nothing at all", async () => {
        await draw({ data: LACKS, stoppedMessage: "Ask Finance for this one ({reason}).", options: { cultureCode: "ar" } });
        expect(notes()[0].textContent).toBe('Ask Finance for this one (column "Revenue" not found).');
        expect((notes()[0] as HTMLElement).dir).toBe("auto");
        await draw({ data: { ...LACKS }, stoppedMessage: (r: string) => r.toUpperCase() });
        expect(notes().map(n => n.textContent)).toEqual(['COLUMN "REVENUE" NOT FOUND']);
        await draw({ data: { ...LACKS }, stoppedMessage: () => { throw new Error("the page's own fault"); } });
        expect(notes()[0].textContent).toContain("This chart can't draw the current data");
        await draw({ data: { ...LACKS }, stoppedMessage: "" });
        expect(notes()).toHaveLength(0);
        expect(uncaught).toEqual([]);
    });

    it("any other error still reaches React", async () => {
        let thrown: unknown = null;
        try { await draw({ data: LACKS, code: `function render() { throw new Error("x is not a function"); }` }); } catch (e) { thrown = e; }
        expect(notes()).toHaveLength(0);
        expect([thrown, ...uncaught].filter(Boolean).length).toBeGreaterThanOrEqual(1);
    });

    it("a page's own handler is called once, and no sentence is drawn", async () => {
        const seen: string[] = [];
        await draw({ data: LACKS, onInvalidSentinel: (i: any) => seen.push(i.reason) });
        expect(seen).toEqual(['column "Revenue" not found']);
        expect(notes()).toHaveLength(0);
    });
});

describe("the sentence", () => {
    it("is worded in every language the package has, with the reason in it", () => {
        expect(Object.keys(STOPPED_TEXT).sort()).toEqual(Object.keys(HOST_TEXT_CATALOGS).sort());
        for (const [lang, text] of Object.entries(STOPPED_TEXT)) expect(text.split("{reason}"), lang).toHaveLength(2);
    });

    it("doesn't end twice when the reason ends itself", () => {
        expect(stoppedText("Too few points.").text).toBe("This chart can't draw the current data: Too few points.");
        expect(stoppedText("Too few points.", "de-DE").text).toBe("Dieses Diagramm kann die aktuellen Daten nicht zeichnen: Too few points.");
        expect(stoppedText("Too few points.", "xx").lang).toBe("en");
    });
});
