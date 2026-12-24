/**
 * Generated chart code with its JavaScript COMMENTS removed, and nothing else.
 *
 * WHY A HOST NEEDS THIS. A host decides from the code which optional libraries a chart needs before
 * running it (see `requiredD3Plugins`), and a word in a comment is not a call. The helpers a generator
 * prepends to every chart are documented in prose, and prose names things: one helper's comment listed the
 * chart types it serves, "Basic Sankey" among them, so every chart carrying it - bar charts, cards,
 * tables - read as needing the Sankey plugin, and a host fetched a library it would never call on every
 * render.
 *
 * NOT THE NAIVE STRIP, ON PURPOSE. A regex that deletes from `//` to the end of the line also deletes from
 * the `//` inside "https://..." to the end of that line - taking any real code after the string with it.
 * For a check that can only ever REMOVE evidence, over-stripping is the dangerous direction: a plugin name
 * lost that way is a chart failing several frames deep. So this walks the code once, tracking the three
 * places a comment marker is not a comment - a string, a template literal (including code inside its
 * `${...}`), and a regular-expression literal - and removes only what is genuinely a comment.
 *
 * THE ONE AMBIGUITY - is a `/` a division or the start of a regex? - is settled by the usual rule: what
 * came before it. A division misread as a regex only keeps text (the comments after it, up to the next `/`
 * on that line, stay in the output). The reverse - a regex literal that opens a statement right after `)`
 * or `}` - is read as a division, and would lose text only if that regex itself contained `//` or `/*`.
 * Generated chart code does not write that form; it is named here so nobody has to rediscover it.
 *
 * A removed comment is replaced by a single space, keeping any newlines a block comment spanned, so tokens
 * either side never fuse and line numbers are preserved.
 */
export function stripJsComments(code: string): string {
    const src = String(code ?? "");
    let out = "";
    for (const s of jsSpans(src)) {
        const text = src.slice(s.start, s.end);
        if (s.kind !== "comment") { out += text; continue; }
        const newlines = text.startsWith("/*") ? text.match(/\r\n|\r|\n/g) : null;
        out += newlines ? newlines.join("") : " ";
    }
    return out;
}

/** A run of the source that is all code, all literal (a string, a regex, a template's text) or all comment. */
export interface JsSpan { kind: "code" | "literal" | "comment"; start: number; end: number }

/**
 * The source cut into code, literals and comments, in order and with nothing left out: joining every span gives the source
 * back. The one walk behind `stripJsComments`, and behind anything that must not read a bracket inside a string.
 */
export function jsSpans(src: string): JsSpan[] {
    const n = src.length;
    const spans: JsSpan[] = [];
    const add = (kind: JsSpan["kind"], start: number, end: number): void => {
        const last = spans[spans.length - 1];
        if (last && last.kind === kind && kind === "code") last.end = end;
        else if (end > start) spans.push({ kind, start, end });
    };
    let i = 0;
    // A stack of open template literals: each entry is the `${` brace depth inside that template's current
    // substitution, or -1 while scanning the template's literal text.
    const templates: number[] = [];
    // The last significant (non-space, non-comment) character read - decides whether `/` starts a regex.
    let prevSig = "";
    let prevWord = "";
    // Whether the next identifier character extends `prevWord` (no space or punctuation in between).
    let wordOpen = false;

    const regexMayFollow = (): boolean => {
        if (prevSig === "") return true;
        if ("(,=:[!&|?{};+-*%<>~^".includes(prevSig)) return true;
        return /^(return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/.test(prevWord);
    };

    while (i < n) {
        const ch = src[i];
        const next = i + 1 < n ? src[i + 1] : "";
        const top = templates.length > 0 ? templates[templates.length - 1] : null;

        // Inside a template literal's TEXT: read until the closing backtick or a `${`.
        if (top === -1) {
            let j = i;
            while (j < n && src[j] !== "`" && !(src[j] === "$" && src[j + 1] === "{")) j += src[j] === "\\" ? 2 : 1;
            j = Math.min(j, n);
            if (j < n && src[j] === "`") { add("literal", i, j + 1); templates.pop(); i = j + 1; prevSig = "`"; }
            else {
                add("literal", i, j);
                if (j < n) { add("code", j, j + 2); templates[templates.length - 1] = 0; j += 2; prevSig = "{"; }
                i = j;
            }
            prevWord = ""; wordOpen = false;
            continue;
        }

        // Code (top level, or inside a `${...}` substitution).
        if (ch === "/" && next === "/") {
            let j = i + 2;
            while (j < n && src[j] !== "\n" && src[j] !== "\r") j++;
            add("comment", i, j);
            i = j;
            wordOpen = false;
            continue;
        }
        if (ch === "/" && next === "*") {
            const end = src.indexOf("*/", i + 2);
            const j = end < 0 ? n : end + 2;
            add("comment", i, j);
            i = j;
            wordOpen = false;
            continue;
        }
        if (ch === "'" || ch === "\"") {
            let j = i + 1;
            while (j < n && src[j] !== ch && src[j] !== "\n") j += src[j] === "\\" ? 2 : 1;
            j = Math.min(j + 1, n);
            add("literal", i, j);
            i = j;
            prevSig = ch; prevWord = ""; wordOpen = false;
            continue;
        }
        if (ch === "`") { templates.push(-1); add("literal", i, i + 1); i++; wordOpen = false; continue; }
        if (ch === "/" && regexMayFollow()) {
            let j = i + 1, inClass = false;
            while (j < n && src[j] !== "\n") {
                const c = src[j];
                if (c === "\\") { j += 2; continue; }
                if (c === "[") inClass = true;
                else if (c === "]") inClass = false;
                else if (c === "/" && !inClass) break;
                j++;
            }
            if (j < n && src[j] === "/") {
                j++;
                while (j < n && /[A-Za-z]/.test(src[j])) j++;
                add("literal", i, j);
                i = j;
                prevSig = "/"; prevWord = ""; wordOpen = false;
                continue;
            }
            // No closing slash on this line: it was not a regex after all. Read the `/` as an operator.
        }
        if (top !== null && top >= 0) {
            if (ch === "{") templates[templates.length - 1] = top + 1;
            else if (ch === "}") {
                if (top === 0) { templates[templates.length - 1] = -1; add("code", i, i + 1); i++; continue; }
                templates[templates.length - 1] = top - 1;
            }
        }
        add("code", i, i + 1);
        i++;
        if (/\s/.test(ch)) {
            wordOpen = false;
        } else {
            if (/[A-Za-z0-9_$]/.test(ch)) {
                prevWord = wordOpen ? prevWord + ch : ch;
                wordOpen = true;
            } else {
                prevWord = "";
                wordOpen = false;
            }
            prevSig = ch;
        }
    }
    return spans;
}
