// THE ROWS PANEL: the rows behind a mark, docked to the bottom of the chart's own frame. markRows.ts decides what it holds and what may
// be said about it; this draws it. It reads and points, nothing else: no row leaves the page but by
// the reader's own copy, and the log gets counts and case names only.
//
// Styled here through element styles, not by classes a host has to know, so it looks the same in every host.

import { CONTROL_CLASS } from "./contract";
import { hostText, type StringSource } from "./hostText";
import { chartNumberCulture, isRightToLeft } from "./numberCulture";
import { compositeOver, contrastRatio, relativeLuminance, toRGBA } from "./labelContrast";
import { SEARCH_MAX_CHARS, SEARCH_MIN_ROWS, searchable, searchHits, searchWords } from "./rowsSearch";
import { rowsAsTable, rowsAsText } from "./rowsText";
import { ROWS_MAX, ROWS_STEP, rowsCases, showsTotals, type MarkRows, type RowFacts, type RowsCase } from "./markRows";

/** What going to the rows came to. Only "found" has selected anything. */
export type GoToRows = "found" | "changed" | "too-many" | "unavailable";

/** What a host supplies to show the rows behind a mark. Without it the card is as it always was. */
export interface RowSource {
    /** Asked at every selection. The rows are offered only when facts() also declares `marksNameAll` and the drawn marks together name every row: a list that may be short is never shown. */
    enabled(): boolean;
    /** What the host knows about the rows it handed over. Unknown is an answer: leave the field out. */
    facts(): RowFacts;
    /** The sheet row of a payload row, for a host with a sheet; null when it isn't known. */
    place?(row: number): number | null;
    /** Select these payload rows in the sheet, after checking that they are still those rows. Only a host with a sheet has it. */
    goTo?(rows: number[]): Promise<GoToRows>;
    /** The frame's own colors. Without them, dark on white. `highContrast`: the reader's theme allows these two and no other. */
    colors?(): { background: string; text: string; highContrast?: boolean } | null;
    /** Whether the reader may switch the list to text to copy. Each host decides; without an answer there is no such switch. */
    asText?(): boolean;
}

/** Whether the rows are offered on a chart: never for a type that isn't reviewed (`all`). Else as its author chose ("1", "0"); not chosen (""), on for a
 *  chart made with the feature (`on`), and off for one made before it. */
export function rowsBehindInForce(setting: string, chart: { all?: boolean; on?: boolean } | null | undefined): boolean {
    return !!chart?.all && (setting === "1" || (setting !== "0" && !!chart.on));
}

export interface RowsPanelDeps {
    container: HTMLElement;
    source: RowSource;
    strings?: StringSource | null;
    cultureCode?: string;
    log?: (tag: string, detail?: unknown) => void;
    /** The pick is known to be one mark, named or not. */
    one?: boolean;
    /** Whether a panel whose top edge is at this page height would hide the picked marks: then it takes the whole frame. */
    hides?: (top: number) => boolean;
    /** Whether the list shows as text. Kept by the caller, so that the next mark's list opens the way the reader left this one. */
    view?: { text: boolean };
}

export interface RowsPanel {
    readonly el: HTMLElement;
    /** What Esc does: it clears a search first, then closes. */
    escape(): void;
    close(): void;
}

export const ROWS_PANEL_CLASS = "lch-rows";
/** The panel appears under a pointer that may still be pressing, so its rows take no press at first. */
const SETTLE_MS = 700;
/** How far the sentence above the list lies over its upper edge, in pixels. */
const LAP = 3;
/** How far the notice lies over the heading above it, in pixels. */
const LIFT = 2;
/** The table lies this much above the list's own edge, at rest as on its way, so the headings don't move with the first turn of the wheel. */
const TUCK = 2;
/** Under this frame height, or with room for fewer rows than MIN_ROWS, the panel is the whole frame. */
const SHORT_FRAME = 220, MAX_FRACTION = 0.6, SEEN_ROWS = 6, MIN_ROWS = 3;
/** A line of text at the panel's own size, and the narrowest a text column is made before the table scrolls sideways instead. */
const LINE = 1.35 * 12, MIN_TEXT = 64;
/** The search has a field beside the heading from this width, while the heading and the field keep these; else a button opens it on a line of its own. */
const FIELD_FROM = 400, MIN_TITLE = 96, MIN_FIELD = 140, MAX_FIELD = 200;
/** The keys gather for a moment before a search; over so many cells the first one reads the list in slices, so the page never stands still. */
const TYPING_MS = 40, SLICE_FROM = 60000, SLICE_MS = 8;
/** How long the panel says that the text was copied. */
const SAID_MS = 2000;

/** A count as the reader groups it: "1,240". */
export function rowsCount(n: number, culture?: string): string {
    try { return new Intl.NumberFormat(chartNumberCulture(culture) || "en-US").format(n); } catch { return String(n); }
}

/** Whether the list counts lines rather than rows: what a report grouped is no row of anything. A host with a sheet says rows, as the sheet does. */
export const countsLines = (source: RowSource): boolean => { try { return !source.place && source.facts()?.grain === "group"; } catch { return false; } };

/** "Miami: 4 rows"; "3 marks: 18 rows"; "1,240 rows" when the marks can't be named or counted. With `lines`, "Miami: 4 lines". */
export function rowsTitle(strings: StringSource | null | undefined, name: string, marks: number, count: string, n: number, marksText = String(marks), lines = false): string {
    if (lines) {
        if (marks > 1) return hostText(strings, "rows.title.marks.lines", { one: "{marks} marks: {n} line", other: "{marks} marks: {n} lines" }, { marks: marksText, n: count }, n);
        if (!name) return hostText(strings, "rows.title.only.lines", { one: "{n} line", other: "{n} lines" }, { n: count }, n);
        return hostText(strings, "rows.title.lines", { one: "{name}: {n} line", other: "{name}: {n} lines" }, { name, n: count }, n);
    }
    if (marks > 1) return hostText(strings, "rows.title.marks", { one: "{marks} marks: {n} row", other: "{marks} marks: {n} rows" }, { marks: marksText, n: count }, n);
    if (!name) return hostText(strings, "rows.title.only", { one: "{n} row", other: "{n} rows" }, { n: count }, n);
    return hostText(strings, "rows.title", { one: "{name}: {n} row", other: "{name}: {n} rows" }, { name, n: count }, n);
}

/** The panel's own shades: a sheet that lies on the chart, not its lower half. Mixed from the frame's two colors, and lighter where the text would
 *  get hard to read. With no color to reckon with, or in a high-contrast theme, the frame's own background and a stronger line. */
