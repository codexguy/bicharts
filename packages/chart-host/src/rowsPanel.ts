// THE ROWS PANEL: the rows behind a mark, docked to the bottom of the chart's own frame. markRows.ts decides what it holds and what may
// be said about it; this draws it. It reads and points, nothing else: no row leaves the page, and the log gets counts and case names only.
//
// Styled here through element styles, not by classes a host has to know, so it looks the same in every host.

import { CONTROL_CLASS } from "./contract";
import { hostText, type StringSource } from "./hostText";
import { chartNumberCulture, isRightToLeft } from "./numberCulture";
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
    /** The frame's own colors. Without them, dark on white. */
    colors?(): { background: string; text: string } | null;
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
}

export interface RowsPanel {
    readonly el: HTMLElement;
    close(): void;
}

export const ROWS_PANEL_CLASS = "lch-rows";
/** The panel appears under a pointer that may still be pressing, so its rows take no press at first. */
const SETTLE_MS = 700;
/** How far the sentence above the list lies over its upper edge, in pixels. */
const LAP = 3;
/** Under this frame height, or with room for fewer rows than MIN_ROWS, the panel is the whole frame. */
const SHORT_FRAME = 220, MAX_FRACTION = 0.6, SEEN_ROWS = 6, MIN_ROWS = 3;
/** A line of text at the panel's own size, and the narrowest a text column is made before the table scrolls sideways instead. */
const LINE = 1.35 * 12, MIN_TEXT = 64;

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
    const colors = source.colors?.() ?? { background: "#ffffff", text: "#1f2937" };
    const line = "1px solid color-mix(in srgb, currentColor 22%, transparent)";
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
                background: colors.background, color: colors.text, borderTop: line, font: "12px/1.35 system-ui, 'Segoe UI', sans-serif", textAlign: "start" });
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
    const head = style(make("div", "head"), { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px", padding: "4px 8px" });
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
    // The way out comes first, so that a narrow heading wraps the other button and never this one.
    head.append(title, back, ...(all ? [all] : []), shut);

    // It lies LAP pixels over the list's upper edge, and over all in it: on a page drawn at 103% a row on its way out can shine through at that
    // edge, whatever the heading there covers. The heading makes up for those pixels.
    const status = style(make("div", "status"), { padding: "0 8px 4px", position: "relative", zIndex: "5", background: colors.background });
    status.setAttribute("role", "status");
    const scroller = style(make("div", "scroll"), { overflow: "auto", flex: "1 1 auto", minHeight: "0", marginTop: `-${LAP}px` });
    const foot = style(make("div", "foot"), { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px", padding: "4px 8px" });
    el.append(head, status, scroller, foot);

    // Without a name the pick may be a lasso's: "these marks", unless it is known to be one.
    const several = marks > 1 || (!name && !deps.one);
    const sentence = (c: RowsCase): string => {
        switch (c) {
            case "changed": return T("rows.case.changed", "The table has changed since this chart was drawn. Redraw the chart to go to the rows.");
            case "partial": return facts.sourceRows != null && facts.sentRows != null
                ? T("rows.case.partial.n", "This chart was drawn from {sent} of {all} rows. Rows beyond that aren't listed here.", { sent: N(facts.sentRows), all: N(facts.sourceRows) }, facts.sourceRows)
                : T("rows.case.partial", "This chart was drawn from part of the table. Rows beyond that aren't listed here.");
            case "grouped": return T("rows.case.grouped", "Each line is a total as the report grouped it, not a single record.");
            case "filtered": return T("rows.case.filtered", "A filter is on. Rows it hides aren't in the chart or in this list.");
            case "columns": return T("rows.case.columns", "Only the columns sent to the chart are listed.");
            case "window": return lines ? T("rows.case.window.lines", "Showing {drawn} of {all} lines.", { drawn: N(drawn), all: N(total) }, total) : T("rows.case.window", "Showing {drawn} of {all} rows.", { drawn: N(drawn), all: N(total) }, total);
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
    style(table, { borderCollapse: "separate", borderSpacing: "0", minWidth: "100%" });
    const cell = (tag: "th" | "td", text: string, numeric: boolean, first: boolean, header = false, oneLine = numeric) => {
        const c = style(doc.createElement(tag), { padding: `3px ${pad}px`, textAlign: numeric ? "end" : "start", borderBottom: line, verticalAlign: "top",
                                                  fontWeight: header ? "600" : "400", background: colors.background,
                                                  whiteSpace: oneLine || header ? "nowrap" : "normal" });
        if (first) style(c, { position: "sticky", [side]: "0", zIndex: header ? "3" : "1" });
        // Two pixels past the edge: on a page drawn at 103% the edge falls between two pixels, and a row on its way out would show there.
        if (header) style(c, { position: "sticky", top: "-2px", paddingTop: `${5 + LAP}px`, zIndex: first ? "3" : "2" });
        // The table's own words read in their own direction, the cut's "…" at their own end; the column still lines up with the panel.
        const own = (e: HTMLElement) => { if (!numeric) { e.dir = "auto"; if (rtl) e.style.textAlign = "right"; } return e; };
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
    if (placed) hr.append(cell("th", T("rows.row", "Row"), false, true, true));
    list.columns.forEach((c, i) => hr.append(cell("th", c.name, c.numeric, !placed && i === 0, true)));
    for (const th of Array.from(hr.children)) th.setAttribute("scope", "col");
    thead.append(hr);
    table.append(thead, tbody, tfoot);
    scroller.append(table);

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
        let at = thead.offsetHeight, best: number | null = null;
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
    // Half a number reads as another number. So a number or a date that isn't whole in view isn't shown, with "…" in its heading; a text fades out.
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
            }
        });
    }
    function cover(): void {
        const heads = Array.from(hr.children) as HTMLElement[], frame = el.getBoundingClientRect(), sc = scroller.getBoundingClientRect();
        const wide = scroller.scrollWidth > scroller.clientWidth + 1;
        const inner = { left: sc.left + scroller.clientLeft, right: sc.left + scroller.clientLeft + scroller.clientWidth };
        const last = heads[Math.min(held, heads.length) - 1]?.getBoundingClientRect();
        const from = rtl ? inner.left : last?.right ?? inner.left, to = rtl ? last?.left ?? inner.right : inner.right;
        const free = heads.slice(held).map((h, i) => ({ at: i + held, box: h.getBoundingClientRect(), column: list.columns[i + held - (placed ? 1 : 0)] }));
        const off: number[] = [];
        covers.forEach((c, end) => {
            const atRight = (end === 1) !== rtl;
            const f = !wide ? undefined : free.find(x => atRight ? x.box.left < to - 1 && x.box.right > to + 1 : x.box.left < from - 1 && x.box.right > from + 1);
            // A column wider than the room is whole nowhere: it is shown as far as it goes, and fades.
            const solid = !!f && f.box.width <= to - from + 1 && (f.column.numeric || f.column.date);
            if (!f) { c.style.display = "none"; return; }
            if (solid) off.push(f.at);
            const left = atRight ? Math.max(f.box.left, from) : from, right = atRight ? to : Math.min(f.box.right, to), width = solid ? right - left : Math.min(right - left, 28);
            style(c, { display: "block", top: `${sc.top - frame.top}px`, height: `${scroller.clientHeight}px`, width: `${width}px`,
                left: `${(atRight ? right - width : left) - frame.left}px`,
                background: solid ? "none" : `linear-gradient(to ${atRight ? "right" : "left"}, transparent, ${colors.background})` });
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
            const row = list.rows[i], tr = doc.createElement("tr");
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
        const cases = rowsCases(facts, { rows: total, drawn, changed });
        // Plain description has no sign. What a reader could go wrong without has one: the list lacks rows, or can't lead back to them.
        const caution = cases.some(c => c === "partial" || c === "filtered" || c === "changed");
        status.replaceChildren();
        if (caution) {
            const sign = style(make("span", "sign", "!"), { display: "inline-block", width: "14px", height: "14px", lineHeight: "14px", marginInlineEnd: "6px",
                borderRadius: "50%", textAlign: "center", fontSize: "11px", fontWeight: "700", background: "#d97706", color: "#000" });
            sign.setAttribute("aria-hidden", "true");
            status.append(sign);
        }
        const said = make("span", "said", cases.map(sentence).join(" "));
        if (!caution) said.style.opacity = "0.8";
        status.append(said);
        status.style.background = caution ? `color-mix(in srgb, #d97706 14%, ${colors.background})` : colors.background;
        if (all) { all.disabled = changed; all.style.opacity = changed ? "0.5" : ""; all.hidden = tooMany; }
        for (const b of gotos()) { b.disabled = changed; style(b, { textDecoration: changed ? "none" : "underline", cursor: changed ? "default" : "pointer" }); }
        tfoot.replaceChildren();
        if (showsTotals(list, cases)) {
            const tr = doc.createElement("tr");
            if (placed) tr.append(cell("td", "", false, true));
            list.columns.forEach((c, i) => {
                const t = list.totals.get(c.name), td = cell("td", "", true, !placed && i === 0);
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
        if (drawn < Math.min(total, ROWS_MAX)) {
            const step = Math.min(ROWS_STEP, Math.min(total, ROWS_MAX) - drawn);
            const more = button("more", T("rows.more", "Show {n} more", { n: N(step) }, step));
            more.addEventListener("click", () => {
                const top = scroller.scrollTop, from = drawn;
                drawn += step;
                addRows(from, drawn);
                say();
                fit(from);
                trim(from);
                hold();
                cut();
                snap();
                scroller.scrollTop = top;
                (foot.querySelector("button") ?? title).focus({ preventScroll: true });
            });
            foot.append(more);
        } else if (drawn < total && sheet) foot.append(T("rows.rest", "The rest are in the sheet."));
        if (tooMany) foot.append(T("rows.too_many", "This Excel can't select separate rows together. Press a row number to go to it."));
        foot.style.display = foot.childNodes.length ? "flex" : "none";
        log("rows-panel", { rows: total, drawn, cases: cases.join(",") });
    }

    function close(): void {
        if (closed) return;
        closed = true;
        el.remove();
        onClose();
    }
    shut.addEventListener("click", close);
    back.addEventListener("click", close);
    all?.addEventListener("click", () => void go(list.rows, "all"));
    el.addEventListener("keydown", e => {
        e.stopPropagation();
        if (e.key === "Escape") { e.preventDefault(); close(); return; }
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

    // ---- size: up to six rows, at most 60% of the frame; a short frame is all panel ----
    const frame = container.clientHeight || 0;
    const rowH = tbody.rows[0]?.offsetHeight || 0;
    const fixed = head.offsetHeight + status.offsetHeight + (thead.offsetHeight || 0) + foot.offsetHeight - LAP;
    const cap = Math.floor(frame * MAX_FRACTION);
    /** The first `n` lines as they are drawn, and the totals when that is all of them. */
    const heightOf = (n: number) => Array.from(tbody.rows).slice(0, n).reduce((h, r) => h + r.offsetHeight, 0) + (total <= n ? tfoot.offsetHeight || 0 : 0);
    if (rowH > 0) el.style.height = `${Math.min(cap, fixed + heightOf(SEEN_ROWS) + 2)}px`;
    const whole = frame > 0 && (frame < SHORT_FRAME || (rowH > 0 && (cap < fixed + rowH * Math.min(MIN_ROWS, total) || !!deps.hides?.(el.getBoundingClientRect().top))));
    back.hidden = !whole;
    shut.hidden = whole;
    if (whole) style(el, { top: "0", height: "auto", borderTop: "none" });
    el.dataset.size = whole ? "whole" : "docked";
    cut();
    snap();
    title.focus({ preventScroll: true });
    return { el, close };
}
