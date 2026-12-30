// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { BicChart, BicChartGroup, useBicFilter, type BicChartProps } from "../src/react";
import { MARKS_INERT_CLASS } from "../src/contract";

// THE ROWS BEHIND A MARK, through React: `rowsBehind` turns it on, and without it a click is as it always was.

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const CODE = `
function render(container, data) {
  var by = {};
  data.rows.forEach(function (r) { (by[r[0]] = by[r[0]] || []).push(r[r.length - 1]); });
  Object.keys(by).forEach(function (k) {
    var m = container.ownerDocument.createElement("div");
    m.className = "d3-mark"; m.setAttribute("data-row-idx", by[k].join(",")); m.setAttribute("data-city", k);
    container.appendChild(m);
  });
}`;
const row = (city: string, n: number, i: number) => [city, n, i];
const DATA = { columns: [{ name: "City", dataType: "String" }, { name: "Revenue", dataType: "Double", isMeasure: true }, { name: "__rowIdx__", dataType: "Int64" }],
               rows: [row("Denver", 1, 0), row("Miami", 2, 1), row("Denver", 3, 2), row("Miami", 4, 3)] };
const D3 = {};
let el: HTMLDivElement, root: Root;
beforeEach(() => { el = document.createElement("div"); document.body.appendChild(el); root = createRoot(el); });
afterEach(async () => { await act(async () => root.unmount()); el.remove(); });

const props = (over: Partial<BicChartProps> = {}) => ({ code: CODE, d3: D3, data: DATA as any, labelContrast: false, ...over }) as BicChartProps;
const loaded = () => act(async () => { await import("../src/reactRows"); await new Promise(r => setTimeout(r, 20)); });
const draw = async (over: Partial<BicChartProps> = {}) => { await act(async () => root.render(createElement(BicChart, props(over)))); await loaded(); };
const click = (city: string) => act(async () => { el.querySelector(`[data-city="${city}"]`)!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: 5, clientY: 5 })); });
const card = () => el.querySelector(".lch-selcard");
const show = () => el.querySelector<HTMLButtonElement>(".lch-selcard-show-rows");
const said = () => el.querySelector(".lch-rows-said")!.textContent;
const list = () => Array.from(el.querySelectorAll(".lch-rows tbody tr")).map(r => r.textContent);

describe("BicChart rowsBehind", () => {
    it("absent: no card, and a chart that selects nothing stays inert", async () => {
        await draw();
        expect(el.querySelector(`.${MARKS_INERT_CLASS}`)).not.toBeNull();
        await draw({ onSelect: () => {} }); await click("Miami");
        expect(card()).toBeNull();
    });
    it("on: a click opens the card, whose rows are the mark's; a page without a sheet promises only what the chart has", async () => {
        await draw({ rowsBehind: true });
        expect(el.querySelector(`.${MARKS_INERT_CLASS}`)).toBeNull();
        await click("Miami");
        await act(async () => show()!.click());
        expect(list()).toEqual(["Miami2", "Miami4"]);
        expect(said()).toBe("All 2 rows the chart has for this mark.");
        expect(el.querySelector(".lch-rows-all, .lch-rows-goto")).toBeNull();
        expect(document.getElementById("lch-selcard-look")).not.toBeNull();
    });
    it("the columns the chart reads come first, the page's order after them", async () => {
        const code = CODE.replace("var by = {};", 'var by = {}, at = data.columns.findIndex(function (c) { return c.name === "City"; });').replace(/r\[0\]/g, "r[at]");
        const data = { columns: [{ name: "Note", dataType: "String" }, { name: "Cost", dataType: "Double", isMeasure: true }, ...DATA.columns],
                       rows: DATA.rows.map(r => ["n", 9, ...r]) };
        await draw({ rowsBehind: true, code, data: data as any }); await click("Miami");
        await act(async () => show()!.click());
        expect(list()).toEqual(["Miamin92", "Miamin94"]);
    });
    it("a page that knows its rows are whole says so, and one whose query sums says that", async () => {
        await draw({ rowsBehind: { complete: true, grain: "row", filteredOut: 0 } }); await click("Miami");
        await act(async () => show()!.click());
        expect(said()).toBe("All 2 rows behind this mark.");
        await draw({ rowsBehind: { grain: "group" } }); await click("Denver");
        await act(async () => show()!.click());
        expect(el.querySelector(".lch-rows-title")!.textContent).toBe("Denver: 2 lines");
    });
    it("a chart whose marks don't together name every row answers a click as before", async () => {
        await draw({ rowsBehind: true, onSelect: () => {}, code: CODE.replace('container.appendChild(m)', 'if (k !== "Denver") container.appendChild(m)') });
        await click("Miami");
        expect(card()).toBeNull();
    });
    it("goes when the mark is clicked again, with new data, and when it is turned off", async () => {
        await draw({ rowsBehind: true }); await click("Miami"); expect(card()).not.toBeNull();
        await click("Miami"); expect(card()).toBeNull();
        await click("Miami"); await draw({ rowsBehind: true, data: { ...DATA, rows: DATA.rows.slice(0, 3) } as any }); expect(card()).toBeNull();
        await click("Denver"); expect(card()).not.toBeNull();
        await draw({ rowsBehind: false, onSelect: () => {} }); expect(card()).toBeNull();
        await click("Denver"); expect(card()).toBeNull();
    });
    it("the page painting the reader's own pick back keeps the card; clearing the filter from the page takes it away", async () => {
        let filter: any;
        function Page() { filter = useBicFilter("City"); return createElement(BicChart, props({ rowsBehind: true, selects: filter })); }
        await act(async () => root.render(createElement(Page))); await loaded();
        await click("Miami");
        expect(card()).not.toBeNull();
        expect(filter.value).toBe("Miami");
        await act(async () => filter.clear());
        expect(card()).toBeNull();
    });
    it("in a group, a pick on a chart a sibling had filtered takes the filter off, and lists that mark's rows of the whole chart", async () => {
        await act(async () => root.render(createElement(BicChartGroup, { rows: DATA.rows.map(r => ({ City: r[0], Revenue: r[1], Half: (r[1] as number) < 3 ? "one" : "two" })), columns: [...DATA.columns.slice(0, 2), { name: "Half", dataType: "String" }] as any,
            children: [createElement(BicChart, props({ key: "a", id: "a", data: undefined, code: CODE.replace("data-city", "data-a") } as any)), createElement(BicChart, props({ key: "b", id: "b", data: undefined, rowsBehind: true } as any))] })));
        await loaded();
        await act(async () => { el.querySelector('[data-a="Miami"]')!.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 5, clientY: 5 })); });
        await click("Miami");
        expect(el.querySelectorAll("[data-city]")).toHaveLength(2);
        await act(async () => show()!.click());
        expect(said()).not.toContain("A filter is on.");
        expect(list()).toEqual(["Miami2one", "Miami4two"]);
    });
});
