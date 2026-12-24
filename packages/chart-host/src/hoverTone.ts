// THE MARK UNDER THE POINTER MOVES AWAY FROM THE PAGE, NEVER TOWARD IT. Every host brightened it by a tenth, whatever the page: on a white
// page a map's palest area, the lowest value there is, went almost white just when the reader pointed at it. So the shade depends on the
// page: a little darker on a light one, a little brighter on a dark one. A filter only, never a stroke: a stroke's width is the flow in a
// Sankey ribbon. A brightness and no tint, so a mark keeps its hue.

import { relativeLuminance, toRGBA } from "./labelContrast";

/** On the chart's container while the page behind it is dark. */
export const DARK_PAGE_CLASS = "lch-dark-page";
export const MARK_HOVER_FILTER = "brightness(0.9) drop-shadow(0 0 1.5px rgba(0,0,0,0.6))";
export const MARK_HOVER_FILTER_DARK = "brightness(1.15) drop-shadow(0 0 1.5px rgba(255,255,255,0.6))";

/** Whether a chart is drawn on a dark page: by the first of these colors that is opaque, else by its text, which is light on a dark page.
 *  Nothing readable means light, as every host assumed until now. */
export function isDarkPage(backgrounds: ReadonlyArray<string | null | undefined>, text?: string | null): boolean {
    const lum = (raw: string | null | undefined) => { const c = raw ? toRGBA(raw) : null; return c && c[3] >= 1 ? relativeLuminance([c[0], c[1], c[2]]) : null; };
    for (const b of backgrounds) { const l = lum(b); if (l !== null) return l < 0.18; }   // 0.18: black and white text read equally well
    const ink = lum(text);
    return ink !== null && ink > 0.5;
}

/** Marks the container for the page it is on. Never throws. */
export function markPageTone(container: Element | null | undefined, backgrounds: ReadonlyArray<string | null | undefined>, text?: string | null): void {
    try { container?.classList?.toggle(DARK_PAGE_CLASS, isDarkPage(backgrounds, text)); } catch { /* a frozen element keeps the light rule */ }
}
