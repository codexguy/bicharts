// ──────────────────────────────────────────────────────────────────────────
// Client-side ordinal-scale detector
// ──────────────────────────────────────────────────────────────────────────
//
// Server-side detection is impossible: by the time the request reaches the
// server, the actual category values have been obfuscated for privacy in
// IndexedText.obfuscateString. The LLM sees random-looking strings instead
// of "Strongly Disagree" / "Agree" / "Neutral".
//
// Detection MUST happen client-side, before obfuscation. We then ship two
// new column-level fields to the server (orderedDomain + ordinalPattern)
// that name a KNOWN ordinal scale (Likert, frequency, intensity, severity,
// quality, etc.) and provide the canonical order using the USER'S OWN
// value strings — preserving their capitalization / spacing / pluralization
// so the LLM can pass the array directly into a `domain(...)` call at
// render time without a re-mapping step.
//
// Privacy posture (2026-05-26): Likert-class category names are
// public-domain terminology and not user secrets — they're the same in
// every survey-research textbook on Earth. Shipping the matched values is
// equivalent to shipping the chart's eventual axis tick labels (which the
// LLM-emitted code reads from data.rows at render time anyway). We only
// ship values when they MATCH a known ordinal catalog pattern; non-matches
// pass through to the existing obfuscation flow unchanged.
//
// The detector is conservative — it requires enough anchors of a known
// pattern to be confident (default ≥3 distinct matched values for 5+ pt
// scales, ≥2 for 3-4 pt scales) AND the user's set must be a subset of the
// pattern (so a column with "Strongly Disagree, Disagree, Pineapple" won't
// trip — Pineapple isn't in the Likert catalog).
//
// Returns null when no pattern matches → caller falls through to the
// existing obfuscation pipeline (orderedDomain stays undefined on the
// shipped column).

import { nameWords } from "./util";
import { localizedCycleIn, localizedYearWordIn } from "./vocab/calendarWords";
import { periodCodeSeries } from "./vocab/periodCodes";
import { foldLatin } from "./knownNameKey";
import { stripDiacritics } from "./diacritics";
import { holdsALongNumber, holdsAnIpAddress, isACalendarDay, isASpanOfYears } from "./recordNumbers";

type OrdinalPattern = {
    name: string;
    // Canonical pattern values in their inherent order, lowercased + space-
    // normalized for matching. The user's actual values may use different
    // capitalization / hyphens / extra whitespace; we normalize before
    // comparing.
    canonical: string[];
    // Minimum distinct user values that must match a pattern entry.
    // Higher for shorter patterns to avoid false-positive on coincidences
    // (e.g. a 3-pt pattern needs 2 of 3 matched to fire, not just 1).
    minMatches: number;
};

// Catalog ordered most-specific → most-generic. First match wins, so 5/7-pt
// scales beat 3-pt scales when both could match a user's value set.
const PATTERNS: OrdinalPattern[] = [
    // Likert agreement — the case that motivated this whole feature
    { name: "likert7_agreement", minMatches: 5,
      canonical: ["strongly disagree", "disagree", "slightly disagree", "neutral", "slightly agree", "agree", "strongly agree"] },
    { name: "likert5_agreement", minMatches: 3,
      canonical: ["strongly disagree", "disagree", "neutral", "agree", "strongly agree"] },
    { name: "likert3_agreement", minMatches: 2,
      canonical: ["disagree", "neutral", "agree"] },

    // Satisfaction
    { name: "likert5_satisfaction", minMatches: 3,
      canonical: ["very dissatisfied", "dissatisfied", "neutral", "satisfied", "very satisfied"] },
    { name: "likert3_satisfaction", minMatches: 2,
      canonical: ["dissatisfied", "neutral", "satisfied"] },

    // Quality
    { name: "likert5_quality", minMatches: 3,
      canonical: ["poor", "fair", "good", "very good", "excellent"] },
    { name: "likert3_quality", minMatches: 2,
      canonical: ["poor", "fair", "good"] },

    // Frequency
    { name: "frequency5", minMatches: 3,
      canonical: ["never", "rarely", "sometimes", "often", "always"] },

    // Intensity — common in psychology / wellness surveys
    { name: "intensity5", minMatches: 3,
      canonical: ["not at all", "slightly", "moderately", "very", "extremely"] },

    // Importance
    { name: "importance5", minMatches: 3,
      canonical: ["not important", "slightly important", "moderately important", "very important", "extremely important"] },

    // Severity / priority / urgency — common in IT / clinical / ops data
    { name: "severity_low_critical", minMatches: 3,
      canonical: ["low", "medium", "high", "critical"] },
    // Support/ops priority where the top band is "Urgent" (not "Critical").
    // Distinct catalog entry so the subset check passes for {Low,Medium,High,
    // Urgent} (the city_311 case where the LLM otherwise invented a generic
    // Critical/High/Normal/Low taxonomy because no orderedDomain shipped).
    { name: "severity_low_urgent", minMatches: 3,
      canonical: ["low", "medium", "high", "urgent"] },
    { name: "severity_none_critical", minMatches: 3,
      canonical: ["none", "mild", "moderate", "severe", "critical"] },
    { name: "priority_p4_p1", minMatches: 3,
      canonical: ["p4", "p3", "p2", "p1", "p0"] },
    // Jira-style issue priority (Blocker highest).
    { name: "severity_trivial_blocker", minMatches: 3,
      canonical: ["trivial", "minor", "major", "critical", "blocker"] },
    { name: "severity_minor_severe", minMatches: 3,
      canonical: ["minor", "moderate", "major", "severe"] },

    // Generic magnitude / confidence bands (two spellings of the mid value:
    // 'medium' vs 'moderate' — separate patterns so the subset check is exact).
    { name: "magnitude5_medium", minMatches: 3,
      canonical: ["very low", "low", "medium", "high", "very high"] },
    { name: "magnitude5_moderate", minMatches: 3,
      canonical: ["very low", "low", "moderate", "high", "very high"] },

    // Speed
    { name: "speed5", minMatches: 3,
      canonical: ["very slow", "slow", "moderate", "fast", "very fast"] },

    // Temperature (qualitative)
    { name: "temperature6", minMatches: 3,
      canonical: ["freezing", "cold", "cool", "mild", "warm", "hot"] },

    // Skill / experience ladder
    { name: "experience6", minMatches: 3,
      canonical: ["novice", "beginner", "intermediate", "advanced", "expert", "master"] },

    // Membership / loyalty tiers (metal ladder)
    { name: "tier_metal", minMatches: 3,
      canonical: ["bronze", "silver", "gold", "platinum", "diamond"] },

    // T-shirt sizes — letter form. Single letters are short/ambiguous, so
    // require 4 anchors to fire (keeps {M,F} gender / {A,B} groups from
    // tripping it).
    { name: "tshirt_letter_sizes", minMatches: 4,
      canonical: ["xxs", "xs", "s", "m", "l", "xl", "xxl", "xxxl"] },
    // T-shirt sizes — word form.
    { name: "tshirt_word_sizes", minMatches: 3,
      canonical: ["extra small", "small", "medium", "large", "extra large"] },

    // NPS respondent bands
    { name: "nps_bands", minMatches: 2,
      canonical: ["detractor", "passive", "promoter"] },

    // Likelihood / probability bands
    { name: "likelihood5", minMatches: 3,
      canonical: ["very unlikely", "unlikely", "neutral", "likely", "very likely"] },

    // Educational levels (one common ladder)
    { name: "education", minMatches: 3,
      canonical: ["none", "primary", "secondary", "bachelors", "masters", "doctoral"] },

    // Grade letters — A best → F worst. Single letters are short; we require
    // 3 of 5 to fire to keep false-positive risk low.
    { name: "grades_a_to_f", minMatches: 3,
      canonical: ["a", "b", "c", "d", "f"] },

    { name: "grades_a_to_f_plusminus", minMatches: 4,
      canonical: ["a+", "a", "a-", "b+", "b", "b-", "c+", "c", "c-", "d+", "d", "d-", "f"] },
    ];

