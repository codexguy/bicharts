// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createSelectionCards, type SelectionCards } from "../src/selectionCardChrome";
import type { RowSource } from "../src/rowsPanel";
import { chartHostStrings } from "../src/strings";
import { rowsAsTable, rowsAsText, textCell } from "../src/rowsText";
import { markRows } from "../src/markRows";

// THE ROWS BEHIND A MARK AS TEXT TO COPY: the list again, for another program.

/** Reads tab-separated text the way a spreadsheet does. */
function parse(t: string): string[][] {
    const out: string[][] = [[]]; let cell = "", quoted = false, fresh = true;
    for (let i = 0; i < t.length; i++) {
        const ch = t[i];
        if (quoted) { if (ch !== '"') cell += ch; else if (t[i + 1] === '"') { cell += ch; i++; } else quoted = false; continue; }
        if (ch === '"' && fresh) { quoted = true; fresh = false; continue; }
        if (ch === "\t" || ch === "\n") { out[out.length - 1].push(cell); cell = ""; fresh = true; if (ch === "\n") out.push([]); continue; }
        if (ch !== "\r") { cell += ch; fresh = false; }
    }
    out[out.length - 1].push(cell);
    return out;
}

const col = (name: string, dataType: string, isMeasure = false) => ({ name, dataType, isMeasure });
let container: HTMLElement, cards: SelectionCards, payload: any, code: string, logs: any[], copied: string[], refuse: boolean;
const q = <E extends HTMLElement = HTMLElement>(s: string) => container.querySelector<E>(s);
const area = () => q<HTMLTextAreaElement>(".lch-rows-area")!, flip = () => q<HTMLButtonElement>(".lch-rows-text")!;
const said = () => q(".lch-rows-said")!.textContent;
const type = (t: string) => { const b = q<HTMLInputElement>(".lch-rows-search")!; b.value = t; b.dispatchEvent(new Event("input", { bubbles: true })); vi.advanceTimersByTime(60); };
const NOTES = ["=SUM(A1)", "+plus", "@home", "-5", "-five", "two\nlines", "a\ttab", 'say "hi"', "", null];
function table(n: number) {
    return { columns: [col("City", "String"), col("Revenue", "Double", true), col("Day", "DateTime"), col("Note", "String"), col("__rowIdx__", "Int64")],
             rows: Array.from({ length: n }, (_, i) => [["Denver", "Miami", "Malmö"][i % 3], i === 2 ? null : i === 0 ? -1234.5 : 1000 + i, "2026-01-05T00:00:00Z", NOTES[i % NOTES.length], i]) };
}
function pick(rows: number[]) { cards.onSelect(rows); q(".lch-selcard-show-rows")!.click(); vi.advanceTimersByTime(800); }
function open(n: number, source: Partial<RowSource> = {}, lang?: string) {
    payload = table(n); code = "one"; logs = [];
    container.replaceChildren();
    for (const r of payload.rows) { const m = document.createElement("i"); m.setAttribute("data-row-idx", String(r[4])); container.append(m); }
    cards?.destroy();
    cards = createSelectionCards({ container, getPayload: () => payload, getAggregation: () => "sum", getEnabled: () => true, getPinLimit: () => 3, strings: lang ? chartHostStrings(lang) : null, cultureCode: "en-US",
        getCode: () => code, log: (tag, detail) => logs.push([tag, detail]),
        rows: { enabled: () => true, facts: () => ({ marksNameAll: true, complete: true, grain: "row", filteredOut: 0 }), asText: () => true, ...source } });
    pick(payload.rows.map((r: any) => r[4]));
}
beforeEach(() => {
    vi.useFakeTimers(); copied = []; refuse = false; container = document.createElement("div"); document.body.append(container);
    (document as any).execCommand = (c: string) => { if (c === "copy" && !refuse) copied.push(area().value.slice(area().selectionStart, area().selectionEnd)); return !refuse; };
});
afterEach(() => { cards?.destroy(); container.remove(); vi.useRealTimers(); delete (document as any).execCommand; });

