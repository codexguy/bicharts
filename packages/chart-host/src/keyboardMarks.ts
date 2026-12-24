// EVERY SELECTABLE MARK WORKS FROM THE KEYBOARD.
//
// Nothing in a chart took focus - no row, tile, header or badge - so a reader without a mouse couldn't pick a country,
// and a page that needs a picked country (to add an action item to it) was closed to them. The host knows which
// elements select (the marks it wires for clicks), so the host makes them reachable: one tab stop per chart (a roving
// tabindex), arrows and Home / End move it, Enter or Space selects exactly as a click does (Ctrl or Shift add), Escape
// clears. A note's badge and a control the chart declares (CONTROL_CLASS) take focus too, and Enter presses them; a
// control that only wraps other controls, buttons, boxes or a slider takes none, so what it holds is what is reached.
//
// A MARK THAT SELECTS NOTHING IS STILL READ. On a chart whose selection reaches nothing (a map, a time series or KPI
// tiles with no `selects`) the tooltip is the only way to read a mark's figures, so its marks take the same one tab stop,
// the same arrows and the same name, as an image rather than a button: no pressed state, and Enter or Space is the click
// the host already turns into nothing.
//
// BEHIND A FLAG ON EVERY PATH. The server writes KEYBOARD_STAMP at the head of a chart's code while its
// keyboard switch is on, and the host wires keys only for a stamped chart. The stamp travels with the
// code into every host (a React page, the Excel add-in, a saved chart) with nothing for a page or an agent to pass, and
// a chart generated while the switch was off stays as it was until it is regenerated.

import { formatSourceDate, type SourceFormats } from "./sourceDateFormat";
import { chartNumberCulture } from "./numberCulture";
import { ROW_IDX_ATTR } from "./contract";
import { rowIdxsFromMark } from "./selection";
import { MARK_TIP_ATTR, parseMarkTip } from "./markTip";
import type { RenderTextFn } from "./hostText";

export const KEYBOARD_STAMP = "// bic:keyboard-marks";
const STAMP_RE = /^[ \t]*\/\/[ \t]*bic:keyboard-marks\b/;
/** How many lines from the top the stamp may sit: a host writes its own header above the code (chart-mcp's is four). */
const STAMP_HEAD_LINES = 12;

/** Whether the code carries the keyboard stamp in its header. */
export function codeHasKeyboardStamp(code: unknown): boolean {
    if (typeof code !== "string" || !code) return false;
    let start = 0;
    for (let n = 0; n < STAMP_HEAD_LINES && start <= code.length; n++) {
        const end = code.indexOf("\n", start);
        const line = code.slice(start, end < 0 ? code.length : end);
        if (STAMP_RE.test(line)) return true;
        if (end < 0) break;
        start = end + 1;
    }
    return false;
}

/** On the container while its chart works from the keyboard. */
export const KEYBOARD_CLASS = "lch-keyboard";
/** On each element the host made focusable, so it never touches one the chart made focusable itself. */
export const WIRED_ATTR = "data-lch-kb";
/** On each mark of a run the reader is marking with Shift and the arrows, until Enter sends it as a lasso. */
export const RANGE_ATTR = "data-lch-kb-range";

