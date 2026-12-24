import { describe, it, expect } from "vitest";
import { themeColorsOnPage, THEME_COLOR_HIDDEN, THEME_COLOR_TARGET } from "../src/themeColorsOnPage";
import { resolveOptions } from "../src/defaults";
import { autoRampMinStep, resolveAutoColorScale } from "../src/autoRamp";
import { contrastRatio, relativeLuminance, toRGBA } from "../src/labelContrast";
import { deltaEHex, hexToLab } from "../src/deltaE";

const PBI = ["#118dff", "#12239e", "#e66c37", "#6b007b", "#e044a7", "#744ec2", "#d9b300", "#d64550", "#0066c4", "#3e4472",
    "#ae826f", "#ae00c8", "#a97b98", "#7e6ca4", "#8c7400", "#a9252f", "#3d5254", "#4b7a57", "#52a2b7", "#1116ff"];
const lum = (c: string) => { const [r, g, b] = toRGBA(c)!; return relativeLuminance([r, g, b]); };
const K = (a: string, b: string) => contrastRatio(lum(a), lum(b));
const on = (page: string, palette: string[] = PBI) => themeColorsOnPage({ palette, backgroundColor: page }).palette!;
/** The nearest two of a set. */
const nearest = (set: string[]) => Math.min(...set.flatMap((a, i) => set.slice(i + 1).map(b => deltaEHex(a, b))));

describe("themeColorsOnPage - a theme color the page nearly hides", () => {
    it("makes a hidden color stronger, and only a hidden one", () => {
        for (const page of ["#F4F1EA", "#E6E6E6", "#A0A0A0", "#0B1F3A", "#1B1B1B", "#000000"]) {
            const got = on(page);
            PBI.forEach((c, i) => {
                if (K(c, page) >= THEME_COLOR_HIDDEN) expect(got[i], `${c} on ${page}`).toBe(c);
                else expect(K(got[i], page), `${c} on ${page} became ${got[i]}`).toBeGreaterThanOrEqual(THEME_COLOR_TARGET);
            });
        }
        expect(on("#0B1F3A")[1]).not.toBe("#12239e");   // the dark blue on navy, at 1.4
        expect(on("#F4F1EA").filter((c, i) => c !== PBI[i])).toHaveLength(1);   // on cream, the yellow alone
    });

    it("never touches a white page, high contrast, or a palette with nothing hidden", () => {
        for (const page of ["#ffffff", "#FAFAFA", "#F5F5F5", "white", "", "transparent"]) expect(on(page), page).toBe(PBI);
        expect(themeColorsOnPage({ palette: PBI }).palette).toBe(PBI);
        const hc = { palette: ["#000033"], themeAccent: "#000033", backgroundColor: "#000000", isHighContrast: true };
        expect(themeColorsOnPage(hc)).toEqual({ palette: hc.palette, themeAccent: hc.themeAccent });
        const readable = ["#118dff", "#e66c37"];
        expect(on("#0B1F3A", readable)).toBe(readable);
        expect(on("#0B1F3A", ["not a color", "#12239e"])[0]).toBe("not a color");
        expect(themeColorsOnPage({ backgroundColor: "#0B1F3A" })).toEqual({ palette: undefined, themeAccent: undefined });
    });

    it("keeps the hue, and the first ten colors apart", () => {
        const hue = (c: string) => { const l = hexToLab(c)!; return Math.atan2(l.b, l.a) * 180 / Math.PI; };
        for (const page of ["#F4F1EA", "#A0A0A0", "#0B1F3A", "#1B1B1B", "#000000"]) {
            const got = on(page);
            expect(nearest(got.slice(0, 10)), page).toBeGreaterThanOrEqual(10);
            expect(nearest(got), page).toBeGreaterThanOrEqual(5);
            got.slice(0, 8).forEach((c, i) => {
                const turn = Math.abs(((hue(c) - hue(PBI[i]) + 540) % 360) - 180);
                expect(turn, `${PBI[i]} on ${page} became ${c}`).toBeLessThan(25);
            });
        }
        expect(new Set(on("#0B1F3A", ["#12239e", "#12239e"])).size).toBe(1);   // one color given twice stays one color
    });

    it("reads any page the way it is painted, and always ends readable", () => {
        const navy = on("#0B1F3A");
        expect(on("rgb(11, 31, 58)")).toEqual(navy);
        expect(themeColorsOnPage({ palette: PBI, backgroundColor: "transparent", themeBg: "#0B1F3A" }).palette).toEqual(navy);
        for (let g = 0; g < 256; g += 5) for (const page of [`rgb(${g},${g},${g})`, `rgb(${g},${(g * 7) % 256},${(g * 3) % 256})`]) {
            if (K("#ffffff", page) <= 1.1) continue;
            on(page).forEach((c, i) => expect(K(c, page), `${PBI[i]} on ${page} became ${c}`).toBeGreaterThanOrEqual(THEME_COLOR_HIDDEN));
        }
    });

    it("leaves an automatic color scale in order: its low end is always the one nearer the page", () => {
        for (const page of ["#F4F1EA", "#E6E6E6", "#A0A0A0", "#0B1F3A", "#1B1B1B", "#000000"]) for (const accent of PBI.slice(0, 8)) {
            const { low, high } = resolveAutoColorScale({ palette: [accent], backgroundColor: page });
            expect(K(high, page), `${accent} on ${page}: ${low} to ${high}`).toBeGreaterThan(K(low, page));
            expect(autoRampMinStep(low, high, page), `${accent} on ${page}`).toBeGreaterThanOrEqual(2.3);
        }
        // the ends a reader picked are theirs
        const o = resolveOptions({ palette: PBI, backgroundColor: "#0B1F3A", colorScaleLow: "#12239e", colorScaleHigh: "#6b007b" });
        expect([o.colorScaleLow, o.colorScaleHigh]).toEqual(["#12239e", "#6b007b"]);
    });

    it("reaches every chart: the palette, the accent and the automatic color scale it is handed", () => {
        const o = resolveOptions({ palette: ["#12239e", "#e66c37"], themeAccent: "#12239e", backgroundColor: "#0B1F3A" });
        expect(K(o.palette[0], "#0B1F3A")).toBeGreaterThanOrEqual(THEME_COLOR_TARGET);
        expect(o.themeAccent).toBe(o.palette[0]);
        expect(o.palette[1]).toBe("#e66c37");
        expect(K(o.colorScaleAutoHigh!, "#0B1F3A")).toBeGreaterThanOrEqual(THEME_COLOR_TARGET);
        // a host's pickers ask for the scale themselves, and show what the chart draws
        expect(resolveAutoColorScale({ palette: ["#12239e", "#e66c37"], themeAccent: "#12239e", backgroundColor: "#0B1F3A" }).high).toBe(o.colorScaleAutoHigh);
        const white = resolveOptions({ palette: PBI, themeAccent: "#d9b300", backgroundColor: "#ffffff" });
        expect(white.palette).toBe(PBI);
        expect(white.themeAccent).toBe("#d9b300");
    });
});
