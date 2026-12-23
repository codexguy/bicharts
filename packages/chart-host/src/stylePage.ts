// A STYLE'S BACKGROUND AND TEXT COLOR, PAINTED BY THE HOST.
//
// An account's style can name one color as the background and one as the text. The server writes them on a header line of
// the chart's code (STYLE_PAGE_STAMP), as it writes the keyboard stamp, so the two colors travel with the code into every
// host and a saved chart keeps the ones it was made with. The chart's code does nothing about them: the host paints the
// chart's own area and hands the chart the same two colors as its background and its ink, so everything measured or drawn
// against those (gridlines, axes, labels, notes, the lasso, the label pass) follows without a second rule.
//
// WHAT WINS OVER THE STYLE. High contrast: no part of the line applies. A background the reader set on this chart
// (backgroundPinned): it stays, and the style's text color is used only if it can be read there.
//
// TEXT IS NEVER LEFT UNREADABLE. A text color under STYLE_INK_MIN_CONTRAST against the background really drawn on is not
// used; the host's own is, if it reads there, else dark or light text.
//
// A host from before this module reads the line as a comment and draws on its own background.

import { compositeOver, contrastRatio, relativeLuminance, toRGBA, DARK_TEXT, LIGHT_TEXT } from "./labelContrast";

export const STYLE_PAGE_STAMP = "// bic:style-page";
const STAMP_RE = /^[ \t]*\/\/[ \t]*bic:style-page\b(.*)$/;
const PART_RE = /\b(bg|ink)=(#[0-9a-f]{6})\b/gi;
/** How many lines from the top the line may sit, as for the keyboard stamp: a host writes its own header above the code. */
const STAMP_HEAD_LINES = 12;

/** The lowest contrast text may have against its background (WCAG AA for body text). */
export const STYLE_INK_MIN_CONTRAST = 4.5;
/** The lowest contrast the host's accent may keep against the style's background (WCAG's floor for a graphic). */
export const STYLE_ACCENT_MIN_CONTRAST = 3;

/** On an element while its background is the style's: the color, for a picture of the chart to be drawn on. */
export const STYLE_PAGE_ATTR = "data-lch-page-bg";

/** The colors the line carries, as #RRGGBB. At least one is set. */
export interface StylePage {
    background: string | null;
    ink: string | null;
}

/** The style's page colors in the code's header, or null when it names none. */
export function readStylePage(code: unknown): StylePage | null {
    if (typeof code !== "string" || !code) return null;
    let start = 0;
    for (let n = 0; n < STAMP_HEAD_LINES && start <= code.length; n++) {
        const end = code.indexOf("\n", start);
        const line = code.slice(start, end < 0 ? code.length : end).replace(/\r$/, "");
        const m = STAMP_RE.exec(line);
        if (m) {
            let background: string | null = null, ink: string | null = null;
            for (const p of m[1].matchAll(PART_RE)) {
                if (p[1].toLowerCase() === "bg") background ??= p[2].toUpperCase();
                else ink ??= p[2].toUpperCase();
            }
            return background || ink ? { background, ink } : null;
        }
        if (end < 0) break;
        start = end + 1;
    }
    return null;
}

/** What the host would draw with if the style named no page colors. */
export interface StylePageHost {
    isHighContrast?: boolean;
    /** The reader chose this chart's background themselves. */
    backgroundPinned?: boolean;
    backgroundColor?: string;
    themeBg?: string;
    themeFg?: string;
    themeAccent?: string;
}

export interface StylePageInForce {
    /** The color to paint the chart's own area with; null when the host's background stays. */
    paint: string | null;
    /** The options to draw with, over the host's own. */
    options: { backgroundColor?: string; themeBg?: string; themeFg?: string; themeAccent?: string };
    /** True when the style names a text color that can't be read here, so another one is used. */
    inkReplaced: boolean;
}

const over = (color: string | null | undefined, under: [number, number, number]): [number, number, number] | null => {
    const c = toRGBA(color);
    return c && c[3] > 0 ? compositeOver(c, under) : null;
};
const contrast = (color: string | null | undefined, bg: [number, number, number]): number => {
    const c = over(color, bg);
    return c ? contrastRatio(relativeLuminance(c), relativeLuminance(bg)) : 0;
};

/** What a style's page colors come to in this host, or null when nothing changes. Pure. */
export function stylePageInForce(page: StylePage | null | undefined, host: StylePageHost): StylePageInForce | null {
    if (!page || host.isHighContrast) return null;
    const paint = page.background && !host.backgroundPinned ? page.background : null;
    // The background really drawn on: the style's, else the host's own over its theme's, over white.
    const theme = over(host.themeBg, [255, 255, 255]) ?? [255, 255, 255];
    const bg = over(paint, theme) ?? over(host.backgroundColor, theme) ?? theme;
    const inkReads = contrast(page.ink, bg) >= STYLE_INK_MIN_CONTRAST;
    const inkReplaced = !!page.ink && !inkReads;
    if (!paint) return inkReads ? { paint: null, options: { themeFg: page.ink! }, inkReplaced } : null;
    const ink = inkReads ? page.ink!
        : contrast(host.themeFg, bg) >= STYLE_INK_MIN_CONTRAST ? host.themeFg!
        : contrast(DARK_TEXT, bg) >= contrast(LIGHT_TEXT, bg) ? DARK_TEXT : LIGHT_TEXT;
    const options: StylePageInForce["options"] = { backgroundColor: paint, themeBg: paint, themeFg: ink };
    // The host picked its accent for its own background; where it can't be seen on the style's, the ink stands in.
    if (host.themeAccent && contrast(host.themeAccent, bg) < STYLE_ACCENT_MIN_CONTRAST) options.themeAccent = ink;
    return { paint, options, inkReplaced };
}

/** The style's background a chart is painted on, read from the chart's element or anything inside it; null when it has none. */
export function stylePageBackgroundOf(el: Element | null | undefined): string | null {
    try { return el?.closest?.(`[${STYLE_PAGE_ATTR}]`)?.getAttribute(STYLE_PAGE_ATTR) || null; } catch { return null; }
}

/** Paints a chart's own element and gives back what the page had there when the style lets go of it. */
export interface StylePagePainter {
    paint(color: string | null): void;
}

export function stylePagePainter(el: HTMLElement): StylePagePainter {
    let was: string | null = null;   // the page's own value, while the style's is on the element
    let wrote = "";
    return {
        paint(color) {
            try {
                // Somebody else set it since: theirs stands, and it is what comes back later.
                if (was !== null && el.style.backgroundColor !== wrote) was = null;
                if (color) {
                    if (was === null) was = el.style.backgroundColor;
                    el.style.backgroundColor = color;
                    wrote = el.style.backgroundColor;   // as the browser spells it
                    el.setAttribute(STYLE_PAGE_ATTR, color);
                } else {
                    if (was !== null) el.style.backgroundColor = was;
                    was = null;
                    el.removeAttribute(STYLE_PAGE_ATTR);
                }
            } catch { /* a frozen element keeps its own background */ }
        },
    };
}
