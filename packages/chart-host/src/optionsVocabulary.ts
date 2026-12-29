// THE OPTIONS VOCABULARY (2026-09-25) - one table of the reader-facing options every host shares.
//
// A host offers a reader a set of knobs - a format pane, a task-pane form, a component's props - and
// each knob has the same four facts wherever it appears: what "not set" means (the default), the
// bounds a value must sit inside, when a change takes effect (the chart on screen repaints, or the
// next generated chart is made differently), and where it travels on a generate request. Written down
// separately in each host, those facts drift: a default moves in one pane and not in another, a bound
// is typed as a number here and stated as prose there. This table states them once.
//
// THE KEY IS THE WIRE / RENDER-OPTION NAME - the name a request field or `options` carries. A host
// that stores a knob under another name (a saved file's property, say) keeps that name and maps it;
// no stored name has to change for a host to read this table.
//
// FACTS, NOT A RESOLVER. The render knobs are normalised by `resolveOptions`, from the same constants
// this table is built from, so the two cannot disagree; a host reads the table for its own defaults,
// validators and "does this repaint now?" answers. `min` / `max` are the bounds a reader's value must
// sit inside - a pane's validators, a restored value's check - which for the animation knobs are also
// what `resolveOptions` clamps to, and for Max Map Points and the limit count are input bounds only.

import {
    ANIM_PLAY_SPEED_DEFAULT, ANIM_PLAY_SPEED_MIN, ANIM_PLAY_SPEED_MAX,
    ANIM_LOOP_DELAY_DEFAULT, ANIM_LOOP_DELAY_MIN,
    ANIM_MAX_IDEAL_FRAMES_DEFAULT, ANIM_MAX_IDEAL_FRAMES_MIN, ANIM_MAX_IDEAL_FRAMES_MAX,
    VALUE_AXIS_BASELINE_DEFAULT, SEASONAL_MARKERS_DEFAULT, MAX_MAP_POINTS_DEFAULT,
    FLIP_MODE_DEFAULT, FLIP_INTERVAL_MAX_MS, FLIP_DIRECTION_DEFAULT, CARD_TRANSITIONS, CARD_TRANSITION_DEFAULT, CROWDED_POINTS_DEFAULT,
} from "./contract";

/**
 * When a change to an option takes effect.
 * - `live`: the chart on screen repaints with it; no request, no new chart.
 * - `next-generate`: it steers what the engine makes, so it applies to the next generated chart.
 * - `live-and-next-generate`: both - the chart on screen repaints, and the request carries it too.
 * - `after-render`: it governs what happens after a chart is drawn (a review, a thumbnail).
 */
export type OptionTiming = "live" | "next-generate" | "live-and-next-generate" | "after-render";

/** Where an option travels on a generate request: the request itself, or its client hints. */
export type OptionWire = "request" | "clientHints";

/** The shared facts about one option. */
export interface OptionVocabularyEntry {
    readonly timing: OptionTiming;
    /** What "not set" means. A host that stores blank or 0 for "the default" resolves to this. */
    readonly default: string | number | boolean;
    /** The least value a reader may set, for a number. */
    readonly min?: number;
    /** The greatest value a reader may set, for a number. Absent: no upper bound. */
    readonly max?: number;
    /** The values a choice accepts, "" being "leave it to the engine" where offered. */
    readonly values?: readonly string[];
    /** Where it travels on a generate request; absent when it never travels. */
    readonly wire?: OptionWire;
}

/** Max Map Points: the fewest and the most points a reader may allow a point map. */
export const MAX_MAP_POINTS_MIN = 10;
export const MAX_MAP_POINTS_MAX = 100_000;
/** Favor Limit Count: the most groups a reader may ask a chart to keep. 0 asks for no limit. */
export const LIMIT_COUNT_MAX = 10_000;

const entry = (e: OptionVocabularyEntry): OptionVocabularyEntry => Object.freeze({ ...e, ...(e.values ? { values: Object.freeze([...e.values]) } : {}) });

