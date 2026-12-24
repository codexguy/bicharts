// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { chartPageColor } from "../src/index";

const DARK = "rgb(30, 30, 30)", WHITE = "rgb(255, 255, 255)";
const judged = (html: string, page = DARK) => {
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.replaceChildren(container);
    return chartPageColor(container, page);
};
/** Lays each svg out 100 high and `wide[data-n]` across, in a container 400 across. */
const sizes = (...wide: number[]) => vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const svg = this.tagName === "svg", n = +(this.getAttribute("data-n") ?? 0), left = svg ? 10 * n : 0, width = svg ? wide[n] : 400;
    return { left, top: 0, width, height: 100, right: left + width, bottom: 100 } as DOMRect;
});
afterEach(() => { vi.restoreAllMocks(); });

describe("the color a chart is judged on", () => {
    it("is what the chart paints, on its svg or on the element holding it", () => {
        expect(judged('<svg style="background: #ffffff"><text>a</text></svg>')).toBe(WHITE);
        expect(judged('<div style="background-color: #ffffff"><svg><text>a</text></svg></div>')).toBe(WHITE);
    });
    it("is the page when the chart paints nothing, and the mix when it paints half", () => {
        expect(judged("<svg><text>a</text></svg>")).toBe(DARK);
        expect(judged("<p>no svg</p>")).toBe(DARK);
        expect(judged('<svg style="background: rgba(255, 255, 255, 0.5)"></svg>', "#000000")).toBe("rgb(128, 128, 128)");
    });
    it("reads the paper off the first of several layers of one size", () => {
        expect(judged('<div><svg style="background: #ffffff"></svg><svg></svg></div>')).toBe(WHITE);
    });
    it("never takes one row's band for the whole table's page", () => {
        const cell = "<td><svg><text>a</text></svg></td>", plain = `<tr>${cell}</tr>`.repeat(3);
        expect(judged(`<table><tr style="background: #0b2a4a">${cell}</tr>${plain}</table>`, WHITE)).toBe(WHITE);
        expect(judged(`<table style="background: #fff4e0"><tr style="background: #0b2a4a">${cell}</tr>${plain}</table>`)).toBe("rgb(255, 244, 224)");
    });
    it("takes the svg that fills most of the frame, whatever small one is beside it", () => {
        sizes(40, 300);
        expect(judged('<div><div><svg data-n="0"></svg></div><div><svg data-n="1" style="background: #ffffff"></svg></div></div>')).toBe(WHITE);
    });
    it("takes none of several cards side by side", () => {
        sizes(100, 100, 100);
        expect(judged('<div><svg data-n="0" style="background: #0b2a4a"></svg><svg data-n="1"></svg><svg data-n="2"></svg></div>', WHITE)).toBe(WHITE);
    });
});