// ──────────────────────────────────────────────────────────────────────────
// Synonym dictionary (2026-06-22)
// ──────────────────────────────────────────────────────────────────────────
// PATTERNS above is the CATALOG (scales + canonical order). This maps the many
// ways a rung is SPELLED in real data → the canonical term used in PATTERNS, so a
// column of "Frequently / Occasionally / Always" still resolves to the frequency
// scale. KEY = the lookup word as it might appear in data; VALUE = the exact
// PATTERNS canonical. Both are compared after normalize() (lowercase, -/_ → space).
// A key that IS already a canonical is ignored (never shadow a real rung). The
// orderedDomain still ships the USER'S actual strings — only the MATCH is
// synonym-aware — and subset + minMatches discipline is unchanged, so this widens
// recall WITHOUT widening false positives. Extend freely; values must be exact
// PATTERNS canonicals.
const SYNONYMS: Record<string, string> = {
    // frequency5: never / rarely / sometimes / often / always
    "seldom": "rarely", "infrequently": "rarely", "hardly ever": "rarely",
    "occasionally": "sometimes", "periodically": "sometimes", "now and then": "sometimes",
    "frequently": "often", "frequent": "often", "regularly": "often", "commonly": "often", "usually": "often",
    "constantly": "always", "every time": "always", "all the time": "always", "consistently": "always", "continually": "always",
    // likert5_quality: poor / fair / good / very good / excellent
    "bad": "poor", "weak": "poor", "subpar": "poor",
    "mediocre": "fair", "passable": "fair", "so so": "fair",
    "decent": "good", "solid": "good",
    "outstanding": "excellent", "superb": "excellent", "exceptional": "excellent", "stellar": "excellent",
    // likert5_satisfaction
    "unsatisfied": "dissatisfied", "unhappy": "dissatisfied", "displeased": "dissatisfied",
    "happy": "satisfied", "content": "satisfied", "pleased": "satisfied",
    "delighted": "very satisfied", "highly satisfied": "very satisfied", "extremely satisfied": "very satisfied",
    "highly dissatisfied": "very dissatisfied", "extremely dissatisfied": "very dissatisfied",
    // agreement
    "neither": "neutral", "undecided": "neutral", "no opinion": "neutral", "neither agree nor disagree": "neutral",
    "completely agree": "strongly agree", "totally agree": "strongly agree",
    "completely disagree": "strongly disagree", "totally disagree": "strongly disagree",
    // likelihood5
    "highly unlikely": "very unlikely", "extremely unlikely": "very unlikely",
    "highly likely": "very likely", "extremely likely": "very likely", "almost certain": "very likely",
    // education ladder
    "bachelor": "bachelors", "bachelor's": "bachelors", "undergraduate": "bachelors", "bachelor degree": "bachelors",
    // bare "master" is intentionally OMITTED — it is the experience6 canonical
    // (skill level), so it must not be remapped to the education "masters".
    "master's": "masters", "graduate": "masters", "master degree": "masters",
    "doctorate": "doctoral", "phd": "doctoral",
};

// Normalized synonym → canonical map, built once at load. Skips any key that is
// itself a canonical (a real rung never resolves to something else) and first-wins
// on duplicate keys.
const CANONICAL_SET: Set<string> = (() => {
    const s = new Set<string>();
    for (const p of PATTERNS) for (const c of p.canonical) s.add(normalize(c));
    return s;
})();
const SYNONYM_TO_CANON: Map<string, string> = (() => {
    const m = new Map<string, string>();
    for (const [syn, canon] of Object.entries(SYNONYMS)) {
        const ns = normalize(syn);
        if (CANONICAL_SET.has(ns) || m.has(ns)) continue;   // never shadow a canonical; first wins
        m.set(ns, normalize(canon));
    }
    return m;
})();
// Resolve a normalized user value to its canonical term (or itself when it is
// already a canonical / has no synonym entry).
function resolveCanon(norm: string): string {
    return SYNONYM_TO_CANON.get(norm) ?? norm;
}

