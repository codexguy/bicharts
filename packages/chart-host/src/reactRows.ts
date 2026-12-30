// THE ROWS BEHIND A MARK ON A WEB PAGE: the selection card with its "Show rows", mounted by <BicChart rowsBehind>. A module of its own, loaded
// when a chart asks for it, so a page that never lists rows downloads none of it.
//
// Such a page has no sheet to go to, and it can't be asked whether the rows it handed over are all its source has: unless it says so itself,
// the list promises only the rows the chart has.

import { createSelectionCards, type SelectionCards } from "./selectionCardChrome";
import type { RowFacts } from "./markRows";
import { chartHostStrings } from "./strings";
import { compositeOver, contrastRatio, relativeLuminance, toRGBA } from "./labelContrast";

export interface PageRowsDeps {
    container: HTMLElement;
    getPayload(): any;
    getAggregation(): string;
    getCode(): string | null | undefined;
    getFacts(): RowFacts;
    /** Whether the page lets its readers take the rows as text. */
    getAsText?(): boolean;
    cultureCode?: string;
}

export function mountPageRows(deps: PageRowsDeps): SelectionCards {
    const { container } = deps;
    const cards: SelectionCards = createSelectionCards({
        container,
        getPayload: deps.getPayload,
        getAggregation: deps.getAggregation,
        getCode: deps.getCode,
        // The card is there for its rows: on a chart that can't list them, a click is as it was.
        getEnabled: () => cards.rowsPossible(),
        getPinLimit: () => 3,
        cultureCode: deps.cultureCode,
        strings: chartHostStrings(deps.cultureCode),
        ownLook: true,
        rows: { enabled: () => true, facts: deps.getFacts, colors: () => pageColors(container), asText: () => deps.getAsText?.() === true },
    });
    return cards;
}

/** The page's own colors where the chart stands: the first background behind it that isn't see-through, and the page's text color if it reads on that. */
export function pageColors(el: HTMLElement): { background: string; text: string } {
    const win = el.ownerDocument.defaultView;
    let background = "#ffffff";
    for (let e: HTMLElement | null = el; e && win; e = e.parentElement) {
        const c = win.getComputedStyle(e).backgroundColor, rgba = /rgba?\(([^)]+)\)/.exec(c)?.[1].split(/[\s,/]+/).filter(Boolean);
        if (rgba && (rgba.length < 4 || parseFloat(rgba[3]) >= 0.99)) { background = c; break; }
    }
    const text = win?.getComputedStyle(el).color ?? "";
    const on = toRGBA(background);
    const reads = (c: string) => {
        const fg = toRGBA(c);
        if (!fg || !on) return false;
        const bg: [number, number, number] = [on[0], on[1], on[2]];
        return contrastRatio(relativeLuminance(compositeOver(fg, bg)), relativeLuminance(bg)) >= 4.5;
    };
    return { background, text: reads(text) ? text : reads("#1f2937") ? "#1f2937" : "#ffffff" };
}
