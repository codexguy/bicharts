// A BROWSER THAT FORCES ITS COLORS, WHEN NOBODY TOLD THE CHART.
//
// In a high contrast mode the browser repaints the page in the reader's own colors, but leaves an SVG chart's fills and text
// as they are. A page that knows says so (isHighContrast) and names its colors. A page that says nothing went black behind a
// chart still drawing the dark text it was given for a white page, and nothing on it could be read. So where the caller says
// nothing, the host asks the browser, and draws with the page and text colors the browser really uses.
//
// The caller's own page and text colors don't count then: they are the ones the browser painted over. Its word on
// isHighContrast does, true or false. A part of a page that opted out (forced-color-adjust: none) kept its colors, and so
// does the chart in it.

import type { ResolveOptionsInput } from "./defaults";
import { contrastRatio, relativeLuminance, toRGBA } from "./labelContrast";
import { themeColorsOnPage } from "./themeColorsOnPage";

/** The browser's own colors, as #rrggbb. */
export interface ForcedColors { page: string; ink: string; accent: string; }

const FORCED = "(forced-colors: active)";
/** On the hidden element the system colors are read from. */
const PROBE_ATTR = "data-lch-system-colors";
/** The lowest contrast an accent may have against the page (WCAG's floor for a graphic). */
const ACCENT_MIN_CONTRAST = 3;

const hex = (color: string): string | null => {
    const c = toRGBA(color);
    return c && c[3] >= 1 ? "#" + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, "0")).join("") : null;
};
const contrast = (a: string, b: string): number => {
    const lum = (h: string) => { const [r, g, b] = toRGBA(h)!; return relativeLuminance([r, g, b]); };
    return contrastRatio(lum(a), lum(b));
};

/** The colors the browser forces on this element's page; null when it forces none there, or can't be asked. Never throws. */
export function forcedColorsOn(el: Element): ForcedColors | null {
    let probe: HTMLElement | null = null;
    try {
        const doc = el.ownerDocument, win = doc.defaultView;
        if (!win || win.matchMedia?.(FORCED)?.matches !== true) return null;
        if (win.getComputedStyle(el).getPropertyValue("forced-color-adjust").trim() === "none") return null;
        probe = doc.createElement("span");
        probe.setAttribute(PROBE_ATTR, "");
        probe.setAttribute("aria-hidden", "true");
        probe.style.cssText = "display:none;color:CanvasText;background-color:Canvas;outline-color:Highlight";
        (doc.body ?? doc.documentElement).appendChild(probe);
        const cs = win.getComputedStyle(probe);
        const page = hex(cs.backgroundColor), ink = hex(cs.color), accent = hex(cs.outlineColor);
        if (!page || !ink) return null;
        return { page, ink, accent: accent && contrast(accent, page) >= ACCENT_MIN_CONTRAST ? accent : ink };
    } catch { return null; } finally { try { probe?.remove(); } catch { /* it was never put in */ } }
}

/** Did the caller say whether this is high contrast? */
export const saysHighContrast = (input: ResolveOptionsInput): boolean => input.isHighContrast != null;

/**
 * The caller's options with the browser's colors in force. What the caller chose for the page that was painted over goes: a map's
 * land gets the shared default for the page there is now (defaults.ts), and a card takes the page's own color. The palette stays
 * the caller's, because the browser picks none for a chart, but a color this page nearly hides is made stronger here: the pass that
 * does it (themeColorsOnPage.ts) stands back once high contrast is said, as it must for a caller that picked for it.
 */
export function withForcedColors(input: ResolveOptionsInput, forced: ForcedColors | null): ResolveOptionsInput {
    if (!forced) return input;
    const colors = { backgroundColor: forced.page, themeBg: forced.page, themeFg: forced.ink, themeAccent: forced.accent };
    const { palette } = themeColorsOnPage({ palette: input.palette, ...colors });
    return { ...input, ...colors, palette, isHighContrast: true, geoLandColor: undefined, geoNoDataColor: undefined,
        cardBackgroundColor: input.cardBackgroundColor ? forced.page : input.cardBackgroundColor };
}