// ──────────────────────────────────────────────────────────────────────────
// Numeric-ordinal NAME test (2026-05-31)
// ──────────────────────────────────────────────────────────────────────────
// A low-card, CONTIGUOUS, non-measure integer (Hour 0-23, day-of-month 1-31,
// rating 1-5) is a discrete AXIS dimension, not a continuous measure. We only
// promote it to ORDINAL (an ordered numeric axis, usable by line/scatter as
// well as heatmap) when its column NAME reads like a temporal or rank/level
// dimension — 'Hour' yes, 'Sales' no. Non-matching (or gappy) low-card
// integers fall back to Categorical (still a valid discrete axis). Matching is
// WHOLE-TOKEN (camelCase + separators split) so 'threshold' doesn't match 'hr'
// and 'average' doesn't match 'age'.
const ORDINAL_NAME_TOKENS: Set<string> = new Set([
    // temporal
    "hour", "hr", "day", "dow", "dom", "weekday", "week", "wk", "woy",
    "month", "mth", "quarter", "qtr", "year", "yr", "semester", "trimester",
    "decade", "period", "fiscal", "fy",
    // rank / level / scale
    "rank", "level", "lvl", "tier", "grade", "band", "decile", "percentile",
    "quartile", "quintile", "score", "rating", "stars", "step", "stage",
    "phase", "round", "wave", "episode", "chapter", "age", "cohort",
    "generation", "seniority", "position", "sequence", "seq", "priority",
]);

export function isOrdinalFriendlyName(name: string): boolean {
    if (!name) return false;
    for (const tok of nameWords(name)) {
        if (ORDINAL_NAME_TOKENS.has(tok)) return true;
    }
    // Another language's calendar words (vocab/calendarWords.ts), read only where the English
    // tokens found nothing: an integer `Monat` 1-12 or `Stunde` 0-23 is the same ordered axis as
    // `Month` or `Hour`, and `Jahr` the same as `Year`.
    return localizedCycleIn(name) !== null || localizedYearWordIn(name) !== null;
}

