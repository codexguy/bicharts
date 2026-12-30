// THE CARD THAT ANSWERS A CLICK - the chrome around computeSelectionCard: where the card opens,
// how it is pinned, when it is dismissed, and what it sheds when the tile is too small for it.
//
// THE PROMISE THIS KEEPS. Clicking a mark already dims every mark outside the selection, in every
// chart type. Where the host has a report to cross-filter, the dimming is the opening of an
// answer; where it has none (a worksheet, a page), the dimming was the entire response - the UI
// said "this is interactive", the reader interacted, and nothing answered. The card answers.
//
// ARITHMETIC IS NOT HERE. computeSelectionCard (selectionCard.ts) works over the {columns, rows}
// payload every host already holds, which is what makes the capability true for ALL chart types,
// including charts cached long before it existed. What lives here is chrome, and every host that
// mounts a card mounts this one, so they cannot disagree about placement, pins or dismissal.
//
// THE HOOK IS THE HOST'S OWN SELECTION REPORT, NOT A GENERATED CALLBACK. A host hands onSelect
// the row set its click handler resolved (chart-host's `selection.onChange`, or a host's own
// dispatch). Depending on a callback generated code may or may not invoke would make the card a
// per-type, per-generation gamble, absent on every chart cached before it.
//
// WHY THE POINTER IS TRACKED SEPARATELY. A row set carries no event, so a card built from it alone
// would open in a fixed corner and read as a panel rather than as a response to that mark. So the
// container's own click is watched in the CAPTURE phase, which runs before a bubble-phase click
// handler: by the time the row set arrives, the anchor is already recorded.

import { computeSelectionCard, countText, type SelectionCardModel } from "./selectionCard";
import { hostText, type StringSource } from "./hostText";
import { isRightToLeft } from "./numberCulture";
import { selectedMarkTip, type MarkTip } from "./markTip";
import type { SourceFormats } from "./sourceDateFormat";
import { drawnColumns, markRows, positionsOf, rowsName, rowsOffTheMap } from "./markRows";
import { CALCULATED_MARK_ATTR, CONTROL_CLASS, LEGEND_MARK_CLASS, ROW_IDX_ATTR, CONTAINER_SLOT_CLICKED_MARKS, CONTAINER_SLOT_GEO, ROWS_UNMARKED_ATTR, ROWS_UNMARKED_PAGED } from "./contract";
import { clearSpot, type Box } from "./clearSpot";
import { markKeyOf, rowIdxsFromMark, sameRowSet, type ClickedMarks } from "./selection";
import { countsLines, openRowsPanel, rowsCount, rowsTitle, type RowSource, type RowsPanel } from "./rowsPanel";

export interface SelectionCardsDeps {
    /** The positioned ancestor the cards live inside. Nothing the visual draws escapes its
     *  frame, and a card is visual-drawn, so this is a hard boundary rather than a preference. */
    container: HTMLElement;
    /** The payload the chart was drawn from. A getter, not a value: the chart is redrawn on
     *  resize, on a cell edit and on a live restyle, and a captured payload would age out. */
    getPayload: () => any;
    /** The chart's own aggregation, so the card cannot contradict the picture it sits on. */
    getAggregation: () => string;
    /** The source's own per-column date formats (a worksheet's number formats, a model's format
     *  strings), so a click on a date is answered in the reader's formatting rather than in the
     *  payload's ISO instant. A getter for the same reason `getPayload` is one - the source is
     *  re-read on every resize and every edit. Optional: without it the card still renders a
     *  locale date, never the ISO. */
    getSourceFormats?: () => SourceFormats | null;
    /** The code of the chart on screen, for the list of rows: the columns the chart drew come first in it. Absent, or null, the source's order holds. */
    getCode?: () => string | null | undefined;
    getEnabled: () => boolean;
    getPinLimit: () => number;
    cultureCode?: string;
    /** The card's words in the reader's language (the host's HostServices.strings); absent, English. */
    strings?: StringSource | null;
    /** The rows behind a mark: present, the card gets a "Show rows" control that opens them in a panel; absent, it is as it was. */
    rows?: RowSource;
    /** One line in place of the card ("Bikes: 4 rows, Show rows"), for a host whose click already filters the page: a card on every
     *  click would cover the chart. It appears only while `rows` is on, because the way to the rows is all it is for. */
    chip?: boolean;
    /** The card brings its own look (cardStyle), for a page that has none for it; anything the page says about these classes wins. */
    ownLook?: boolean;
    log?: (tag: string, detail?: unknown) => void;
}