export interface KeyboardEnv {
    container: HTMLElement;
    /** The elements a click selects (the host's click selector). */
    markSelector: string;
    /** Elements pressed with Enter: the chart's declared controls and the host's badges. */
    pressSelector: string;
    /** Elements never to treat as marks (the host's own layers). */
    skipSelector: string;
    /** True while a click on a mark selects nothing (the marks are then read as images, with no pressed state). */
    inert(): boolean;
    /** Select a mark as a click on it would. */
    select(mark: Element, mods: { ctrl: boolean; shift: boolean }): void;
    /** The reader's clear: Ctrl+Shift+C on every host (Power BI's own clear-selection key), and Escape where the host
     *  lets it (escapeClears). */
    clear(): void;
    /** Whether Escape clears. False for a host whose frame uses Escape to move focus out of the chart (Power BI), so
     *  leaving the chart never wipes the reader's selection there. Default true. */
    escapeClears?: boolean;
    isSelected(mark: Element): boolean;
    /** What a screen reader calls a mark that names nothing itself. `peers` finds the chart's elements for the same rows
     *  (markNameOf reads a bar's name from the label beside it). */
    labelOf(mark: Element, peers: MarkPeers): string | null;
    /** A stable key for a mark across redraws (its rows). */
    keyOf(mark: Element): string;
    /** THE LASSO FROM THE KEYBOARD. Present when the host can send a group of marks as a lasso: true when this chart has
     *  one now (Shift with an arrow then marks a run, and Enter sends it here), false when it has none (Shift with an
     *  arrow stays a plain move). Called with no marks to ask, with marks to send. */
    lassoMarks?(marks: Element[] | null): boolean;
}

export interface KeyboardHandle {
    /** Re-apply tab stops, roles, names and pressed state after a draw or a selection change. */
    refresh(): void;
    destroy(): void;
}

/** A Date from any window (a chart drawn in a frame hands over its own realm's Date). */
const isDate = (v: unknown): v is Date => Object.prototype.toString.call(v) === "[object Date]";

/** A column the payload serialised as a date: its cells are ISO instants (or Dates), never text the reader typed. The
 *  same test the selection card uses, so a mark's name and its card agree on what a date is. */
const isDateColumn = (c: any): boolean => /^datetime/i.test(String(c?.dataType ?? ""));

/** What a screen reader calls a row: its first few values, numbers and dates in the reader's culture, internal columns
 *  left out. A Date is read as the reader's date, never as its String() (weekday, time and time zone); one that names
 *  no day is skipped like a blank. A DATE COLUMN'S CELL IS READ AS A DATE TOO: a host sends it as an ISO instant
 *  ("2024-01-01T00:00:00.000Z"), which is the wire's form and nobody's words, so it is printed the way the selection
 *  card prints it - the source's own format when the caller holds one, else the reader's date. Other text is kept as
 *  it is. Shared so every host names a mark the same way. */
export function rowNameOf(columns: ReadonlyArray<unknown>, row: ReadonlyArray<unknown> | null | undefined,
                          culture?: string, formats?: SourceFormats | null): string | null {
    const parts = rowNameParts(columns, row, culture, formats);
    return parts.length ? parts.join(", ") : null;
}

function rowNameParts(columns: ReadonlyArray<unknown>, row: ReadonlyArray<unknown> | null | undefined,
                      culture?: string, formats?: SourceFormats | null): string[] {
    if (!row) return [];
    const parts: string[] = [];
    (columns || []).forEach((c: any, i: number) => {
        const name = typeof c === "string" ? c : c?.name;
        const v = row[i];
        if (parts.length >= 4 || v == null || v === "" || (typeof name === "string" && name.startsWith("__"))) return;
        if (isDateColumn(c) && (typeof v === "string" || isDate(v))) {
            let shown: string | null = null;
            try {
                shown = formatSourceDate(v, { format: formats?.byColumn?.[String(name ?? "")] ?? null, dialect: formats?.dialect, culture });
            } catch { shown = null; }
            if (shown) { parts.push(shown); return; }
        }
        // A culture code the runtime does not know throws in toLocale*: the name is read without it, never lost. A
        // right-to-left reader's digits are Latin, as the chart's own (numberCulture.ts).
        const inCulture = (print: (c: string | undefined) => string): string => {
            try { return print(chartNumberCulture(culture) || undefined); } catch { return print(undefined); }
        };
        if (isDate(v)) {
            if (!Number.isNaN(v.getTime())) parts.push(inCulture(c2 => v.toLocaleDateString(c2)));
            return;
        }
        parts.push(typeof v === "number" ? inCulture(c2 => v.toLocaleString(c2, { maximumFractionDigits: 2 })) : String(v));
    });
    return parts;
}

