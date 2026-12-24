// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createChartHost } from "../src/host";
import { createFilter, bindFilter, payloadRowReader, LINKED_HOVER_CLASS } from "../src/filterScope";
import { MARK_SELECTED_CLASS } from "../src/contract";
import { KEYBOARD_STAMP } from "../src/keyboardMarks";

// A NEGATIVE ROW INDEX NAMES NO ROW, wherever a mark is read. A chart that tags its marks from an `indexOf` writes
// "-1" for a miss. The click, the selection paint, a note's placement and the linked hover each read the attribute
// their own way, and some kept the -1: the click reported a selection no row answers, so marks lit while the page's
// filter never applied. All of them read it through rowIdxsFromMark now.

const NS = "http://www.w3.org/2000/svg";

// One 100x20 rect per tag, stacked from y=100. The tags travel in the first data column.
const CHART = `
function render(container, data, options) {
  const doc = container.ownerDocument;
  const svg = doc.createElementNS("${NS}", "svg");
  svg.setAttribute("data-box", "0,0,400,400");
  container.appendChild(svg);
  data.rows[0][2].split(";").forEach((tag, i) => {
    const m = doc.createElementNS("${NS}", "rect");
    m.setAttribute("class", "d3-mark");
    m.setAttribute("data-row-idx", tag);
    m.setAttribute("data-box", "0," + (100 + i * 20) + ",300,20");
    svg.appendChild(m);
  });
}`;

const COLUMNS = [{ name: "Country" }, { name: "Revenue", isMeasure: true }, { name: "Tags" }];
const rowsTagged = (tags: string[]) => ["AUS", "CHL", "JPN"].map((c, i) => [c, i, tags.join(";")]);

describe("a mark tagged with a negative row index", () => {
    let el: HTMLElement;
    beforeEach(() => {
        // jsdom lays nothing out: an element with data-box="left,top,width,height" reports that box.
        const orig = Element.prototype.getBoundingClientRect;
        vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
            const box = this.getAttribute?.("data-box");
            if (!box) return orig.call(this);
            const [l, t, w, h] = box.split(",").map(Number);
            return { left: l, top: t, width: w, height: h, right: l + w, bottom: t + h, x: l, y: t, toJSON() {} } as DOMRect;
        });
        el = document.createElement("div");
        el.setAttribute("data-box", "0,0,400,400");
        document.body.appendChild(el);
    });
    afterEach(() => { vi.restoreAllMocks(); el.remove(); });

    const mount = (tags: string[], more: Record<string, unknown> = {}) => {
        const seen: number[][] = [];
        const data = { columns: COLUMNS, rows: rowsTagged(tags) } as any;
        const host = createChartHost(el, { code: CHART, d3: {}, data, ...more } as any);
        host.selection.onChange(rows => seen.push(rows.slice()));
        host.render();
        return { host, seen, data };
    };
    const mark = (tag: string) => el.querySelector(`.d3-mark[data-row-idx="${tag}"]`) as Element;
    const click = (m: Element) => m.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    const lit = () => Array.from(el.querySelectorAll(`.${MARK_SELECTED_CLASS}`)).map(m => m.getAttribute("data-row-idx"));

    it("a click on a mark that names only -1 selects nothing and lights nothing", () => {
        const { host, seen } = mount(["-1", "0", "1"]);
        click(mark("-1"));
        expect(seen).toEqual([]);
        expect(host.selection.current ?? []).toEqual([]);
        expect(lit()).toEqual([]);
    });

    it("a click on it leaves the reader's selection as it was", () => {
        const { host, seen } = mount(["-1", "0", "1"]);
        click(mark("1"));
        click(mark("-1"));
        expect(seen).toEqual([[1]]);
        expect(host.selection.current).toEqual([1]);
        expect(lit()).toEqual(["1"]);
    });

    it("a mark tagged -1 and a real row reports the real row, and no other -1 mark lights with it", () => {
        const { seen } = mount(["-1", "0", "-1,1"]);
        click(mark("-1,1"));
        expect(seen).toEqual([[1]]);
        expect(lit()).toEqual(["-1,1"]);
    });

    it("the page's filter holds what the marks show", () => {
        const filter = createFilter("Country");
        const { host, data } = mount(["-1", "0", "1"]);
        const reader = payloadRowReader(() => data);
        const off = bindFilter(host, filter, { ...reader, container: el } as any);
        click(mark("-1"));
        expect(filter.active).toBe(false);
        expect(lit()).toEqual([]);
        click(mark("0"));
        expect(filter.values).toEqual(["AUS"]);
        off.dispose?.();
    });

    it("linked hover reads the first row the mark names, not the -1 before it", () => {
        const filter = createFilter("Country", { hover: true });
        const { host, data } = mount(["-1", "0", "-1,1"]);
        const reader = payloadRowReader(() => data);
        bindFilter(host, filter, { ...reader, container: el } as any);
        mark("-1,1").dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
        const hovered = Array.from(el.querySelectorAll(`.${LINKED_HOVER_CLASS}`)).map(m => m.getAttribute("data-row-idx"));
        expect(hovered).toEqual(["-1,1"]);
    });

    it("the keyboard steps over a mark that names no row", () => {
        mount(["-1", "0", "1"], { code: `${KEYBOARD_STAMP}\n${CHART}` });
        // The first mark with a row is the chart's tab stop; the -1 mark is no stop at all.
        expect([mark("-1"), mark("0"), mark("1")].map(m => m.getAttribute("tabindex"))).toEqual([null, "0", "-1"]);
    });

    it("a note goes to the mark that names only its row: the -1 beside it is not a second row", () => {
        // Both marks carry row 1 and are the same size. "0,1" names two rows; "-1,1" names one.
        mount(["0,1", "-1,1"], { annotations: [{ column: "Country", value: "CHL", label: "1" }] });
        const tops = Array.from(el.querySelectorAll<HTMLElement>(".bic-annotation")).map(b => parseFloat(b.style.top));
        expect(tops).toEqual([120]);
    });
});