/** The look of a card on a page with none of its own. No weight (:where), so the page's own rules for these classes win. */
function cardStyle(doc: Document): void {
    if (doc.getElementById("lch-selcard-look")) return;
    const s = doc.createElement("style"), at = (part: string, rules: string) => `:where(.${CARD_CLASS}${part}) { ${rules} }`, line = "1px solid color-mix(in srgb, currentColor 30%, transparent)";
    s.id = "lch-selcard-look";
    s.textContent = [
        at("", `position: absolute; z-index: 30; box-sizing: border-box; min-width: 150px; max-width: 62%; border: ${line}; border-radius: 5px; box-shadow: 0 2px 8px rgba(0,0,0,.24); padding: 6px 8px; font: 12px/1.45 system-ui, 'Segoe UI', sans-serif; text-align: start;`),
        at("-head", "display: flex; align-items: center; gap: 6px; cursor: move;"),
        at("-title", "font-weight: 600; flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"),
        at("-btn", `flex: 0 0 auto; font: inherit; font-size: 11px; line-height: 1; min-width: 24px; min-height: 24px; padding: 2px 6px; cursor: pointer; background: transparent; color: inherit; border: ${line}; border-radius: 3px;`),
        at("-btn:disabled", "opacity: .55; cursor: default;"),
        at("-line", "display: flex; flex-wrap: wrap; gap: 0 8px; margin-top: 3px;"),
        at("-label", "flex: 1 1 auto; opacity: .8;"),
        at("-value", "flex: 0 1 auto; margin-inline-start: auto; text-align: end; font-variant-numeric: tabular-nums;"),
        at("-more", "margin-top: 4px; opacity: .8; font-size: 11px;"),
        at("-rows", "margin-top: 4px; opacity: .8; font-size: 11px;"),
    ].join("\n");
    doc.head.append(s);
}

export interface SelectionCards {
    /** Hand it the row set chart-host resolved. Empty clears. */
    onSelect(rowIdxs: number[]): void;
    /** Drop the transient card AND every pin - used when the chart itself goes away. */
    clear(): void;
    destroy(): void;
    /** Whether the drawn chart has rows to list at all, switched on or not: a host shows its setting only then. */
    rowsPossible(): boolean;
}

const CARD_CLASS = "lch-selcard";
/** The design's ceiling: a card that covers more than about a third of the tile has stopped
 *  annotating the chart and started replacing it. Past this the card sheds its measure lines
 *  and keeps the header and the row count, which still answers "what did I just click". */
const MAX_TILE_FRACTION = 0.3;
/** A mark's own sentences wrap here, so on a wide tile they don't stretch the card across the chart. */
const SENTENCE_WIDTH = "240px";

/** What build() hands back: the card plus the two controls show() has to wire. Returned as
 *  a record rather than fished back out of the DOM with querySelector - a selector is a
 *  second place the class names have to agree, and it fails silently when they stop. */
interface BuiltCard {
    el: HTMLElement;
    pin: HTMLButtonElement;
    close: HTMLButtonElement;
    showRows: HTMLButtonElement | null;
}

/** What a mark says of itself beyond its name (markTip.ts), less the amounts the card already shows. */
type OwnWords = Pick<MarkTip, "lines" | "caution">;

interface CardHandle {
    el: HTMLElement;
    pinned: boolean;
}