/** The chart's elements for exactly the rows a mark stands for, in page order, the mark itself left out. */
export type MarkPeers = (mark: Element) => ReadonlyArray<Element>;

export interface MarkNameData {
    columns: ReadonlyArray<unknown>;
    rows: ReadonlyArray<ReadonlyArray<unknown>>;
    culture?: string;
    formats?: SourceFormats | null;
    /** The host's text in the reader's language (RenderOptions.text); English without it. */
    text?: RenderTextFn | null;
}

/** The most pieces of a mark read out: a name, not the whole of a wide table row. */
const NAME_PIECES = 6;
const SAYS_SOMETHING = /[\p{L}\p{N}]/u;
/** Words rather than a figure: "Backorder 1.09K" names a mark, "12%", "1.2K" and "12 days" do not. */
const HAS_A_WORD = /\p{L}{2}|[^\p{Script=Latin}\P{L}]/u;
/** A number and its unit: "12 days", "1,234 USD", "1,2 Mio.". Still a figure, whatever the unit's language. */
const NUMBER_AND_UNIT = /^[^\p{L}\p{N}]*\p{N}[\p{N}\p{P}\p{S}\s]*[\p{L}\p{M}]*[^\p{L}\p{N}]*$/u;
const namesSomething = (w: string) => HAS_A_WORD.test(w) && !NUMBER_AND_UNIT.test(w);
const NOT_READ = new Set(["title", "desc", "style", "script", "defs"]);

/** The words an element draws, a piece per label, in page order. A label cut to its room ("San Franci...") is read whole:
 *  from the full text the label helper keeps on it, or from its own title. */
function wordsOf(el: Element): string[] {
    const out: string[] = [];
    const add = (raw: string | null | undefined, from: Element) => {
        let said = (raw ?? "").replace(/\s+/g, " ").trim();
        if (said.includes("\u2026")) {
            const full = (from as any).__llmFullLabel ?? from.querySelector(":scope > title")?.textContent;
            if (typeof full === "string" && full.trim()) said = full.replace(/\s+/g, " ").trim();
        }
        if (SAYS_SOMETHING.test(said) && !out.includes(said)) out.push(said);
    };
    const walk = (e: Element) => {
        const tag = (e.localName || "").toLowerCase();
        if (out.length >= NAME_PIECES || NOT_READ.has(tag) || e.getAttribute("aria-hidden") === "true") return;
        const style = (e as HTMLElement).style;
        if (style?.display === "none" || style?.visibility === "hidden") return;
        const own = Array.from(e.childNodes).filter(n => n.nodeType === 3).map(n => n.nodeValue).join(" ");
        if (tag === "text") {
            // An SVG label is one piece however many lines it wraps to.
            const lines = Array.from(e.children).filter(c => !NOT_READ.has((c.localName || "").toLowerCase())).map(c => c.textContent);
            add([own, ...lines].join(" "), e);
            return;
        }
        add(own, e);
        for (const c of Array.from(e.children)) walk(c);
    };
    walk(el);
    return out.slice(0, NAME_PIECES);
}

const sameValue = (a: unknown, b: unknown) => a === b || (isDate(a) && isDate(b) && a.getTime() === b.getTime());

const timeOf = (c: unknown, v: unknown): number =>
    isDate(v) ? v.getTime() : isDateColumn(c) && typeof v === "string" ? Date.parse(v) : NaN;

/** A date column of a table read once, as times (NaN where a cell is no date), with the span it runs over and each date
 *  as already printed: a chart asks for the same cells for every one of its marks. */