function shades(background: string, text: string, plain: boolean) {
    const b = toRGBA(background), t = toRGBA(text), none = { paper: background, band: background, edge: text, hit: "", shadow: "none", soft: false, faint: "", bar: "", rule: 22 };
    if (plain || !b || !t) return none;
    const base = compositeOver(b, [255, 255, 255]), ink = compositeOver(t, base);
    const mix = (to: readonly number[], share: number, on: readonly number[] = base) => on.map((v, i) => v + (to[i] - v) * share) as [number, number, number];
    const reads = (on: [number, number, number], what = ink) => contrastRatio(relativeLuminance(what), relativeLuminance(on));
    const css = (c: readonly number[]) => `rgb(${c.map(Math.round).join(", ")})`;
    const pick = (shares: number[], make: (share: number) => [number, number, number]) => make(shares.find(s => reads(make(s)) >= 4.5) ?? 0);
    // Beside a white sheet a little gray is much; on a dark page the same step can't be seen.
    const dark = relativeLuminance(base) < 0.2;
    const paper = pick(dark ? [0.06, 0.04, 0.02] : [0.02], s => mix(ink, s)), band = pick(dark ? [0.1, 0.07, 0.04, 0.02] : [0.05, 0.02], s => mix(ink, s));
    const edge = mix(ink, [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].find(s => reads(base, mix(ink, s)) >= 3) ?? 1);
    // The yellow the interactive table marks a hit with.
    const hit = pick([0.4, 0.28, 0.2, 0.12], s => mix([255, 214, 0], s, paper));
    return { paper: css(paper), band: css(band), edge: css(edge), hit: css(hit), shadow: `0 -2px 6px rgba(0, 0, 0, ${dark ? 0.4 : 0.12})`, rule: dark ? 22 : 12,
             soft: reads(band, mix(ink, 0.8, band)) >= 4.5,
             // The field's hint, weaker than a typed word; and the scrollbar, where a browser's own is white on every theme.
             faint: String([0.7, 0.75, 0.8, 0.85, 0.9, 0.95].find(s => reads(paper, mix(ink, s, paper)) >= 4.5) ?? ""),
             bar: `${css(mix(ink, [0.45, 0.5, 0.55, 0.6, 0.7, 0.8, 0.9].find(s => reads(band, mix(ink, s, band)) >= 3) ?? 1, band))} ${css(band)}` };
}

const style = (el: HTMLElement, s: Partial<CSSStyleDeclaration>) => { Object.assign(el.style, s); return el; };

