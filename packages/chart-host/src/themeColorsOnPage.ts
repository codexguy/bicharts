import { deltaEHex } from "./deltaE";
import { compositeOver, contrastRatio, relativeLuminance, toRGBA } from "./labelContrast";

// A THEME COLOR THE PAGE NEARLY HIDES. A theme's colors are chosen for one page. The same dark blue on a navy page reaches a
// contrast of 1.2, and the bars drawn in it can't be found. A chart gets a stronger version of such a color, in the same hue.
//
// A theme is the author's choice, so this changes as little as it can: only a color under THEME_COLOR_HIDDEN, never on a white
// page, and never in high contrast, whose colors the reader's system picked. Every other color comes back as it was given.

/** Under this contrast with the page, a theme color counts as hidden and is changed. */
export const THEME_COLOR_HIDDEN = 2;
/** What a changed color reaches: the contrast a mark needs. */
export const THEME_COLOR_TARGET = 3;
/** A page this close to white is a white page. */
export const WHITE_PAGE_MAX_CONTRAST = 1.1;
/** A changed color stays this far (CIEDE2000) from the palette's first ten, or as far as it was when that is less. Few charts reach
 *  the colors after them, so from those half of it is enough: a yellow isn't turned brown to stay clear of a fifteenth color. */
const KEEP_APART = 10;
const LEAD = 10;

export interface ThemeColorsInput {
    palette?: string[] | null;
    themeAccent?: string | null;
    backgroundColor?: string | null;
    themeBg?: string | null;
    isHighContrast?: boolean | null;
}

type Oklch = { L: number; C: number; h: number };

const toLinear = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const toByte = (v: number) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));

// OKLCH and not CIE L*a*b*: a blue lightened in L*a*b* turns purple, and the hue is what must stay.
function toOklch([r8, g8, b8]: readonly number[]): Oklch {
    const r = toLinear(r8), g = toLinear(g8), b = toLinear(b8);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return { L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, C: Math.hypot(A, B), h: Math.atan2(B, A) };
}

/** The color of this lightness and hue, with as much of the chroma as a screen can show. */
function fromOklch(c: Oklch): [number, number, number] {
    for (let C = c.C; ; C = C > 0.002 ? C * 0.96 : 0) {
        const A = C * Math.cos(c.h), B = C * Math.sin(c.h);
        const l = (c.L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (c.L - 0.1055613458 * A - 0.0638541728 * B) ** 3,
            s = (c.L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
        const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
        if (C === 0 || lin.every(v => v > -0.0005 && v < 1.0005))
            return lin.map(v => toByte(Math.max(0, Math.min(1, v)))) as [number, number, number];
    }
}

const hexOf = (rgb: readonly number[]) => "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join("");

/** The page a chart is drawn on: its own background over the theme's, over white. */
function pageOf(p: ThemeColorsInput): [number, number, number] {
    let page: [number, number, number] = [255, 255, 255];
    for (const c of [p.themeBg, p.backgroundColor]) { const v = toRGBA(c); if (v) page = compositeOver(v, page); }
    return page;
}

let memoKey = "", memo: { palette: string[] | null; themeAccent: any } | null = null;   // null: nothing changed; a null palette: only the accent did

/** The palette and the accent a chart is handed. Both come back as they were given when the page hides neither. A changed palette is
 *  one array for every caller with the same input: don't edit it. */
export function themeColorsOnPage<T extends ThemeColorsInput>(p: T): { palette: T["palette"]; themeAccent: T["themeAccent"] } {
    const same = { palette: p.palette, themeAccent: p.themeAccent };
    if (p.isHighContrast) return same;
    const page = relativeLuminance(pageOf(p));
    if (contrastRatio(page, 1) <= WHITE_PAGE_MAX_CONTRAST) return same;
    const given = Array.isArray(p.palette) ? p.palette : [];
    const key = JSON.stringify([page, given, p.themeAccent]);
    const answer = () => memo ? { palette: (memo.palette ?? p.palette) as T["palette"], themeAccent: memo.themeAccent } : same;
    if (key === memoKey) return answer();

    const solid = (c: unknown) => { const v = typeof c === "string" ? toRGBA(c) : null; return v && v[3] === 1 ? v.slice(0, 3) : null; };
    const against = (rgb: readonly number[]) => contrastRatio(relativeLuminance([rgb[0], rgb[1], rgb[2]]), page);
    const colors = new Map<string, number[]>();
    for (const c of [...given, p.themeAccent]) { const v = solid(c); if (v) colors.set(hexOf(v), v); }
    const order = [...colors.keys()], now = new Map<string, string>();
    colors.forEach((rgb, hex) => { if (against(rgb) >= THEME_COLOR_HIDDEN) now.set(hex, hex); });
    const kept = now.size;
    // Toward black or white, whichever the page leaves more room to. A gray page has room on both sides, so there a color that would
    // end up like another goes the other way.
    const more = contrastRatio(page, 1) < contrastRatio(page, 0) ? -0.01 : 0.01;
    colors.forEach((rgb, hex) => {
        if (now.has(hex)) return;
        const c = toOklch(rgb);
        let best = hex, room = -1;   // room 1: it can be told from every other color
        for (const step of [more, -more]) for (let L = c.L; room < 1 && L >= 0 && L <= 1; L += step) {
            const to = fromOklch({ L, C: c.C, h: c.h });
            if (against(to) < THEME_COLOR_TARGET) continue;
            const h = hexOf(to);
            let r = 1;
            now.forEach((drawn, was) => {
                const want = order.indexOf(was) < LEAD ? KEEP_APART : KEEP_APART / 2;
                r = Math.min(r, deltaEHex(h, drawn) / Math.min(want, deltaEHex(hex, was)));
            });
            if (r > room) { best = h; room = r; }
        }
        now.set(hex, best);
    });
    memoKey = key;
    if (kept === colors.size) { memo = null; return same; }
    const drawn = <C>(c: C): C => { const v = solid(c); const to = v && now.get(hexOf(v)); return to && to !== hexOf(v!) ? (to as unknown as C) : c; };
    const palette = given.some(c => drawn(c) !== c) ? given.map(drawn) : null;
    memo = { palette, themeAccent: drawn(p.themeAccent) };
    return answer();
}