describe("the switch", () => {
    it("is there only where the host says so, also under ten rows", () => {
        open(4, { asText: undefined }); expect(flip()).toBeNull(); expect(q(".lch-rows-area")).toBeNull();
        open(4, { asText: () => false }); expect(flip()).toBeNull();
        open(4, { asText: () => { throw new Error("no answer"); } }); expect(flip()).toBeNull();
        open(4); expect([flip().getAttribute("aria-pressed"), flip().getAttribute("aria-label"), area().style.display]).toEqual(["false", "Text to copy", "none"]);
    });
    it("stands after the search and before the other buttons, the close control last", () => {
        open(12, { place: r => r + 2, goTo: async () => "found" });
        expect(Array.from(q(".lch-rows-head")!.children).map(e => e.className.replace("lch-rows-", ""))).toEqual(["title", "back", "find", "search-open", "copy", "text", "all", "close"]);
    });
    it("shows the text over the list, all of it selected, and gives the list back", () => {
        open(4); flip().click();
        expect([flip().getAttribute("aria-pressed"), area().style.display, area().getAttribute("aria-readonly"), q(".lch-rows-scroll")!.style.visibility]).toEqual(["true", "block", "true", "hidden"]);
        expect(document.activeElement).toBe(area());
        expect([area().selectionStart, area().selectionEnd]).toEqual([0, area().value.length]);
        flip().click();
        expect([area().style.display, q(".lch-rows-scroll")!.style.visibility, q(".lch-rows-copy")!.style.visibility]).toEqual(["none", "", "hidden"]);
    });
    it("the copy button keeps its place in the heading, out of sight while the list shows", () => {
        open(12); const at = () => Array.from(q(".lch-rows-head")!.children).indexOf(q(".lch-rows-copy")!), first = at();
        expect([first >= 0, q(".lch-rows-copy")!.style.visibility]).toEqual([true, "hidden"]);
        flip().click(); expect([at(), q(".lch-rows-copy")!.style.visibility]).toEqual([first, ""]);
    });
    it("the copy button is a sign, with its name, only where its word would send a button to one more line", () => {
        const width = (e: HTMLElement) => e.tagName !== "BUTTON" ? 0 : /-(all|back)$/.test(e.className) ? 90 : /-copy$/.test(e.className) && !e.querySelector("svg") ? 50 : 24;
        const w = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) { return width(this); });
        let head = 320; const c = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => head);
        try {
            open(12, { place: r => r + 2, goTo: async () => "found" }); const b = () => q(".lch-rows-copy")!;
            expect([!!b().querySelector("svg"), b().getAttribute("aria-label"), b().title]).toEqual([true, "Copy", "Copy"]);
            head = 600; open(12, { place: r => r + 2, goTo: async () => "found" });
            expect([!!b().querySelector("svg"), b().textContent]).toEqual([false, "Copy"]);
        } finally { w.mockRestore(); c.mockRestore(); }
    });
    it("can't be changed, and isn't marked read-only for the browser: a report page takes the keys of such a field for its own", () => {
        open(4); flip().click();
        const was = area().value;
        expect(area().readOnly).toBe(false); expect(area().disabled).toBe(false);
        for (const inputType of ["insertText", "deleteContentBackward", "deleteByCut", "insertFromPaste", "insertFromDrop"]) {
            const e = new InputEvent("beforeinput", { inputType, bubbles: true, cancelable: true });
            area().dispatchEvent(e); expect(e.defaultPrevented).toBe(true);
        }
        area().value = "typed"; area().dispatchEvent(new InputEvent("input", { inputType: "insertCompositionText", bubbles: true }));
        expect([area().value, area().selectionStart, area().selectionEnd]).toEqual([was, 0, was.length]);
    });
    it("a press in the text marks all of it again, also where the browser takes the mark away after the click; a marked part stays", () => {
        open(4); flip().click();
        area().dispatchEvent(new MouseEvent("click", { bubbles: true })); area().setSelectionRange(3, 3); vi.advanceTimersByTime(1);
        expect([area().selectionStart, area().selectionEnd]).toEqual([0, area().value.length]);
        area().setSelectionRange(2, 5); area().dispatchEvent(new MouseEvent("click", { bubbles: true })); vi.advanceTimersByTime(1);
        expect([area().selectionStart, area().selectionEnd]).toEqual([2, 5]);
    });
    it("stays as the reader left it for the next mark, and another chart starts with the list", () => {
        open(4); flip().click(); q(".lch-rows-close")!.click();
        pick([1, 2]); expect([area().style.display, parse(area().value).length]).toEqual(["block", 3]);
        q(".lch-rows-close")!.click(); code = "two";
        pick([1, 2]); expect(area().style.display).toBe("none");
    });
    it("Esc clears a search first, then closes", () => {
        open(12); flip().click(); type("miami");
        const esc = () => area().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(parse(area().value)).toHaveLength(5); esc(); expect(parse(area().value)).toHaveLength(13);
        esc(); expect(q(".lch-rows")).toBeNull();
    });
});

