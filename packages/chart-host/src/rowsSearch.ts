// THE SEARCH OVER THE ROWS OF A MARK, by the same rules as the search of the interactive table, so a reader who knows one knows the other:
// words are ANDed, each may be in any column, a "quoted phrase" is one word, and case, accents, punctuation and spacing don't count.
// It reads the text a cell shows ("50.0%", "$1,234"), over every row behind the mark, not only the lines drawn so far.

/** A list this short is read at a glance: under it there is no search. */
export const SEARCH_MIN_ROWS = 10;
export const SEARCH_MAX_CHARS = 200;
const MAX_WORDS = 8;

const FOLD: Record<string, string> = { "\u00df": "ss", "\u00e6": "ae", "\u0153": "oe", "\u00f8": "o", "\u0111": "d", "\u0142": "l", "\u0131": "i", "\u00fe": "th", "\u00f0": "d", "\u0127": "h" };

/** Whether a character, lower-cased and decomposed, counts: letters and digits of any script do, punctuation, symbols, spacing and accents don't. */
function counts(c: number): boolean {
    if (c < 128) return (c >= 48 && c <= 57) || (c >= 97 && c <= 122);
    if (c >= 0x300 && c <= 0x36f) return false;
    if (c <= 0xbf) return c === 0xaa || c === 0xb5 || c === 0xba;
    return !(c === 0xd7 || c === 0xf7 || (c >= 0x2000 && c <= 0x2bff) || (c >= 0x3000 && c <= 0x303f) || (c >= 0xfe30 && c <= 0xfe4f)
        || (c >= 0xff00 && c <= 0xff0f) || (c >= 0xff1a && c <= 0xff20) || (c >= 0xff3b && c <= 0xff40) || (c >= 0xff5b && c <= 0xff65));
}
const folded = new Map<string, string>();
function fold(ch: string): string {
    let out = folded.get(ch);
    if (out === undefined) {
        const lo = ch.toLowerCase();
        out = FOLD[lo] ?? Array.from({ length: lo.normalize("NFD").length }, (_, i) => lo.normalize("NFD")[i]).filter(c => counts(c.charCodeAt(0))).join("");
        folded.set(ch, out);
    }
    return out;
}

/** What of a text counts in a search. */
export function searchable(text: string): string {
    if (/^[\u0000-\u007f]*$/.test(text)) return text.toLowerCase().replace(/[^a-z0-9]+/g, "");
    let out = "";
    for (let i = 0; i < text.length; i++) out += fold(text[i]);
    return out;
}

/** The words of a query, the longest first; one that another contains adds nothing. */
export function searchWords(query: string): string[] {
    const found: string[] = [];
    for (const m of query.slice(0, SEARCH_MAX_CHARS).matchAll(/"([^"]*)"?|(\S+)/g)) {
        const w = searchable(m[1] ?? m[2]);
        if (w && !found.includes(w)) found.push(w);
        if (found.length >= MAX_WORDS * 2) break;
    }
    return found.sort((a, b) => b.length - a.length).filter((w, i, all) => !all.slice(0, i).some(longer => longer.includes(w))).slice(0, MAX_WORDS);
}

/** Where the words stand in a text as it is drawn: spans in its own characters, merged. */
export function searchHits(text: string, words: readonly string[]): Array<[number, number]> {
    let plain = "";
    const from: number[] = [], to: number[] = [];
    for (let i = 0; i < text.length; i++) {
        const f = fold(text[i]), c = text.charCodeAt(i);
        // An accent written as a character of its own belongs to its letter.
        if (!f && c >= 0x300 && c <= 0x36f && to[to.length - 1] === i) to[to.length - 1] = i + 1;
        for (const x of f) { plain += x; from.push(i); to.push(i + 1); }
    }
    const spans: Array<[number, number]> = [];
    for (const w of words) for (let at = w ? plain.indexOf(w) : -1; at >= 0; at = plain.indexOf(w, at + w.length)) spans.push([from[at], to[at + w.length - 1]]);
    const out: Array<[number, number]> = [];
    for (const s of spans.sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
        const last = out[out.length - 1];
        if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
        else out.push([s[0], s[1]]);
    }
    return out;
}
