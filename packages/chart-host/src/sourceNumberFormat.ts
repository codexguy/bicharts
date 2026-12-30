// A NUMBER, PRINTED THE WAY ITS SOURCE PRINTS IT. The other half of sourceDateFormat.ts: a cell that reads 50.0% and a list that says 0.5
// are the same number and look like two. So the host states its format, and this renders it.
//
// Excel number formats and .NET / Power BI format strings share this vocabulary (sections, 0 # ? , . %, quoted text); only .NET has the
// one-letter standard formats ("P1", "C2"). NULL for anything this file doesn't fully understand (a fraction, an engineering exponent): the
// caller then says the number its own way, which is right, where half a format would print another number.

import { chartNumberCulture } from "./numberCulture";
import { formatSourceDate, isExcelDateFormat, type SourceFormatDialect, type SourceFormats } from "./sourceDateFormat";

export interface SourceNumberOptions {
    format?: string | null;
    dialect?: SourceFormatDialect;
    /** BCP-47 tag, for the separators. */
    culture?: string;
}

type Token = { t: "0" | "#" | "?" | "." | "," | "%" | "‰" } | { t: "text"; s: string } | { t: "exp"; plus: boolean; digits: number };
interface Section { tokens: Token[]; when: ((n: number) => boolean) | null; general: boolean }

/** The number as its source shows it, or null when there is no format or it is one this can't read. "" is an answer: a format may show nothing. */
export function formatSourceNumber(n: number, opts: SourceNumberOptions = {}): string | null { return shown(n, opts, null); }

/** What a figure changes in the format of the cells it is made of. */
interface Figure {
    /** An average falls between the cells, so where their format has no decimals it may have up to two. A format with decimals states its own precision. */
    finer: boolean;
    /** The digits written another way (shortened, on a card); the format's sign, currency and words stay. */
    digits?: (abs: number) => string;
}

function shown(n: number, opts: SourceNumberOptions, figure: Figure | null): string | null {
    const { dialect } = opts, raw = String(opts.format ?? "").trim();
    if (!raw || !dialect || !Number.isFinite(n)) return null;
    try {
        const marks = marksOf(opts.culture);
        if (/^general$/i.test(raw) || /^@$/.test(raw)) return general(n, marks);
        if (dialect === "dotnet") {
            const std = /^([cfnpg])(\d{0,2})$/i.exec(raw);
            if (std) return standard(n, std[1].toLowerCase(), std[2] === "" ? null : Number(std[2]), marks);
            // A model can name its format in words (Currency, Short Date, Yes/No). Read as a pattern, the name itself would stand in the number's place.
            if (/^[a-z][a-z \/]*\d{0,3}$/i.test(raw)) return null;
        } else {
            const span = elapsed(n, raw);
            if (span !== undefined) return span;
            // One dated cell in a column of numbers.
            if (isExcelDateFormat(raw)) return n >= 0 ? formatSourceDate(new Date(Date.UTC(1899, 11, 30) + Math.round(n * 86400) * 1000), opts) : null;
        }
        // The fourth section is for text.
        const sections = split(raw).slice(0, 3).map(s => scan(s, dialect));
        if (sections.some(s => !s)) return null;
        return render(n, sections as Section[], dialect, marks, figure);
    } catch { return null; }
}

// ---- one format for a cell, and for a figure made of many ----

export interface NumberFormatOf { format: string | null | undefined; dialect: SourceFormatDialect }

/** The format of one number: its cell's, else its column's, else the one the column itself brings, written as a report's model writes it. */
export function numberFormatOf(row: number, column: any, formats: SourceFormats | null | undefined): NumberFormatOf {
    const name = String(column?.name ?? ""), format = formats?.ofCell?.(row, name) ?? formats?.byColumn?.[name];
    return format ? { format, dialect: formats!.dialect } : { format: column?.modelFormat as string | undefined, dialect: "dotnet" };
}

type ShownAs = "percent" | "currency" | "whole" | null;