// Normalize one value string for matching: lowercase, replace -/_ with
// spaces, collapse multiple whitespace runs into one, trim.
function normalize(s: string): string {
    return s.toLowerCase()
        .replace(/[-_]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

// The ACCENT-FOLDED form of a normalize()d key: marks stripped, fused Latin letters folded. Asked
// only on a MISS of the exact key, never instead of it - folding can merge two names a language keeps
// apart (Slovak short weekdays "st" and "št" are Wednesday and Thursday), and a folded key that names
// two positions is ambiguous and matches nothing. What it adds is the column exported without its
// accents: "Fevrier", "Aout", "Miercoles", "Sabado".
//
// NOT used by safeDistinctValuesToShip: which raw values may ship unobfuscated is a privacy decision
// taken on the exact form, and folding must not widen it.
function foldedKey(normalized: string): string {
    return foldLatin(stripDiacritics(normalized.normalize("NFD")));
}

// A dictionary under its folded keys: key -> position, or -1 where two positions share one.
function foldedDict(dict: Map<string, number>): Map<string, number> {
    const m = new Map<string, number>();
    for (const [k, pos] of dict) {
        const f = foldedKey(k);
        if (!f) continue;
        const cur = m.get(f);
        m.set(f, cur === undefined || cur === pos ? pos : -1);
    }
    return m;
}

// ──────────────────────────────────────────────────────────────────────────
// Calendar / cyclic ordinals (2026-05-31)
// ──────────────────────────────────────────────────────────────────────────
// Days, months, and quarters have MANY surface forms (Jan/January,
// Thu/Thr/Thurs/Thursday, Q1/Qtr 1/Quarter 1). Unlike the fixed Likert phrases
// above, we match via a synonym DICTIONARY: each known surface form (normalized)
// maps to its ordinal POSITION. A column qualifies only when EVERY distinct
// value is in the family's dictionary (so one 'Pineapple' outlier disqualifies
// it — same subset discipline as the scale patterns) AND at least `minMatches`
// distinct positions are present. We then ship the user's ACTUAL strings
// (whichever form they used — 'Mon' or 'Monday') ordered by position.
//
// Privacy posture is identical to the scales above: public-domain calendar
// terminology, safe to send unobfuscated. Genesis (a production incident): a freemium
// Weekday heatmap had its category values stripped; the LLM guessed FULL names
// 'Monday'..'Sunday' while the data was 'Mon'..'Sun', hardcoded that list, and
// filtered the data to empty → "INVALID: no data after filtering".
type CalendarFamily = { name: string; minMatches: number; dict: Map<string, number> };

function buildCalendarDict(entries: [string[], number][]): Map<string, number> {
    const m = new Map<string, number>();
    for (const [forms, pos] of entries) {
        for (const f of forms) m.set(normalize(f), pos);
    }
    return m;
}

const CALENDAR_FAMILIES: CalendarFamily[] = [
    // Weekday, Mon→Sun (ISO order, matches the server's DataShapeAdvisor R9).
    { name: "weekday_mon_sun", minMatches: 4, dict: buildCalendarDict([
        [["monday", "mon"], 0],
        [["tuesday", "tue", "tues"], 1],
        [["wednesday", "wed", "weds"], 2],
        [["thursday", "thu", "thur", "thurs", "thr"], 3],
        [["friday", "fri"], 4],
        [["saturday", "sat"], 5],
        [["sunday", "sun"], 6],
    ]) },
    // Month, Jan→Dec.
    { name: "month_jan_dec", minMatches: 4, dict: buildCalendarDict([
        [["january", "jan"], 0],
        [["february", "feb"], 1],
        [["march", "mar"], 2],
        [["april", "apr"], 3],
        [["may"], 4],
        [["june", "jun"], 5],
        [["july", "jul"], 6],
        [["august", "aug"], 7],
        [["september", "sep", "sept"], 8],
        [["october", "oct"], 9],
        [["november", "nov"], 10],
        [["december", "dec"], 11],
    ]) },
    // Quarter, Q1→Q4. Power BI emits 'Qtr 1'/'Qtr 2'/... (the Marimekko genesis).
    { name: "quarter_q1_q4", minMatches: 3, dict: buildCalendarDict([
        [["q1", "qtr 1", "qtr1", "quarter 1", "q 1"], 0],
        [["q2", "qtr 2", "qtr2", "quarter 2", "q 2"], 1],
        [["q3", "qtr 3", "qtr3", "quarter 3", "q 3"], 2],
        [["q4", "qtr 4", "qtr4", "quarter 4", "q 4"], 3],
    ]) },
];

// LOCALE-AWARE calendar surface forms (2026-07-18, Phase 7). The static
// CALENDAR_FAMILIES above carry ENGLISH forms only, so a non-English STANDALONE weekday /
// month TEXT column ("Montag", "Janvier", "Monat"-valued) was missed → OrdinalPattern unset
// → the server's Phase-6 cyclicality gate over-rejected Circular heatmap / Polar for that
// data. We build the locale's weekday + month names via Intl (the SAME mechanism dateUnshred
// uses for date-hierarchy month parsing), keyed with THIS module's normalize(), and UNION
// them with the English dicts at match time — so an English column in a non-English report
// STILL resolves (English wins on any collision). Cached per locale.
const _localeCalCache: Record<string, { weekday: Map<string, number>; month: Map<string, number> }> = {};

function localeCalendarDicts(locale?: string): { weekday: Map<string, number>; month: Map<string, number> } {
    const key = locale || "";
    if (!key) return { weekday: new Map(), month: new Map() };
    const cached = _localeCalCache[key];
    if (cached) return cached;
    const weekday = new Map<string, number>();
    const month = new Map<string, number>();
    // Add both the raw normalized form and a dot-stripped variant (some locales' short forms
    // carry a trailing '.', e.g. "lun." — normalize() keeps dots, so index both spellings).
    const add = (map: Map<string, number>, s: string, pos: number) => {
        const n = normalize(s); if (n) map.set(n, pos);
        const nd = normalize(s.replace(/\./g, "")); if (nd && nd !== n) map.set(nd, pos);
    };
    try {
        // FORMATTED IN UTC, because the instants below are UTC midnights: formatted in the reader's
        // own zone, every zone west of Greenwich reads 2024-01-01T00:00Z as Sunday 31 December, so
        // each day's name landed one position early - "domingo" filed as Monday - and a Spanish or
        // French weekday column was ordered Sunday-first under a Monday-first pattern.
        const wLong = new Intl.DateTimeFormat(key, { weekday: "long", timeZone: "UTC" });
        const wShort = new Intl.DateTimeFormat(key, { weekday: "short", timeZone: "UTC" });
        for (let i = 0; i < 7; ++i) {                       // 2024-01-01 is Monday → ISO Mon..Sun = 0..6
            const d = new Date(Date.UTC(2024, 0, 1 + i));
            add(weekday, wLong.format(d), i);
            add(weekday, wShort.format(d), i);
        }
        const mLong = new Intl.DateTimeFormat(key, { month: "long" });
        const mShort = new Intl.DateTimeFormat(key, { month: "short" });
        for (let m = 0; m < 12; ++m) {                       // mid-month → no tz day-shift
            const d = new Date(Date.UTC(2020, m, 15));
            add(month, mLong.format(d), m);
            add(month, mShort.format(d), m);
        }
    } catch {
        // Unknown locale tag — leave the maps empty (English-only fallback).
    }
    const result = { weekday, month };
    _localeCalCache[key] = result;
    return result;
}

// English base UNION locale extras; the English base wins on any key collision.
function mergeDicts(base: Map<string, number>, extra: Map<string, number>): Map<string, number> {
    if (extra.size === 0) return base;
    const m = new Map(base);
    for (const [k, v] of extra) if (!m.has(k)) m.set(k, v);
    return m;
}

// Try each calendar family against the user's normalized→original value index.
// Returns the user's actual strings in calendar order, or null when no family
// fully contains the value set. `locale` augments the weekday/month families with the
// report locale's own surface forms (see localeCalendarDicts).
function detectCalendarOrdinal(normIndex: Map<string, string>, locale?: string): OrdinalDetectionResult | null {
    const loc = localeCalendarDicts(locale);
    for (const fam of CALENDAR_FAMILIES) {
        const dict =
            fam.name === "weekday_mon_sun" ? mergeDicts(fam.dict, loc.weekday) :
            fam.name === "month_jan_dec"   ? mergeDicts(fam.dict, loc.month)   :
            fam.dict;                                        // quarter: English here, other languages below
        let allInDict = true;
        let folded: Map<string, number> | null = null;   // built only when an exact key misses
        const byPos = new Map<number, string>();   // position → first original at that position
        for (const [norm, original] of normIndex) {
            let pos = dict.get(norm);
            if (pos === undefined) {
                // Exact first; the accent-folded key only on a miss, and never where it is ambiguous.
                folded = folded ?? foldedDict(dict);
                const f = folded.get(foldedKey(norm));
                pos = f === undefined || f < 0 ? undefined : f;
            }
            if (pos === undefined) { allInDict = false; break; }
            if (!byPos.has(pos)) byPos.set(pos, original);
        }
        if (!allInDict) continue;
        if (byPos.size < fam.minMatches) continue;
        const orderedDomain = [...byPos.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1]);
        return { pattern: fam.name, orderedDomain };
    }
    return detectLocalizedQuarterOrdinal(normIndex);
}

// ANOTHER LANGUAGE'S QUARTER LABELS (vocab/periodCodes.ts), read only where the English families above
// found nothing: `Trimestre 1`, `1. Quartal`, `Kwartał 2`, `第1四半期`, `1분기`, `الربع الأول`. The whole
// column must read in ONE language, English Q-codes joining it. Only labels in WORDS count: a bare letter
// code (`T1`, `K1`, `2T`) is as often a tier, a terminal or a toddler's size, so it is left to the rest of
// this file, exactly as before. Same pattern name and the same three-member floor as the English family.
const QUARTER_FAMILY = CALENDAR_FAMILIES.find(f => f.name === "quarter_q1_q4")!;

function detectLocalizedQuarterOrdinal(normIndex: Map<string, string>): OrdinalDetectionResult | null {
    const originals = [...normIndex.values()];
    const series = periodCodeSeries(originals,
        r => r.grain === "quarter" && r.year === null && (r.lang === "en" || r.form === "word"));
    if (!series || series.lang === "en") return null;
    const byPos = new Map<number, string>();
    series.readings.forEach((r, i) => { if (!byPos.has(r.n)) byPos.set(r.n, originals[i]); });
    if (byPos.size < QUARTER_FAMILY.minMatches) return null;
    const orderedDomain = [...byPos.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1]);
    return { pattern: QUARTER_FAMILY.name, orderedDomain };
}