interface TableTimes { times: Float64Array; ms: number; read: Map<string, string | undefined> }
const tableTimes = new WeakMap<object, Map<number, TableTimes>>();
function timesOf(c: unknown, i: number, rows: MarkNameData["rows"]): TableTimes {
    let cols = tableTimes.get(rows);
    if (!cols) tableTimes.set(rows, cols = new Map());
    let t = cols.get(i);
    if (!t) {
        const times = Float64Array.from(rows, row => timeOf(c, row?.[i]));
        let lo = Infinity, hi = -Infinity;
        for (const at of times) { if (at < lo) lo = at; if (at > hi) hi = at; }
        cols.set(i, t = { times, ms: hi >= lo ? hi - lo : 0, read: new Map() });
    }
    return t;
}

/** What a group of rows says of itself: each value they ALL hold, and the dates they run between when those are a part of the
 *  table's (a week's candle, a month's point; a line over the whole table is not told apart by its dates). A figure or a
 *  short value ("17", "true", "C") is read with its column's name, since alone it says nothing. */
function sharedParts(at: readonly number[], data: MarkNameData): { raw: string; said: string }[] {
    const cell = (r: number, i: number) => data.rows[r][i];
    const out: { raw: string; said: string }[] = [];
    (data.columns || []).forEach((c, i) => {
        if (out.length >= NAME_PIECES) return;
        const read = (v: unknown) => rowNameParts([c], [v], data.culture, data.formats)[0];
        const v = cell(at[0], i), dated = isDate(v) || isDateColumn(c);
        if (at.every(r => sameValue(cell(r, i), v))) {
            const raw = read(v), name = typeof c === "string" ? c : (c as any)?.name;
            if (raw) out.push({ raw, said: name && !dated && (typeof v !== "string" || raw.length <= 3) ? `${name}: ${raw}` : raw });
        } else if (dated) {
            const { times, ms, read: printed } = timesOf(c, i, data.rows);
            const day = (r: number) => {
                const k = `${times[r]} ${data.culture ?? ""}`;
                if (!printed.has(k)) printed.set(k, read(cell(r, i)));
                return printed.get(k);
            };
            if (Number.isNaN(times[at[0]])) return;
            let from = at[0], to = at[0];
            for (const r of at) { if (times[r] < times[from]) from = r; if (times[r] > times[to]) to = r; }
            if ((times[to] - times[from]) * 2 > ms) return;
            const a = day(from), b = day(to);
            if (a && b) out.push({ raw: a, said: a === b ? a : `${a} \u2013 ${b}` });
        }
    });
    return out;
}

/**
 * What a screen reader calls a mark. A mark for ONE row is read as that row (rowNameOf). A mark for SEVERAL rows (a flow
 * chart's node, a legend entry, a bar over a year of days, a histogram's bin) is never read as one of them, which named
 * something the mark is not. It is read, in this order, as:
 *   - what the chart says it is (data-llm-tip);
 *   - the words drawn in it;
 *   - the words of the chart's label for the same rows (the name beside a bar), and what its rows have in common;
 *   - with nothing to say, how many rows it holds, so that a mark which can be pressed still has a name.
 * Shared so every host names a mark the same way.
 */
export function markNameOf(mark: Element, data: MarkNameData, peers?: MarkPeers | null): string | null {
    const all = [...new Set(rowIdxsFromMark(mark))];
    if (all.length < 2) return rowNameOf(data.columns, data.rows?.[all[0]], data.culture, data.formats);
    const at = all.filter(i => data.rows?.[i] != null);
    const tip = parseMarkTip(mark.getAttribute(MARK_TIP_ATTR));
    if (tip) return tip.name;
    const own = wordsOf(mark);
    if (own.some(namesSomething)) return own.join(", ");
    const beside = own.length ? own : [...new Set((peers?.(mark) ?? []).flatMap(wordsOf))];
    const names = beside.filter(namesSomething);
    const shared = at.length ? sharedParts(at, data) : [];
    const said = names.join("\n").toLowerCase();
    const parts = [...names, ...shared.filter(s => !said.includes(s.raw.toLowerCase())).map(s => s.said)];
    for (const w of beside) if (!parts.includes(w) && !shared.some(s => s.raw === w)) parts.push(w);
    if (names.length || shared.length) return parts.slice(0, NAME_PIECES).join(", ");
    if (!at.length) return parts.length ? parts.join(", ") : null;
    const count = (n: number) => {
        try { return n.toLocaleString(chartNumberCulture(data.culture) || undefined); } catch { return String(n); }
    };
    const vars = { selected: count(at.length), total: count(data.rows.length) };
    const held = data.text ? data.text("card.rows", "{selected} of {total} rows", vars, data.rows.length)
        : `${vars.selected} of ${vars.total} rows`;
    return [...parts, held].join(", ");
}