export function openRowsPanel(deps: RowsPanelDeps, list: MarkRows, name: string, marks: number, onClose: () => void): RowsPanel {
    const { container, source, strings } = deps, doc = container.ownerDocument;
    const log = deps.log ?? (() => { /* optional */ });
    const T = (key: string, english: Parameters<typeof hostText>[2], vars?: Record<string, string | number>, n?: number) => hostText(strings, key, english, vars, n);
    const N = (n: number) => rowsCount(n, deps.cultureCode ?? strings?.lang);
    const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] => {
        const e = doc.createElement(tag);
        e.className = `${ROWS_PANEL_CLASS}-${cls}`;
        if (text !== undefined) e.textContent = text;
        return e;
    };
    const facts = source.facts() ?? {}, total = list.rows.length, sheet = !!source.goTo, lines = countsLines(source);
    const colors: { background: string; text: string; highContrast?: boolean } = source.colors?.() ?? { background: "#ffffff", text: "#1f2937" };
    const forced = (() => { try { return doc.defaultView?.matchMedia?.("(forced-colors: active)").matches === true; } catch { return false; } })();
    const plain = forced || !!colors.highContrast, { paper, band, edge, hit, shadow, soft, faint, bar, rule } = shades(colors.background, colors.text, plain);
    const lined = (share: number) => `1px solid color-mix(in srgb, currentColor ${share}%, transparent)`, line = lined(22);
    /** The rows the list holds now: all of them, or those a search found. */
    let shown = list.rows, words: string[] = [];
    let drawn = Math.min(ROWS_STEP, total), changed = false, closed = false, tooMany = false;
    const openedAt = Date.now();

    const el = doc.createElement("div");
    // Marked as a control, so that no host takes a press here for one on the mark that lies under it.
    el.className = `${ROWS_PANEL_CLASS} ${CONTROL_CLASS}`;
    el.setAttribute("role", "region");
    // In a right-to-left panel the mark's own name keeps its own direction inside the sentence.
    const rtl = !!strings && isRightToLeft(strings.lang);
    const heading = rowsTitle(strings, rtl && name ? `\u2068${name}\u2069` : name, marks, N(total), total, N(marks), lines);
    el.setAttribute("aria-label", heading);
    style(el, { position: "absolute", left: "0", right: "0", bottom: "0", zIndex: "40", boxSizing: "border-box", display: "flex", flexDirection: "column",
                background: paper, color: colors.text, border: `${plain ? 2 : 1}px solid ${edge}`, borderTopWidth: "2px", boxShadow: shadow, overflow: "hidden",
                borderRadius: plain ? "0" : "6px 6px 0 0", font: "12px/1.35 system-ui, 'Segoe UI', sans-serif", textAlign: "start" });
    if (rtl) el.dir = "rtl";
    // The chart under it must not read a press or a key here as its own: a click on the panel would clear the selection.
    for (const type of ["click", "dblclick", "mousedown", "pointerdown", "touchstart", "wheel", "contextmenu"]) el.addEventListener(type, e => e.stopPropagation());

    const button = (cls: string, text: string) => {
        const b = make("button", cls, text);
        b.type = "button";
        return style(b, { font: "inherit", color: "inherit", background: "transparent", border: line, borderRadius: "4px",
                          minWidth: "24px", minHeight: "24px", padding: "2px 8px", cursor: "pointer", flex: "none" }) as HTMLButtonElement;
    };

    // ---- heading: the mark's name as the card says it, and the full count ----
    const head = style(make("div", "head"), { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px", padding: "4px 8px", background: band });
    // The count and its word ("1,240 rows") stay on one line: a narrow heading breaks before them.
    const at = heading.lastIndexOf(N(total)), from = at > 0 && heading[at - 1] === "\u2068" ? at - 1 : at;
    const title = style(make("div", "title", from > 0 ? heading.slice(0, from) : heading),
        { fontWeight: "600", flex: "1 1 96px", overflowWrap: "anywhere", outline: "none" });
    if (from > 0) title.append(style(make("span", "title-count", heading.slice(from)), { whiteSpace: "nowrap" }));
    title.tabIndex = -1;
    title.setAttribute("role", "heading");
    title.setAttribute("aria-level", "2");
    const all = sheet ? button("all", T("rows.select", "Select in sheet")) : null;
    const back = button("back", T("rows.back", "Back to chart"));
    const shut = button("close", "×");
    shut.setAttribute("aria-label", T("rows.close", "Close the rows"));
    // The search: a field in the heading where there is room, else a button beside the close control that opens the field on a line of its own.
    const find = style(make("div", "find"), { position: "relative", flex: `0 1 ${MAX_FIELD}px`, minWidth: `${MIN_FIELD}px` });
    find.setAttribute("role", "search");
    const box = style(make("input", "search"), { font: "inherit", color: "inherit", background: paper, border: `1px solid ${edge}`, borderRadius: "4px", boxSizing: "border-box",
        width: "100%", height: "24px", padding: "0 24px 0 8px" }) as HTMLInputElement;
    if (rtl) box.style.padding = "0 8px 0 24px";
    box.type = "text";
    box.setAttribute("role", "searchbox");
    box.setAttribute("aria-label", T("rows.search.label", "Search the table"));
    // Not the field's own placeholder: a browser draws that in one gray for every theme, too faint on a dark one.
    const hint = style(make("span", "search-hint", T("rows.search", "Search")), { position: "absolute", top: "0", [rtl ? "right" : "left"]: "9px", lineHeight: "24px", pointerEvents: "none", opacity: faint });
    hint.setAttribute("aria-hidden", "true");
    box.autocomplete = "off"; box.spellcheck = false; box.maxLength = SEARCH_MAX_CHARS;
    const wipe = style(button("search-clear", "×"), { position: "absolute", top: "0", [rtl ? "left" : "right"]: "0", border: "none", padding: "0", height: "24px", display: "none" });
    wipe.setAttribute("aria-label", T("rows.search.clear", "Clear search"));
    wipe.title = T("rows.search.clear", "Clear search");
    find.append(box, hint, wipe);
    const lens = style(button("search-open", ""), { padding: "0", display: "none", alignItems: "center", justifyContent: "center" });
    lens.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="4"/><path d="M9 9l3.5 3.5"/></svg>';
    lens.setAttribute("aria-label", T("rows.search.label", "Search the table"));
    lens.title = T("rows.search", "Search");
    lens.setAttribute("aria-expanded", "false");
    const searching = total >= SEARCH_MIN_ROWS;
    // The list as text to copy: a switch after the search, with its word where there is room.
    const view = deps.view ?? { text: false }, offersText = (() => { try { return source.asText?.() === true; } catch { return false; } })();
    if (!offersText) view.text = false;
    const flip = style(button("text", ""), { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "0 4px" });
    flip.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M1.5 3h11M1.5 7h11M1.5 11h7"/></svg>';
    const flipWord = style(make("span", "text-word", T("rows.text", "Text to copy")), { display: "none" });
    flip.append(flipWord);
    flip.title = T("rows.text", "Text to copy");
    flip.setAttribute("aria-label", T("rows.text", "Text to copy"));
    flip.setAttribute("aria-pressed", "false");
    // Its place is kept while the list shows, so that nothing in the heading moves when it comes.
    const copyWord = T("rows.text.copy", "Copy"), copy = style(button("copy", copyWord), { padding: "2px 10px", visibility: "hidden" });
    copy.setAttribute("aria-label", copyWord);
    // The way out comes first, so that a narrow heading wraps the other button and never this one.
    head.append(title, back, ...(searching ? [find, lens] : []), ...(offersText ? [copy, flip] : []), ...(all ? [all] : []), shut);

    // It lies LAP pixels over the list's upper edge, and over all in it: on a page drawn at 103% a row on its way out can shine through at that
    // edge, whatever the heading there covers. The heading makes up for those pixels.
    const status = style(make("div", "status"), { padding: `${LIFT}px 8px 4px`, marginTop: `-${LIFT}px`, boxSizing: "border-box", position: "relative", zIndex: "5", background: band });
    // Over the heading's lower edge too, for the same reason.
    status.setAttribute("role", "status");
    const scroller = style(make("div", "scroll"), { overflow: "auto", flex: "1 1 auto", minHeight: "0", marginTop: `-${LAP}px`, scrollbarColor: bar });
    const body = style(make("div", "body"), { display: "flex", flexDirection: "column", flex: "1 1 auto", minHeight: "0", position: "relative" });
    body.append(scroller);
    const foot = style(make("div", "foot"), { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px", padding: "4px 8px" });
    el.append(head, status, body, foot);

    // Without a name the pick may be a lasso's: "these marks", unless it is known to be one.
    const several = marks > 1 || (!name && !deps.one);
    /** How many lines the reader has before them. */
    const listed = () => view.text ? Math.min(shown.length, ROWS_MAX) : drawn;
    const sentence = (c: RowsCase): string => {
        switch (c) {
            case "changed": return T("rows.case.changed", "The table has changed since this chart was drawn. Redraw the chart to go to the rows.");
            case "partial": return facts.sourceRows != null && facts.sentRows != null
                ? T("rows.case.partial.n", "This chart was drawn from {sent} of {all} rows. Rows beyond that aren't listed here.", { sent: N(facts.sentRows), all: N(facts.sourceRows) }, facts.sourceRows)
                : T("rows.case.partial", "This chart was drawn from part of the table. Rows beyond that aren't listed here.");
            case "grouped": return T("rows.case.grouped", "Each line is a total as the report grouped it, not a single record.");
            case "filtered": return T("rows.case.filtered", "A filter is on. Rows it hides aren't in the chart or in this list.");
            case "columns": return T("rows.case.columns", "Only the columns sent to the chart are listed.");
            case "window": return lines ? T("rows.case.window.lines", "Showing {drawn} of {all} lines.", { drawn: N(listed()), all: N(total) }, total) : T("rows.case.window", "Showing {drawn} of {all} rows.", { drawn: N(listed()), all: N(total) }, total);
            case "all": return several
                ? T("rows.case.all.marks", { one: "The only row behind these marks.", other: "All {n} rows behind these marks." }, { n: N(total) }, total)
                : T("rows.case.all", { one: "The only row behind this mark.", other: "All {n} rows behind this mark." }, { n: N(total) }, total);
            default: return several ? T("rows.case.unknown.marks", { one: "The only row the chart has for these marks.", other: "All {n} rows the chart has for these marks." }, { n: N(total) }, total)
                : T("rows.case.unknown", { one: "The only row the chart has for this mark.", other: "All {n} rows the chart has for this mark." }, { n: N(total) }, total);
        }
    };

    // ---- the table ----
    let pad = 8;
    // The side the held columns stand on. By name, not "inline-start": a heading takes the direction of its own words, and would hold on to the other side.
    const side = rtl ? "right" : "left";
    const table = make("table", "table");
    style(table, { borderCollapse: "separate", borderSpacing: "0", minWidth: "100%", marginTop: `-${TUCK}px` });
    const cell = (tag: "th" | "td", text: string, numeric: boolean, first: boolean, header = false, oneLine = numeric) => {
        const c = style(doc.createElement(tag), { padding: `3px ${pad}px`, textAlign: numeric ? "end" : "start", borderBottom: lined(rule), verticalAlign: "top",
                                                  fontWeight: header ? "600" : "400", background: header ? band : paper,
                                                  whiteSpace: oneLine || header ? "nowrap" : "normal" });
        if (first) style(c, { position: "sticky", [side]: "0", zIndex: header ? "3" : "1" });
        // Past the edge: on a page drawn at 103% the edge falls between two pixels, and a row on its way out would show there.
        if (header) style(c, { position: "sticky", top: `-${TUCK}px`, paddingTop: `${4 + LAP + TUCK}px`, zIndex: first ? "3" : "2" });
        // The table's own words read in their own direction, the cut's "…" at their own end; the column still lines up with the panel.
        const own = (e: HTMLElement) => { if (!numeric) { e.dir = "auto"; if (rtl) e.style.textAlign = "right"; } return e; };
        if (header && plain) c.style.borderBottom = `1px solid ${edge}`;
        if (header) own(c);
        // In an element of its own, so that it can go undrawn (veil) while the cell keeps its lines.
        if (oneLine || header) { if (text) { const s = doc.createElement("span"); s.textContent = text; c.append(s); } }
        else {
            // As wide as the frame has room for (fit), then a second line before it loses anything (trim).
            const s = own(style(doc.createElement("div"), { width: "max-content", overflowWrap: "break-word" }));
            s.textContent = text;
            c.append(s);
        }
        return c;
    };
    const place = (row: number) => { try { return source.place?.(row) ?? null; } catch { return null; } };
    const placed = sheet && list.rows.some(r => place(r) != null);
    const thead = doc.createElement("thead"), tbody = doc.createElement("tbody"), tfoot = doc.createElement("tfoot");
    const hr = doc.createElement("tr");
    if (placed) hr.append(cell("th", T("rows.row", "Row"), true, true, true));
    list.columns.forEach((c, i) => hr.append(cell("th", c.name, c.numeric, !placed && i === 0, true)));
    for (const th of Array.from(hr.children)) th.setAttribute("scope", "col");
    thead.append(hr);
    table.append(thead, tbody, tfoot);
    const nothing = style(make("div", "none", lines ? T("rows.search.none.lines", "No matches") : T("rows.search.none", "No rows match the search")), { display: "none", padding: "8px" });
    scroller.append(table, nothing);

    /** How wide each text column is drawn, by its place in the line. Decided once, on the first lines. */
    let widths: Map<number, number> | null = null;
    /** The text columns share the width the rest leaves: each what it needs, and the longest give way first. Below MIN_TEXT they stop, and the table scrolls sideways. */
    function fit(from: number): void {
        const texts = (tr: HTMLTableRowElement) => Array.from(tr.cells).flatMap((c, i) => { const s = c.querySelector<HTMLElement>(":scope > div"); return s ? [[i, s] as const] : []; });
        const rows = Array.from(tbody.rows).slice(from), room = scroller.clientWidth;
        if (!widths) {
            const need = new Map<number, number>();
            for (const tr of rows) for (const [i, s] of texts(tr)) need.set(i, Math.max(need.get(i) ?? 0, Math.ceil(s.getBoundingClientRect().width)));
            if (!need.size || !room) return;
            const sum = (w: number[]) => w.reduce((a, b) => a + b, 0);
            // The table's own width, not the frame's it is stretched to.
            table.style.minWidth = "0";
            const rest = () => room - (table.offsetWidth - sum([...need.values()]));
            // A little too wide even with the text at its narrowest: closer columns, before a sideways scroll.
            if (rest() < sum([...need.values()].map(w => Math.min(w, MIN_TEXT)))) {
                pad = 5;
                for (const tr of Array.from(table.rows)) for (const c of Array.from(tr.cells)) style(c, { paddingInline: `${pad}px` });
            }
            let share = rest();
            table.style.minWidth = "100%";
            // A column under a long name is as wide as the name, whatever its text needs.
            const heads = Array.from(hr.children) as HTMLElement[];
            const pending = [...need].sort((a, b) => a[1] - b[1]);
            widths = new Map();
            pending.forEach(([i, w], k) => {
                const width = Math.max(MIN_TEXT, Math.min(w, Math.floor(share / (pending.length - k))));
                widths!.set(i, width);
                share -= Math.max(width, heads[i] ? textWidth(heads[i]) : 0);
            });
        }
        for (const tr of rows) for (const [i, s] of texts(tr)) { const w = widths.get(i); if (w) s.style.maxWidth = `${w}px`; }
    }
    /** The columns stay where the whole list put them while a search is on, and the scrollbar keeps its room once the list has needed it:
     *  the eye is on a column while the hand types. A later line that needs more still gets it, and the column keeps that; only a new width of the
     *  frame has them worked out anew, once the whole list is there again. */
    let resettle = false;
    function settle(): void {
        const heads = Array.from(hr.children) as HTMLElement[];
        if (resettle && !words.length) {
            resettle = false;
            scroller.style.overflowY = "auto";
            for (const h of heads) h.style.minWidth = "";
        }
        if (!words.length && scroller.scrollHeight > scroller.clientHeight + 1) scroller.style.overflowY = "scroll";
        const wide = heads.map(h => h.getBoundingClientRect().width / scaled());
        heads.forEach((h, i) => { if (wide[i]) style(h, { boxSizing: "border-box", minWidth: `${wide[i]}px` }); });
    }
    /** How much larger than its own pixels the page draws the panel. */
    function scaled(): number { return el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth || 1 : 1; }
    /** The width of a heading's own words. */
    function textWidth(th: HTMLElement): number {
        try { const r = doc.createRange(); r.selectNodeContents(th); return Math.ceil(r.getBoundingClientRect().width); } catch { return 0; }
    }
    /** When more lines follow, the last one in view is cut through its letters: a line that ends just at the edge reads as the end of the list.
     *  The lines stand a little closer or further apart for it, whichever is less. */
    function cut(): void {
        const rows = Array.from(tbody.rows), pads = (by: number) => { for (const tr of rows) for (const c of Array.from(tr.cells)) style(c, { paddingBlock: `${c.querySelector("button") ? Math.max(0, by) : 3 + by}px` }); };
        pads(0);
        const view = scroller.clientHeight;
        if (!view || scroller.scrollHeight <= view + 1) return;
        let at = thead.offsetHeight - TUCK, best: number | null = null;
        for (let i = 0; i < rows.length; i++) {
            const h = rows[i].offsetHeight;
            for (const y of h >= 2 * LINE ? [at + LINE * 0.7, at + LINE * 1.7] : [at + h / 2]) {
                const by = (view - y) / (2 * i + 1);       // each line above it moves it twice, itself once
                if (by >= (placed ? 0 : -1.5) && (best === null || Math.abs(by) < Math.abs(best))) best = by;
            }
            if (at > view) break;
            at += h;
        }
        if (best) pads(Math.round(best * 4) / 4);
    }
    /** Text over two lines ends after a whole word, and the whole of it comes up on hover. */
    function trim(from: number): void {
        for (const tr of Array.from(tbody.rows).slice(from)) for (const s of Array.from(tr.querySelectorAll<HTMLElement>("td > div"))) {
            const most = 2 * LINE + 2, text = s.textContent ?? "";
            if (s.offsetHeight <= most) continue;
            const words = text.split(/(?<=\s)/);
            let lo = 0, hi = words.length;
            while (lo < hi) {
                const mid = (lo + hi + 1) >> 1;
                s.textContent = words.slice(0, mid).join("").trimEnd() + "…";
                if (s.offsetHeight <= most) lo = mid; else hi = mid - 1;
            }
            // One word longer than two lines (an address, a code) is cut where the room ends.
            if (lo) s.textContent = words.slice(0, lo).join("").trimEnd() + "…";
            else { s.textContent = text; style(s, { maxHeight: `${most}px`, overflow: "hidden" }); }
            s.title = text;
        }
    }
    /** How many columns stay in view on a sideways scroll. */
    let held = 1;
    /** The row number and the name stay in view on a sideways scroll, while they leave the rest most of the width. */
    function hold(): void {
        if (!placed) return;
        const w = (hr.children[0] as HTMLElement).offsetWidth, n = (hr.children[1] as HTMLElement | undefined)?.offsetWidth ?? 0;
        const on = w > 0 && w + n <= container.clientWidth * 0.5;
        held = on ? 2 : 1;
        for (const tr of Array.from(table.rows)) {
            const c = tr.children[1] as HTMLElement | undefined;
            if (c) style(c, on ? { position: "sticky", [side]: `${w}px`, zIndex: tr === hr ? "3" : "1" } : { [side]: "auto" });
        }
    }

    // ---- a column the edge cuts ----
    // Half a number reads as another number. So a column that isn't whole in view isn't shown, with "…" in its heading.
    // Its cells stay, with the lines between the rows: a column that is there and not shown, not a hole in the table. One mark at each end: on the way from one column to the next, and at the far end of the scroll, the first free column is cut as well.
    const covers = [false, true].map(end => {
        const c = style(make("div", end ? "cut-end" : "cut-start"), { position: "absolute", display: "none", boxSizing: "border-box", overflow: "hidden", zIndex: "4",
            pointerEvents: "none", whiteSpace: "nowrap", fontWeight: "600", padding: "3px 4px", textAlign: end ? "start" : "end" });
        c.setAttribute("aria-hidden", "true");
        el.append(c);
        return c;
    });
    /** At rest the first free column starts beside the ones that stay. */
    function snap(): void {
        const heads = Array.from(hr.children) as HTMLElement[];
        const stay = heads.slice(0, held).reduce((w, h) => w + h.offsetWidth, 0), wide = scroller.scrollWidth > scroller.clientWidth + 1;
        scroller.style.setProperty("scroll-snap-type", wide ? "x mandatory" : "none");
        scroller.style.setProperty("scroll-padding-inline-start", `${stay}px`);
        heads.forEach((h, i) => h.style.setProperty("scroll-snap-align", wide && i >= held ? "none start" : "none"));
        cover();
    }
    let veiled = "";
    /** The columns whose words are not drawn, by their place in the line. */
    function veil(columns: number[]): void {
        const now = `${columns.join(",")}|${table.rows.length}`;
        if (now === veiled) return;
        veiled = now;
        for (const tr of Array.from(table.rows)) Array.from(tr.cells).forEach((c, i) => {
            // A high-contrast theme draws text in its own color whatever the page says, except where the page opts out. The words stay for a screen reader.
            for (const e of Array.from(c.children) as HTMLElement[]) {
                e.style.setProperty("-webkit-text-fill-color", columns.includes(i) ? "transparent" : "");
                e.style.setProperty("forced-color-adjust", columns.includes(i) ? "none" : "");
                for (const m of Array.from(e.querySelectorAll("mark"))) hitLook(m, !columns.includes(i));
            }
        });
    }
    function cover(): void {
        const heads = Array.from(hr.children) as HTMLElement[], frame = el.getBoundingClientRect(), sc = scroller.getBoundingClientRect();
        const wide = scroller.scrollWidth > scroller.clientWidth + 1;
        const inner = { left: sc.left + scroller.clientLeft, right: sc.left + scroller.clientLeft + scroller.clientWidth };
        const last = heads[Math.min(held, heads.length) - 1]?.getBoundingClientRect();
        const from = rtl ? inner.left : last?.right ?? inner.left, to = rtl ? last?.left ?? inner.right : inner.right;
        const free = heads.slice(held).map((h, i) => ({ at: i + held, box: h.getBoundingClientRect() }));
        const off: number[] = [];
        covers.forEach((c, end) => {
            const atRight = (end === 1) !== rtl;
            const f = !wide ? undefined : free.find(x => atRight ? x.box.left < to - 1 && x.box.right > to + 1 : x.box.left < from - 1 && x.box.right > from + 1);
            // A column wider than the room is whole nowhere: it is shown as far as it goes, and fades.
            const solid = !!f && f.box.width <= to - from + 1;
            if (!f) { c.style.display = "none"; return; }
            if (solid) off.push(f.at);
            const left = atRight ? Math.max(f.box.left, from) : from, right = atRight ? to : Math.min(f.box.right, to), width = solid ? right - left : Math.min(right - left, 28);
            style(c, { display: "block", top: `${sc.top - frame.top - el.clientTop}px`, height: `${scroller.clientHeight}px`, width: `${width}px`,
                left: `${(atRight ? right - width : left) - frame.left - el.clientLeft}px`,
                background: solid ? "none" : `linear-gradient(to ${atRight ? "right" : "left"}, transparent, ${paper})` });
            c.textContent = solid && width >= 16 ? "…" : "";
            c.dataset.cut = solid ? "covered" : "faded";
        });
        veil(off);
    }
    scroller.addEventListener("scroll", cover, { passive: true });

    const settled = () => Date.now() - openedAt >= SETTLE_MS;
    async function go(rows: number[], what: string): Promise<void> {
        if (!source.goTo || changed || closed || !settled()) return;
        let r: GoToRows;
        try { r = await source.goTo(rows); } catch { r = "unavailable"; }
        log("rows-goto", { what, rows: rows.length, answer: r });
        if (closed) return;
        if (r === "changed") changed = true;
        if (r === "too-many") tooMany = true;
        if (r === "unavailable") status.textContent = T("rows.unavailable", "The sheet can't be reached right now. Try again.");
        else say();
    }
    function addRows(from: number, to: number): void {
        for (let i = from; i < to; i++) {
            const row = shown[i], tr = doc.createElement("tr");
            if (placed) {
                // The row's number is the way to it, and looks like one without a pointer over it. The rest of the line is text to read and copy.
                const p = place(row), td = style(cell("td", "", true, true), { padding: `0 ${pad}px` });
                if (p != null) {
                    const b = make("button", "goto", String(p));
                    style(b, { font: "inherit", color: "inherit", background: "transparent", border: "none", padding: "0 2px",
                        minWidth: "24px", minHeight: "24px", textAlign: "end", textDecoration: "underline", cursor: "pointer" });
                    b.type = "button";
                    b.setAttribute("aria-label", T("rows.goto", "Go to row {n} in the sheet", { n: String(p) }));
                    b.tabIndex = i === 0 ? 0 : -1;
                    b.addEventListener("click", () => void go([row], "one"));
                    td.append(b);
                }
                tr.append(td);
            }
            list.columns.forEach((c, j) => tr.append(cell("td", list.text(row, c), c.numeric, !placed && j === 0, false, c.numeric || c.date)));
            tbody.append(tr);
        }
    }
    const gotos = () => Array.from(tbody.querySelectorAll<HTMLButtonElement>(`.${ROWS_PANEL_CLASS}-goto`));
    function say(): void {
        // While a search is on, the list isn't everything, and says so before all else. The second number stays the one in the heading.
        const cases: RowsCase[] = words.length ? ["window", ...rowsCases(facts, { rows: total, drawn: total, changed }).filter(c => c !== "all" && c !== "unknown")]
            : rowsCases(facts, { rows: total, drawn: listed(), changed });
        // Plain description has no sign. What a reader could go wrong without has one: the list lacks rows, or can't lead back to them.
        const caution = cases.some(c => c === "partial" || c === "filtered" || c === "changed");
        status.replaceChildren();
        status.style.minHeight = "";
        if (caution) {
            const sign = style(make("span", "sign", "!"), { display: "inline-block", width: "14px", height: "14px", lineHeight: "14px", marginInlineEnd: "6px",
                borderRadius: "50%", textAlign: "center", fontSize: "11px", fontWeight: "700", background: "#d97706", color: "#000" });
            sign.setAttribute("aria-hidden", "true");
            status.append(sign);
        }
        const said = make("span", "said", [...cases.map(sentence), ...(view.text && !shown.length ? [nothing.textContent] : [])].join(" "));
        if (!caution && soft) said.style.opacity = "0.8";
        status.append(said);
        status.style.background = caution ? `color-mix(in srgb, #d97706 14%, ${band})` : band;
        nothing.style.display = shown.length ? "none" : "block";
        if (all) { all.disabled = changed || !shown.length; all.style.opacity = all.disabled ? "0.5" : ""; all.hidden = tooMany; }
        for (const b of gotos()) { b.disabled = changed; style(b, { textDecoration: changed ? "none" : "underline", cursor: changed ? "default" : "pointer" }); }
        tfoot.replaceChildren();
        if (showsTotals(list, cases)) {
            const tr = doc.createElement("tr");
            if (placed) tr.append(style(cell("td", "", false, true), { background: band }));
            list.columns.forEach((c, i) => {
                const t = list.totals.get(c.name), td = cell("td", "", true, !placed && i === 0);
                td.style.background = band;
                if (t) {
                    const l = style(doc.createElement("div"), { fontSize: "11px", whiteSpace: "nowrap" });
                    l.textContent = t.label;
                    const v = style(doc.createElement("div"), { fontWeight: "600", whiteSpace: "nowrap" });
                    v.textContent = t.text;
                    td.append(l, v);
                }
                tr.append(td);
            });
            tfoot.append(tr);
        }
        foot.replaceChildren();
        if (!view.text && drawn < Math.min(shown.length, ROWS_MAX)) {
            const step = Math.min(ROWS_STEP, Math.min(shown.length, ROWS_MAX) - drawn);
            const more = button("more", T("rows.more", "Show {n} more", { n: N(step) }, step));
            more.addEventListener("click", () => {
                const top = scroller.scrollTop, from = drawn;
                drawn += step;
                addRows(from, drawn);
                say();
                fit(from);
                trim(from);
                markHits(from);
                settle();
                hold();
                cut();
                snap();
                scroller.scrollTop = top;
                (foot.querySelector("button") ?? title).focus({ preventScroll: true });
            });
            foot.append(more);
        } else if (listed() < shown.length && sheet) foot.append(T("rows.rest", "The rest are in the sheet."));
        if (tooMany) foot.append(T("rows.too_many", "This Excel can't select separate rows together. Press a row number to go to it."));
        foot.style.display = foot.childNodes.length ? "flex" : "none";
        log("rows-panel", { rows: total, drawn, cases: cases.join(",") });
    }

    // ---- the rows as text ----
    // It lies over the list, which stays as it was under it.
    const area = style(make("textarea", "area"), { position: "absolute", inset: "0", zIndex: "6", boxSizing: "border-box", width: "100%", height: "100%", margin: "0",
        padding: "4px 8px", border: `1px solid ${edge}`, borderRadius: "0", background: paper, color: "inherit", font: "12px/1.5 ui-monospace, Consolas, Menlo, monospace", whiteSpace: "pre",
        overflow: "auto", resize: "none", scrollbarColor: bar, outlineOffset: "-2px", display: "none" }) as HTMLTextAreaElement;
    area.wrap = "off"; area.spellcheck = false;
    // Not `readOnly`: a report page takes the keys pressed in a field it can't write to for its own, so the copy key would copy the
    // visual and Delete would remove it. This field takes the keys as any other does, and refuses every change itself.
    area.setAttribute("aria-readonly", "true");
    area.inputMode = "none";
    let written = "";
    area.addEventListener("beforeinput", e => e.preventDefault());
    // Text composed from several keys can't be refused beforehand, so it is taken out again.
    area.addEventListener("input", () => { if (area.value !== written) { area.value = written; area.select(); } });
    area.setAttribute("aria-label", T("rows.text", "Text to copy"));
    if (offersText) body.append(area);
    let spoken: ReturnType<typeof setTimeout> | undefined;
    // All of it at the first press, so that the copy key is the next one; a part that the reader marks stays marked.
    area.addEventListener("focus", () => { area.select(); style(area, { outline: `2px solid ${plain ? "Highlight" : "currentColor"}` }); });
    area.addEventListener("blur", () => { area.style.outline = "none"; });
    // A press on text that is already marked takes the mark away only after the click, so look once that is done.
    area.addEventListener("click", () => setTimeout(() => { if (!closed && doc.activeElement === area && area.selectionStart === area.selectionEnd) area.select(); }));
    // All of the text is copied as a table too, by the button and by the copy key alike. A part of it is copied as the text alone.
    const both = (e: ClipboardEvent) => {
        const to = e.clipboardData;
        if (!to || area.selectionStart !== 0 || area.selectionEnd !== area.value.length) return;
        const rows = shown.slice(0, ROWS_MAX);
        to.setData("text/plain", rowsAsText(list, rows));
        to.setData("text/html", rowsAsTable(list, rows));
        e.preventDefault();
    };
    for (const type of ["copy", "cut"] as const) area.addEventListener(type, both);
    /** Says in the line above the text what became of the copy, for a moment. */
    function tell(text: string, ms: number): void {
        const line = status.querySelector<HTMLElement>(`.${ROWS_PANEL_CLASS}-said`);
        if (closed || !line) return;
        clearTimeout(spoken);
        // A notice of two lines keeps its room, so that the text under it stays where it is.
        status.style.minHeight = `${status.offsetHeight}px`;
        line.textContent = text;
        spoken = setTimeout(() => { if (!closed && view.text) say(); }, ms);
    }
    copy.addEventListener("click", async () => {
        area.focus({ preventScroll: true });
        area.select();
        // The browser's own copy needs no permission; some frames refuse one of the two ways, some both.
        let route = "";
        try { if (doc.execCommand?.("copy")) route = "browser"; } catch { /* the other way */ }
        if (!route) try { const c = doc.defaultView?.navigator?.clipboard; if (c) { await c.writeText(area.value); route = "clipboard"; } } catch { /* the reader's own key */ }
        log("rows-copy", { rows: Math.min(shown.length, ROWS_MAX), route: route || "none" });
        tell(route ? T("rows.text.copied", "Copied") : T("rows.text.keys", "Press Ctrl+C (Cmd+C on a Mac) to copy, then Escape."), route ? SAID_MS : 3 * SAID_MS);
    });
    /** The text follows the list: the same rows, in the same order, up to the same limit. */
    function fill(): void {
        if (!view.text) return;
        area.value = written = rowsAsText(list, shown.slice(0, ROWS_MAX));
        area.scrollTop = 0; area.scrollLeft = 0;
        if (doc.activeElement === area) area.select();
    }
    /** Draws the switch and what it stands on. */
    function face(): void {
        flip.setAttribute("aria-pressed", String(view.text));
        const on = view.text;
        style(flip, plain ? { background: on ? (forced ? "Highlight" : colors.text) : "transparent", color: on ? (forced ? "HighlightText" : colors.background) : "inherit" }
            : { background: on ? "color-mix(in srgb, currentColor 14%, transparent)" : "transparent", borderColor: on ? edge : "", boxShadow: on ? `inset 0 0 0 1px ${edge}` : "none" });
        if (!on) flip.style.border = line;
        flip.style.setProperty("forced-color-adjust", plain && on ? "none" : "");
        area.style.display = on ? "block" : "none";
        copy.style.visibility = on ? "" : "hidden";
        // Out of sight and out of the Tab key's way, with its place and its scroll kept.
        scroller.style.visibility = on ? "hidden" : "";
        for (const c of covers) c.style.visibility = on ? "hidden" : "";
        fill();
    }
    flip.addEventListener("click", () => {
        view.text = !view.text;
        log("rows-text", { on: view.text, rows: Math.min(shown.length, ROWS_MAX) });
        face();
        say();
        if (view.text) area.focus({ preventScroll: true });
        else { cut(); snap(); }
    });

    // ---- the search ----
    /** What each row says, as a search reads it: its cells, one after another, so that no word is found across two of them. */
    const read: string[] = [];
    let typing: ReturnType<typeof setTimeout> | undefined;
    /** The rows a search found, in the source's order. The first search of a long list reads it in slices. */
    function search(): void {
        clearTimeout(typing);
        if (closed) return;
        const next = searchWords(box.value), until = total * list.columns.length > SLICE_FROM ? Date.now() + SLICE_MS : Infinity;
        while (next.length && read.length < total) {
            if (Date.now() > until) { typing = setTimeout(search, 0); return; }
            for (let k = 0; k < 20 && read.length < total; k++) read.push(list.columns.map(c => searchable(list.text(list.rows[read.length], c))).join("\u0001"));
        }
        if (next.join(" ") === words.join(" ")) return;
        words = next;
        shown = words.length ? list.rows.filter((_, i) => words.every(w => read[i].includes(w))) : list.rows;
        drawn = Math.min(ROWS_STEP, shown.length);
        tbody.replaceChildren();
        veiled = "";
        addRows(0, drawn);
        say();
        fit(0);
        trim(0);
        markHits(0);
        settle();
        hold();
        cut();
        snap();
        scroller.scrollTop = 0;
        fill();
        log("rows-search", { rows: total, found: shown.length });
    }
    function hitLook(m: HTMLElement, on: boolean): void {
        style(m, { color: "inherit", background: on ? hit || "transparent" : "transparent", outline: on && !hit ? "1px solid currentColor" : "none", borderRadius: "2px" });
    }
    /** Marks the words found, in the text as it is drawn; a hit in what a cell had no room for marks the whole of its text. */
    function markHits(from: number): void {
        if (!words.length) return;
        Array.from(tbody.rows).slice(from).forEach((tr, k) => list.columns.forEach((c, j) => {
            const e = tr.cells[j + (placed ? 1 : 0)]?.firstElementChild as HTMLElement | null, text = e?.textContent ?? "";
            if (!e || !text) return;
            let spans = searchHits(text, words);
            if (!spans.length) {
                const all = searchable(list.text(shown[from + k], c));
                if (!words.some(w => all.includes(w))) return;
                spans = [[0, text.length]];
            }
            const parts: Array<string | HTMLElement> = [];
            let at = 0;
            for (const [a, b] of spans) {
                const m = doc.createElement("mark");
                m.textContent = text.slice(a, b);
                hitLook(m, true);
                parts.push(text.slice(at, a), m);
                at = b;
            }
            e.replaceChildren(...parts, text.slice(at));
        }));
    }
    const wiped = () => { wipe.style.display = box.value ? "block" : "none"; hint.style.display = box.value ? "none" : ""; };
    function clearSearch(): void { box.value = ""; wiped(); search(); }
    box.addEventListener("input", () => { wiped(); clearTimeout(typing); typing = setTimeout(search, TYPING_MS); });
    box.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); search(); } });
    wipe.addEventListener("click", () => { clearSearch(); box.focus({ preventScroll: true }); });
    lens.addEventListener("click", () => {
        const open = find.style.display === "none";
        find.style.display = open ? "" : "none";
        lens.setAttribute("aria-expanded", String(open));
        // A search nobody can see any more is over.
        if (open) box.focus({ preventScroll: true }); else clearSearch();
        cut();
        snap();
    });
    /** Decides where the search goes: as soon as the heading's buttons are known. */
    function placeSearch(): void {
        const wide = head.clientWidth;
        if (offersText && wide) {
            // The switch's word, where it leaves the name and a full search field their room.
            flipWord.style.display = "";
            const rest = [back, all, shut, flip, copy].reduce((w, b) => w + (b?.offsetWidth ? b.offsetWidth + 8 : 0), 16);
            if (wide - rest - MIN_TITLE * 1.5 < (searching ? MAX_FIELD + 8 : 0)) flipWord.style.display = "none";
        }
        // Where its word would send a button to one more line, the copy button is a sign.
        if (offersText && wide && [back, all, shut, flip, copy].reduce((w, b) => w + (b?.offsetWidth ? b.offsetWidth + 8 : 0), 8 + (searching ? 32 : 0)) > wide) {
            style(copy, { display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "0" });
            copy.title = copyWord;
            copy.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="4.5" width="8" height="8" rx="1"/><path d="M9.5 4.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/></svg>';
        }
        const others = [back, all, shut, ...(offersText ? [flip, copy] : [])].reduce((w, b) => w + (b?.offsetWidth ? b.offsetWidth + 8 : 0), 16);
        const room = wide - others - 10 - MIN_TITLE;
        if (!wide) return;
        if (!searching) { title.style.flexBasis = wide - others < MIN_TITLE ? "100%" : `${MIN_TITLE}px`; return; }
        if (wide >= FIELD_FROM && room >= MIN_FIELD) {
            // No wider than leaves the name its place: a heading that wraps would push the close control down. And only beside a name of two lines at most.
            find.style.flexBasis = `${Math.min(MAX_FIELD, room)}px`;
            if (title.offsetHeight <= 2 * LINE + 2) return;
        }
        lens.style.display = "inline-flex";
        // Too narrow for the name beside the buttons: the name takes the first line, they the second.
        if (wide - others - lens.offsetWidth - 8 < MIN_TITLE) title.style.flexBasis = "100%";
        style(find, { flex: "1 1 100%", display: "none" });
        if (title.offsetHeight > 2 * LINE + 2) title.style.flexBasis = "100%";
        head.append(find);
    }

    function escape(): void { if (box.value) clearSearch(); else close(); }
    function close(): void {
        if (closed) return;
        closed = true;
        clearTimeout(typing);
        clearTimeout(spoken);
        resized?.disconnect();
        el.remove();
        onClose();
    }
    shut.addEventListener("click", close);
    back.addEventListener("click", close);
    all?.addEventListener("click", () => void go(shown, words.length ? "found" : "all"));
    el.addEventListener("keydown", e => {
        e.stopPropagation();
        if (e.key === "Escape") { e.preventDefault(); escape(); return; }
        // One stop for the Tab key; the arrows go from number to number.
        const to = gotos(), at = to.indexOf(doc.activeElement as HTMLButtonElement);
        if (at < 0) return;
        const next = e.key === "ArrowDown" ? to[at + 1] : e.key === "ArrowUp" ? to[at - 1] : undefined;
        if (next) { e.preventDefault(); to[at].tabIndex = -1; next.tabIndex = 0; next.focus(); }
    });

    addRows(0, drawn);
    say();
    container.append(el);
    fit(0);
    trim(0);
    hold();

    back.hidden = true;
    placeSearch();

    // ---- size: up to six rows, at most 60% of the frame; a short frame is all panel ----
    const frame = container.clientHeight || 0;
    const rowH = tbody.rows[0]?.offsetHeight || 0;
    const fixed = head.offsetHeight + status.offsetHeight - LIFT + (thead.offsetHeight ? thead.offsetHeight - TUCK : 0) + foot.offsetHeight - LAP;
    const cap = Math.floor(frame * MAX_FRACTION);
    /** The first `n` lines as they are drawn, and the totals when that is all of them. */
    const heightOf = (n: number) => Array.from(tbody.rows).slice(0, n).reduce((h, r) => h + r.offsetHeight, 0) + (total <= n ? tfoot.offsetHeight || 0 : 0);
    if (rowH > 0) el.style.height = `${Math.min(cap, fixed + heightOf(SEEN_ROWS) + (el.offsetHeight - el.clientHeight || 2) + 1)}px`;
    const whole = frame > 0 && (frame < SHORT_FRAME || (rowH > 0 && (cap < fixed + rowH * Math.min(MIN_ROWS, total) || !!deps.hides?.(el.getBoundingClientRect().top))));
    back.hidden = !whole;
    shut.hidden = whole;
    if (whole) style(el, { top: "0", height: "auto", borderRadius: plain ? "0" : "6px" });
    // Back to chart is wider than the close control it stands in for.
    if (whole) placeSearch();
    el.dataset.size = whole ? "whole" : "docked";
    if (view.text) { face(); say(); }
    settle();
    hold();
    cut();
    snap();
    // A host may take some of the frame back, and the search takes a line: the last line in view is cut anew.
    let seen = scroller.clientHeight, across = el.clientWidth;
    const resized = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (el.clientWidth !== across) { across = el.clientWidth; resettle = true; settle(); hold(); snap(); } if (scroller.clientHeight === seen) return; seen = scroller.clientHeight; cut(); snap(); }) : null;
    resized?.observe(scroller);
    title.focus({ preventScroll: true });
    return { el, close, escape };
}