/** Whether a format shows a number as a percent, as money or without decimals; null for none of them. */
function kindOfFormat(raw: string | null | undefined, dialect: SourceFormatDialect): ShownAs {
    const f = String(raw ?? "").trim();
    if (dialect === "dotnet") {
        if (/^p\d{0,2}$/i.test(f) || /^percent(age)?$/i.test(f)) return "percent";
        if (/^c\d{0,2}$/i.test(f) || /^currency$/i.test(f)) return "currency";
        if (/^[nf]0$/i.test(f)) return "whole";
    }
    if (/\p{Sc}/u.test(f.replace(/\[\$-[^\]]*\]/g, "")) || /\[\$[^\]-]/.test(f)) return "currency";
    // A quoted or escaped percent sign is text and multiplies nothing.
    const bare = f.replace(/"[^"]*"|'[^']*'|\\./g, "");
    if (/%/.test(bare)) return "percent";
    if (/%/.test(f)) return null;   // 0"%" shows 12 as "12%": numbers in percents, and no amount
    // The part for numbers above zero, without its color or the padding of Excel's own accounting formats ("_(* #,##0_)").
    const digits = bare.replace(/\[[^\]]*\]|[_*]./g, "").split(";")[0];
    return /[0#]/.test(digits) && !/[^0#,()+\s-]/.test(digits) ? "whole" : null;
}

/** How EVERY number of a column is shown: as percents, as money, without decimals, or null when they differ or no format says so. */
export function columnShownAs(data: readonly any[][], at: number, column: any, formats: SourceFormats | null | undefined): ShownAs {
    const read = new Map<string, ShownAs>();
    let all: ShownAs = null;
    for (let r = 0; r < data.length; r++) {
        if (typeof data[r]?.[at] !== "number") continue;
        const { format, dialect } = numberFormatOf(r, column, formats), key = dialect + (format ?? "");
        let kind = read.get(key);
        if (kind === undefined) read.set(key, kind = kindOfFormat(format, dialect));
        if (!kind || (all && all !== kind)) return null;
        all = kind;
    }
    return all;
}

// ---- a sheet's format, cleaned for the request ----

// The money a format may name. A fixed list: any other word in a format is the sheet's own, and stays there. Signs such as "R$" are left
// out: what draws the chart reads the dollar in them alone.
const MONEY = new Set(("AED ARS AUD BRL CAD CHF CLP CNY COP CZK DKK EGP EUR GBP HKD HUF IDR ILS INR ISK JPY KRW KWD MAD MXN MYR NGN NOK NZD PEN PHP PKR PLN "
    + "QAR RON RSD SAR SEK SGD THB TRY TWD UAH USD VND ZAR kr kr. z\u0142 K\u010d Ft lei Fr.").split(" "));

interface CleanFormat { kind: "currency" | "percent" | "number"; sign: string; before: boolean; space: boolean; digits: string }

