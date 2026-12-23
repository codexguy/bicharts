// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { createChartHost } from "../src/host";
import { KEYBOARD_STAMP, codeHasKeyboardStamp } from "../src/keyboardMarks";
import { readStylePage, stylePageBackgroundOf, stylePageInForce, stylePagePainter, STYLE_PAGE_STAMP } from "../src/stylePage";
import { captureSvgSnapshot } from "../src/snapshot";
import { DARK_TEXT, LIGHT_TEXT } from "../src/labelContrast";

const NAVY = "#0B2A4A", WHITE = "#FFFFFF", CREAM = "#FFF6E0";
const LIGHT_HOST = { backgroundColor: "#ffffff", themeBg: "#ffffff", themeFg: "#1b1b1b" };
const DARK_HOST = { backgroundColor: "#1f1f1f", themeBg: "#1f1f1f", themeFg: "#f3f3f3" };

describe("the header line", () => {
    it("reads both colors, either one alone, and any case", () => {
        expect(readStylePage(`${STYLE_PAGE_STAMP} bg=#0B2A4A ink=#FFFFFF\nfunction render(){}`)).toEqual({ background: NAVY, ink: WHITE });
        expect(readStylePage(`${STYLE_PAGE_STAMP} bg=#0b2a4a\r\nx`)).toEqual({ background: NAVY, ink: null });
        expect(readStylePage(`${STYLE_PAGE_STAMP} ink=#ffffff`)).toEqual({ background: null, ink: WHITE });
    });
    it("is found under the lines other tools write above the code, with the keyboard stamp on either side", () => {
        const both = `// made by a tool\n// second line\n${KEYBOARD_STAMP}\n${STYLE_PAGE_STAMP} bg=${NAVY}\nfunction render(){}`;
        expect(readStylePage(both)?.background).toBe(NAVY);
        expect(codeHasKeyboardStamp(both)).toBe(true);
        const other = `${STYLE_PAGE_STAMP} bg=${NAVY}\n${KEYBOARD_STAMP}\nfunction render(){}`;
        expect(readStylePage(other)?.background).toBe(NAVY);
        expect(codeHasKeyboardStamp(other)).toBe(true);
    });
    it("is nothing without the line, without a color in it, or deep in the code", () => {
        expect(readStylePage("function render(){}")).toBeNull();
        expect(readStylePage(`${STYLE_PAGE_STAMP}`)).toBeNull();
        expect(readStylePage(`${STYLE_PAGE_STAMP} bg=navy ink=url(x)`)).toBeNull();
        expect(readStylePage("\n".repeat(40) + `${STYLE_PAGE_STAMP} bg=${NAVY}`)).toBeNull();
        expect(readStylePage(`const s = "${STYLE_PAGE_STAMP} bg=${NAVY}";`)).toBeNull();
        expect(readStylePage(null)).toBeNull();
    });
});

describe("what the style comes to in a host", () => {
    const page = { background: NAVY, ink: WHITE };
    it("replaces the host's background and ink, on a light host and on a dark one", () => {
        for (const host of [LIGHT_HOST, DARK_HOST]) {
            expect(stylePageInForce(page, host)).toEqual({
                paint: NAVY, options: { backgroundColor: NAVY, themeBg: NAVY, themeFg: WHITE }, inkReplaced: false });
        }
    });
    it("gives way to high contrast altogether", () => {
        expect(stylePageInForce(page, { ...LIGHT_HOST, isHighContrast: true })).toBeNull();
    });
    it("gives way to a background the reader set, and keeps the style's text only where it reads", () => {
        expect(stylePageInForce(page, { ...LIGHT_HOST, backgroundPinned: true })).toBeNull();
        expect(stylePageInForce(page, { backgroundColor: "#102030", themeFg: "#1b1b1b", backgroundPinned: true }))
            .toEqual({ paint: null, options: { themeFg: WHITE }, inkReplaced: false });
    });
    it("never leaves text unreadable: the host's ink where it reads, else dark or light", () => {
        const pale = { background: CREAM, ink: "#F2D680" };
        expect(stylePageInForce(pale, LIGHT_HOST)).toMatchObject({ options: { themeFg: "#1b1b1b" }, inkReplaced: true });
        expect(stylePageInForce(pale, DARK_HOST)).toMatchObject({ options: { themeFg: DARK_TEXT }, inkReplaced: true });
        expect(stylePageInForce({ background: NAVY, ink: null }, LIGHT_HOST)).toMatchObject({ options: { themeFg: LIGHT_TEXT }, inkReplaced: false });
        expect(stylePageInForce({ background: NAVY, ink: null }, {})).toMatchObject({ options: { themeFg: LIGHT_TEXT } });
    });
    it("uses a text color alone over the host's own background, and only where it reads", () => {
        expect(stylePageInForce({ background: null, ink: NAVY }, LIGHT_HOST)).toEqual({ paint: null, options: { themeFg: NAVY }, inkReplaced: false });
        expect(stylePageInForce({ background: null, ink: NAVY }, DARK_HOST)).toBeNull();
    });
    it("reads a see-through host background as the theme's behind it", () => {
        expect(stylePageInForce({ background: null, ink: WHITE }, { backgroundColor: "transparent", themeBg: "#1f1f1f" })?.options.themeFg).toBe(WHITE);
        expect(stylePageInForce({ background: null, ink: WHITE }, { backgroundColor: "", themeBg: "#ffffff" })).toBeNull();
    });
    it("replaces the host's accent only where the style's background hides it", () => {
        expect(stylePageInForce(page, { ...LIGHT_HOST, themeAccent: "#0F3057" })?.options.themeAccent).toBe(WHITE);
        expect(stylePageInForce(page, { ...LIGHT_HOST, themeAccent: "#FFC83D" })?.options.themeAccent).toBeUndefined();
    });
});