// Build a lookup: normalized form → original user string. When two raw
// values normalize to the same key (e.g. "Strongly Disagree" and
// "STRONGLY DISAGREE"), the first one wins — that's fine for ordering
// purposes since they'd render as the same axis category anyway after
// the LLM's downstream `groupby`.
function buildNormalizedIndex(rawValues: string[]): Map<string, string> {
    const out = new Map<string, string>();
    for (const v of rawValues) {
        if (v === null || v === undefined) continue;
        const s = String(v);
        if (s.length === 0) continue;
        const n = normalize(s);
        if (!out.has(n)) out.set(n, s);
    }
    return out;
}

// Result of a successful detection.
export type OrdinalDetectionResult = {
    // Catalog pattern name (debug + telemetry).
    pattern: string;
    // The USER'S original value strings in canonical pattern order. May be
    // a SUBSET of the pattern's canonical list (when the user's data is
    // missing some pattern entries — e.g., a 4-pt subset of 5-pt Likert).
    // Ordering is always the pattern's ordering.
    orderedDomain: string[];
};

// ──────────────────────────────────────────────────────────────────────────
// Safe short-code values (Tier B, 2026-05-31)
// ──────────────────────────────────────────────────────────────────────────
// For categoricals that are NOT a recognized ordinal but are clearly NON-PII
// short codes, ship the ACTUAL distinct values (unobfuscated) so the LLM can
// derive the axis domain from real data instead of guessing labels it can't
// see (the freemium failure mode). This is a PRIVACY decision (expose the
// values), NOT an ordering one — no order is asserted; the server tells the
// LLM "derive the domain from these, order not significant."
//
// A column ships only when EVERY distinct value is "safe" AND there are ≤ 15
// distinct values. A value is safe if EITHER:
//   (1) ALLOWLIST — it's a known generic, non-PII token (sizes, days, months,
//       quarters, common flags like yes/no/true/false/na). Always OK; these
//       carry no user-specific information by construction.
//   (2) CODE STRUCTURE — at most ONE letter, at least ONE digit, length ≤ 10
//       (J-01, Q1, '2024-3', pure-numeric '01'). The digit requirement is what
//       excludes 2-letter INITIALS (JC, MB) — the residual PII risk we
//       flagged — since alpha-only tokens must instead come from the allowlist.
//       Not accepted in a column NAMED for an identifier (ID, EmployeeId,
//       Kundennummer), where the same shape is a person's or an account's number.
//       Not accepted in ANY column for a value with seven digits or more (a phone,
//       an account, a ZIP+4) unless it is a real calendar day or a span of
//       years, nor for an IP address. See recordNumbers.ts.
const MAX_SAFE_DISTINCT = 15;
const MAX_CODE_LEN = 10;

// Generic, non-PII category tokens that are always safe to ship verbatim.
// Calendar tokens are folded in from CALENDAR_FAMILIES so a column with FEWER
// values than Tier A's minMatches (e.g. just {Sat, Sun}) is still covered.
const ALWAYS_SAFE_TOKENS: Set<string> = (() => {
    const literal = [
        // sizes
        "xxs", "xs", "s", "sm", "small", "m", "med", "medium", "l", "lg", "large",
        "xl", "xlarge", "xxl", "xxxl", "2xl", "3xl", "4xl",
        // boolean / flags / fillers
        "y", "n", "yes", "no", "t", "f", "true", "false",
        "na", "n/a", "n a", "none", "null", "unknown", "other", "all", "both",
        // magnitude / severity words (safe standalone even when Tier A doesn't fire)
        "low", "medium", "med", "high", "very low", "very high", "minimal", "critical", "urgent",
    ];
    const set = new Set<string>(literal.map(normalize));
    for (const fam of CALENDAR_FAMILIES) {
        for (const k of fam.dict.keys()) set.add(k);   // already normalized
    }
    return set;
})();

function isCodeStructured(raw: string): boolean {
    const s = raw.trim();
    if (s.length === 0 || s.length > MAX_CODE_LEN) return false;
    const letters = (s.match(/\p{L}/gu) || []).length;
    if (letters > 1) return false;                 // ≤ 1 letter
    if (holdsAnIpAddress(s)) return false;
    if (holdsALongNumber(s) && !isACalendarDay(s) && !isASpanOfYears(s)) return false;
    return /\p{Nd}/u.test(s);                       // ≥ 1 digit
}