/** Ctrl+Shift+C: Power BI's own clear-selection key, taken on every host so one chord clears everywhere. */
const isClearChord = (e: KeyboardEvent) => !!e.ctrlKey && !!e.shiftKey && (e.key === "C" || e.key === "c");

const NATIVE = new Set(["input", "select", "textarea", "button", "a"]);
const isNative = (el: Element) => NATIVE.has((el.localName || "").toLowerCase()) || (el as HTMLElement).isContentEditable === true;
/** What already takes focus, or presses, on its own inside a control. */
const OWN_FOCUS = "input, select, textarea, button, a[href], [role=slider]";

/** A control the reader presses itself, not a WRAPPER around controls: a helper may put the control class on the element
 *  holding the real controls (a pager around its buttons, a slider's group around its steppers and handle). A wrapper
 *  given a tab stop is a stop that does nothing, and Enter inside one of its own buttons or boxes would press it. */
function isLeafControl(el: Element, pressSelector: string): boolean {
    try {
        return !el.querySelector(pressSelector) && !el.querySelector(OWN_FOCUS);
    } catch {
        return true;
    }
}

export function installKeyboard(env: KeyboardEnv): KeyboardHandle {
    const { container } = env;
    // The mark that holds the tab stop, by key, so a redraw (a sort, a filter) keeps it on the same row.
    let rovingKey: string | null = null;
    let destroyed = false;
    // The elements whose role the host gave (a chart's own role is never changed), so a mark can swap button for image.
    const ownRole = new WeakSet<Element>();
    // The name the host gave each mark and the rows it was for, so a mark the chart moves to other rows is named again.
    const given = new WeakMap<Element, { name: string; rows: string | null }>();
    // A RUN OF MARKS FOR THE LASSO: where Shift with an arrow began, and the marks between it and the focused one, each
    // carrying RANGE_ATTR (and aria-selected) so the reader sees and hears the run before Enter sends it.
    let rangeAnchor: HTMLElement | null = null;
    let rangeNow: HTMLElement[] = [];
    const dropRange = () => {
        for (const m of rangeNow) { m.removeAttribute(RANGE_ATTR); m.removeAttribute("aria-selected"); }
        rangeNow = []; rangeAnchor = null; rangePath = [];
    };
    // THE RUN IS A GROUP THAT SITS TOGETHER. Marks are listed in page order, which on a scatter is data order spread over
    // the whole plot, so a run of the next rows was no group a reader could see. On a chart that lays its marks out, Shift
    // with an arrow moves to the nearest mark that way and the run is every mark inside the box the visited marks span;
    // with no layout (every centre the same) it falls back to the page order.
    let rangePath: Array<[number, number]> = [];
    const centreOf = (el: Element): [number, number] | null => {
        try {
            const r = el.getBoundingClientRect();
            return r && (r.width > 0 || r.height > 0) ? [r.left + r.width / 2, r.top + r.height / 2] : null;
        } catch { return null; }
    };
    const spatial = (list: HTMLElement[]) => list.length > 1 && list.every(m => centreOf(m) !== null);
    const nearestToward = (list: HTMLElement[], from: HTMLElement, k: string): HTMLElement | null => {
        const c = centreOf(from);
        if (!c) return null;
        let best: HTMLElement | null = null, bestD = Infinity;
        for (const m of list) {
            if (m === from) continue;
            const p = centreOf(m);
            if (!p) continue;
            const dx = p[0] - c[0], dy = p[1] - c[1];
            const along = k === "ArrowRight" ? dx : k === "ArrowLeft" ? -dx : k === "ArrowDown" ? dy : -dy;
            if (along <= 0) continue;
            const d = along + 2 * Math.abs(k === "ArrowRight" || k === "ArrowLeft" ? dy : dx);
            if (d < bestD) { bestD = d; best = m; }
        }
        return best;
    };
    const showRange = (list: HTMLElement[], from: HTMLElement, to: HTMLElement) => {
        for (const m of rangeNow) { m.removeAttribute(RANGE_ATTR); m.removeAttribute("aria-selected"); }
        if (spatial(list)) {
            if (!rangePath.length) { const a = centreOf(from); if (a) rangePath.push(a); }
            const b = centreOf(to); if (b) rangePath.push(b);
            const xs = rangePath.map(p => p[0]), ys = rangePath.map(p => p[1]);
            const x0 = Math.min(...xs) - 0.5, x1 = Math.max(...xs) + 0.5, y0 = Math.min(...ys) - 0.5, y1 = Math.max(...ys) + 0.5;
            rangeNow = list.filter(m => { const p = centreOf(m)!; return p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1; });
        } else {
            const a = list.indexOf(from), b = list.indexOf(to);
            rangeNow = a < 0 || b < 0 ? [] : list.slice(Math.min(a, b), Math.max(a, b) + 1);
        }
        for (const m of rangeNow) { m.setAttribute(RANGE_ATTR, "true"); m.setAttribute("aria-selected", "true"); }
    };

    const marksNow = (): HTMLElement[] =>
        Array.from(container.querySelectorAll<HTMLElement>(env.markSelector))
            .filter(m => !m.closest(env.skipSelector) && rowIdxsFromMark(m).length > 0);
    const wired = (el: Element) => el.hasAttribute(WIRED_ATTR);
    const wire = (el: HTMLElement, tabindex: string, role: string) => {
        // An element the chart made focusable itself keeps its own tab stop and role.
        if (el.hasAttribute("tabindex") && !wired(el)) return false;
        el.setAttribute(WIRED_ATTR, "");
        el.setAttribute("tabindex", tabindex);
        if (!el.hasAttribute("role") || ownRole.has(el)) { el.setAttribute("role", role); ownRole.add(el); }
        return true;
    };
    const setRoving = (list: HTMLElement[], to: HTMLElement) => {
        for (const m of list) if (wired(m)) m.setAttribute("tabindex", m === to ? "0" : "-1");
        rovingKey = env.keyOf(to);
    };

    const refresh = () => {
        if (destroyed) return;
        try {
            container.classList?.add(KEYBOARD_CLASS);
            const inert = env.inert();
            const list = marksNow();
            let byRows: Map<string, Element[]> | null = null;
            const peers: MarkPeers = mark => {
                if (!byRows) {
                    byRows = new Map();
                    for (const el of Array.from(container.querySelectorAll(`[${ROW_IDX_ATTR}]`))) {
                        if (el.closest(env.skipSelector)) continue;
                        const k = el.getAttribute(ROW_IDX_ATTR)!;
                        const same = byRows.get(k);
                        if (same) same.push(el); else byRows.set(k, [el]);
                    }
                }
                return (byRows.get(mark.getAttribute(ROW_IDX_ATTR) ?? "") ?? []).filter(el => el !== mark);
            };
            for (const m of list) {
                if (!wire(m, "-1", inert ? "img" : "button")) continue;
                if (inert) m.removeAttribute("aria-pressed");
                else m.setAttribute("aria-pressed", env.isSelected(m) ? "true" : "false");
                const was = given.get(m), rows = m.getAttribute(ROW_IDX_ATTR);
                if (was && was.rows !== rows && m.getAttribute("aria-label") === was.name) m.removeAttribute("aria-label");
                if (!m.hasAttribute("aria-label") && !m.querySelector(":scope > title")) {
                    const name = env.labelOf(m, peers);
                    if (name) { m.setAttribute("aria-label", name); given.set(m, { name, rows }); }
                }
            }
            const own = list.filter(wired);
            if (own.length) {
                const keep = own.find(m => env.keyOf(m) === rovingKey) ?? own.find(m => env.isSelected(m)) ?? own[0];
                setRoving(own, keep);
            }
            for (const c of Array.from(container.querySelectorAll<HTMLElement>(env.pressSelector))) {
                if (isNative(c) || !isLeafControl(c, env.pressSelector)) continue;
                wire(c, "0", "button");
            }
        } catch { /* reachability is added on top of a chart that already drew; never a reason it fails */ }
    };

    const onKey = (e: KeyboardEvent) => {
        if (destroyed || e.defaultPrevented) return;
        const t = e.target as Element | null;
        if (!t || !container.contains(t)) return;
        const k = e.key;
        if (isClearChord(e)) { e.preventDefault(); env.clear(); return; }
        const press = t.closest?.(env.pressSelector) as HTMLElement | null;
        if (press && wired(press) && container.contains(press)) {
            if (k === "Enter" || k === " " || k === "Spacebar") {
                e.preventDefault();
                const ME = ((container.ownerDocument.defaultView as any)?.MouseEvent ?? MouseEvent) as typeof MouseEvent;
                press.dispatchEvent(new ME("click", { bubbles: true, cancelable: true }));
            } else if (k === "Escape" && env.escapeClears !== false && !env.inert()) env.clear();
            return;
        }
        const mark = t.closest?.(env.markSelector) as HTMLElement | null;
        if (!mark || !wired(mark) || !container.contains(mark)) return;
        const list = marksNow().filter(wired);
        const at = list.indexOf(mark);
        const go = (i: number) => {
            const to = list[Math.max(0, Math.min(list.length - 1, i))];
            if (!to) return;
            setRoving(list, to);
            try { to.focus({ preventScroll: false }); } catch { /* an element that can't take focus */ }
        };
        const arrow = k === "ArrowRight" || k === "ArrowDown" || k === "ArrowLeft" || k === "ArrowUp";
        if (arrow && e.shiftKey && !e.ctrlKey && !e.metaKey && env.lassoMarks?.(null)) {
            e.preventDefault();
            if (!rangeAnchor || !rangeNow.length) { rangeAnchor = mark; rangePath = []; }
            const to = spatial(list) ? nearestToward(list, mark, k)
                : list[Math.max(0, Math.min(list.length - 1, at + (k === "ArrowRight" || k === "ArrowDown" ? 1 : -1)))];
            if (to) { go(list.indexOf(to)); showRange(list, rangeAnchor, to); }
            return;
        }
        if (arrow || k === "Home" || k === "End" || k === "Escape") dropRange();
        if ((k === "Enter" || k === " " || k === "Spacebar") && rangeNow.length >= 2) {
            const run = rangeNow.slice();
            dropRange();
            if (env.lassoMarks?.(run)) { e.preventDefault(); return; }
        }
        switch (k) {
            case "ArrowRight": case "ArrowDown": e.preventDefault(); go(at + 1); break;
            case "ArrowLeft": case "ArrowUp": e.preventDefault(); go(at - 1); break;
            case "Home": e.preventDefault(); go(0); break;
            case "End": e.preventDefault(); go(list.length - 1); break;
            case "Enter": case " ": case "Spacebar":
                dropRange();
                e.preventDefault();
                rovingKey = env.keyOf(mark);
                env.select(mark, { ctrl: !!(e.ctrlKey || e.metaKey), shift: !!e.shiftKey });
                break;
            // An inert chart's click on empty canvas clears nothing, so neither does its Escape.
            case "Escape": hideTip(); if (env.escapeClears !== false && !env.inert()) env.clear(); break;
        }
    };
    container.addEventListener("keydown", onKey);

    // A FOCUSED MARK SHOWS ITS TOOLTIP. The chart's own tooltip opens on the pointer's hover, so a sighted keyboard reader
    // who tabbed to a tile or a point saw its name read out and none of its figures. Focus on a mark the host wired plays
    // the chart's own hover path at the mark's centre (pointer and mouse over / enter / move), and blur or Escape plays the
    // leave; the chart draws and removes its tooltip exactly as for a pointer, with no change to code already generated.
    let tipOn: HTMLElement | null = null;
    const hover = (el: HTMLElement, enter: boolean) => {
        try {
            const view = container.ownerDocument.defaultView as any;
            const r = typeof el.getBoundingClientRect === "function" ? el.getBoundingClientRect() : null;
            const x = r ? r.left + r.width / 2 : 0, y = r ? r.top + r.height / 2 : 0;
            const ME = (view?.MouseEvent ?? MouseEvent) as typeof MouseEvent;
            const PE = view?.PointerEvent as typeof MouseEvent | undefined;
            const names = enter ? ["pointerover", "pointerenter", "mouseover", "mouseenter", "pointermove", "mousemove"]
                : ["pointerout", "pointerleave", "mouseout", "mouseleave"];
            for (const n of names) {
                const E = n.startsWith("pointer") && PE ? PE : ME;
                el.dispatchEvent(new E(n, { bubbles: !/enter|leave/.test(n), cancelable: true, clientX: x, clientY: y }));
            }
        } catch { /* a mark the browser can't hover is still focused and named */ }
    };
    const hideTip = () => { const el = tipOn; tipOn = null; if (el) hover(el, false); };
    // A POINTER THAT FOCUSES A MARK IS ALREADY ON IT. The browser focuses a tabindex element on mousedown, so a mouse
    // press on a mark lands here too, while the button is still down. The pointer has already played the chart's real
    // hover where it is, and the played one would put the tooltip at the mark's centre and move the pointer there: the
    // host's press tracker reads that move as the reader's pointer travelling, and a press 5px or more from the centre
    // (anywhere along a long line, on a tall hit box, at a bubble's rim) became a drag whose click selected nothing.
    let pointerDown = false;
    const doc = container.ownerDocument;
    const onPointerDown = () => { pointerDown = true; };
    const onPointerUp = () => { pointerDown = false; };
    container.addEventListener("pointerdown", onPointerDown, true);
    container.addEventListener("mousedown", onPointerDown, true);
    doc?.addEventListener("pointerup", onPointerUp, true);
    doc?.addEventListener("pointercancel", onPointerUp, true);
    doc?.addEventListener("mouseup", onPointerUp, true);
    const onFocusIn = (e: FocusEvent) => {
        if (destroyed) return;
        const mark = (e.target as Element | null)?.closest?.(env.markSelector) as HTMLElement | null;
        if (!mark || !wired(mark) || !container.contains(mark) || mark === tipOn) return;
        hideTip();
        if (pointerDown) return;
        tipOn = mark;
        hover(mark, true);
    };
    const onFocusOut = (e: FocusEvent) => {
        const to = e.relatedTarget as Element | null;
        if (tipOn && (!to || !tipOn.contains(to))) hideTip();
    };
    container.addEventListener("focusin", onFocusIn);
    container.addEventListener("focusout", onFocusOut);

    return {
        refresh,
        destroy() {
            destroyed = true;
            container.removeEventListener("keydown", onKey);
            container.removeEventListener("focusin", onFocusIn);
            container.removeEventListener("focusout", onFocusOut);
            container.removeEventListener("pointerdown", onPointerDown, true);
            container.removeEventListener("mousedown", onPointerDown, true);
            doc?.removeEventListener("pointerup", onPointerUp, true);
            doc?.removeEventListener("pointercancel", onPointerUp, true);
            doc?.removeEventListener("mouseup", onPointerUp, true);
            hideTip();
            try { container.classList?.remove(KEYBOARD_CLASS); } catch { /* frozen element */ }
        },
    };
}