describe("the text", () => {
    it("reads back as the list: headings, every row, the values as shown, blanks empty", () => {
        open(10); flip().click();
        // jsdom keeps a textarea's line breaks as "\n", as a browser does.
        const got = parse(area().value);
        expect(got[0]).toEqual(["City", "Revenue", "Day", "Note"]);
        expect(got).toHaveLength(11);
        expect(got.slice(1).map(r => r[1])).toEqual(["-1,234.5", "1,001", "", "1,003", "1,004", "1,005", "1,006", "1,007", "1,008", "1,009"]);
        expect(got.slice(1).map(r => r[3])).toEqual(["'=SUM(A1)", "'+plus", "'@home", "-5", "'-five", "two\nlines", "a\ttab", 'say "hi"', "", ""]);
        expect(got[1][2]).toMatch(/2026/);
        expect(area().value).not.toContain("(blank)");
    });
    it("a heading is guarded as well", () => {
        expect(["\n=1+1", "\uFF1D1+1", "\uFF0B1", "\uFF0Dx", "\uFF20x"].map(t => textCell(t))).toEqual(["\"'\n=1+1\"", "'\uFF1D1+1", "'\uFF0B1", "'\uFF0Dx", "'\uFF20x"]);
        expect([textCell("=x"), textCell("a\r\nb"), textCell("-3.5"), textCell("-$3.50", true), textCell("-$3.50")]).toEqual(["'=x", '"a\r\nb"', "-3.5", "-$3.50", "'-$3.50"]);
    });
    it("guards a text that stands in a date column, and leaves the dates as the list shows them", () => {
        open(4); payload.rows[1][2] = "=1+1"; cards.onSelect([]); pick([0, 1, 2, 3]); flip().click();
        const days = parse(area().value).slice(1).map(r => r[parse(area().value)[0].indexOf("Day")]);
        expect(days[1]).toBe("'=1+1");
        expect(days[0]).toMatch(/2026/); expect(days[0]).not.toMatch(/^'/);
    });
    it("holds every row and not only those drawn so far; past the limit it says so", () => {
        open(120); expect(container.querySelectorAll(".lch-rows tbody tr")).toHaveLength(50);
        flip().click(); expect(parse(area().value)).toHaveLength(121);
        expect([said(), q(".lch-rows-more")]).toEqual(["All 120 rows behind this mark.", null]);
        flip().click(); expect(said()).toBe("Showing 50 of 120 rows."); expect(q(".lch-rows-more")).not.toBeNull();
        open(620); flip().click(); expect(parse(area().value)).toHaveLength(501);
        expect(said()).toBe("Showing 500 of 620 rows.");
        type("denver"); expect(said()).toBe("Showing 207 of 620 rows.");
    });
    it("follows the search, and an empty result keeps the headings and says so", () => {
        open(12); flip().click(); type("miami");
        expect(parse(area().value).slice(1).map(r => r[0])).toEqual(["Miami", "Miami", "Miami", "Miami"]);
        expect(said()).toBe("Showing 4 of 12 rows.");
        type("oslo"); expect([parse(area().value).length, said()]).toEqual([1, "Showing 0 of 12 rows. No rows match the search"]);
    });
    it("keeps every notice of the list", () => {
        for (const facts of [{ filteredOut: 3 }, { complete: false, sentRows: 12, sourceRows: 90 }, { grain: "group" as const }]) {
            open(12, { facts: () => ({ marksNameAll: true, complete: true, grain: "row", filteredOut: 0, ...facts }) });
            const [text, sign] = [said(), !!q(".lch-rows-sign")];
            flip().click(); expect([said(), !!q(".lch-rows-sign")]).toEqual([text, sign]);
        }
    });
});

describe("the copy button", () => {
    it("copies all of it, says so for a moment, and logs no word of it", async () => {
        open(12); flip().click(); const before = said();
        q(".lch-rows-copy")!.click(); await Promise.resolve();
        expect([copied, said()]).toEqual([[area().value], "Copied"]);
        vi.advanceTimersByTime(2100); expect(said()).toBe(before);
        expect(logs.filter(l => /^rows-(text|copy)$/.test(l[0]))).toEqual([["rows-text", { on: true, rows: 12 }], ["rows-copy", { rows: 12, route: "browser" }]]);
    });
    it("where the frame refuses, never says copied: the text is selected and the reader's own key named", async () => {
        refuse = true; open(12); flip().click(); q(".lch-rows-copy")!.click();
        for (let i = 0; i < 6; i++) await Promise.resolve();
        expect(said()).toBe("Press Ctrl+C (Cmd+C on a Mac) to copy, then Escape.");
        expect([area().selectionStart, area().selectionEnd]).toEqual([0, area().value.length]);
    });
    it("keeps the room of a longer notice while it says so", async () => {
        const h = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(36);
        try {
            open(12); flip().click(); const status = q(".lch-rows-status")!; expect(status.style.minHeight).toBe("");
            q(".lch-rows-copy")!.click(); await Promise.resolve(); expect([said(), status.style.minHeight]).toEqual(["Copied", "36px"]);
            vi.advanceTimersByTime(10000); expect([said() === "Copied", status.style.minHeight]).toEqual([false, ""]);
        } finally { h.mockRestore(); }
    });
    it("speaks the reader's language", async () => {
        open(12, {}, "de"); flip().click();
        expect([flip().title, q(".lch-rows-copy")!.textContent]).toEqual(["Zu kopierender Text", "Kopieren"]);
        q(".lch-rows-copy")!.click(); await Promise.resolve(); expect(said()).toBe("Kopiert");
    });
});

describe("the table that is copied beside the text", () => {
    function copyAs(from = 0, to = area().value.length): Record<string, string> | null {
        const got: Record<string, string> = {};
        area().setSelectionRange(from, to);
        const e = new Event("copy", { bubbles: true, cancelable: true });
        Object.defineProperty(e, "clipboardData", { value: { setData: (k: string, v: string) => { got[k] = v; } } });
        area().dispatchEvent(e);
        return e.defaultPrevented ? got : null;
    }
    const cells = (html: string) => { const d = document.createElement("div"); d.innerHTML = html; return Array.from(d.querySelectorAll("tr")).map(r => Array.from(r.querySelectorAll("td"))); };
    const isText = (c: Element) => c.getAttribute("style")?.includes('mso-number-format:"\\@"') ?? false;
    it("has the same rows; every text is marked as one, figures and dates are not, and one like a formula keeps its apostrophe", () => {
        open(12); payload.rows[1][3] = "00123"; payload.rows[3][3] = "<b>&"; payload.rows[2][2] = " =1+1"; payload.rows[5][3] = "  =1+1"; payload.rows[6][3] = "two\nlines"; cards.onSelect([]); pick(payload.rows.map((r: any) => r[4])); flip().click();
        const got = copyAs()!, t = cells(got["text/html"]), p = parse(got["text/plain"]);
        expect(t.map(r => r.length)).toEqual(p.map(r => r.length));
        const at = (n: string) => p[0].indexOf(n), note = t.slice(1).map(r => r[at("Note")]);
        expect(note.slice(0, 5).map(c => c.textContent)).toEqual(["'=SUM(A1)", "00123", "'@home", "<b>&", "'-five"]);
        expect(note.slice(0, 5).every(isText)).toBe(true);
        expect(note[5].textContent).toBe("'  =1+1"); expect(p[6][at("Note")]).toBe("'  =1+1"); expect(note[6].innerHTML).toContain("two<br"); expect(note[10].textContent).toBe("'=SUM(A1)");
        expect(JSON.parse(note[0].getAttribute("data-sheets-value")!)).toEqual({ 1: 2, 2: "'=SUM(A1)" });
        expect(t.slice(1).some(r => isText(r[at("Revenue")]))).toBe(false);
        expect(t.slice(1).map(r => isText(r[at("Day")])).slice(0, 4)).toEqual([false, false, true, false]);
        expect(t[3][at("Day")].textContent).toBe("' =1+1"); expect(t[0].every(isText)).toBe(true);
    });
    it("follows a search", () => {
        open(12); flip().click(); type("miami");
        expect(cells(copyAs()!["text/html"])).toHaveLength(5);
    });
    it("is left out for a part of the text", () => {
        open(12); flip().click();
        expect(copyAs(0, 10)).toBeNull();
        expect(copyAs()).not.toBeNull();
    });
});

describe("which cells get the apostrophe, in the text and in the table alike", () => {
    const STARTS = ["=1+1", "+1+1", "-1-1", "@SUM(1)", "\uFF1D1+1", "\uFF0B1+1", "\uFF0D1", "\uFF20a", "\t=1", "\n=1", "\r\n=1"];
    function both(data: any[][], sourceFormats?: any) {
        const list = markRows({ columns: [col("Note", "String"), col("Amount", "Double", true), col("Share", "Double", true), col("__rowIdx__", "Int64")], rows: data.map((r, i) => [...r, i]) } as any,
            data.map((_, i) => i), { cultureCode: "en-US", sourceFormats })!;
        const d = document.createElement("div"), rows = data.map((_, i) => i); d.innerHTML = rowsAsTable(list, rows);
        const order = list.columns.map(c => c.name), pickOut = (g: string[][]) => g.slice(1).map(r => ["Note", "Amount", "Share"].map(n => r[order.indexOf(n)]));
        return { text: pickOut(parse(rowsAsText(list, rows))), table: pickOut(Array.from(d.querySelectorAll("tr")).map(r => Array.from(r.children).map(c => c.textContent!))),
                 marked: Array.from(d.querySelectorAll("tr")).slice(1).map(r => ["Amount", "Share"].some(n => r.children[order.indexOf(n)].getAttribute("style"))) };
    }
    it("a negative figure stays a figure, also as its format shows it", () => {
        const got = both([["a", -12.5, -0.03], ["-5", -1234.5, -1]], { dialect: "dotnet", byColumn: { Amount: "$#,0.00", Share: "0%" } });
        for (const g of [got.text, got.table]) { expect(g[0]).toEqual(["a", expect.stringMatching(/^-\$?12\.50$/), "-3%"]); expect(g[1]).toEqual(["-5", expect.stringMatching(/^-\$?1,234\.50$/), "-100%"]); }
        const bare = both([["a", -12.5, -0.03]]);
        for (const g of [bare.text, bare.table]) expect(g[0]).toEqual(["a", "-12.5", "-0.03"]);
        expect([...got.marked, ...bare.marked]).toEqual([false, false, false]);
    });
    it("in the table each line of a text is guarded, for a program that gives a line a cell of its own; the text part keeps the lines together", () => {
        const got = both([["ok\n=1+1", 1, 1], ["ok\r\n +1\n-5\nend", 1, 1]]);
        expect(got.text.map(r => r[0])).toEqual(["ok\n=1+1", "ok\r\n +1\n-5\nend"]);
        expect(got.table.map(r => r[0])).toEqual(["ok'=1+1", "ok' +1-5end"]);   // a <br> between them
    });
    it("a text with any start the CSV export guards gets one", () => {
        const got = both(STARTS.map(t => [t, 1, 1]));
        expect(got.text.map(r => r[0][0])).toEqual(STARTS.map(() => "'"));
        expect(got.table.map(r => r[0][0])).toEqual(STARTS.map(() => "'"));
    });
});