// A SINGLE CHARACTER IS A CODE, and withholding it costs more than it protects.
//
// A three-value result column of H / A / D (home win, away win, draw) failed every test above:
// not an allowlist token, and no digit, so the whole column was withheld. The server then
// described it as "3 distinct, average length 1" and nothing more - and the model did what
// anyone would with a three-value football result column, which is assume W/D/L. That guess
// became a hardcoded colour map; the real categories fell through to a fallback that reused a
// colour already assigned; and the shipped legend carried two identical grey swatches under
// different labels. A chart nobody could read, because we would not say three letters.
//
// SCOPED TO EXACTLY ONE CHARACTER, deliberately. The digit requirement above exists to exclude
// TWO-letter tokens, because those can be a person's initials - a residual risk this file weighed
// and chose to avoid, and that decision stands untouched. One character cannot identify anybody:
// it carries a handful of bits, and what ships is a column's distinct SET, never a value attached
// to a row. M/F, Y/N, N/S/E/W, A-F grades and H/A/D become sayable; JC and MB do not. The
// ≤15-distinct cap bounds the column either way.
function isSingleCharacterToken(raw: string): boolean {
    const s = raw.trim();
    return s.length === 1 && /[\p{L}\p{Nd}]/u.test(s);
}

// THE VALUES CANNOT SAY WHETHER A CODE IS A PERSON'S. "At most one letter plus a digit" fits a machine (J-01), a
// quarter (Q1) and an employee number (K317) alike, so the caller says what the column's NAME says. For a column named
// for an identifier the code test does not count; generic words and single characters, which identify nobody, still do.
export function safeDistinctValuesToShip(rawDistinct: string[], identifierNamed = false): string[] | null {
    if (!rawDistinct || rawDistinct.length === 0) return null;
    const seen = new Set<string>();
    const out: string[] = [];
    for (const v of rawDistinct) {
        if (v === null || v === undefined) continue;
        const s = String(v);
        if (seen.has(s)) continue;
        const norm = normalize(s);
        const safe = norm === "" || ALWAYS_SAFE_TOKENS.has(norm)
                     || (!identifierNamed && isCodeStructured(s)) || isSingleCharacterToken(s);
        if (!safe) return null;                     // one unsafe value disqualifies the whole column
        seen.add(s);
        out.push(s);
        if (out.length > MAX_SAFE_DISTINCT) return null;   // too high cardinality → not a bounded code set
    }
    return out.length > 0 ? out : null;
}

// ──────────────────────────────────────────────────────────────────────────
// Leading rank codes ("S1 - Critical", "P0: Urgent", "1. Low")
// ──────────────────────────────────────────────────────────────────────────
// A RANK CODE IN FRONT OF A LABEL HID THE LABEL FROM THE CATALOGUE, and the order went with it.
//
// A bug-tracker severity column held "S1 - Critical", "S2 - Major", "S3 - Minor", "S4 - Trivial".
// Every one of those words is a catalogue rung - the same column written "Critical / Major / Minor /
// Trivial" resolves on the Trivial..Blocker scale - but the code glued to the front made each value a
// string the catalogue had never seen. Nothing matched, no order shipped, and the column reached the
// server as an unordered category, so an ordered encoding was refused for it. The column that states
// its order TWICE, once in a number and once in a severity word, was the one treated as having none.
//
// SO THE CODE IS PEELED OFF AND THE LABEL IS MATCHED EXACTLY AS BEFORE - under rules strict enough
// that peeling can never invent an order the data does not already carry:
//   - EVERY distinct value carries a code, and every code has the SAME letter prefix (S, P, Sev, L,
//     or none at all; case aside). One uncoded value, or S1 beside P2, means the codes are not one
//     scheme, and the column is judged as it always was.
//   - The code numbers are DISTINCT. Two values sharing a rank say nothing about which comes first.
//   - A LABEL REMAINS after the code. A bare "S1" / "P2" has no rung to check its number against, so
//     it is left to the matching that already exists.
//   - The codes AGREE with the catalogue order of the labels they sit on: rising all the way along the
//     scale, or falling all the way - either direction, never a mix. S1=Critical..S4=Trivial falls as
//     severity rises and 1. Low..3. High rises with it; both say the same thing. A column whose numbers
//     and words DISAGREE is reported as no ordinal at all. Two order signals that contradict each other
//     are not evidence of order, and pinning either one draws an axis the data's own author would call
//     wrong. The same holds when two coded values land on ONE rung ("S1 - High", "S2 - high"): a rung
//     with two ranks is a contradiction, not a scale.
//
// THE ORDERED DOMAIN SHIPS THE CODED STRINGS, never the peeled labels. The server and the rendered chart
// match orderedDomain against the values in the data, and the data says "S1 - Critical", not "Critical".
// A domain of bare labels would match nothing and filter the chart to empty.
//
// The code form: up to three letters, an optional space, an integer, then a separator ("-", ":", ".",
// ")", or an en / em dash, optionally spaced) and the label. Separators are read from the ORIGINAL
// string, because normalize() turns "-" into a space and would erase the very mark being looked for.
const RANK_CODE = /^(\p{L}{0,3}) ?([0-9]+)\s*[-–—:.)]\s*(.+)$/u;

type RankCodedValue = { code: number; original: string; label: string };

// Every distinct value split into its code and label, or null when the column is not ONE coded scheme
// (a value without a code, a different letter prefix, a repeated number, or nothing left after the code).
function splitRankCodes(normIndex: Map<string, string>): RankCodedValue[] | null {
    let prefix: string | null = null;
    const numbers = new Set<number>();
    const out: RankCodedValue[] = [];
    for (const original of normIndex.values()) {
        const m = RANK_CODE.exec(original.trim());
        if (!m) return null;
        const letters = m[1].toLowerCase();
        if (prefix === null) prefix = letters;
        else if (letters !== prefix) return null;
        const code = Number(m[2]);
        if (numbers.has(code)) return null;
        if (normalize(m[3]) === "") return null;
        numbers.add(code);
        out.push({ code, original, label: m[3] });
    }
    return out;
}

