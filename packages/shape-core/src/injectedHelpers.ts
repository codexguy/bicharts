// WHAT THE CHART WROTE, AND WHAT WAS PREPENDED TO IT.
//
// A generator puts the shared helpers a chart calls (`d3.llmGrid = ...`, `d3.llmTooltip = ...`) in front of the chart's own
// render(), and a host stores the two as one text. A question about the chart - which columns does it read? - asked of that
// whole text is answered by the helpers as well, and a helper's words are the same in every chart.
//
// This takes the helpers out. It reads the top level of the code, brackets matched and strings, templates, regexes and
// comments skipped, and lifts every statement that assigns `d3.llm<Name>` (or a member of it). It does not go by line starts:
// some stored charts have had their indentation removed.
//
// FAILS OPEN. Whatever is not plainly a helper stays with the chart, and code whose brackets don't match is left whole.
import { jsSpans, stripJsComments } from "./codeComments";

export interface ChartParts {
    /** The chart's own code. Comments that stood between the helpers go with them. */
    own: string;
    /** Each helper's code without its comments, by name (`llmGrid`), its members' statements included. */
    helpers: ReadonlyMap<string, string>;
}

const HELPER_STATEMENT = /^d3\s*\.\s*(llm\w+)(?:\s*\.\s*\w+)*\s*=(?!=)/;

/** The chart's own code and the helpers in front of it. */
export function separateInjectedHelpers(code: string): ChartParts {
    const whole: ChartParts = { own: code, helpers: new Map() };
    if (!/\bd3\s*\.\s*llm\w+(?:\s*\.\s*\w+)*\s*=(?!=)/.test(code)) return whole;

    // The same text with literals and comments blanked, position for position, so a bracket here is a bracket.
    let bare = "";
    for (const s of jsSpans(code)) {
        const text = code.slice(s.start, s.end);
        bare += s.kind === "code" ? text : text.replace(/[^\r\n]/g, " ");
    }

    const helpers = new Map<string, string>();
    let own = "", depth = 0, from = 0;
    const close = (to: number): void => {
        const lead = bare.slice(from, to).search(/\S/);
        const m = lead < 0 ? null : HELPER_STATEMENT.exec(bare.slice(from + lead, to));
        // The comment above a helper is the helper's: it goes too.
        if (m) helpers.set(m[1], (helpers.get(m[1]) ?? "") + stripJsComments(code.slice(from + lead, to)) + "\n");
        else own += code.slice(from, to);
        from = to;
    };
    for (let i = 0; i < bare.length; i++) {
        const ch = bare[i];
        if (ch === "(" || ch === "[" || ch === "{") depth++;
        else if (ch === ";" && depth === 0) close(i + 1);
        else if (ch === ")" || ch === "]" || ch === "}") {
            if (--depth < 0) return whole;
            // A statement may end without its semicolon: after a closed bracket, a word starts the next one.
            if (depth === 0) {
                let j = i + 1;
                while (j < bare.length && /\s/.test(bare[j])) j++;
                if (/[\w$]/.test(bare[j] ?? "")) close(i + 1);
            }
        }
    }
    if (depth !== 0) return whole;
    close(bare.length);
    return { own, helpers };
}