// ON PAPER. A printed page leaves backgrounds out and keeps the text's color, so a chart drawn for a black page would print white
// text on white paper. The chart's own box is printed with the page color it was drawn on, also where the page gave it a color of its own:
// the browser has painted over that one. On screen nothing is painted.
export const FORCED_PAGE_ATTR = "data-lch-forced-page";
const FORCED_PAGE_VAR = "--lch-forced-page";
export const forcedPrintRule = (box: string): string =>
    `@media print { ${box}[${FORCED_PAGE_ATTR}] { background-color: var(${FORCED_PAGE_VAR}) !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; } }`;

/** Notes on the chart's element which page color it is drawn on, for the rule above; null takes the note off. */
export function noteForcedPage(el: HTMLElement, forced: ForcedColors | null): void {
    try {
        if (forced) { el.setAttribute(FORCED_PAGE_ATTR, ""); el.style.setProperty(FORCED_PAGE_VAR, forced.page); }
        else if (el.hasAttribute(FORCED_PAGE_ATTR)) { el.removeAttribute(FORCED_PAGE_ATTR); el.style.removeProperty(FORCED_PAGE_VAR); }
    } catch { /* a frozen element prints as it is */ }
}

export const sameForcedColors = (a: ForcedColors | null, b: ForcedColors | null): boolean =>
    a === b || (!!a && !!b && a.page === b.page && a.ink === b.ink && a.accent === b.accent);

// WATCHING THE BROWSER WITHOUT HOLDING ON TO A CHART. A listener on a media query lives as long as the page, and what it reaches
// lives as long as it does: charts taken off a page without destroy() would all stay in memory. So each window has one pair of
// listeners, which knows its charts' elements weakly; what to do is kept on the element, and goes with it.
const SLOT = "__lchForcedColors";
interface Watch { els: Set<WeakRef<Element>>; stop(): void; }
const watches = new WeakMap<Window, Watch>();

/** Drops the elements that are gone, and the listeners with the last of them. */
function tidy(win: Window, watch: Watch): void {
    for (const ref of [...watch.els]) { const el = ref.deref(); if (!el || !(el as any)[SLOT]) watch.els.delete(ref); }
    if (!watch.els.size) { watch.stop(); watches.delete(win); }
}

function startWatch(win: Window): Watch {
    const els = new Set<WeakRef<Element>>(), stops: (() => void)[] = [];
    const watch: Watch = { els, stop() { for (const s of stops.splice(0)) { try { s(); } catch { /* already gone */ } } } };
    const changed = () => {
        tidy(win, watch);
        for (const ref of [...els]) {
            const el = ref.deref();
            // One that isn't on the page is drawn with the colors of the day when it is drawn next.
            if (el?.isConnected) { try { (el as any)[SLOT]?.(); } catch { /* one chart's failure is not the next one's */ } }
        }
    };
    for (const query of [FORCED, "(prefers-color-scheme: dark)"]) {
        try {
            const list = win.matchMedia(query);
            if (typeof list?.addEventListener !== "function") continue;
            list.addEventListener("change", changed);
            stops.push(() => list.removeEventListener("change", changed));
        } catch { /* a browser that can't be watched draws as it was asked to */ }
    }
    return watch;
}

/**
 * Calls back when the reader may have switched the mode, for the newest chart on this element; returns the way to stop. The light or
 * dark question is watched too: a change from one high contrast theme to another leaves the first answer at yes. Two themes that
 * are both light, or both dark, give no event at all, and are picked up at the next draw.
 */
export function watchForcedColors(el: Element, changed: () => void): () => void {
    try {
        const win = el.ownerDocument.defaultView;
        if (!win || typeof win.matchMedia !== "function" || typeof WeakRef !== "function") return () => { /* nothing to stop */ };
        let watch = watches.get(win);
        const known = !!(el as any)[SLOT];
        (el as any)[SLOT] = changed;
        if (watch) tidy(win, watch);
        watch = watches.get(win);
        if (!watch) watches.set(win, watch = startWatch(win));
        if (!known) watch.els.add(new WeakRef(el));
        return () => {
            if ((el as any)[SLOT] !== changed) return;     // a later chart on this element has it now
            delete (el as any)[SLOT];
            const w = watches.get(win);
            if (w) tidy(win, w);
        };
    } catch { return () => { /* a frozen element is drawn as it was asked to */ }; }
}