// The labels' catalogue order checked against their codes. `undefined` when the labels match nothing
// (the column falls through to today's matching); null when they match but the codes contradict the
// order; otherwise the detection re-expressed in the CODED strings.
function detectRankCodedOrdinal(coded: RankCodedValue[], locale?: string): OrdinalDetectionResult | null | undefined {
    const labels = detectScaleOrCalendar(buildNormalizedIndex(coded.map(c => c.label)), locale);
    if (labels === null) return undefined;
    // A domain SHORTER than the coded set means two coded values collapsed onto one rung (same label,
    // a case variant, a synonym, two spellings of one month). Once that is ruled out, every label is a
    // distinct string and maps back to exactly one coded value.
    if (labels.orderedDomain.length !== coded.length) return null;
    const byLabel = new Map<string, RankCodedValue>();
    for (const c of coded) byLabel.set(c.label, c);
    const inOrder = labels.orderedDomain.map(l => byLabel.get(l));
    if (inOrder.some(c => c === undefined)) return null;
    let rising = true, falling = true;
    for (let i = 1; i < inOrder.length; ++i) {
        if (inOrder[i]!.code <= inOrder[i - 1]!.code) rising = false;
        if (inOrder[i]!.code >= inOrder[i - 1]!.code) falling = false;
    }
    if (!rising && !falling) return null;
    return { pattern: labels.pattern, orderedDomain: inOrder.map(c => c!.original) };
}

// Run all patterns against the user's distinct values; return the
// highest-scoring match, or null if none qualify.
export function detectOrdinalDomain(rawValues: string[], locale?: string): OrdinalDetectionResult | null {
    if (!rawValues || rawValues.length < 2) return null;
    const normIndex = buildNormalizedIndex(rawValues);
    if (normIndex.size < 2) return null;

    // A column that is one coded scheme ("S1 - Critical" ...) is judged on its labels first; see the
    // rank-code block above. Labels that match nothing fall through to the column as written.
    const coded = splitRankCodes(normIndex);
    if (coded !== null) {
        const verdict = detectRankCodedOrdinal(coded, locale);
        if (verdict !== undefined) return verdict;
    }
    const plain = detectScaleOrCalendar(normIndex, locale);
    if (plain !== null) return plain;
    if (coded !== null) return detectNumericRankPrefix(normIndex);
    return detectFiscalPeriods(normIndex) ?? detectSequenceNumbers(normIndex);
}

// ──────────────────────────────────────────────────────────────────────────
// A fiscal period code is an order ("FY24 P01" ... "FY25 P13")
// ──────────────────────────────────────────────────────────────────────────
// A fiscal calendar's periods shipped as plain text: no pattern, so no time axis, and "FY24 P10" sorted before
// "FY24 P02". Every value must carry "FY" with a two- or four-digit year AND one period code - P (a fiscal
// period, 1-13), M (month, 1-12), W (week, 1-53), Q (quarter, 1-4) or H (half, 1-2) - the code before or after
// the year, separated by a space, "-", "/" or nothing. Bare codes ("P01") are products as often as periods, so
// "FY" is required on every value. One letter for the whole column. The domain runs by year, then period.
const FISCAL_PERIOD = /^(?:fy\s?(\d{2}|\d{4})\s*[-/ ]?\s*([pmwqh])\s?(\d{1,2})|([pmwqh])\s?(\d{1,2})\s*[-/ ]?\s*fy\s?(\d{2}|\d{4}))$/;
const FISCAL_PERIOD_MAX: Record<string, number> = { p: 13, m: 12, w: 53, q: 4, h: 2 };
const FISCAL_MIN = 3;

function detectFiscalPeriods(normIndex: Map<string, string>): OrdinalDetectionResult | null {
    if (normIndex.size < FISCAL_MIN) return null;
    let letter: string | null = null;
    const seen = new Set<number>();
    const read: { key: number; original: string }[] = [];
    for (const original of normIndex.values()) {
        const m = FISCAL_PERIOD.exec(original.trim().toLowerCase());
        if (!m) return null;
        const yearText = m[1] ?? m[6];
        const code = m[2] ?? m[4];
        const n = Number(m[3] ?? m[5]);
        if (letter === null) letter = code;
        else if (letter !== code) return null;
        if (n < 1 || n > FISCAL_PERIOD_MAX[code]) return null;
        const year = yearText.length === 2 ? 2000 + Number(yearText) : Number(yearText);
        const key = year * 100 + n;
        if (seen.has(key)) return null;
        seen.add(key);
        read.push({ key, original });
    }
    read.sort((a, b) => a.key - b.key);
    return { pattern: "fiscal_period", orderedDomain: read.map(r => r.original) };
}

// ──────────────────────────────────────────────────────────────────────────
// A numbered sequence word is an order ("Round 1" ... "Round 22")
// ──────────────────────────────────────────────────────────────────────────
// A league's rounds, a team's sprints, a course's lessons: one noun that names a STEP in a sequence, then a
// whole number, on every value - and the numbers distinct. Only the nouns listed: a numbered store, team, site or
// product ("Store 12") is a name, and ordering stores by their number would draw a line through things that have
// no order. At least three values; the domain runs by the number.
const SEQUENCE_NOUNS: Set<string> = new Set([
    "round", "rd", "week", "wk", "day", "sprint", "phase", "stage", "step", "wave", "cycle", "episode", "season",
    "lap", "matchday", "gameweek", "period", "iteration", "session", "lesson", "chapter", "module", "level", "leg",
]);
const SEQUENCE_VALUE = /^(\p{L}+)\.?\s*(\d{1,3})$/u;
const SEQUENCE_MIN = 3;

function detectSequenceNumbers(normIndex: Map<string, string>): OrdinalDetectionResult | null {
    if (normIndex.size < SEQUENCE_MIN) return null;
    let noun: string | null = null;
    const seen = new Set<number>();
    const read: { n: number; original: string }[] = [];
    for (const original of normIndex.values()) {
        const m = SEQUENCE_VALUE.exec(original.trim());
        if (!m) return null;
        const word = m[1].toLowerCase();
        if (!SEQUENCE_NOUNS.has(word)) return null;
        if (noun === null) noun = word;
        else if (noun !== word) return null;
        const n = Number(m[2]);
        if (seen.has(n)) continue;   // "Round 1" and "round 1" read as one value; the first spelling stands
        seen.add(n);
        read.push({ n, original });
    }
    if (read.length < SEQUENCE_MIN) return null;
    read.sort((a, b) => a.n - b.n);
    return { pattern: "sequence_number", orderedDomain: read.map(r => r.original) };
}