describe("the painter", () => {
    it("gives back what the page had, and leaves alone what somebody set since", () => {
        const el = document.createElement("div");
        el.style.backgroundColor = "rgb(1, 2, 3)";
        const p = stylePagePainter(el);
        p.paint(NAVY); p.paint(CREAM); p.paint(null);
        expect(el.style.backgroundColor).toBe("rgb(1, 2, 3)");
        p.paint(NAVY);
        el.style.backgroundColor = "rgb(9, 9, 9)";
        p.paint(null);
        expect(el.style.backgroundColor).toBe("rgb(9, 9, 9)");
    });
});

describe("createChartHost", () => {
    const BODY = "function render(container, data, options) { container.__opts = options; const d = container.ownerDocument.createElement('div'); d.textContent = 'x'; container.appendChild(d); }";
    const DATA = { columns: [{ name: "Country" }, { name: "Revenue" }], rows: [["Brazil", 1], ["Japan", 2]] };
    const hosts: { destroy(): void }[] = [];
    afterEach(() => { while (hosts.length) hosts.pop()!.destroy(); document.body.innerHTML = ""; });
    const draw = (code: string, options: Record<string, unknown>) => {
        const el = document.createElement("div");
        document.body.appendChild(el);
        const host = createChartHost(el, { d3: {} as any, code, data: DATA as any, options: options as any });
        hosts.push(host);
        host.render();
        return { el, host, opts: () => (el as any).__opts };
    };
    it("paints the chart's own element and hands the chart the same colors", () => {
        const { el, opts, host } = draw(`${STYLE_PAGE_STAMP} bg=${NAVY} ink=${WHITE}\n${BODY}`, LIGHT_HOST);
        expect(el.style.backgroundColor).toBe("rgb(11, 42, 74)");
        expect(opts()).toMatchObject({ backgroundColor: NAVY, themeBg: NAVY, themeFg: WHITE });
        expect(document.body.style.backgroundColor).toBe("");
        expect(stylePageBackgroundOf(el.firstElementChild)).toBe(NAVY);   // what a picture of the chart is drawn on
        host.destroy();
        expect(el.style.backgroundColor).toBe("");
        expect(stylePageBackgroundOf(el)).toBeNull();
    });
    it("follows the reader: high contrast, then a background of their own, then back", () => {
        const { el, opts, host } = draw(`${STYLE_PAGE_STAMP} bg=${NAVY} ink=${WHITE}\n${BODY}`, LIGHT_HOST);
        host.setOptions({ isHighContrast: true, backgroundColor: "#000000", themeBg: "#000000", themeFg: "#ffff00" } as any);
        expect(el.style.backgroundColor).toBe("");
        expect(opts()).toMatchObject({ backgroundColor: "#000000", themeFg: "#ffff00" });
        host.setOptions({ isHighContrast: false, ...LIGHT_HOST, backgroundColor: "#FFEEDD", backgroundPinned: true } as any);
        expect(el.style.backgroundColor).toBe("");
        expect(opts()).toMatchObject({ backgroundColor: "#FFEEDD", themeFg: "#1b1b1b" });
        host.setOptions({ ...LIGHT_HOST, backgroundPinned: false } as any);
        expect(el.style.backgroundColor).toBe("rgb(11, 42, 74)");
        expect(opts()).toMatchObject({ backgroundColor: NAVY, themeFg: WHITE });
    });
    it("leaves a chart without the line, and its element, exactly as they were", () => {
        const { el, opts } = draw(BODY, LIGHT_HOST);
        expect(el.style.backgroundColor).toBe("");
        expect(opts()).toMatchObject(LIGHT_HOST);
    });
});

describe("a picture of the chart", () => {
    afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
    const pictured = async (el: HTMLElement, opts = {}): Promise<unknown[]> => {
        const fills: unknown[] = [];
        vi.stubGlobal("Image", class { onload: (() => void) | null = null; set src(_: string) { queueMicrotask(() => this.onload?.()); } });
        const c2d = { fillStyle: "", fillRect() { fills.push(this.fillStyle); }, drawImage() { /* the chart itself */ } };
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(c2d as any);
        vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,AA==");
        expect(await captureSvgSnapshot(el, opts)).toBe("data:image/png;base64,AA==");
        return fills;
    };
    it("is drawn on the style's background, and on white without one", async () => {
        const el = document.createElement("div");
        el.innerHTML = "<svg width='20' height='10'><text>x</text></svg>";
        expect(await pictured(el)).toEqual(["white"]);
        const p = stylePagePainter(el);
        p.paint(NAVY);
        expect(await pictured(el)).toEqual([NAVY]);
        expect(await pictured(el, { background: CREAM })).toEqual([CREAM]);
        p.paint(null);
        expect(await pictured(el)).toEqual(["white"]);
    });
});