/** The options the hosts share, keyed by wire / render-option name. */
export const OPTIONS_VOCABULARY = Object.freeze({
    // ---- drawn from on every render, and stated on the request so the model reasons about them ----
    aggregation: entry({ timing: "live-and-next-generate", default: "", values: ["", "sum", "average", "median", "min", "max", "count", "distinct"], wire: "request" }),
    colorScaleLow: entry({ timing: "live-and-next-generate", default: "", wire: "request" }),
    colorScaleHigh: entry({ timing: "live-and-next-generate", default: "", wire: "request" }),
    /** Blank: the host's own colours when it offers them, else the engine's. */
    palette: entry({ timing: "live-and-next-generate", default: "", wire: "request" }),
    /** A HARD offer gate on the server as well as a live cap on what a point map plots. */
    maxMapPoints: entry({ timing: "live-and-next-generate", default: MAX_MAP_POINTS_DEFAULT, min: MAX_MAP_POINTS_MIN, max: MAX_MAP_POINTS_MAX, wire: "clientHints" }),
    // ---- live only ----
    /** 0 means no paging. */
    pageSize: entry({ timing: "live", default: 0, min: 0 }),
    valueAxisBaseline: entry({ timing: "live", default: VALUE_AXIS_BASELINE_DEFAULT, values: ["fit", "zero", "auto"] }),
    seasonalMarkers: entry({ timing: "live", default: SEASONAL_MARKERS_DEFAULT, values: ["auto", "always", "never"] }),
    animAutoPlay: entry({ timing: "live", default: false }),
    animPlaySpeedMs: entry({ timing: "live", default: ANIM_PLAY_SPEED_DEFAULT, min: ANIM_PLAY_SPEED_MIN, max: ANIM_PLAY_SPEED_MAX }),
    /** 0 restarts at once; no upper bound, so a very large value plays once per viewing. */
    animLoopDelaySec: entry({ timing: "live", default: ANIM_LOOP_DELAY_DEFAULT, min: ANIM_LOOP_DELAY_MIN }),
    animStopAtEnd: entry({ timing: "live", default: false }),
    animMaxIdealFrames: entry({ timing: "live", default: ANIM_MAX_IDEAL_FRAMES_DEFAULT, min: ANIM_MAX_IDEAL_FRAMES_MIN, max: ANIM_MAX_IDEAL_FRAMES_MAX }),
    /** "" chooses by the number of periods. */
    animTimelineStyle: entry({ timing: "live", default: "", values: ["", "line", "boxes"] }),
    /** How a row that changes rank moves: out of its slot sideways and back in, or a straight slide. */
    animRowMotion: entry({ timing: "live", default: "arc", values: ["arc", "straight"] }),
    filtersDuringPlay: entry({ timing: "live", default: false }),
    /** Where a card deck's flip controls live: every card's own arrows, one strip for the deck, or both. */
    flipMode: entry({ timing: "live", default: FLIP_MODE_DEFAULT, values: ["both", "all", "single"] }),
    /**
     * BLANK - "the chart's own" - is the default, and it is not 0. A host that was never told a value
     * sends none (resolveOptions keeps it absent) and the chart supplies its own: manual on the card
     * deck, a 5 s dwell on a carousel. 0 is a reader's explicit "manual only". A non-zero value is
     * clamped chart-side to FLIP_INTERVAL_MIN_MS..FLIP_INTERVAL_MAX_MS.
     */
    flipIntervalMs: entry({ timing: "live", default: "", min: 0, max: FLIP_INTERVAL_MAX_MS }),
    /** Which way a face turns, for any chart that turns between faces: side to side, or top to bottom. */
    flipDirection: entry({ timing: "live", default: FLIP_DIRECTION_DEFAULT, values: ["horizontal", "vertical"] }),
    /** How one face of a card gives way to the next, on a deck of cards. */
    cardTransition: entry({ timing: "live", default: CARD_TRANSITION_DEFAULT, values: [...CARD_TRANSITIONS] }),
    /** The largest number on a card counts up to its value when the card changes face. */
    countUp: entry({ timing: "live", default: false }),
    /**
     * The fill behind each card of a card deck and each face of a carousel. BLANK - "the chart's own" -
     * is the default, and it differs by chart: a deck uses the page so its cards read as part of it, a
     * carousel tints its faces so each reads as a surface. A color is a reader's choice.
     */
    cardBackgroundColor: entry({ timing: "live", default: "" }),
    /**
     * Hover drop lines on a 3D chart. BLANK - "the chart's own" - is the default: off, unless the request
     * that made the chart asked for them. "on" / "off" is a reader's choice and wins either way.
     */
    hoverDropLines: entry({ timing: "live", default: "", values: ["", "on", "off"] }),
    /** A province map draws the national borders over its provinces unless this is false (a reader's "Country borders"). */
    geoBorders: entry({ timing: "live", default: true }),
    /** What a crowded point map draws: numbered stacks that split on zoom, faded marks with a note, or every point. */
    crowdedPoints: entry({ timing: "live", default: CROWDED_POINTS_DEFAULT, values: ["merge", "fade", "all"] }),
    // ---- the next generated chart ----
    /** A reader's "Derive provinces": false measures no city or coordinate rollup, so only a real province column offers
     *  a province map. It changes what the profile measures, so it travels in the shape rather than as a field. */
    deriveProvinces: entry({ timing: "next-generate", default: true }),
    levelOfDetail: entry({ timing: "next-generate", default: "", values: ["", "High", "Medium", "Low"], wire: "clientHints" }),
    /** A reader's "Cluster column": "" offers a derived k-means Cluster category where the rows have groups in them and the
     *  engine may use it where it helps (the default), "Never" never adds it, "Always" draws it whenever it qualifies. */
    clusterColumn: entry({ timing: "next-generate", default: "", values: ["", "Never", "Always"], wire: "clientHints" }),
    favorLimitTo: entry({ timing: "next-generate", default: "", values: ["", "latest", "top / greatest", "bottom / smallest", "most common", "outliers"], wire: "clientHints" }),
    /** 0 asks for no limit, and travels as absent (`wireLimitCount`): any value the server receives is a limit. */
    favorLimitCount: entry({ timing: "next-generate", default: 0, min: 0, max: LIMIT_COUNT_MAX, wire: "clientHints" }),
    /** "1" asks for a title, "0" for none, "" leaves it to the engine. */
    favorTitle: entry({ timing: "next-generate", default: "", values: ["", "1", "0"], wire: "clientHints" }),
    /** Data labels on the marks: "1", "0", or "" for the engine's choice. */
    favorDPValues: entry({ timing: "next-generate", default: "", values: ["", "1", "0"], wire: "clientHints" }),
    legendPlacement: entry({ timing: "next-generate", default: "", values: ["", "outside", "inside", "none"], wire: "clientHints" }),
    /** Free text: the industry the data belongs to. */
    industryContext: entry({ timing: "next-generate", default: "", wire: "clientHints" }),
    /** Free text: a font family for the chart's own text. */
    suggestFontFamily: entry({ timing: "next-generate", default: "", wire: "clientHints" }),
    // ---- after a chart is drawn ----
    visionReview: entry({ timing: "after-render", default: false }),
    saveThumbnails: entry({ timing: "after-render", default: false }),
} satisfies Record<string, OptionVocabularyEntry>);