export function createSelectionCards(deps: SelectionCardsDeps): SelectionCards {
    const { container } = deps;
    const log = deps.log ?? (() => { /* diagnostics are optional here */ });

    let transient: CardHandle | null = null;
    const pinned: CardHandle[] = [];
    let panel: RowsPanel | null = null, watch: MutationObserver | null = null;
    let pressed: { x: number; y: number } | null = null, last: { rows: readonly number[]; at: { x: number; y: number } } | null = null;
    let disposed = false;

    // ---- pointer capture, so a card can open WHERE the mark is ---------------------------
    // Heard on the document, on its way down: a host that answers a click on the container itself would otherwise ask for
    // the card before the place was known. A press made by a key has no place of its own.
    const onPointer = (ev: MouseEvent) => {
        try {
            if (!container.contains(ev.target as Node) || (!ev.clientX && !ev.clientY)) return;
            const r = container.getBoundingClientRect();
            pressed = { x: ev.clientX - r.left, y: ev.clientY - r.top };
        } catch { /* detached during teardown */ }
    };
    container.ownerDocument.addEventListener("click", onPointer, true);

    /** Where the card for these rows opens: at the press; for a selection made without one, at the picked mark. */
    function anchorOf(rowIdxs: readonly number[]): { x: number; y: number } {
        let at = pressed ?? (last && sameRowSet(last.rows, rowIdxs) ? last.at : null);
        if (!at) {
            const b = pickedBoxes(rowIdxs)[0], r = container.getBoundingClientRect();
            at = b ? { x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top } : { x: 0, y: 0 };
        }
        pressed = null;
        last = { rows: rowIdxs.slice(), at };
        return at;
    }

    const onKey = (ev: KeyboardEvent) => {
        if (ev.key !== "Escape") return;
        // The rows panel is on top, so it goes first and alone.
        if (panel) { panel.escape(); return; }
        // Esc drops everything, pins included. It is the universal "get this off my screen",
        // and a pin that survived it would be the one thing the user could not dismiss.
        clearAll();
    };
    document.addEventListener("keydown", onKey);

    function removeCard(c: CardHandle | null): void {
        if (!c) return;
        try { c.el.remove(); } catch { /* already gone */ }
    }

    function clearTransient(): void {
        watch?.disconnect();
        watch = null;
        // The rows belong to the selection that is going.
        panel?.close();
        removeCard(transient);
        transient = null;
    }

    function clearAll(): void {
        clearTransient();
        while (pinned.length) removeCard(pinned.pop()!);
    }

    /** The picked marks: those whose rows are all among the selection's. */
    function pickedMarks(rowIdxs: readonly number[]): Element[] {
        const picked = new Set(rowIdxs);
        return Array.from(container.querySelectorAll(`[${ROW_IDX_ATTR}]`)).filter(m => { const r = rowIdxsFromMark(m) ?? []; return r.length > 0 && r.every(i => picked.has(i)); });
    }

    /** The way to the rows goes when the chart gives a picked mark other rows, or takes it away, without a new drawing: an animation's next
     *  frame, a slider, another page. The rows it led to are no longer the mark's. A mark drawn afresh with the same rows is the same mark. */
    function watchMarks(rowIdxs: readonly number[]): void {
        const held = () => new Set(pickedMarks(rowIdxs).flatMap(m => rowIdxsFromMark(m) ?? [])).size;
        const then = held();
        if (!then || typeof MutationObserver === "undefined") return;
        watch = new MutationObserver(() => { if (held() < then) clearTransient(); });
        watch.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: [ROW_IDX_ATTR] });
    }

    /** An element's words, those of each part apart from the next's. */
    function wordsOf(e: Element): string {
        const out: string[] = [], w = container.ownerDocument.createTreeWalker(e, 4 /* text */);
        while (w.nextNode()) out.push(w.currentNode.nodeValue ?? "");
        return out.join(" ");
    }

    /** Where the chart's own hover box is, if one is up: a small box laid over the drawing that lets presses through or is called a tip. */
    function hoverBoxes(): { box: DOMRect; text: string }[] {
        const doc = container.ownerDocument, most = (container.clientWidth || 0) * (container.clientHeight || 0) * 0.4;
        return [...Array.from(container.querySelectorAll<HTMLElement>("div")), ...Array.from(doc.body?.children ?? []) as HTMLElement[]].slice(0, 400).flatMap(e => {
            if (e.closest(`.${CONTROL_CLASS}, .${CARD_CLASS}`)) return [];
            const s = doc.defaultView?.getComputedStyle(e);
            if (!s || !/absolute|fixed/.test(s.position) || s.visibility === "hidden" || s.display === "none" || parseFloat(s.opacity) === 0) return [];
            if (s.pointerEvents !== "none" && !/tip/i.test(String(e.className))) return [];
            const b = e.getBoundingClientRect();
            return b.width > 0 && b.height > 0 && b.width * b.height < most && e.textContent?.trim() ? [{ box: b, text: wordsOf(e) }] : [];
        });
    }

    /** Beside the press like the card, but clear of the picked mark, of every figure and of the chart's own hover box where there is room. */
    function placeClear(el: HTMLElement, at: { x: number; y: number }, rowIdxs: readonly number[]): void {
        place(el, at);
        const r = container.getBoundingClientRect(), frame = { w: container.clientWidth, h: container.clientHeight };
        const inFrame = (bs: DOMRect[]): Box[] => bs.filter(b => b.width > 0 && b.height > 0).map(b => ({ left: b.left - r.left, top: b.top - r.top, right: b.right - r.left, bottom: b.bottom - r.top }))
            .filter(b => b.right > 0 && b.bottom > 0 && b.left < frame.w && b.top < frame.h);
        const picked = new Set(pickedMarks(rowIdxs));
        const spot = clearSpot({ x: parseFloat(el.style.left) || 0, y: parseFloat(el.style.top) || 0 }, {
            frame, size: { w: el.offsetWidth, h: el.offsetHeight }, at,
            picked: inFrame(pickedBoxes(rowIdxs)),
            texts: inFrame(textBoxes(el)),
            tips: inFrame(hoverBoxes().map(b => b.box)),
            others: inFrame(Array.from(container.querySelectorAll(`[${ROW_IDX_ATTR}]`)).filter(m => !picked.has(m)).slice(0, 1500).map(m => m.getBoundingClientRect())),
        });
        el.style.left = `${Math.round(spot.x)}px`;
        el.style.top = `${Math.round(spot.y)}px`;
    }

    /** Where the chart's words and figures are, apart from this element's own. */
    function textBoxes(own: Element): DOMRect[] {
        const doc = container.ownerDocument, w = doc.createTreeWalker(container, 4 /* text */), seen = new Set<Element>(), out: DOMRect[] = [];
        while (w.nextNode() && out.length < 1500) {
            const e = w.currentNode.parentElement;
            if (!e || !w.currentNode.nodeValue?.trim() || seen.has(e) || own.contains(e) || /^(style|script|title|desc)$/i.test(e.tagName)) continue;
            seen.add(e);
            const s = doc.defaultView?.getComputedStyle(e);
            if (s && (s.visibility === "hidden" || s.display === "none" || parseFloat(s.opacity) === 0)) continue;
            out.push(e.getBoundingClientRect());
        }
        return out;
    }

    /** Keep the card inside the frame whatever the anchor was. A card clipped by the container
     *  is the same failure as a tooltip running off the edge, and for the same reason: the
     *  reader loses exactly the number they reached for. */
    function place(el: HTMLElement, at: { x: number; y: number }): void {
        const cw = container.clientWidth || 0;
        const ch = container.clientHeight || 0;
        if (!cw || !ch) return;
        const w = el.offsetWidth || 0;
        const h = el.offsetHeight || 0;
        const gap = 12, edge = 6;

        let left = at.x + gap;
        if (left + w > cw - edge) left = at.x - gap - w;
        if (left < edge) left = edge;
        if (left + w > cw - edge) left = Math.max(edge, cw - w - edge);

        let top = at.y + gap;
        if (top + h > ch - edge) top = at.y - gap - h;
        if (top < edge) top = edge;
        if (top + h > ch - edge) top = Math.max(edge, ch - h - edge);

        el.style.left = `${Math.round(left)}px`;
        el.style.top = `${Math.round(top)}px`;
    }

    /** Drag, bounded by the same frame. Pinning two cards is only useful if they can be put
     *  side by side, and they cannot be if they land wherever the marks happened to be. */
    function makeDraggable(el: HTMLElement, grip: HTMLElement): void {
        let startX = 0, startY = 0, baseX = 0, baseY = 0, dragging = false;
        const down = (ev: MouseEvent) => {
            dragging = true;
            startX = ev.clientX; startY = ev.clientY;
            baseX = parseFloat(el.style.left || "0"); baseY = parseFloat(el.style.top || "0");
            ev.preventDefault();
            document.addEventListener("mousemove", move);
            document.addEventListener("mouseup", up);
        };
        const move = (ev: MouseEvent) => {
            if (!dragging) return;
            const cw = container.clientWidth || 0, ch = container.clientHeight || 0;
            const w = el.offsetWidth || 0, h = el.offsetHeight || 0;
            const nx = Math.min(Math.max(4, baseX + (ev.clientX - startX)), Math.max(4, cw - w - 4));
            const ny = Math.min(Math.max(4, baseY + (ev.clientY - startY)), Math.max(4, ch - h - 4));
            el.style.left = `${Math.round(nx)}px`;
            el.style.top = `${Math.round(ny)}px`;
        };
        const up = () => {
            dragging = false;
            document.removeEventListener("mousemove", move);
            document.removeEventListener("mouseup", up);
        };
        grip.addEventListener("mousedown", down);
    }

    /** Build the DOM. Text is set through textContent, never innerHTML: every string here comes
     *  from the reader's own data, and a column called `<img onerror=...>` is a value someone
     *  can type. */
    function build(model: SelectionCardModel, compact: boolean, own: OwnWords | undefined, calculated: boolean, rowIdxs: readonly number[]): BuiltCard {
        const el = document.createElement("div");
        el.className = CARD_CLASS;
        if (deps.ownLook) {
            cardStyle(container.ownerDocument);
            const c = deps.rows?.colors?.() ?? { background: "#ffffff", text: "#1f2937" };
            Object.assign(el.style, { background: c.background, color: c.text });
            if (deps.strings && isRightToLeft(deps.strings.lang)) el.dir = "rtl";
        }

        const head = document.createElement("div");
        head.className = `${CARD_CLASS}-head`;
        const title = document.createElement("span");
        title.className = `${CARD_CLASS}-title`;
        title.textContent = model.header;
        head.append(title);

        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = `${CARD_CLASS}-btn`;
        // The controls' words are the reader's too (the host's text source, English without one).
        pin.title = hostText(deps.strings, "card.pin.title", "Keep this card while you click other marks");
        pin.setAttribute("aria-label", hostText(deps.strings, "card.pin.aria", "Pin this card"));
        pin.textContent = hostText(deps.strings, "card.pin", "Pin");
        head.append(pin);

        const close = document.createElement("button");
        close.type = "button";
        close.className = `${CARD_CLASS}-btn`;
        close.title = hostText(deps.strings, "card.dismiss.title", "Dismiss");
        close.setAttribute("aria-label", hostText(deps.strings, "card.dismiss.aria", "Dismiss this card"));
        close.textContent = "×";
        head.append(close);

        el.append(head);

        const appendLine = (line: SelectionCardModel["lines"][number], cls: string) => {
            const row = document.createElement("div");
            row.className = cls;
            const lbl = document.createElement("span");
            lbl.className = `${CARD_CLASS}-label`;
            lbl.textContent = `${line.label}:`;
            const val = document.createElement("span");
            val.className = `${CARD_CLASS}-value`;
            // The share rides WITH the value, and is absent entirely wherever it would be a lie -
            // see computeSelectionCard: a percentage of an average is one, and so is a percentage
            // of a total of latitudes.
            val.textContent = line.shareText ? `${line.valueText} (${line.shareText})` : line.valueText;
            row.append(lbl, val);
            el.append(row);
        };

        if (!compact) {
            for (const line of model.lines) appendLine(line, `${CARD_CLASS}-line`);
            if (model.hiddenMeasures > 0) {
                const more = document.createElement("div");
                more.className = `${CARD_CLASS}-more`;
                const n = model.hiddenMeasures;
                more.textContent = hostText(deps.strings, "card.more_measures",
                    { one: "+{n} more measure", other: "+{n} more measures" }, { n: countText(n, deps.strings) }, n);
                el.append(more);
            }
            // DIMENSIONS, BELOW THE AMOUNTS. A dimension has no arithmetic, which
            // is why it had no line at all: the first one became the header and the rest were
            // discarded, so on the sample table `Segment` appeared nowhere. It carries the two
            // answers a click actually wants - WHICH value this is, and how many there are - and
            // it comes second because the amounts are what the card is for.
            for (const line of model.dimensionLines) appendLine(line, `${CARD_CLASS}-line ${CARD_CLASS}-dim`);
        }
        // THE MARK'S OWN WORDS: its caution under the amounts it is about, then what the mark is made of. Styled here, not by a class a host has to know: these are sentences, and a host's card
        // styles keep a value on one line.
        if (own?.caution) {
            const c = document.createElement("div");
            c.className = `${CARD_CLASS}-caution`;
            c.textContent = own.caution;
            c.style.borderInlineStart = "2.5px solid #d97706";
            c.style.paddingInlineStart = "6px";
            c.style.margin = "4px 0 2px";
            c.style.maxWidth = SENTENCE_WIDTH;
            el.insertBefore(c, el.querySelector(`.${CARD_CLASS}-dim`));
        }
        for (const [label, value] of own?.lines ?? []) {
            appendLine({ label, valueText: value } as SelectionCardModel["lines"][number], `${CARD_CLASS}-line ${CARD_CLASS}-dim ${CARD_CLASS}-own`);
            const row = el.lastElementChild as HTMLElement, val = row.lastElementChild as HTMLElement;
            row.style.display = "block";
            row.style.maxWidth = SENTENCE_WIDTH;
            val.style.whiteSpace = "normal";
            if (!label) row.firstElementChild!.remove(); else row.firstElementChild!.append(" ");
        }

        const rows = document.createElement("div");
        rows.className = `${CARD_CLASS}-rows`;
        rows.textContent = model.rowsText;
        let showRows: HTMLButtonElement | null = null;
        if (rowsOn() && calculated) {
            const c = document.createElement("div");
            c.textContent = hostText(deps.strings, "rows.case.calculated", "Calculated from the data; it has no rows of its own.");
            c.style.maxWidth = SENTENCE_WIDTH;
            rows.textContent = "";
            rows.append(c);
        } else if (rowsOn() && tellsMore(rowIdxs, wordsOf(el))) {
            showRows = document.createElement("button");
            showRows.type = "button";
            showRows.className = `${CARD_CLASS}-btn ${CARD_CLASS}-show-rows`;
            showRows.textContent = hostText(deps.strings, "rows.show", "Show rows");
            Object.assign(showRows.style, { minHeight: "24px", padding: "2px 8px", color: "inherit", background: "transparent", opacity: "1", fontSize: "11px", fontWeight: "600",
                                            border: "1px solid color-mix(in srgb, currentColor 60%, transparent)" });
            // A host may dim this line as a footnote. The count stays quiet; the card's one action doesn't.
            rows.style.opacity = "1";
            if (model.rowsText) {
                const count = document.createElement("span");
                count.textContent = model.rowsText;
                count.style.opacity = "0.8";
                rows.replaceChildren(count);
                showRows.style.marginInlineStart = "8px";
            }
            rows.append(showRows);
        }
        if (rows.childNodes.length) el.append(rows);

        makeDraggable(el, head);
        return { el, pin, close, showRows };
    }

    const rowsPossible = () => { try { return deps.rows?.facts().marksNameAll === true && marksCover(); } catch { return false; } };
    const rowsOn = () => { try { return !!deps.rows?.enabled() && rowsPossible(); } catch { return false; } };

    /** Whether the list says more than the reader already sees: more than one line, or a column that neither the chart's hover box, nor the mark's own
     *  words, nor `beside` (the card) carries. In a host with a sheet it always does: the row's number, and the way to it. */
    function tellsMore(rowIdxs: readonly number[], beside = ""): boolean {
        if (deps.rows?.goTo) return true;
        const list = rowsOf(rowIdxs);
        if (!list || list.rows.length !== 1) return !!list;
        const marks = pickedMarks(rowIdxs).map(m => `${m.getAttribute("aria-label") ?? ""} ${m.querySelector("title")?.textContent ?? ""}`);
        const seen = [beside, ...marks, ...hoverBoxes().map(b => b.text)].join(" ").trim();
        const row = list.rows[0], data = (deps.getPayload().rows as any[][])[row];
        const filled = list.columns.filter(c => data?.[c.index] != null && data[c.index] !== "");
        // Nothing to compare with (a pick by key on a chart that says nothing of its marks): a name and one amount are what any mark shows.
        if (!seen) return filled.length > 2;
        const has = (s: string) => new RegExp(`(?<![\\p{L}\\p{N}])${s.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(seen);
        return filled.some(c => !has(c.name) && !has(list.text(row, c)) && !has(String(data[c.index])));
    }

    /** What the arithmetic is told, for the card and for the rows under it alike. */
    const cardOptions = () => ({
        aggregation: deps.getAggregation(),
        cultureCode: deps.cultureCode,
        strings: deps.strings,
        sourceFormats: deps.getSourceFormats?.() ?? null,
    });

    let drew: { code: string | null | undefined; names: string; columns: string[] } | null = null;
    const rowsOf = (rowIdxs: readonly number[]) => {
        const payload = deps.getPayload(), code = deps.getCode?.(), names = JSON.stringify((payload?.columns ?? []).map((c: any) => c?.name));
        // Reading a long code takes a moment, and one click asks more than once: the answer holds until the code or the columns are others.
        if (!drew || drew.code !== code || drew.names !== names) drew = { code, names, columns: drawnColumns(payload, code) };
        return markRows(payload, rowIdxs, { ...cardOptions(), drawn: drew.columns });
    };

    /** What the picked mark is called in its list's heading: its own name, else what its rows share, else "" for a mere count. */
    function nameOf(m: SelectionCardModel, rowIdxs: readonly number[]): string {
        const header = m.headerIsCount ? "" : m.header;
        if (selectedMarkTip(container, rowIdxs as number[])) return header;
        try {
            const payload = deps.getPayload(), list = rowsOf(rowIdxs);
            return list ? rowsName(payload, list, header) : header;
        } catch { return header; }
    }

    /** The list or its text, as the reader left it on this chart; another chart starts with the list. */
    let view = { text: false }, viewOf: string | null | undefined;
    /** Open the rows of the card at `from`. The card steps aside if the panel would cover it, and comes back with the focus. */
    function openRows(rowIdxs: readonly number[], name: string, marks: number, from: HTMLElement, opener: HTMLElement): void {
        panel?.close();
        try {
            const list = rowsOf(rowIdxs);
            if (!list) return;
            const code = deps.getCode?.();
            if (code !== viewOf) { view = { text: false }; viewOf = code; }
            const open = openRowsPanel({ container, view, source: deps.rows!, strings: deps.strings, cultureCode: deps.cultureCode, log, one: pressedOne(rowIdxs), hides: top => under(rowIdxs, top) }, list, name, marks, () => {
                panel = null;
                from.style.visibility = "visible";
                if (from.isConnected) opener.focus({ preventScroll: true });
            });
            panel = open;
            const a = from.getBoundingClientRect(), b = open.el.getBoundingClientRect();
            // The one line says what the list's heading says.
            if (open.el.dataset.size === "whole" || a.bottom > b.top || from.classList.contains(`${CARD_CLASS}--chip`)) from.style.visibility = "hidden";
        } catch (e: any) {
            log("rows-failed", { error: e?.message ?? String(e) });
        }
    }

    /** The one line: what was clicked, how many rows, and the way to them. */
    function showChip(model: SelectionCardModel, rowIdxs: readonly number[]): void {
        clearTransient();
        const el = document.createElement("div");
        el.className = `${CARD_CLASS} ${CARD_CLASS}--chip ${CONTROL_CLASS}`;
        const c = deps.rows!.colors?.() ?? { background: "#ffffff", text: "#1f2937" };
        Object.assign(el.style, { position: "absolute", zIndex: "30", display: "flex", alignItems: "center", gap: "8px", boxSizing: "border-box",
            maxWidth: "calc(100% - 12px)", padding: "2px 4px 2px 8px", borderRadius: "4px", background: c.background, color: c.text, visibility: "hidden",
            border: "1px solid color-mix(in srgb, currentColor 30%, transparent)", font: "12px/1.35 system-ui, 'Segoe UI', sans-serif" });
        const name = nameOf(model, rowIdxs), n = model.selectedRows, count = rowsCount(n, deps.cultureCode);
        const said = document.createElement("span");
        said.textContent = rowsTitle(deps.strings, name, 1, count, n, undefined, countsLines(deps.rows!));
        Object.assign(said.style, { overflowWrap: "anywhere", minWidth: "0" });
        const b = document.createElement("button");
        b.type = "button";
        b.className = `${CARD_CLASS}-btn ${CARD_CLASS}-show-rows`;
        b.textContent = hostText(deps.strings, "rows.show", "Show rows");
        Object.assign(b.style, { font: "inherit", color: "inherit", background: "transparent", border: "none", textDecoration: "underline",
                                 minHeight: "24px", padding: "0 6px", cursor: "pointer", flex: "none", whiteSpace: "nowrap" });
        el.append(said, b);
        container.append(el);
        placeClear(el, anchorOf(rowIdxs), rowIdxs);
        el.style.visibility = "visible";
        transient = { el, pinned: false };
        watchMarks(rowIdxs);
        // It comes up beside a pointer that may still be pressing (a double click), so it takes no press at first.
        const at = Date.now();
        for (const t of ["click", "mousedown", "pointerdown"]) el.addEventListener(t, ev => ev.stopPropagation());
        b.addEventListener("click", () => { if (Date.now() - at >= 700) openRows(rowIdxs, name, marksUnder(rowIdxs), el, b); });
    }

    function show(model: SelectionCardModel, rowIdxs: readonly number[], own?: OwnWords): void {
        clearTransient();

        // Measure at full content, THEN decide whether it fits. Deciding first and measuring
        // after is how everything always fits and the question can never be answered.
        const calculated = isCalculated(rowIdxs);
        let built = build(model, false, own, calculated, rowIdxs);
        let el: HTMLElement = built.el;
        el.style.visibility = "hidden";
        container.append(el);

        const cw = container.clientWidth || 0, ch = container.clientHeight || 0;
        const area = (el.offsetWidth || 0) * (el.offsetHeight || 0);
        const tile = cw * ch;
        if (tile > 0 && area > tile * MAX_TILE_FRACTION) {
            // Too big for this pane. A tooltip surface painted OUTSIDE the chart's frame would be
            // the only place with room, and a host need not have one, so rather than say nothing
            // the card sheds its measure lines and keeps what still answers "what did I click".
            // Clipped beats absent; silent is worst of all.
            // A mark with words of its own gives up the row count first, then the plain columns, then the list of what it holds. Its
            // name, its amount and its caution stay: a caution about a total the card doesn't show is half an answer.
            const short = { ...model, rowsText: "" }, bare = { ...short, dimensionLines: [] };
            const tries = own ? [() => build(short, false, own, calculated, rowIdxs), () => build(bare, false, own, calculated, rowIdxs), () => build(bare, false, { ...own, lines: [] }, calculated, rowIdxs)] : [() => build(model, true, undefined, calculated, rowIdxs)];
            for (const t of tries) {
                el.remove();
                built = t();
                el = built.el;
                el.style.visibility = "hidden";
                container.append(el);
                if ((el.offsetWidth || 0) * (el.offsetHeight || 0) <= tile * MAX_TILE_FRACTION) break;
            }
            log("selcard-compact", { area, tile });
        }

        place(el, anchorOf(rowIdxs));
        el.style.visibility = "visible";

        const handle: CardHandle = { el, pinned: false };
        transient = handle;
        if (built.showRows) watchMarks(rowIdxs);

        built.showRows?.addEventListener("click", ev => {
            ev.stopPropagation();
            openRows(rowIdxs, nameOf(model, rowIdxs), marksUnder(rowIdxs), el, built.showRows!);
        });

        built.close.addEventListener("click", ev => {
            ev.stopPropagation();
            if (handle.pinned) {
                const i = pinned.indexOf(handle);
                if (i >= 0) pinned.splice(i, 1);
                removeCard(handle);
            } else {
                clearTransient();
            }
        });

        built.pin.addEventListener("click", ev => {
            ev.stopPropagation();
            if (handle.pinned) return;
            handle.pinned = true;
            transient = null;                      // it belongs to the pin list now
            built.pin.textContent = hostText(deps.strings, "card.pinned", "Pinned");
            built.pin.disabled = true;
            el.classList.add(`${CARD_CLASS}--pinned`);
            pinned.push(handle);
            // OLDEST OUT. The limit is a preference because the right number depends on the
            // pane; evicting silently past it is better than stacking cards over the chart
            // they are describing.
            const limit = Math.max(1, deps.getPinLimit() || 3);
            while (pinned.length > limit) removeCard(pinned.shift()!);
            log("selcard-pinned", { pins: pinned.length, limit });
        });
    }

    /** How many marks the reader has picked: chart-host keeps the clicked ones for this very selection; without that, one. */
    function marksUnder(rowIdxs: readonly number[]): number {
        const c = (container as any)[CONTAINER_SLOT_CLICKED_MARKS] as ClickedMarks | null | undefined;
        return c && sameRowSet(c.selection, rowIdxs) ? Math.max(1, c.keys.length) : 1;
    }

    /** Whether the pick is known to be one mark, not a lasso's or a legend's many. */
    function pressedOne(rowIdxs: readonly number[]): boolean {
        const c = (container as any)[CONTAINER_SLOT_CLICKED_MARKS] as ClickedMarks | null | undefined;
        return !!c && c.keys.length === 1 && sameRowSet(c.selection, rowIdxs);
    }

    /** Where the picked marks are on the page. */
    function pickedBoxes(rowIdxs: readonly number[]): DOMRect[] {
        // A legend entry of the same rows isn't where the mark is, unless it is all there is.
        const marks = pickedMarks(rowIdxs), drawn = marks.filter(m => !m.closest(`.${LEGEND_MARK_CLASS}`));
        return (drawn.length ? drawn : marks).map(m => m.getBoundingClientRect()).filter(b => b.width > 0 && b.height > 0);
    }

    /** Whether a list from this page height down leaves too little of every picked mark to be seen: under half of it, up to 24 pixels. */
    function under(rowIdxs: readonly number[], top: number): boolean {
        const boxes = pickedBoxes(rowIdxs);
        return boxes.length > 0 && boxes.every(b => top - b.top <= Math.max(4, Math.min(b.height / 2, 24)));
    }

    /** Whether the drawn marks together name every row of the chart; calculated ones don't count. */
    function marksCover(): boolean {
        const payload = deps.getPayload();
        if (!payload?.rows?.length) return false;
        const named = Array.from(container.querySelectorAll(`[${ROW_IDX_ATTR}]:not([${CALCULATED_MARK_ATTR}="1"])`)).flatMap(m => rowIdxsFromMark(m) ?? []);
        const at = positionsOf(payload, named);
        if (!at.length) return false;
        const without = Array.from(container.querySelectorAll(`[${ROWS_UNMARKED_ATTR}]`)).map(e => (e.getAttribute(ROWS_UNMARKED_ATTR) ?? "").trim());
        if (without.includes(ROWS_UNMARKED_PAGED)) return true;
        const told = without.flatMap(v => (/^\d+(\s*,\s*\d+)*$/.test(v) ? v.split(",").map(Number) : []));
        const settled = new Set([...at, ...positionsOf(payload, told), ...rowsOffTheMap(payload, (container as any)[CONTAINER_SLOT_GEO])]);
        return settled.size === payload.rows.length;
    }

    /** The picked mark says it is calculated. By the clicked marks' own keys; without those, by its rows. */
    function isCalculated(rowIdxs: readonly number[]): boolean {
        const marks = Array.from(container.querySelectorAll(`[${CALCULATED_MARK_ATTR}="1"]`));
        if (!marks.length) return false;
        const c = (container as any)[CONTAINER_SLOT_CLICKED_MARKS] as ClickedMarks | null | undefined;
        const clicked = c && c.keys.length && sameRowSet(c.selection, rowIdxs) ? new Set(c.keys) : null;
        // Equal keys (a line and a bar over the same rows, no key of their own) can't be told apart: then no list is the honest answer.
        return marks.some(m => (clicked ? clicked.has(markKeyOf(m)) : sameRowSet(rowIdxsFromMark(m), rowIdxs)));
    }

    return {
        rowsPossible,
        onSelect(rowIdxs: number[]): void {
            if (disposed) return;
            if (!deps.getEnabled()) { clearTransient(); return; }
            // An empty selection is a CLEAR - chart-host sends it on the second click. Pins
            // survive it deliberately: they are the thing the user asked to keep.
            if (!rowIdxs || !rowIdxs.length) { clearTransient(); return; }
            let model: SelectionCardModel | null = null;
            try {
                model = computeSelectionCard(deps.getPayload(), rowIdxs, cardOptions());
            } catch (e: any) {
                // A card is a courtesy. It must never be the reason a chart interaction throws.
                log("selcard-failed", { error: e?.message ?? String(e) });
                clearTransient();
                return;
            }
            if (!model) { clearTransient(); return; }
            // ONE MARK THAT NAMES ITSELF is headed by its name: the reader clicked one thing, and "4 marks" would count its rows.
            // It also says what it is made of, and what to beware of. Its amount is on the card already, as the card's own line.
            const tip = selectedMarkTip(container, rowIdxs);
            const amounts = new Set((deps.getPayload()?.columns ?? []).filter((c: any) => c?.isMeasure).map((c: any) => c.name));
            const own: OwnWords | undefined = tip ? { caution: tip.caution, lines: tip.lines.filter(([label]) => !amounts.has(label)) } : undefined;
            if (tip) {
                const said = new Set(own!.lines.map(l => l[0]));
                model = { ...model, header: tip.name, headerIsCount: undefined, dimensionLines: model.dimensionLines.filter(l => !said.has(l.label)) };
            }
            // One mark that doesn't name itself is called what its list calls it: "12 marks" would count its rows. With nothing its rows share, they are counted as rows.
            else if (pressedOne(rowIdxs)) {
                const name = nameOf(model, rowIdxs), n = model.selectedRows;
                if (name) model = { ...model, header: name, headerIsCount: undefined };
                else if (n > 1) model = { ...model, header: rowsTitle(deps.strings, "", 1, rowsCount(n, deps.cultureCode), n, undefined, !!deps.rows && countsLines(deps.rows)) };
            }
            // Several marks too many to name are counted as marks; the card's row line counts their rows.
            else if (model.headerIsCount && marksUnder(rowIdxs) > 1) {
                const n = marksUnder(rowIdxs);
                model = { ...model, header: hostText(deps.strings, "card.header.marks", "{n} marks", { n: rowsCount(n, deps.cultureCode) }, n) };
            }
            // A COLUMN THE CLASSIFIER WITHHELD leaves no other trace. Coordinates
            // get no line because a total of latitudes is not an answer - correct, and invisible
            // from the card, which is exactly the kind of absence that costs someone an afternoon
            // later. It goes to the host's log, never to the reader: a reader does not need
            // telling that their latitude was not summed.
            if (model.suppressedColumns.length) {
                log("selcard-not-aggregatable", { columns: model.suppressedColumns.join(", ") });
            }
            if (deps.chip) { if (rowsOn() && !isCalculated(rowIdxs) && tellsMore(rowIdxs)) showChip(model, rowIdxs.slice()); else clearTransient(); return; }
            show(model, rowIdxs.slice(), own);
        },
        clear: clearAll,
        destroy(): void {
            disposed = true;
            clearAll();
            container.ownerDocument.removeEventListener("click", onPointer, true);
            document.removeEventListener("keydown", onKey);
        },
    };
}
