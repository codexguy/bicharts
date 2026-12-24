// A MARK THAT NAMES ITSELF. One mark can stand for several rows that no one row can speak for: a map shape older than the data's
// divisions holds four of them. The chart says what the mark is in an attribute of it, every word already in the reader's language and
// every number as the chart prints it, and a host uses those words where it would otherwise name one row or count them: its own
// tooltip, and the card a click opens. `caution`, when it's there, is what a reader can go wrong without (a total that counts some rows
// twice): the card says it, since on a phone there is no hover to say it. A mark without the attribute is read from its rows, as always.
//
//   data-llm-tip='{"name":"Katanga (4 divisions)","lines":[["Sales","total 1,234"],["Province","Haut-Katanga, Haut-Lomami, ..."]]}'

import { rowIdxsFromMark } from "./selection";

export const MARK_TIP_ATTR = "data-llm-tip";

export interface MarkTip {
    /** What the mark is called. Never empty. */
    name: string;
    /** [label, value] pairs. A malformed one is dropped. */
    lines: [string, string][];
    caution?: string;
}

/** The mark's own words from the attribute's text, or null when there are none or they can't be read. Never throws. */
export function parseMarkTip(raw: string | null | undefined): MarkTip | null {
    if (!raw) return null;
    let tip: any;
    try { tip = JSON.parse(raw); } catch { return null; }
    const name = typeof tip?.name === "string" ? tip.name.trim() : "";
    if (!name || !Array.isArray(tip.lines)) return null;
    const caution = typeof tip.caution === "string" ? tip.caution.trim() : "";
    return { name, ...(caution ? { caution } : {}), lines: tip.lines.filter((l: any) => Array.isArray(l) && l.length === 2 && l.every((s: any) => typeof s === "string") && l[1] !== "") };
}

/** The words of the one mark whose rows are exactly `rowIdxs`, when that mark names itself; else null. */
export function selectedMarkTip(root: ParentNode, rowIdxs: ReadonlyArray<number>): MarkTip | null {
    const want = new Set(rowIdxs);
    for (const el of Array.from(root.querySelectorAll(`[${MARK_TIP_ATTR}]`))) {
        const mine = new Set(rowIdxsFromMark(el));
        if (mine.size !== want.size || !want.size || ![...mine].every(r => want.has(r))) continue;
        const tip = parseMarkTip(el.getAttribute(MARK_TIP_ATTR));
        if (tip) return tip;
    }
    return null;
}

/** Its name alone. */
export function selectedMarkName(root: ParentNode, rowIdxs: ReadonlyArray<number>): string | null {
    return selectedMarkTip(root, rowIdxs)?.name ?? null;
}