/** A shared option's key. */
export type OptionKey = keyof typeof OPTIONS_VOCABULARY;

/** The keys whose change repaints the chart on screen, in table order. */
export const LIVE_OPTION_KEYS: readonly OptionKey[] = Object.freeze(
    (Object.keys(OPTIONS_VOCABULARY) as OptionKey[])
        .filter(k => OPTIONS_VOCABULARY[k].timing === "live" || OPTIONS_VOCABULARY[k].timing === "live-and-next-generate"),
);

/**
 * Does this chart's code read the shared option `key`?
 * A host uses it to show a control only for a chart that
 * will respond to it - a switch on a chart that ignores it
 * does nothing. Generated code reads options as
 * `options.<key>` or `options?.<key>`, through a one-hop
 * alias (`const o = options; o.<key>`), by destructuring
 * (`const { <key> } = options`) or in render's own
 * parameter list (`function render(c, d, { <key> })`).
 * Comments and string literals are blanked first, so a
 * note or a message naming the option is not a read. A
 * string test, not a parse: it reads the forms above and
 * nothing cleverer.
 */
export function codeReadsOption(
    code: string | null | undefined,
    key: OptionKey,
): boolean {
    if (!code || !Object.prototype.hasOwnProperty
            .call(OPTIONS_VOCABULARY, key)) return false;
    const src = blankCommentsAndStrings(code);
    const member = (obj: string) =>
        new RegExp(`(?<![\\w$])${obj}\\s*\\??\\.\\s*${key}(?![\\w$])`);
    // `options.<key>` / `options?.<key>`. A member reached THROUGH
    // another object (`this.options.<key>`) counts, as it always has.
    if (member("options").test(src)) return true;
    // `options` itself on the right of a declaration - not a member of it.
    const whole = "options(?![\\w$])(?!\\s*\\??\\.)(?!\\s*\\[)";
    // A one-hop alias: `const o = options` (or `options || {}`).
    const alias = new RegExp(`\\b(?:const|let|var)\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*${whole}`, "g");
    for (let m; (m = alias.exec(src));) {
        if (member(m[1].replace(/\$/g, "\\$")).test(src)) return true;
    }
    // `const { <key> } = options` - the key as a property of the pattern.
    const destructure = new RegExp(`\\b(?:const|let|var)\\s*\\{([^{}]*)\\}\\s*=\\s*${whole}`, "g");
    for (let m; (m = destructure.exec(src));) {
        if (patternNamesKey(m[1], key)) return true;
    }
    // render's third parameter destructured: `function render(c, d, { <key> })`,
    // `render = function (c, d, { <key> })` or `render = (c, d, { <key> }) =>`.
    const params = /(?:\bfunction\s+render\s*|\brender\s*=\s*(?:async\s+)?(?:function\b\s*[\w$]*\s*)?)\(\s*[\w$]+\s*,\s*[\w$]+\s*,\s*\{([^{}]*)\}/g;
    for (let m; (m = params.exec(src));) {
        if (patternNamesKey(m[1], key)) return true;
    }
    return false;
}

/** Does an object pattern's body (`a, b: c, d = 1`) take the property `key`? */
function patternNamesKey(body: string, key: string): boolean {
    return new RegExp(`(?:^|,)\\s*${key}\\s*(?:[:=,]|$)`).test(body);
}

/**
 * The code with every comment and string literal blanked to a space, so
 * nothing they name reads as code. A template literal keeps its `${...}`
 * substitutions, which ARE code. A regex literal is not recognised; one
 * holding a quote can leave the rest of its line read as a string.
 */
function blankCommentsAndStrings(code: string): string {
    return code.replace(
        /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\[\s\S]|\$\{[^}]*\}|[^`\\])*`/g,
        lit => lit[0] === "`"
            ? " " + (lit.match(/\$\{[^}]*\}/g) ?? []).map(s => s.slice(2, -1)).join(" ") + " "
            : " ");
}

/**
 * THE LIMIT COUNT A REQUEST CARRIES: a positive count, or null - never 0. The server reads any value it
 * receives as the reader's own limit (and 0 as a limit of zero), so "no limit" must arrive as no value.
 * A host places null where it always has; one that omits blank fields maps it to absent.
 */
export function wireLimitCount(count: unknown): number | null {
    const n = typeof count === "number" ? count : count == null || count === "" ? NaN : Number(count);
    return Number.isFinite(n) && n > 0 ? n : null;
}