/** What a sheet's format says of a number above zero: money, percents or a number, and its decimals. Null where it says anything more than that. */
function cleanParts(raw: string | null | undefined): CleanFormat | null {
    const f = String(raw ?? "").trim();
    if (!f || isExcelDateFormat(f) || elapsed(1, f) !== undefined) return null;
    const sections = split(f).slice(0, 3).map(s => scan(s, "excel"));
    if (sections.some(s => !s || s.when || s.general)) return null;
    const tokens = sections[0]!.tokens, first = tokens.findIndex(isDigit), last = tokens.reduce((at, t, i) => (isDigit(t) ? i : at), -1);
    if (first < 0) return null;
    const middle = tokens.slice(first, last + 1).map(t => t.t);
    if (middle.some(t => t === "text" || t === "%" || t === "\u2030" || t === "exp")) return null;
    const [whole, decimals = "", more] = middle.map(t => (t === "?" ? "#" : t)).join("").split(".");
    // A comma at the end divides, one among the decimals is a slip, "00000" is a code, and ten decimals mean no format.
    if (more !== undefined || /,$/.test(whole) || decimals.includes(",") || /0,*0/.test(whole.replace(/#,##0$/, "")) || decimals.length > 6) return null;
    const words = (part: Token[]) => part.map(t => (t.t === "text" ? t.s : t.t)).join("");
    const lead = words(tokens.slice(0, first)), tail = words(tokens.slice(last + 1)), around = (lead + tail).trim();
    const digits = (whole.includes(",") ? "#,##0" : "0") + (decimals ? "." + decimals : "");
    if (!around) return { kind: "number", sign: "", before: false, space: false, digits };
    if (around === "%" && tail.trim() === "%" && tokens.some(t => t.t === "%")) return { kind: "percent", sign: "%", before: false, space: false, digits };
    if (tokens.some(t => t.t === "%") || !(/^\p{Sc}$/u.test(around) || MONEY.has(around))) return null;
    const before = lead.trim() !== "";
    if (before && tail.trim() !== "") return null;
    // An accounting format pads its sign to the edge of the cell; elsewhere a space is the writer's own.
    return { kind: "currency", sign: around, before, space: before ? /\S\s+$/.test(lead) : /^\s+\S/.test(tail), digits };
}

const written = (c: CleanFormat): string => {
    if (c.kind === "number") return c.digits;
    if (c.kind === "percent") return c.digits + "%";
    const sign = /^\p{Sc}$/u.test(c.sign) ? c.sign : `"${c.sign}"`, gap = c.space ? " " : "";
    return c.before ? sign + gap + c.digits : c.digits + gap + sign;
};

/** A sheet's number format as a report's model would write it: "$#,##0.00", "0.0%", "#,##0". Null for one that says more than that (a date,
 *  a condition, a division by a thousand, a percent sign that is only text) or that holds words of its own. */
export function cleanSourceFormat(format: string | null | undefined): string | null {
    const c = cleanParts(format);
    return c && written(c);
}

const TOTAL_ROW = /(?:^|[^\p{L}])(?:(?:grand|sub)[\s-]*)?(?:totals?|subtotals?|totale|totaal|eindtotaal|summe|gesamt|gesamtsumme|gesamtergebnis|zwischensumme|sous-total|suma|soma|\u0438\u0442\u043e\u0433\u043e|\u5408\u8ba1|\u5408\u8a08)(?:$|[^\p{L}])/iu;

/**
 * The format of a column whose numbers agree on one, else null: the same kind and the same money. Its decimals are those most of them have
 * (of two equal ones, the first). Blanks and text have no say, nor have total rows while there are others. Money on the first line only,
 * above plain numbers, is the accountant's way of writing a column of money.
 */
export function cleanColumnFormat(rows: readonly any[][], at: number, formatOf: (row: number) => string | null | undefined): string | null {
    const read = new Map<string, CleanFormat | null>();
    const numbers = rows.flatMap((row, r) => (typeof row?.[at] === "number" ? [r] : []));
    if (!numbers.length) return null;
    // One format all the way down, as most columns have it, needs no look for total rows.
    const one = String(formatOf(numbers[0]) ?? "");
    if (numbers.every(r => String(formatOf(r) ?? "") === one)) return cleanSourceFormat(one);
    const plain = numbers.filter(r => !rows[r].some((v, c) => c !== at && typeof v === "string" && v.length < 60 && TOTAL_ROW.test(v)));
    const found: CleanFormat[] = [];
    for (const r of plain.length ? plain : numbers) {
        const raw = String(formatOf(r) ?? "");
        let c = read.get(raw);
        if (c === undefined) read.set(raw, c = cleanParts(raw));
        if (!c) return null;
        found.push(c);
    }
    const same = (a: CleanFormat, b: CleanFormat) => a.kind === b.kind && a.sign === b.sign && a.before === b.before;
    const [first, ...rest] = found;
    const accounting = first.kind === "currency" && rest.length > 0 && rest.every(c => c.kind === "number");
    if (!accounting && !rest.every(c => same(c, first))) return null;
    const votes = new Map<string, number>();
    for (const c of found) votes.set(c.digits, (votes.get(c.digits) ?? 0) + 1);
    let digits = first.digits;
    for (const [d, n] of votes) if (n > votes.get(digits)!) digits = d;
    return written({ ...first, digits });
}

/** The calculations whose result is still an amount of the same kind as the cells. */
const KEEPS_UNIT = new Set(["sum", "average", "min", "max", "median"]);

/** A figure made of the numbers in `rows`, written as they are; null when nothing says how: a count has no unit, nor has the sum of cells of
 *  different kinds, nor has a sum of dates. `digits`: a card's own, shorter way with the number itself. */
export function formatSourceFigure(value: number, aggregation: string, rows: readonly number[], data: readonly any[][], at: number, column: any,
                                   formats: SourceFormats | null | undefined, culture?: string, digits?: (abs: number) => string): string | null {
    if (!KEEPS_UNIT.has(aggregation)) return null;
    let one: NumberFormatOf | null = null, between = aggregation === "average" || aggregation === "median";
    for (const r of rows) {
        if (typeof data[r]?.[at] !== "number") continue;
        // The middle one of an odd number of cells is a cell, and reads as it does.
        if (aggregation === "median" && data[r][at] === value) between = false;
        const f = numberFormatOf(r, column, formats);
        if (one && (one.dialect !== f.dialect || (one.format ?? "") !== (f.format ?? ""))) return null;
        one = f;
    }
    const format = one?.format?.trim();
    if (!format || /^general$/i.test(format) || (one!.dialect === "excel" && aggregation === "sum" && isExcelDateFormat(format))) return null;
    return shown(value, { ...one!, culture }, { finer: between, digits }) || null;
}

// ---- the reader's separators ----

interface Marks { point: string; minus: string; group(int: string): string; digits(s: string): string }

function marksOf(culture: string | undefined): Marks {
    const tag = chartNumberCulture(culture) || undefined;
    const f = new Intl.NumberFormat(tag, { useGrouping: "always" as any, maximumFractionDigits: 1 });
    const point = f.formatToParts(1.5).find(p => p.type === "decimal")?.value ?? ".";
    const zero = f.format(0), own = zero === "0" ? null : Array.from({ length: 10 }, (_, i) => f.format(i));
    return { point, minus: "-", group: int => f.format(BigInt(int)), digits: s => (own ? s.replace(/\d/g, d => own[Number(d)]) : s) };
}

// ---- digits, without the noise of binary fractions ----

/** |n| × 10^shift as whole digits and `places` decimals, half away from zero, from the 15 digits a sheet keeps. */
function digitsOf(n: number, shift: number, places: number): { int: string; frac: string } {
    const [m, e] = Math.abs(n).toExponential(14).split("e");
    let all = m.replace(".", ""), point = 1 + Number(e) + shift;                    // the decimal point stands after `point` digits
    if (point < 0) { all = "0".repeat(-point) + all; point = 0; }
    const keep = point + places;
    all = all.padEnd(keep + 1, "0");
    let kept = all.slice(0, keep) || "0";
    if (all[keep] >= "5") kept = String(BigInt(kept) + 1n).padStart(keep, "0");
    const cut = kept.length - places;
    return { int: (places ? kept.slice(0, cut) : kept).replace(/^0+(?=\d)/, "") || "0", frac: places ? kept.slice(cut) : "" };
}

/** A cell without a format: up to eleven characters, as a sheet writes them. Past that a sheet turns to powers of ten; here every digit stays. */
function general(n: number, m: Marks): string {
    const a = Math.abs(n), whole = a < 1 ? 1 : Math.floor(Math.log10(a)) + 1;
    const places = a !== 0 && (a < 1e-4 || whole > 11) ? null : Math.max(0, 10 - whole);
    const { int, frac } = digitsOf(n, 0, places ?? 20);
    const tail = frac.replace(/0+$/, "");
    return m.digits((n < 0 ? m.minus : "") + int + (tail ? m.point + tail : ""));
}

/** .NET's one-letter formats. A currency letter names no currency, so it is grouped with two decimals and nothing invented. */
function standard(n: number, letter: string, places: number | null, m: Marks): string {
    if (letter === "g") return general(n, m);
    const p = places ?? 2, { int, frac } = digitsOf(n, letter === "p" ? 2 : 0, p);
    const zero = /^0*$/.test(int + frac);
    return m.digits((n < 0 && !zero ? m.minus : "") + (letter === "f" ? int : m.group(int)) + (p ? m.point + frac : "") + (letter === "p" ? "%" : ""));
}

/** `[h]:mm:ss`: a length of time, not a date. Undefined when the format isn't one. */
function elapsed(n: number, raw: string): string | undefined | null {
    const f = /^\[(h+|m+|s+)\](?::(mm))?(?::(ss))?(?:;@|;.*)?$/i.exec(raw.replace(/^\[\$-[^\]]*\]/, ""));
    if (!f) return /\[(h+|m+|s+)\]/i.test(raw) ? null : undefined;
    const unit = f[1][0].toLowerCase(), pad = (v: number, w: number) => String(v).padStart(w, "0");
    if (unit !== "h" && f[2]) return unit === "m" && !f[3] && /ss/i.test(f[2]) ? undefined : null;
    let left = Math.round(Math.abs(n) * 86400);
    const step = unit === "h" ? 3600 : unit === "m" ? 60 : 1, first = Math.floor(left / step);
    left -= first * step;
    const out = [pad(first, f[1].length)];
    if (f[2]) { out.push(pad(Math.floor(left / 60), 2)); left %= 60; }
    if (f[3]) out.push(pad(left, 2));
    return (n < 0 ? "-" : "") + out.join(":");
}

// ---- reading a format ----

/** Its sections, split at each `;` outside quoted text, brackets and escapes. */
function split(raw: string): string[] {
    const out = [""];
    for (let i = 0; i < raw.length; i++) {
        const ch = raw[i], end = ch === '"' || ch === "'" ? raw.indexOf(ch, i + 1) : ch === "[" ? raw.indexOf("]", i) : ch === "\\" ? i + 1 : -1;
        if (end > i) { out[out.length - 1] += raw.slice(i, end + 1); i = end; }
        else if (ch === ";") out.push("");
        else out[out.length - 1] += ch;
    }
    return out;
}

const TESTS: Record<string, (a: number, b: number) => boolean> = {
    "<": (a, b) => a < b, "<=": (a, b) => a <= b, ">": (a, b) => a > b, ">=": (a, b) => a >= b, "=": (a, b) => a === b, "<>": (a, b) => a !== b,
};

function scan(s: string, dialect: SourceFormatDialect): Section | null {
    const excel = dialect === "excel", tokens: Token[] = [];
    let when: Section["when"] = null, isGeneral = false;
    const text = (t: string) => { if (t) tokens.push({ t: "text", s: t }); };
    for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if ("0#.,%‰".includes(ch) || (excel && ch === "?")) { tokens.push({ t: ch } as Token); continue; }
        if (ch === '"' || (!excel && ch === "'")) {
            const end = s.indexOf(ch, i + 1);
            text(s.slice(i + 1, end < 0 ? s.length : end));
            i = end < 0 ? s.length : end;
            continue;
        }
        if (ch === "\\") { text(s[++i] ?? ""); continue; }
        if (excel && (ch === "_" || ch === "*")) { i++; if (ch === "_") text(" "); continue; }
        // .NET has no brackets. A report writes a currency sign in one ([$€-407]); what it means by any other isn't known here.
        if (!excel && ch === "[") {
            const sign = /^\[\$([^\-\]]+)(?:-[^\]]*)?\]/.exec(s.slice(i));
            if (!sign) return null;
            text(sign[1]);
            i += sign[0].length - 1;
            continue;
        }
        if (excel && ch === "[") {
            const end = s.indexOf("]", i), inside = s.slice(i + 1, end), test = /^(<=|>=|<>|<|>|=)\s*(-?[\d.]+)$/.exec(inside);
            if (end < 0) return null;
            if (test) { const by = Number(test[2]); when = n => TESTS[test[1]](n, by); }
            else if (inside[0] === "$") text(inside.slice(1).split("-")[0]);
            else if (!/^(black|blue|cyan|green|magenta|red|white|yellow|colou?r\s*\d+)$/i.test(inside)) return null;
            i = end;
            continue;
        }
        if (excel && /^general/i.test(s.slice(i))) { isGeneral = true; tokens.push({ t: "0" }); i += 6; continue; }
        const exp = /^e([+-]?)(0+)/i.exec(s.slice(i));
        if (exp && (exp[1] || !excel)) { tokens.push({ t: "exp", plus: exp[1] === "+", digits: exp[2].length }); i += exp[0].length - 1; continue; }
        // A fraction's bar, a text cell's @.
        if (ch === "@" || (ch === "/" && /[0-9#?]/.test(s[i + 1] ?? ""))) return null;
        text(ch);
    }
    return { tokens, when, general: isGeneral };
}

// ---- writing the number ----

function render(n: number, numbers: Section[], dialect: SourceFormatDialect, m: Marks, figure: Figure | null): string | null {
    let at = 0, signed = n < 0;
    if (numbers.some(s => s.when)) {
        at = numbers.findIndex(s => s.when?.(n));
        if (at < 0) at = numbers.findIndex(s => !s.when);
        if (at < 0) return null;
        // A section for negatives alone writes its own sign.
        signed = n < 0 && !(numbers[at].when && !numbers[at].when!(0) && !numbers[at].when!(1));
    } else if (n < 0 && numbers.length > 1 && (dialect === "excel" || numbers[1].tokens.length)) { at = 1; signed = false; }
    else if (n === 0 && numbers.length > 2 && (dialect === "excel" || numbers[2].tokens.length)) at = 2;
    let drawn = write(n, numbers[at], dialect, m, figure);
    // Rounded to nothing, .NET writes a zero: in the third section, or else the first, and with no sign.
    if (drawn?.zero && dialect === "dotnet") { signed = false; drawn = write(0, numbers[numbers[2]?.tokens.length ? 2 : 0], dialect, m, figure); }
    if (!drawn) return null;
    const sign = signed ? m.minus : "";
    return (sign + drawn.text).replace(/\s+/g, " ").trim();
}

const isDigit = (t: Token) => t.t === "0" || t.t === "#" || t.t === "?";

/** A format without decimals, with room for two, shown only where there are any. A format that divides (0,"K") or counts in powers of ten keeps its own. */
function withDecimals(tokens: Token[]): Token[] {
    const last = tokens.reduce((at, t, i) => (isDigit(t) ? i : at), -1), dot = tokens.findIndex(t => t.t === ".");
    if (last < 0 || tokens.some((t, i) => t.t === "exp" || (t.t === "," && (i > last || tokens[i + 1]?.t === ".")))) return tokens;
    return dot < 0 ? [...tokens.slice(0, last + 1), { t: "." }, { t: "#" }, { t: "#" }, ...tokens.slice(last + 1)] : tokens;
}

/** The format's words around the digits, and `digits` in their place. Null where the format says more about the number than its unit: a share of a
 *  hundred, a division, a power of ten, or words among the digits (a phone number). */
function around(tokens: Token[], digits: string): string | null {
    const first = tokens.findIndex(isDigit), last = tokens.reduce((at, t, i) => (isDigit(t) ? i : at), -1);
    if (first < 0 || tokens.some((t, i) => t.t === "%" || t.t === "‰" || t.t === "exp" || (t.t === "text" && i > first && i < last)
        || (t.t === "," && (i > last || tokens[i + 1]?.t === ".")))) return null;
    const words = (part: Token[]) => part.map(t => (t.t === "text" ? t.s : "")).join("");
    return words(tokens.slice(0, first)) + digits + words(tokens.slice(last + 1));
}

function write(n: number, section: Section, dialect: SourceFormatDialect, m: Marks, figure: Figure | null = null): { text: string; zero: boolean } | null {
    const short = figure?.digits && !section.general ? around(section.tokens, figure.digits(Math.abs(n))) : null;
    if (short != null) return { text: short, zero: Math.abs(n) < 0.005 && n !== 0 };
    const tokens = figure?.finer && !section.general ? withDecimals(section.tokens) : section.tokens;
    const points = tokens.filter(t => t.t === ".").length, exps = tokens.filter(t => t.t === "exp").length;
    if (points > 1 || exps > 1) return null;
    const dot = tokens.findIndex(t => t.t === "."), end = dot < 0 ? tokens.length : dot;
    const lastDigit = tokens.reduce((at, t, i) => (isDigit(t) ? i : at), -1), lastInt = tokens.reduce((at, t, i) => (i < end && isDigit(t) ? i : at), -1);
    const firstInt = tokens.findIndex((t, i) => i < end && isDigit(t));
    if (lastDigit < 0) return { text: m.digits(tokens.map(t => (t.t === "text" ? t.s : t.t === "%" ? "%" : t.t === "‰" ? "‰" : "")).join("")), zero: false };
    // After the decimals a sheet's comma divides by a thousand, .NET's does nothing, and which of them a report follows isn't known here.
    if (dialect === "dotnet" && dot >= 0 && tokens.some((t, i) => t.t === "," && i > dot)) return null;
    // A comma between digits groups them; one after the last of them, or before the point, divides by a thousand.
    let shift = 0, grouped = false;
    tokens.forEach((t, i) => {
        if (t.t === "%") shift += 2;
        if (t.t === "‰") shift += 3;
        if (t.t !== ",") return;
        if (i > firstInt && i < lastInt && firstInt >= 0) grouped = true;
        else if (i > lastInt && (i < end || i > lastDigit)) shift -= 3;
    });
    const fracAt = tokens.flatMap((t, i) => (dot >= 0 && i > dot && isDigit(t) ? [i] : [])), intAt = tokens.flatMap((t, i) => (i < end && isDigit(t) ? [i] : []));
    let power = 0;
    if (exps) {
        if (intAt.length !== 1) return null;
        power = n === 0 ? 0 : Math.floor(Math.log10(Math.abs(n)));
        if (digitsOf(n, -power, fracAt.length).int.length > 1) power++;
        shift -= power;
    }
    // Fifteen or so optional decimals mean "no format": a sheet and a report both write those as an ordinary cell.
    const open = fracAt.length >= 10 && fracAt.every(i => tokens[i].t === "#");
    let { int, frac } = section.general ? { int: "0", frac: "" } : digitsOf(n, shift, fracAt.length);
    if (open) frac = digitsOf(n, shift, Math.max(0, 10 - int.length)).frac;
    const zero = /^0*$/.test(int + frac);

    const out = new Map<number, string>();
    if (section.general) out.set(intAt[0], general(Math.abs(n), m));
    else {
        const wanted = intAt.filter(i => tokens[i].t === "0").length ? intAt.length - intAt.findIndex(i => tokens[i].t === "0") : 0;
        const digits = (int === "0" ? "" : int).padStart(wanted, "0");
        if (grouped) {
            // Grouped digits stand together, at the first placeholder that has one.
            const lead = digits.length - digits.replace(/^0+/, "").length;
            if (digits) out.set(intAt[0], lead ? m.group("1" + digits).replace(/^1[^\d]?/, "") : m.group(digits));
        } else intAt.forEach((i, k) => {
            const from = digits.length - (intAt.length - k);
            out.set(i, k === 0 ? digits.slice(0, Math.max(0, from + 1)) : digits[from] ?? "");
        });
    }
    let some = false;
    if (open) { const tail = frac.replace(/0+$/, ""); if (fracAt.length) out.set(fracAt[0], tail); some = !!tail; }
    else {
        // Optional decimals go from the right while they are zero.
        let to = fracAt.length;
        while (to > 0 && tokens[fracAt[to - 1]].t !== "0" && frac[to - 1] === "0") to--;
        fracAt.slice(0, to).forEach((i, k) => out.set(i, frac[k]));
        some = to > 0;
    }
    const text = tokens.map((t, i) => {
        if (isDigit(t)) return out.get(i) ?? "";
        switch (t.t) {
            // A sheet keeps the point of "0.##" on a whole number; it reads as a slip, so it goes.
            case ".": return some ? m.point : "";
            case "%": case "‰": return t.t;
            case "text": return t.s;
            case "exp": return `E${power < 0 ? "-" : t.plus ? "+" : ""}${String(Math.abs(power)).padStart(t.digits, "0")}`;
            default: return "";
        }
    }).join("");
    return { text: m.digits(text), zero };
}