// ──────────────────────────────────────────────────────────────────────────
// A bare numeric rank prefix IS the order ("1.Under 10%" ... "6.Up to 90%")
// ──────────────────────────────────────────────────────────────────────────
// A BUCKET COLUMN THAT NUMBERS ITS OWN RUNGS SHIPPED WITH NO ORDER AT ALL (2026-09-23).
//
// A coverage-band column held "1.Under 10%", "2.Up to 30%" ... "6.Up to 90%". The
// labels are the author's own bucket text, which no catalogue will ever carry, so the rank-code rule above
// (which peels the code and matches the LABEL) found nothing and the column went out unordered. A chart that
// drew one panel per bucket then ran them in data order, with bucket 6 first. The author had written the
// order into every value; the detector read past it.
//
// So when the labels match nothing, a PURELY NUMERIC prefix is accepted as the order on its own - under rules
// narrow enough that it cannot mistake a quantity for a rank:
//   - EVERY distinct value carries it (splitRankCodes already guarantees one scheme with distinct numbers).
//   - NO letter prefix. "S1 - Apple" is a code from some scheme we cannot read; a bare "1." is a numbered list.
//   - The separator is ".", ")" or "-" - the ways people number a list - never ":" (a time) or a dash
//     variant that the list forms do not use.
//   - The label does NOT start with a digit, so "1.5 kg", "2.75 kg" (decimals) and "1 - 10 units" (a range)
//     are quantities, not rungs.
//   - At least three values and at most twenty: two points are not a scale, and a numbered list of hundreds
//     is a list of things rather than rungs of one measurement.
// The domain ships in ascending number order and in the column's own strings, like every other domain here.
const NUMERIC_RANK_PREFIX = /^([0-9]+)\s*(?:\.|\)|-)\s*([^\s\d].*)$/u;
const NUMERIC_RANK_MIN = 3;
const NUMERIC_RANK_MAX = 20;

function detectNumericRankPrefix(normIndex: Map<string, string>): OrdinalDetectionResult | null {
    if (normIndex.size < NUMERIC_RANK_MIN || normIndex.size > NUMERIC_RANK_MAX) return null;
    const seen = new Set<number>();
    const ranked: { n: number; original: string }[] = [];
    for (const original of normIndex.values()) {
        const m = NUMERIC_RANK_PREFIX.exec(original.trim());
        if (!m) return null;
        if (normalize(m[2]) === "") return null;
        const n = Number(m[1]);
        if (seen.has(n)) return null;
        seen.add(n);
        ranked.push({ n, original });
    }
    ranked.sort((a, b) => a.n - b.n);
    return { pattern: "numeric_rank_prefix", orderedDomain: ranked.map(r => r.original) };
}

// The catalogue + calendar matching over an already-built normalized index.
function detectScaleOrCalendar(normIndex: Map<string, string>, locale?: string): OrdinalDetectionResult | null {
    // Resolve each user value to its canonical term (synonym-aware). canonIndex
    // maps canonical → the user's ORIGINAL string, so orderedDomain preserves the
    // user's own spelling while matching tolerates synonyms.
    const canonIndex = new Map<string, string>();
    for (const [norm, original] of normIndex) {
        const canon = resolveCanon(norm);
        if (!canonIndex.has(canon)) canonIndex.set(canon, original);
    }

    let best: { pattern: OrdinalPattern; matched: number; orderedDomain: string[] } | null = null;
    for (const pattern of PATTERNS) {
        const orderedDomain: string[] = [];
        for (const canonForm of pattern.canonical) {
            const raw = canonIndex.get(canonForm);
            if (raw !== undefined) orderedDomain.push(raw);
        }
        if (orderedDomain.length < pattern.minMatches) continue;

        // Subset check: every user value must RESOLVE (directly or via synonym)
        // to a canonical in the pattern. Reject patterns where the user has extra
        // values outside the catalog (e.g. "Strongly Disagree, Disagree, Refused").
        const patternSet = new Set(pattern.canonical);
        let allUserValuesInPattern = true;
        for (const normUserValue of normIndex.keys()) {
            if (!patternSet.has(resolveCanon(normUserValue))) { allUserValuesInPattern = false; break; }
        }
        if (!allUserValuesInPattern) continue;

        // Score preference (best first):
        //   1. Higher matched count wins.
        //   2. On ties, the SHORTER canonical pattern wins — represents a
        //      tighter / more-specific fit. Example: a column with exactly
        //      {strongly disagree, disagree, neutral, agree, strongly agree}
        //      matches BOTH likert5_agreement (5 matched / 5 canonical) AND
        //      likert7_agreement (5 matched / 7 canonical). The 5pt pattern
        //      is the right call — the user's data IS a 5pt Likert, not a
        //      7pt scale that happens to have 2 categories empty.
        let isBetter: boolean;
        if (best === null) isBetter = true;
        else if (orderedDomain.length > best.matched) isBetter = true;
        else if (orderedDomain.length === best.matched
                 && pattern.canonical.length < best.pattern.canonical.length) isBetter = true;
        else isBetter = false;
        if (isBetter) {
            best = { pattern, matched: orderedDomain.length, orderedDomain };
        }
    }
    if (best) return { pattern: best.pattern.name, orderedDomain: best.orderedDomain };
    // No survey/scale pattern — try the calendar dictionaries (weekday / month /
    // quarter), augmented with the report locale's own surface forms. Disjoint
    // vocabularies, so a column matches at most one family.
    return detectCalendarOrdinal(normIndex, locale);
}
