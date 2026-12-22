// WHICH CLOCK A CHART READS ITS DATES IN - and so whether a host may re-anchor a local-midnight date cell.
//
// The render contract says a date with no time of day is the UTC midnight of its day, and generated
// code reads it with UTC accessors. A host whose source hands dates over at the reader's LOCAL midnight
// (a Power BI plain date field) breaks that east of Greenwich, where the serialised instant falls on the
// previous UTC day. The fix is to re-anchor the cell before serialising (shape-core
// normalizeLocalMidnightDates) - but ONLY for a chart that reads no date in local time. Code written
// against local time (getMonth, d3.timeFormat, d3.scaleTime, a formatter with no timeZone) reads a
// local-midnight date correctly in every zone today; handed UTC midnight instead, it would print the
// day BEFORE the cell west of Greenwich. So the rule is "never worse": re-anchor only when the artifact
// shows no local read at all.
//
// Textual on purpose, and biased to the safe side: a local-time token anywhere in the chart - a string
// included - counts as a local read and leaves the data exactly as the host has always sent it. Comments
// never run and are not read, and neither are the shared helpers installed ahead of the chart. The server applies
// the same rule to the code it generates, from a real parse; a scan here that says "local" where the
// parse would not costs a fix, never a regression.

const LOCAL_DATE_METHOD = /\.(?:getFullYear|getMonth|getDate|getDay|getHours|getMinutes|setFullYear|setMonth|setDate|setHours|setMinutes|setSeconds|setMilliseconds)\s*\(/;
const D3_LOCAL_TIME = /\bd3\s*\.\s*(?:scaleTime|time[A-Z]\w*)\b/;
// `new Date(y, m, d)` is built from LOCAL components; `new Date(Date.UTC(y, m, d))` is not, and the
// character class stops at the inner parenthesis so it never matches.
const DATE_FROM_LOCAL_COMPONENTS = /\bnew\s+Date\s*\(\s*[^(),]+,/;
const FORMATTER = /\bIntl\s*\.\s*DateTimeFormat\b|\.toLocaleDateString\s*\(|\.toLocaleTimeString\s*\(/;

/** True when generated JavaScript (a D3 render function) reads or builds a date in LOCAL time anywhere,
 *  or formats one with no `timeZone`. A host must not re-anchor date cells for such code.
 *  The shared helpers the server installs ahead of the chart (top-level `d3.llmX = ...` statements) are not
 *  read: they are not the chart, and one of them names d3.timeFormat and carries a `timeZone` of its own. */
export function codeReadsDatesInLocalTime(code: string | null | undefined): boolean {
    if (!code) return false;
    const body = withoutHelperInstalls(code);
    if (LOCAL_DATE_METHOD.test(body) || D3_LOCAL_TIME.test(body) || DATE_FROM_LOCAL_COMPONENTS.test(body)) return true;
    return FORMATTER.test(body) && !/timeZone/.test(body);
}

// A statement at the top level of the code that installs a shared helper or one of its members.
const HELPER_INSTALL = /^d3\.llm[\w$]*(?:\.[\w$]+)*\s*=(?!=)/;
// After one of these characters a `/` starts a regular expression, not a division.
const REGEX_AFTER = "(,=:[!&|?{};+-*%<>~^";
// A line that ends on one of these characters continues on the next.
const CONTINUES = "(,=:[!&|?{+-*%<>~^.";
// A complete value continues onto the next line only when that line starts with one of these.
const CONTINUES_NEXT = "([.,?:=+-*%&|^<>`";

class UnclosedStatement extends Error {}

/** The code with every TOP-LEVEL `d3.llm... = ...` statement and every comment removed (a comment never runs).
 *  Only brace depth 0 counts, so an assignment inside the chart's own function stays chart code. A scan that
 *  ends a statement too early leaves helper text in, which can only make the answer "local" (the safe side);
 *  a statement that never closes before the end of the code drops the strip and keeps the whole code. */
export function withoutHelperInstalls(code: string): string {
    try { return stripInstalls(code); } catch (e) { if (e instanceof UnclosedStatement) return code; throw e; }
}

function stripInstalls(code: string): string {
    const n = code.length;
    let out = "";
    let i = 0;
    let depth = 0;
    let atStatementStart = true;
    let prev = "";                 // the last significant character, for the regex-or-division call

    // Skips a string, template, comment or regex starting at j; returns the index after it, or -1 if none starts.
    const skipLiteral = (j: number, prevSig: string): number => {
        const c = code[j];
        if (c === "/" && code[j + 1] === "/") { const e = code.indexOf("\n", j); return e < 0 ? n : e; }
        if (c === "/" && code[j + 1] === "*") { const e = code.indexOf("*/", j + 2); return e < 0 ? n : e + 2; }
        if (c === "'" || c === "\"") {
            let k = j + 1;
            while (k < n && code[k] !== c && code[k] !== "\n") k += code[k] === "\\" ? 2 : 1;
            return Math.min(k + 1, n);
        }
        if (c === "`") {
            let k = j + 1;
            while (k < n && code[k] !== "`") {
                if (code[k] === "\\") { k += 2; continue; }
                if (code[k] === "$" && code[k + 1] === "{") { k = skipBalanced(k + 1); continue; }
                k++;
            }
            if (k >= n) throw new UnclosedStatement();
            return k + 1;
        }
        if (c === "/" && (prevSig === "" || REGEX_AFTER.includes(prevSig))) {
            let k = j + 1, cls = false;
            while (k < n && code[k] !== "\n") {
                const ch = code[k];
                if (ch === "\\") { k += 2; continue; }
                if (ch === "[") cls = true; else if (ch === "]") cls = false; else if (ch === "/" && !cls) break;
                k++;
            }
            k++;
            while (k < n && /[a-z]/i.test(code[k])) k++;
            return Math.min(k, n);
        }
        return -1;
    };

    // From an opening bracket at j, the index after its matching close.
    function skipBalanced(j: number): number {
        let d = 0, k = j, p = "";
        while (k < n) {
            const e = skipLiteral(k, p);
            if (e >= 0) { k = e; continue; }
            const c = code[k];
            if (c === "{" || c === "(" || c === "[") d++;
            else if (c === "}" || c === ")" || c === "]") { d--; if (d === 0) return k + 1; }
            if (!/\s/.test(c)) p = c;
            k++;
        }
        throw new UnclosedStatement();
    }

    // From the start of an install statement at j, the index after it: a `;` at its own depth, or a line break
    // after a complete value when the next line does not continue the expression.
    const skipStatement = (j: number): number => {
        let k = j, p = "";
        while (k < n) {
            const e = skipLiteral(k, p);
            if (e >= 0) { k = e; p = "x"; continue; }
            const c = code[k];
            if (c === "{" || c === "(" || c === "[") { k = skipBalanced(k); p = "}"; continue; }
            if (c === ";") return k + 1;
            if (c === "}" || c === ")" || c === "]") return k;   // the enclosing block ends; never swallow its close
            if (c === "\n" && p !== "" && !CONTINUES.includes(p)) {
                let m = k + 1;
                while (m < n && /\s/.test(code[m])) m++;
                if (m >= n || !CONTINUES_NEXT.includes(code[m])) return k;
            }
            if (!/\s/.test(c)) p = c;
            k++;
        }
        return n;
    };

    while (i < n) {
        const e = skipLiteral(i, prev);
        if (e >= 0) {
            const comment = code[i] === "/" && (code[i + 1] === "/" || code[i + 1] === "*");
            out += comment ? " " : code.slice(i, e);
            i = e;
            continue;
        }
        const c = code[i];
        if (depth === 0 && atStatementStart && c === "d" && HELPER_INSTALL.test(code.slice(i, i + 200))) {
            const end = skipStatement(i);
            out += " ";
            i = end;
            prev = ";";
            continue;
        }
        if (c === "{" || c === "(" || c === "[") depth++;
        else if (c === "}" || c === ")" || c === "]") depth = Math.max(0, depth - 1);
        if (!/\s/.test(c)) {
            prev = c;
            atStatementStart = depth === 0 && (c === ";" || c === "}");
        } else if (c === "\n" && depth === 0) {
            atStatementStart = true;
        }
        out += c;
        i++;
    }
    return out;
}

// Vega's expression language has LOCAL date functions (month(), timeFormat() ...) beside utc twins; a
// Vega scale of type "time" and a Vega-Lite timeUnit without the utc prefix are local, and a Vega-Lite
// temporal field formats in local time unless its scale is "utc".
const VEGA_LOCAL_FN = /\b(?:year|quarter|month|date|day|dayofyear|week|hours|minutes|seconds|milliseconds|datetime|time|timeFormat|timeParse|timeOffset|timeSequence|timeUnitSpecifier)\s*\(/;
const VEGA_LOCAL_TIMEUNIT = /"timeUnit"\s*:\s*"(?!utc)[a-z]/i;
const VEGA_LOCAL_UNIT = /"unit"\s*:\s*"(?!utc)(?:year|quarter|month|week|day|date|dayofyear|hours|minutes|seconds|milliseconds)/i;
const VEGA_TIME_SCALE = /"type"\s*:\s*"time"/;
const VEGA_TEMPORAL = /"type"\s*:\s*"temporal"/;
const VEGA_UTC_SCALE = /"type"\s*:\s*"utc"/;

/** True when a Vega or Vega-Lite spec reads dates in LOCAL time anywhere. Same "never worse" rule. */
export function vegaSpecReadsDatesInLocalTime(spec: string | null | undefined): boolean {
    if (!spec) return false;
    if (VEGA_LOCAL_FN.test(spec) || VEGA_LOCAL_TIMEUNIT.test(spec) || VEGA_LOCAL_UNIT.test(spec) || VEGA_TIME_SCALE.test(spec)) return true;
    return VEGA_TEMPORAL.test(spec) && !VEGA_UTC_SCALE.test(spec);
}
