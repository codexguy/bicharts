// @vitest-environment jsdom
// A logo is judged on the background a style paints, not on the one the page around the chart has.
import { describe, it, expect, vi, afterEach } from "vitest";

const asked = vi.hoisted(() => [] as (string | undefined)[]);
vi.mock("../src/logoPlate", () => ({ applyLogoPlates: async (_c: Element, o: { pageBg?: string }) => { asked.push(o.pageBg); return { logos: 1, plated: 0 }; } }));
import { createChartHost } from "../src/index";
import { STYLE_PAGE_STAMP } from "../src/stylePage";

const BODY = `function render(c) { c.innerHTML = '<svg width="600" height="400"><image href="data:image/png;base64,AAAA" x="460" y="10" width="120" height="40"></image></svg>'; }`;
const LIGHT = { backgroundColor: "#ffffff", themeBg: "#ffffff", themeFg: "#111111" };
async function draw(code: string, options: Record<string, unknown>) {
    asked.length = 0;
    const el = document.body.appendChild(document.createElement("div"));
    const host = createChartHost(el, { data: { columns: [{ name: "a" }], rows: [["x"]] }, code, options } as any);
    host.render();
    await vi.waitFor(() => expect(asked.length).toBe(1));
    host.destroy();
    return asked[0];
}
afterEach(() => { document.body.innerHTML = ""; });

describe("the plate behind a logo, in a chart whose style names its background", () => {
    it("is decided on the style's background", async () => {
        expect(await draw(`${STYLE_PAGE_STAMP} bg=#0b2a4a ink=#ffffff\n${BODY}`, LIGHT)).toBe("#0B2A4A");
        expect(await draw(BODY, LIGHT)).toBe("#ffffff");
    });
    it("is decided on the reader's own background when they set one", async () => {
        expect(await draw(`${STYLE_PAGE_STAMP} bg=#0b2a4a ink=#ffffff\n${BODY}`, { ...LIGHT, backgroundPinned: true })).toBe("#ffffff");
    });
});
