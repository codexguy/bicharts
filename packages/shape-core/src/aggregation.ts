// WHICH AGGREGATIONS ARE HONEST FOR THIS COLUMN — one classifier, two axes (2026-09-01).
//
// WHAT WENT WRONG WITHOUT IT. The selection card offered `Sum of Latitude: 84 (12.3% of total)`
// on the shipped sample table — a total of coordinates, and a SHARE of that total beside it. The
// server has known better since 2026-06: its own additivity resolver carries a name list with
// `latitude` and `longitude` on it, and every server-side behaviour built on it — the stacking
// gates, the stack and cumulative-total guards — is already correct. But the card is pure client
// arithmetic over a payload, deliberately, so that it works on a chart cached long before the
// feature existed with no round trip — which means the server's list is unreachable from it, by
// construction, forever.
//
// TWO AXES, NOT ONE. This is the distinction whose absence caused the bug:
//
//   * ValueNature   — what KIND of scale is this?      Categorical / Ordinal / Continuous
//   * additivity    — is SUM meaningful over it?       additive / part_of_whole /
//                                                      intensive_rate / positional
//
// Latitude is Continuous AND not summable. There is no single enum that says so, which is why
// the tempting fix — adding `latitude` to IDENTIFIER_NAME_TOKENS so it demotes to Categorical,
// four characters — is wrong: `MinContinuous` is a Layer-A gate, and scatter, bubble and both
// point maps would lose eligibility on coordinate data. Nature and additivity are separate
// questions and must stay separate.
//
// THE LISTS BELOW ARE THE CANONICAL COPY (2026-09-01). The server keeps
// its compiled regex — an old client that ships no `additivity` flag still needs a server-side
// fallback, so the second copy is unavoidable — and a server-side parity test
// asserts the two token sets are EQUAL, reading this file. That replaces the "no client-side
// copy to drift" rule the server-side resolver states: drift is now caught by a test rather
// than prevented by there being nowhere to drift to. Keep the sentinel comments intact; the
// parity test locates the arrays by them.
//
// SCOPE. This module decides what a PRESENTATION surface may offer. It moves no server verdict:
// `positional` is a client-side refinement of what the server calls `IntensiveRate`, and the
// union of the two arrays below is exactly the server's list.

import { nameWords } from "./util";
import { foldName } from "./nameReader";

/** Every aggregation any BIC surface offers. `first` is the one that only makes sense for a
 *  dimension — "which value is this?" — and it is why a categorical column can have a line at
 *  all. */
export type AggKind =
    "sum" | "average" | "median" | "min" | "max" | "count" | "distinctcount" | "first";

/** Does SUM mean anything over this column?
 *   - `additive`       revenue, counts — group sums vary with group size.
 *   - `part_of_whole`  a share: the parts sum to a CONSTANT whole, so it stacks to 100%.
 *   - `intensive_rate` margin, NPS, uptime%, latency — mean/median, never a total.
 *   - `positional`     a COORDINATE. Not a quantity at all; see `suppressed`.
 *   - `unknown`        no signal; callers treat it as additive and say so. */
export type AggAdditivity =
    "additive" | "part_of_whole" | "intensive_rate" | "positional" | "unknown";

/** WHICH signal decided, so a surface can explain itself and a test can pin the path rather
 *  than only the verdict. Ordered by strength: a measured verdict beats a name. */
export type AggBasis = "measured" | "host-flag" | "name" | "format" | "role" | "default";

export type AggNature = "Categorical" | "Ordinal" | "Continuous";

export interface AggregationClass {
    nature: AggNature;
    additivity: AggAdditivity;
    basis: AggBasis;
    /** TRUE when a presentation surface should offer NO arithmetic line for this column by
     *  default. Set only for `positional` today: a coordinate is not an amount, and the mark's
     *  own label already says which place it is. Distinct from `allowed` being empty on
     *  purpose — min/max over coordinates IS a bounding box and stays available to a caller
     *  that wants one, without re-deriving any of this. */
    suppressed: boolean;
}

/** The structural slice of a column this module reads. Deliberately not `LLMColumnWithValue`:
 *  chart-host calls this over `buildRenderPayload`'s columns, which are the same objects but
 *  reach it through a package boundary that does not ship shape-core's types. */
export interface AggregationColumn {
    name?: string | null;
    dataType?: string | null;
    isMeasure?: boolean;
    valueNature?: string | null;
    /** As measured by classifyAdditivity — often "unknown", and legitimately so: in a host with
     *  no field wells (Excel, MCP) there is no aggregation prefix to read. */
    additivity?: string | null;
    /** Power BI's DataViewMetadataColumn.discourageAggregationAcrossGroups. */
    discourageAggregationAcrossGroups?: boolean;
    /** What the column's own numbers and their format say, from every row the surface holds (`readAggregationNumbers`),
     *  never from the picked ones: the answer must not change from click to click. Absent: the name alone decides. */
    numbers?: AggregationNumbers | null;
}

/** What a column's numbers say about adding them up. */
export interface AggregationNumbers {
    /** How every number in the column is shown, where its format says so; "whole": without decimals, neither percent nor money. */
    shownAs: "percent" | "currency" | "whole" | null;
    /** They can be rates: none beyond 200 either way and at least one that isn't whole. Whole numbers alone may be counts. */
    canBeRates: boolean;
    /** Together they make one whole, 1 or 100: two numbers or more, none negative. */
    makeAWhole: boolean;
}

/** Reads `AggregationNumbers` from all of a column's cells; what isn't a finite number is passed over. */
export function readAggregationNumbers(cells: Iterable<unknown>, shownAs: AggregationNumbers["shownAs"] = null): AggregationNumbers {
    let count = 0, sum = 0, small = true, fraction = false, negative = false;
    for (const n of cells) {
        if (typeof n !== "number" || !Number.isFinite(n)) continue;
        count++;
        sum += n;
        if (Math.abs(n) > 200) small = false;
        if (!Number.isInteger(n)) fraction = true;
        if (n < 0) negative = true;
    }
    const near = (whole: number) => Math.abs(sum - whole) <= whole * 0.01;
    return { shownAs, canBeRates: small && fraction, makeAWhole: count > 1 && !negative && (near(1) || near(100)) };
}

// ── the name lists — CANONICAL; see the header note about the parity test ────────────────────

/* parity:intensive-word:begin */
/** Tokens that mark an INTENSIVE / averaged / ratio measure — one a SUM would corrupt, because
 *  the total scales with row count rather than with the quantity. Matched as a WHOLE WORD
 *  anywhere in the name. `z[_-]?score` is a PATTERN, not a literal, and is carried verbatim
 *  from the server list. */
export const INTENSIVE_WORD_TOKENS: readonly string[] = [
    "rate", "ratio", "pct", "percent", "percentage", "rating", "share", "score",
    "index", "nps", "csat", "margin", "yield", "coverage", "utilization", "utilisation", "z[_-]?score",
    "average", "avg", "mean", "median", "stddev", "variance",
    "gpa", "percentile", "quantile", "efficiency", "accuracy", "probability",
    "multiplier", "coefficient", "correlation", "occupancy",
    "age", "bmi", "temperature", "density", "pressure", "humidity", "ph",
    "velocity", "speed", "elevation", "altitude",
    "latency", "throughput", "bandwidth", "iops",
    // Defect / impurity RATES: parts per million, parts per billion, defects per million
    // opportunities, basis points. Each is a ratio wearing a count's clothes, and a SUM of
    // them is meaningless - pooling 111 parts' ppm into a single pooled bar is what named them.
    "ppm", "ppb", "dpmo", "bps",
    // PER-CAPITA figures: a total of GDP per capita across countries is meaningless. Word-only -
    // the camel split makes `GDPPerCapita` read `GDP Per Capita`, and `Capital` is another word.
    "capita",
    // ── THE SAME QUANTITIES IN THE LANGUAGES A MODEL IS AUTHORED IN (2026-09-12).
    // Every token above is an English word, so a Dutch model's `Sum of Temperatuur` resolved
    // ADDITIVE and nothing warned that a temperature was being totalled — the same gap that was
    // closed for date-hierarchy level names, one list over.
    //
    // STORED ACCENT-FOLDED, and the matcher folds the name before testing, because the two
    // regex engines disagree about non-ASCII: .NET's `\w` is Unicode-aware and JavaScript's is
    // ASCII-only, so `\bmoyenne\b` behaves the same on both sides while a token with a LEADING
    // accent matches server-side and never client-side. Measured, not assumed.
    //
    // LATIN SCRIPT ONLY, for the same reason: a Cyrillic, Greek or CJK token matches in .NET and
    // silently never matches in JS, and CJK has no word boundaries for `\b` to find at all — it
    // needs substring matching and its own false-positive analysis. Recorded as not-done rather
    // than half-done.
    //
    // VETTED AGAINST THE CORPUS, not by eye: replayed over all 1,931 distinct bound column names
    // in a production corpus, these move EIGHT names, every one correctly (a Dutch
    // temperature, three localized averages, a Spanish engagement rate), and not one name the
    // client had already measured as `additive`. Tokens that collide with a common English
    // ADDITIVE word are deliberately absent — Spanish/Italian `media` (Media Spend), French
    // `part` (Part Number), Italian `quota` (Sales Quota), German `alter`, and every token of
    // three characters or fewer.
    // temperature
    "temperatuur", "temperatur", "temperatura", "teplota", "lampotila", "homerseklet", "sicaklik",
    // pressure
    "pression", "presion", "pressao", "pressione", "druck", "tryck", "tlak", "paine", "nyomas", "presiune",
    // humidity
    "humidite", "humedad", "umidade", "umidita", "feuchtigkeit", "vochtigheid", "kosteus", "vlhkost",
    // speed / velocity
    "vitesse", "velocidad", "velocidade", "velocita", "geschwindigkeit", "snelheid",
    "hastighet", "hastighed", "rychlost", "nopeus", "sebesseg", "brzina", "predkosc",
    // density
    "densite", "densidad", "densidade", "densita", "dichte", "dichtheid", "hustota", "tiheys", "gustoca",
    // average / mean / median
    "moyenne", "mediane", "promedio", "mediana", "gemiddelde", "durchschnitt", "mittelwert",
    "genomsnitt", "gennemsnit", "gjennomsnitt", "keskiarvo", "atlag", "ortalama", "prosjek",
    "srednia", "prumer", "priemer", "medie",
    // rate / ratio / share / percentage
    "taux", "tasa", "taxa", "tasso", "verhaltnis", "verhouding", "aandeel", "anteil",
    "andel", "osuus", "podil", "udzial", "udio", "pourcentage", "porcentaje", "percentual",
    "prozent", "procent", "prosentti", "szazalek", "yuzde", "participacion", "participacao",
    "pondere", "omjer", "arany", "oran", "rata",
    // age
    "leeftijd", "edad", "idade", "wiek", "eletkor", "varsta",
    // score / index
    "puntuacion", "pontuacao", "punteggio", "betyg", "ocena", "indice", "indeks", "wskaznik", "puan",
    // occupancy / utilisation (2026-10-08): a share of capacity, never a total. A Spanish model's
    // `Prom. Ocupacion` is in the production corpus; the rest are the same concept in the other Latin-script
    // languages. French `occupation` is deliberately absent: in English it is a job.
    "ocupacion", "ocupacao", "occupazione", "auslastung", "bezetting", "belaggning", "belaegning",
    "belegg", "kayttoaste", "oblozenie", "obsazenost", "obsadenost", "kihasznaltsag", "doluluk",
    "ocupare", "popunjenost",
    // efficiency / effectiveness (2026-10-08): `%Efficacite VM` is in the corpus.
    "efficacite", "eficiencia", "efficienza", "effizienz", "effectiviteit", "verimlilik",
];
/* parity:intensive-word:end */

/* parity:intensive-suffix:begin */
/** ALSO matched as a camelCase SUFFIX ("ProfitMargin", "CreditScore"). A token belongs here
 *  ONLY if no common ADDITIVE word ends in it — "age" is word-only because Usage / Storage /
 *  Coverage are summable and must not false-match. A false positive forbids a legitimate
 *  stack, so both arrays stay to names that are non-additive in nearly every business context. */
export const INTENSIVE_SUFFIX_TOKENS: readonly string[] = [
    "pct", "percent", "percentage", "rate", "ratio", "rating", "share", "score",
    "index", "nps", "csat", "margin", "yield", "coverage", "utilization", "utilisation",
    "gpa", "percentile", "quantile", "bmi", "density", "pressure", "humidity",
    "velocity", "efficiency", "occupancy",
    "latency", "throughput", "bandwidth", "iops",
    // Defect / impurity RATES: parts per million, parts per billion, defects per million
    // opportunities, basis points. Each is a ratio wearing a count's clothes, and a SUM of
    // them is meaningless - pooling 111 parts' ppm into a single pooled bar is what named them.
    "ppm", "ppb", "dpmo", "bps",
];
/* parity:intensive-suffix:end */

/* parity:positional-word:begin */
/** COORDINATES, carved out of the intensive list rather than added to it. The server lumps
 *  these with intensive rates and is right to — it only ever asks "may this stack". A menu
 *  needs more: min/max over coordinates is a bounding box and is useful, the mean of latitudes
 *  is a rough centroid, and the mean of LONGITUDES is simply wrong near the antimeridian
 *  (mean(+179, -179) = 0, the Gulf of Guinea). So they get their own class and, by default, no
 *  line at all.
 *
 *  STRICT PARITY, and deliberately no aliases. `lat` / `lon` / `lng` are NOT here: adding them
 *  would make this set a superset of the server's and change what the parity test can assert,
 *  and adding them to BOTH would move a server verdict (a column named `Lat` would stop
 *  stacking), which is a corpus-replay question rather than a presentation one, and is
 *  recorded as a follow-up rather than done here. */
export const POSITIONAL_WORD_TOKENS: readonly string[] = ["latitude", "longitude"];
/* parity:positional-word:end */

/* parity:positional-suffix:begin */
export const POSITIONAL_SUFFIX_TOKENS: readonly string[] = ["latitude", "longitude"];
/* parity:positional-suffix:end */

// ── name tests — ported from the server-side resolver so the two agree on BEHAVIOUR, not
//    only on the token arrays. The parity test pins the arrays; these functions are pinned by
//    their own unit tests, using the same anchor cases the server side documents.

/** Strip diacritics so a token stored as plain ASCII meets the accented spelling of the same
 *  word: `Température` -> `Temperature`, `Média` -> `Media`.
 *
 *  LENGTH-PRESERVING, one code point in and one code point out, which the obvious
 *  `normalize("NFD").replace(...)` is NOT — that shortens the string, and `stripHostAggPrefix`
 *  below needs a match offset in the FOLDED text to slice the ORIGINAL. A character folds only
 *  when its decomposition collapses back to a single code point; anything else is passed
 *  through untouched, so a surrogate pair survives intact. The server mirrors this exactly.
 *
 *  NOW THE NAME READER'S FOLD (2026-09-24), which also folds `ł ı ø đ ð` - letters with no
 *  decomposition, so `udzial` and `sicaklik` above could never meet `Udział` and `Sıcaklık` -
 *  and reads native and full-width digits as ASCII. One fold for every vocabulary; see
 *  nameReader.ts. */
export function foldAccents(s: string): string {
    return foldName(s);
}

/* parity:localized-default-agg:begin */
/** DEFAULT host aggregation prefixes in the languages a Power BI model is authored in
 *  (2026-09-12) — the localized halves of "Sum of" and "Count of". Accent-folded and
 *  lower-case; each entry already carries its own connector because languages differ there
 *  ("somme DE", "summe VON", "som VAN") and some have none at all ("Toplam Volume").
 *
 *  Measured: 35 of the 1,931 distinct names in a production corpus carry a non-English
 *  aggregation prefix, against 541 English ones. Before this the server read `Soma de Volume`
 *  as a bare name with no host prefix, so the "a default Sum is not evidence" rule — the whole
 *  reason `hasDefaultAggPrefix` exists — simply did not apply outside English. */
export const LOCALIZED_DEFAULT_AGG_PREFIXES: readonly string[] = [
    "somme de", "suma de", "soma de", "summe von", "som van", "somma di",
    "summa av", "sum av", "sum af", "soucet z", "suma z", "totaal van", "total de",
    "toplam", "osszeg",
    "nombre de", "recuento de", "contagem de", "anzahl von", "aantal van",
    "conteggio di", "antal av", "lukumaara", "pocet z",
    // 2026-10-08: the production corpus also carries Danish / Norwegian `Sum pa X`, Russian and Ukrainian
    // `Summa X` / `Kolichestvo X`, and the Greek forms (stored accent-folded; a non-Latin token has no
    // word-boundary dependence here, because these regexes carry none). Russian `Summa` is also the
    // everyday word for AMOUNT (`Summa zakaza`); read as a default prefix it only strips the word and
    // marks the sum non-conclusive, the same trade `total de` and `toplam` already make.
    "sum pa", "сумма", "количество", "сума", "кількість", "αθροισμα", "πληθος",
];
/* parity:localized-default-agg:end */

/* parity:localized-choice-agg:begin */
/** DELIBERATE host aggregation prefixes — the localized halves of "Average of" / "Min of" /
 *  "Max of". Kept apart from the defaults above for exactly the reason the English matcher
 *  keeps them apart: choosing an average is real evidence that the quantity is intensive, where
 *  a default Sum is evidence only about the host. `media` appears ONLY with a connector
 *  ("media de", "media di") — bare, it is the English word in "Media Spend". */
export const LOCALIZED_CHOICE_AGG_PREFIXES: readonly string[] = [
    "moyenne de", "promedio de", "media de", "media di", "durchschnitt von",
    "gemiddelde van", "medelvarde av", "genomsnitt av", "gennemsnit af",
    "keskiarvo", "atlag", "ortalama", "prumer z", "srednia z", "medie de",
    "minimum de", "minimo de", "minimo di", "minimum von",
    "maximum de", "maximo de", "massimo di", "maximum von",
    // 2026-10-08: the Spanish abbreviation `Prom.` (with its dot, so a bare English word never reads as
    // one), Russian / Ukrainian / Greek / Persian averages.
    "prom.", "среднее значение", "среднее", "середнє", "μεσος ορος", "میانگین",
];
/* parity:localized-choice-agg:end */

/** The aggregation a host label names. */
export type HostAggKind = "sum" | "avg" | "count" | "min" | "max";

/* parity:localized-default-agg-suffix:begin */
/** DEFAULT host aggregation labels written AFTER the name, in the languages whose host puts them there:
 *  Hungarian `Amount osszege`, Slovak `Amount - sucet`, Chinese `Amount 的总和`, and the Japanese and
 *  Korean forms of the same. Accent-folded and lower-case. A label that counts rather than sums says so
 *  in LOCALIZED_AGG_KINDS below. The Latin-script ones need whitespace or a dash before them; the CJK ones
 *  attach with or without a space. */
export const LOCALIZED_DEFAULT_AGG_SUFFIXES: readonly string[] = [
    "osszege", "sucet", "的总和", "的计数", "の合計", "의 합계",
];
/* parity:localized-default-agg-suffix:end */

/* parity:localized-choice-agg-suffix:begin */
/** DELIBERATE host aggregation labels written after the name (an average): kept apart from the defaults for the
 *  reason the prefixes are, and never stripped. */
export const LOCALIZED_CHOICE_AGG_SUFFIXES: readonly string[] = [
    "atlaga", "priemer", "的平均值", "の平均", "의 평균",
];
/* parity:localized-choice-agg-suffix:end */

/* parity:localized-agg-kinds:begin */
/** Which aggregation each localized label names, where it is not the array's own: every label in a DEFAULT
 *  list is a sum and every label in a CHOICE list an average unless it is listed here. Read by
 *  `localizedHostAggHint`; the server keeps the same table, and a parity test binds the two. */
export const LOCALIZED_AGG_KINDS: Readonly<Record<string, HostAggKind>> = Object.freeze({
    // counts
    "nombre de": "count", "recuento de": "count", "contagem de": "count", "anzahl von": "count",
    "aantal van": "count", "conteggio di": "count", "antal av": "count", "lukumaara": "count",
    "pocet z": "count", "количество": "count", "кількість": "count", "πληθος": "count", "的计数": "count",
    // minimums
    "minimum de": "min", "minimo de": "min", "minimo di": "min", "minimum von": "min",
    // maximums
    "maximum de": "max", "maximo de": "max", "massimo di": "max", "maximum von": "max",
});
/* parity:localized-agg-kinds:end */

/** Longest first so "count distinct of" cannot match as "count", and whitespace-flexible. */
function prefixAlternation(phrases: readonly string[]): string {
    return [...phrases].sort((a, b) => b.length - a.length)
        .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"))
        .join("|");
}

/** Host aggregation prefixes Power BI prepends by DEFAULT to any numeric column dropped in a
 *  measure well. Average/Min/Max are deliberately absent: those are CHOICES, and a choice is
 *  real evidence about the quantity where a default is evidence about the host. */
const DEFAULT_AGG_PREFIX = new RegExp(
    "^\\s*(?:(?:sum|count|count\\s+distinct|distinct\\s+count)\\s+of\\s+|(?:"
    + prefixAlternation(LOCALIZED_DEFAULT_AGG_PREFIXES) + ")\\s+)", "i");

/** Hungarian / Slovak / Chinese / Japanese / Korean put the host's label AFTER the name. A label in a
 *  CJK script attaches with or without a space; a Latin-script one needs whitespace or a dash first (`Amount
 *  - sucet`). The match is anchored at the end, and the caller slices the ORIGINAL at the match offset,
 *  which is sound only because foldAccents preserves length. Group 1 is a Latin label, group 2 a CJK one. */
function hasCjk(t: string): boolean {
    for (const ch of t) {
        const c = ch.codePointAt(0) ?? 0;
        if ((c >= 0x2e80 && c <= 0x9fff) || (c >= 0xac00 && c <= 0xd7af)) return true;
    }
    return false;
}
const SUFFIX_DASH = "[" + String.fromCharCode(0x2013, 0x2014) + "-]";
function suffixRegex(labels: readonly string[]): RegExp {
    const latin = labels.filter(l => !hasCjk(l));
    const cjk = labels.filter(hasCjk);
    const parts: string[] = [];
    if (latin.length) parts.push("(?:\\s+|\\s*" + SUFFIX_DASH + "\\s*)(" + prefixAlternation(latin) + ")");
    if (cjk.length) parts.push("\\s*(" + prefixAlternation(cjk) + ")");
    return new RegExp("(?:" + parts.join("|") + ")\\s*$", "i");
}
const DEFAULT_AGG_SUFFIX = suffixRegex(LOCALIZED_DEFAULT_AGG_SUFFIXES);
const CHOICE_AGG_SUFFIX = suffixRegex(LOCALIZED_CHOICE_AGG_SUFFIXES);

/** A name that ENDS in a host label: the name before it and the label (lower-case, folded), or null. A name
 *  that is nothing but the label is not a suffix form. */
function aggSuffixHit(folded: string, re: RegExp): { base: string; label: string } | null {
    const m = re.exec(folded);
    if (!m) return null;
    const base = folded.slice(0, m.index);
    if (base.trim() === "") return null;
    return { base, label: (m[1] ?? m[2] ?? "").toLowerCase() };
}

/**
 * The aggregation a LOCALIZED host label names, read off the front of the name (`Soma de X`, `Сумма X`)
 * or the end of it (`X osszege`, `X 的总和`); null when the name carries none. (`Среднее значение X` is an average.) The English labels are read by
 * `hostAggHint`, which calls this after them. Each label carries its kind as data (LOCALIZED_AGG_KINDS): a label
 * not listed there is the list's own kind, a sum in a DEFAULT list and an average in a CHOICE one. A choice
 * label is tested before a default one, as it always was.
 */
export function localizedHostAggHint(name: string | null | undefined): HostAggKind | null {
    const n = foldAccents(String(name ?? "").trim().toLowerCase());
    if (!n) return null;
    for (const p of LOCALIZED_CHOICE_AGG_PREFIXES) {
        if (n.startsWith(p + " ")) return LOCALIZED_AGG_KINDS[p] ?? "avg";
    }
    for (const p of LOCALIZED_DEFAULT_AGG_PREFIXES) {
        if (n.startsWith(p + " ") || n === p) return LOCALIZED_AGG_KINDS[p] ?? "sum";
    }
    const choice = aggSuffixHit(n, CHOICE_AGG_SUFFIX);
    if (choice) return LOCALIZED_AGG_KINDS[choice.label] ?? "avg";
    const def = aggSuffixHit(n, DEFAULT_AGG_SUFFIX);
    if (def) return LOCALIZED_AGG_KINDS[def.label] ?? "sum";
    return null;
}

// THERE IS DELIBERATELY NO "strip every host label" REGEX HERE. Stripping a DELIBERATE prefix
// would throw away the evidence it carries: `Average of Margin` is intensive precisely BECAUSE
// somebody chose an average, and the word test finds that only while the word is still in the
// string. That is why the English matcher never stripped Average/Min/Max, and the localized
// choice prefixes are treated identically — read by hostAggHint, never removed. (2026-09-12)

/** camelCase / PascalCase / unit-suffix boundaries. A measure is very often written with no
 *  spaces at all — "LatencyMs", "ProfitMargin" — and a \bword\b test cannot see inside those. */
const CAMEL_BOUNDARY = /(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Za-z])(?=[0-9])|(?<=[0-9])(?=[A-Za-z])/g;

const INTENSIVE_RE = new RegExp(
    "\\b(" + INTENSIVE_WORD_TOKENS.join("|") + ")\\b|(" + INTENSIVE_SUFFIX_TOKENS.join("|") + ")$",
    "i");
const POSITIONAL_RE = new RegExp(
    "\\b(" + POSITIONAL_WORD_TOKENS.join("|") + ")\\b|(" + POSITIONAL_SUFFIX_TOKENS.join("|") + ")$",
    "i");

/** "Sum of Revenue" -> "Revenue", so the name tests judge the QUANTITY and not the host's
 *  aggregation choice. */
export function stripHostAggPrefix(name: string | null | undefined): string {
    if (!name) return "";
    const s = String(name);
    // Matched against the FOLDED text so an accented localized prefix is recognised, then sliced
    // off the ORIGINAL at the same offset — which is sound only because foldAccents preserves
    // length. DEFAULT prefixes only, English and localized alike: a deliberate Average/Min/Max
    // stays in the string because it is evidence about the quantity, not noise about the host.
    const folded = foldAccents(s);
    const m = DEFAULT_AGG_PREFIX.exec(folded);
    if (m) return s.slice(m[0].length).trim();
    // The languages whose host writes its label AFTER the name (`Amount osszege`): the same default labels, from the end.
    const suffix = aggSuffixHit(folded, DEFAULT_AGG_SUFFIX);
    return (suffix ? s.slice(0, suffix.base.length) : s).trim();
}

/** True when the name carries a DEFAULT aggregation prefix — the one Power BI applies without
 *  anyone choosing it, which is why a resulting "additive" verdict is not conclusive. A
 *  localized default ("Soma de", "Summe von") counts; a localized CHOICE ("Média de") does
 *  not, exactly as "Average of" does not. */
export function hasDefaultAggPrefix(name: string | null | undefined): boolean {
    if (!name) return false;
    const folded = foldAccents(String(name));
    return DEFAULT_AGG_PREFIX.test(folded) || aggSuffixHit(folded, DEFAULT_AGG_SUFFIX) !== null;
}

// ── "Sum of Sum of Revenue" (2026-09-04) ─────────────────────────────────────────────────────
//
// A pre-aggregated table is an ordinary thing to be handed — a pivot export, a warehouse
// summary, a sheet somebody built in Excel — and its columns are NAMED for the aggregation that
// made them: `Sum of Revenue`, `Count of Orders`. Drop one into a measure well and the host
// prepends its own label to the name that already carries one. This is common enough in Power BI
// to be treated as ordinary user behaviour rather than an edge case, and there is no legitimate
// reason for `Sum of Sum of ` to reach a chart.
//
// WIDER THAN `DEFAULT_AGG_PREFIX` ON PURPOSE, and the two must not be merged. That one is
// deliberately narrow because it feeds an INFERENCE — "additive, but only because the host
// summed it by default" — and Average/Min/Max are outside it because CHOOSING one is real
// evidence about the quantity. This one feeds a RENAME, where the only question is "did a host
// write this label", so every label a host writes belongs in it.
//
// ONLY A REPEAT OF THE SAME LABEL COLLAPSES. `Sum of Average of Latency` is a true sentence
// about a genuinely twice-aggregated column and survives untouched; `Sum of Sum of Revenue`
// says nothing its single prefix does not.
const HOST_AGG_LABELS: readonly string[] = [
    "count (distinct)", "count distinct", "distinct count", "standard deviation",
    "average", "variance", "median", "product", "stddev", "std dev",
    "count", "sum", "avg", "min", "minimum", "max", "maximum", "var",
];

/** Longest label first, so `count distinct of X` cannot match as `count` and leave `distinct of
 *  X` behind. Anchored at the start: a name that merely CONTAINS "sum of" is untouched. */
const HOST_AGG_PREFIX = new RegExp(
    "^\\s*(" + [...HOST_AGG_LABELS].sort((a, b) => b.length - a.length)
        .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"))
        .join("|") + ")\\s+of\\s+",
    "i");

/**
 * `Sum of Sum of Revenue` -> `Sum of Revenue`. Any number of repeats of the SAME label collapse
 * to one; a different label, or no label at all, is returned untouched.
 *
 * Case and spacing are compared loosely (a host writing `Sum of sum of X` is one host writing
 * the same word twice) but the SURVIVING text is the caller's own first prefix, never a
 * canonicalised one: this removes a duplication, it does not restyle a name.
 */
export function collapseRepeatedAggPrefix(name: string | null | undefined): string {
    if (name === null || name === undefined) return "";
    const s = String(name);
    const first = HOST_AGG_PREFIX.exec(s);
    if (!first) return s;
    const key = (t: string) => t.toLowerCase().replace(/\s+/g, " ").trim();
    const label = key(first[1]);
    let rest = s.slice(first[0].length);
    let dropped = 0;
    // Bounded: every pass consumes at least one prefix, and a name carrying more than a handful
    // has stopped being a name. The guard is belt-and-braces against a pathological input.
    while (dropped < 8) {
        const next = HOST_AGG_PREFIX.exec(rest);
        if (!next || key(next[1]) !== label) break;
        const tail = rest.slice(next[0].length);
        // "Sum of Sum of" with nothing after it is not a doubled prefix, it is the whole name.
        if (tail.trim() === "") break;
        rest = tail;
        dropped++;
    }
    return dropped === 0 ? s : s.slice(0, first[0].length) + rest;
}

/**
 * TWO COLUMNS, ONE NAME. A row keyed by name keeps only the LAST of them and a lookup by name finds only the FIRST, so the
 * chart and the prompt disagree about which column a name means, and the first column's data cannot be reached. The first
 * keeps its name; the second and later become `Name (2)`, `Name (3)` - the rule the Excel add-in's header reader already
 * applies, so a workbook and a report name the same pair the same way. Exact match, the test a keyed object applies.
 * Returns the names to use, same length and order; unchanged when nothing repeats.
 */
export function tellApartRepeatedNames(names: ReadonlyArray<string | null | undefined>): string[] {
    const out = names.map(n => String(n ?? ""));
    const taken = new Set(out);
    const firstSeen = new Set<string>();
    for (let k = 0; k < out.length; k++) {
        if (!firstSeen.has(out[k])) { firstSeen.add(out[k]); continue; }
        let i = 2;
        while (taken.has(`${out[k]} (${i})`)) i++;
        out[k] = `${out[k]} (${i})`;
        taken.add(out[k]);
        firstSeen.add(out[k]);
    }
    return out;
}

/**
 * THE OTHER HALF OF THE RENAME, and the reason it is safe to ship. Code generated before the
 * collapse existed reads the host's ORIGINAL key - `row["Sum of Sum of Revenue"]` - and a
 * cached chart re-renders that stored code against a freshly measured dataset. Renaming the key
 * under it would draw an empty chart, silently, on a report nobody touched.
 *
 * So a host asks this before it renders, and sets `IndexedText.emitLegacyAggAliases` from the
 * answer: does this particular code still name a column the way the host did, when the engine
 * has since renamed it? Only then does the dataset carry the extra key.
 *
 * Measured before it was written (2026-09-04) rather than assumed: across shipped generations
 * about 3% were handed a doubled name, and most of those hold stored code that REFERENCES it,
 * including charts real people still open. A plain-substring test over the code is exactly the
 * right instrument: it is what "this code will index that key" means, it cannot false-negative,
 * and its false positives (the name inside a comment or a title string) cost one harmless extra
 * key on a chart that is already in the affected population.
 */
export function codeNeedsLegacyAggNames(
    code: string | null | undefined,
    cols: ReadonlyArray<{ name?: string; hostName?: string } | null | undefined> | null | undefined,
): boolean {
    if (!code || !cols) return false;
    const text = String(code);
    for (const c of cols) {
        const host = c?.hostName;
        if (host && host !== c?.name && text.includes(host)) return true;
    }
    return false;
}

// ── An automatic aggregation named in the viewer's language ──────────────────────────────────
//
// Power BI names an AUTOMATIC aggregation when the report opens, in the viewer's UI language:
// `Sum(Leads.Volume)` reaches a visual as `Sum of Volume` in an English session and as
// `Suma de Volume` or `Somme de Volume` elsewhere. Nothing between the host and the visual
// translates it back, so chart code generated in one language and saved in a report looks up a
// name the next viewer's data does not carry - and a report authored in one language and opened
// in another is ordinary for a shared or distributed report.
//
// The column's QUERY NAME is the language-invariant half. It spells the function, so the English
// name can be recomposed from it - but only while the column still holds the function the query
// name spells. Power BI keeps the query name when the reader switches the field to another
// aggregation (`Count of X` becomes `Average of X`, both `CountNonNull(T.X)`), so an English name
// is not armed when the live name or type contradicts it (englishAggAliasContradicted).
//
// Function spellings are the ones Power BI writes into a query name (`Sum`, `Avg`, `Count`,
// `CountNonNull`, `Min`, `Max`, `Median`, `StandardDeviation`, `Variance`); the English labels are
// the ones Desktop composes from them. `Average` is accepted beside `Avg` so a host that spells the
// function out is read the same way.
const IMPLICIT_AGG_ENGLISH_LABELS: Readonly<Record<string, readonly string[]>> = {
    Sum: ["Sum of "],
    Avg: ["Average of "],
    Average: ["Average of "],
    // Count (Distinct) is labelled "Count of" too - the dropdown says Distinct, the name does not.
    Count: ["Count of "],
    CountNonNull: ["Count of "],
    // Min and Max are labelled by the column's TYPE: a number reads "Min of", a text column
    // "First", a date "Earliest". Which type a label was composed under is not recoverable from
    // the query name, so every form is a candidate and the code decides which one it reads.
    Min: ["Min of ", "First ", "Earliest "],
    Max: ["Max of ", "Last ", "Latest "],
    Median: ["Median of "],
    StandardDeviation: ["Standard deviation of "],
    Variance: ["Variance of "],
};

const IMPLICIT_AGG_QUERY_NAME = new RegExp(
    "^(" + Object.keys(IMPLICIT_AGG_ENGLISH_LABELS).join("|") + ")\\((.+)\\)$");

/**
 * The English name(s) Power BI composes for an automatic aggregation, recomposed from the column's
 * query name: `Sum(Leads.Volume)` -> `["Sum of Volume"]`. Empty for anything that is not an
 * aggregation of a table column - a plain column (`Leads.Volume`), a model measure, an unknown
 * function.
 *
 * `Table.Column` is split at a dot, and either half may itself contain one (a table from a dotted
 * source, a column expanded from a record), so EVERY split is a candidate, the longer column name
 * first. Candidates are only ever names; whether a column answers to one is decided by the code
 * that reads it (IndexedText.aliasesForCode), which is what keeps a wrong split harmless.
 */
export function englishImplicitAggNames(queryName: string | null | undefined): string[] {
    if (!queryName) return [];
    const m = IMPLICIT_AGG_QUERY_NAME.exec(String(queryName).trim());
    if (!m) return [];
    const labels = IMPLICIT_AGG_ENGLISH_LABELS[m[1]];
    const inner = m[2];
    const out: string[] = [];
    for (let dot = inner.indexOf("."); dot >= 0; dot = inner.indexOf(".", dot + 1)) {
        // A dot with no table name before it is not a table/column split.
        if (dot === 0) continue;
        const column = inner.slice(dot + 1);
        if (column.trim() === "") continue;
        for (const label of labels) {
            const name = label + column;
            if (!out.includes(name)) out.push(name);
        }
    }
    return out;
}

/**
 * True when an English name recomposed from `queryName` must NOT be armed on a column whose live
 * display name is `liveName` and whose type is `liveDataType`. An aggregation switch keeps the
 * query name, so the query name can spell a function the column no longer holds; two signs say so
 * without any history:
 *  - the live name is itself the English label of ANOTHER function over the same column
 *    (`Average of X` against `Count(T.X)`);
 *  - the type contradicts the function: a count is a whole number, so a Decimal column never holds one.
 * A live name in another language says nothing here - that is the case the English alias exists
 * for. A switch made under a localized name is the host's to catch from its own session history
 * (by withholding that column's query name from setHostQueryNames).
 */
export function englishAggAliasContradicted(
    queryName: string | null | undefined, liveName: string | null | undefined, liveDataType: string | null | undefined,
): boolean {
    const m = IMPLICIT_AGG_QUERY_NAME.exec(String(queryName ?? "").trim());
    if (!m) return false;
    const fn = m[1];
    if ((fn === "Count" || fn === "CountNonNull") && liveDataType === "Decimal") return true;
    const own = new Set(IMPLICIT_AGG_ENGLISH_LABELS[fn]);
    const live = String(liveName ?? "");
    const inner = m[2];
    for (let dot = inner.indexOf("."); dot >= 0; dot = inner.indexOf(".", dot + 1)) {
        if (dot === 0) continue;
        const column = inner.slice(dot + 1);
        if (column.trim() === "") continue;
        for (const labels of Object.values(IMPLICIT_AGG_ENGLISH_LABELS)) {
            for (const label of labels) {
                if (!own.has(label) && live === label + column) return true;
            }
        }
    }
    return false;
}

function normalizeForNameTest(name: string | null | undefined): string {
    const base = stripHostAggPrefix(name);
    return base.length === 0 ? "" : base.replace(CAMEL_BOUNDARY, " ");
}

/** All THREE forms are tested, exactly as the server side does: the camel-split one catches
 *  "LatencyMs" / "ProfitMargin", the raw base name keeps every suffix match working, and the
 *  word-split one catches separator-glued names.
 *
 *  THE THIRD FORM (2026-09-04). CAMEL_BOUNDARY splits case and digit transitions and NOTHING
 *  else, so a `\bword\b` test still could not see a token joined by an underscore - and an
 *  underscore IS a word character, so `\bpct\b` does not match `pct_open_items`. Such a name was
 *  caught only when the token landed LAST, by the `(suffix)$` arm: `conversion_rate` resolved
 *  while a leading or middle `pct_` / `rate_` did not - and a percentage that reads as additive
 *  is one a chart may sum or stack.
 *
 *  STRICTLY ADDITIVE, never a replacement: a third form can only ADD a match, so nothing this
 *  already resolved can move the other way. Measured over every distinct measure name both
 *  environments have ever been handed (730 of them): exactly ONE verdict moves - an
 *  underscore-joined percentage - and it moves to intensive. No regressions.
 *
 *  A FOURTH THING, AND IT IS A FOLD RATHER THAN A FORM (2026-09-12): every form is
 *  ACCENT-FOLDED before the test, so `Température` meets the token `temperature` and
 *  `Média`/`Medie` meet theirs. It is what lets the localized tokens be stored as plain ASCII,
 *  which in turn is what makes them behave identically in .NET and in JavaScript — see the note
 *  on the token array. Replayed over all 1,931 distinct bound column names in a production
 *  corpus, folding ALONE moves ZERO verdicts: it can only add a match, and only for an
 *  accented spelling of a token that was already in the list. */
function matchesName(re: RegExp, name: string | null | undefined): boolean {
    if (!name) return false;
    const base = stripHostAggPrefix(name);
    return re.test(foldAccents(normalizeForNameTest(name)))
        || re.test(foldAccents(base))
        || re.test(foldAccents(nameWords(base).join(" ")));
}

/** Does this column NAME read as a coordinate? */
export function nameLooksPositional(name: string | null | undefined): boolean {
    return matchesName(POSITIONAL_RE, name);
}

/** Does this column NAME read as an intensive rate — a quantity a SUM would corrupt?
 *  Coordinates answer TRUE here too, because on the server they are intensive; use
 *  `classifyForAggregation` when the two need telling apart. */
export function nameLooksIntensiveRate(name: string | null | undefined): boolean {
    return matchesName(INTENSIVE_RE, name) || nameLooksPositional(name);
}

// ── levels that are not summed: phrases and exclusions, not tokens ───────────────────────────
//
// A price, a stock's open/high/low/close, a temperature, a life expectancy, a level or a per-case
// duration in days is a value read at a point, never a quantity that adds up across rows. None
// of them carries a rate word, so the token arrays above cannot see them, and these rules are not
// token rules anyway: the stock words count only as the WHOLE name ("Open", never "Open
// Tickets"), a price stops being one beside a total or an amount ("TotalPrice" is a sum of
// prices), and "days" counts only in a per-case form (days to resolve, days open, lead time
// days), never days present or a count of days.
//
// The server's resolver holds the same rule; the two are bound by a shared name table
// (tests/fixtures/level-not-sum.json) that both test suites read.

/* parity:level-stock-whole:begin */
/** Stock words that count only as the WHOLE name. */
export const LEVEL_STOCK_WHOLE_NAMES: readonly string[] = ["open", "high", "low", "close", "adj close", "adjusted close"];
/* parity:level-stock-whole:end */

/* parity:level-price:begin */
/** A price, in the languages a model is authored in (accent-folded, lower-case). */
export const LEVEL_PRICE_TOKENS: readonly string[] = [
    "price", "prices", "precio", "precios", "prix", "preis", "preco", "precos", "prezzo", "prijs",
];
/* parity:level-price:end */

/* parity:level-sum:begin */
/** A total or an amount of a price is a sum of prices, which adds up. */
export const LEVEL_SUM_TOKENS: readonly string[] = ["total", "totals", "subtotal", "amt", "amount", "amounts"];
/* parity:level-sum:end */

/* parity:level-level:begin */
export const LEVEL_LEVEL_TOKENS: readonly string[] = ["level", "levels", "nivel", "niveau"];
/* parity:level-level:end */

/* parity:level-day:begin */
export const LEVEL_DAY_TOKENS: readonly string[] = ["days", "dias"];
/* parity:level-day:end */

/* parity:level-per-case-day:begin */
/** Beside a day word, these make it a per-case duration rather than a count of days. */
export const LEVEL_PER_CASE_DAY_TOKENS: readonly string[] = [
    "to", "until", "till", "open", "hand", "lead", "stay", "transit", "stage", "since", "growing",
];
/* parity:level-per-case-day:end */

const LEVEL_STOCK_WHOLE_SET = new Set(LEVEL_STOCK_WHOLE_NAMES);
const LEVEL_PRICE_SET = new Set(LEVEL_PRICE_TOKENS);
const LEVEL_SUM_SET = new Set(LEVEL_SUM_TOKENS);
const LEVEL_LEVEL_SET = new Set(LEVEL_LEVEL_TOKENS);
const LEVEL_DAY_SET = new Set(LEVEL_DAY_TOKENS);
const LEVEL_PER_CASE_DAY_SET = new Set(LEVEL_PER_CASE_DAY_TOKENS);

/** The name's tokens the way the server's level rule reads them: strip the host's default
 *  aggregation prefix, read `%` as the word, split camelCase and digit transitions, accent-fold,
 *  lower-case, then split on every character that is not a letter or a number. NOT `nameWords`:
 *  that keeps punctuation attached, so "Lead Time (days)" would carry "(days)" and miss. */
function levelTokens(name: string): string[] {
    let base = stripHostAggPrefix(name);
    if (base.length === 0) return [];
    if (base.indexOf("%") >= 0) base = base.split("%").join(" pct ");
    const norm = foldAccents(base.replace(CAMEL_BOUNDARY, " ")).toLowerCase();
    return norm.split(/[^\p{L}\p{N}]+/u).filter((s) => s.length > 0);
}

/** Does this column NAME read as a level that is not summed - a price, a stock's
 *  open/high/low/close, a temperature, a life expectancy, a level or a per-case duration in days?
 *  Name only: no data, no culture. */
export function nameLooksLevelNotSum(name: string | null | undefined): boolean {
    if (!name) return false;
    const t = levelTokens(String(name));
    if (t.length === 0) return false;
    if (LEVEL_STOCK_WHOLE_SET.has(t.join(" "))) return true;
    if (t.some((x) => LEVEL_PRICE_SET.has(x)) && !t.some((x) => LEVEL_SUM_SET.has(x))) return true;
    if (t.some((x) => x === "temp" || LEVEL_LEVEL_SET.has(x))) return true;
    for (let i = 0; i + 1 < t.length; i++) if (t[i] === "life" && t[i + 1] === "expectancy") return true;
    if (t.some((x) => LEVEL_DAY_SET.has(x)) && t.some((x) => LEVEL_PER_CASE_DAY_SET.has(x))) return true;
    return false;
}

// ── rates a name only suggests ───────────────────────────────────────────────────────────────
//
// A change against last year and a target's attainment are rates in most tables and amounts in some: "Revenue YoY" can be
// 0.22 or 1,250,000. So the name is not enough, and these words are not in the arrays above: the numbers have to agree
// (tests/fixtures/rates-not-summed.json).

const PERIOD_CHANGE_WORDS = new Set(["yoy", "qoq"]);
/** Words of their own as well, so only as the last word of the name. */
const PERIOD_CHANGE_LAST_WORDS = new Set(["mom", "wow"]);
const ATTAINMENT_LAST_WORDS = new Set(["attainment", "achievement", "adherence", "compliance"]);
const AMOUNT_WORDS = new Set([...LEVEL_SUM_TOKENS, "change", "changes", "difference", "diff", "delta", "variance", "count"]);

/** Does this column NAME suggest a rate that its numbers can confirm? */
export function nameSuggestsRate(name: string | null | undefined): boolean {
    if (!name) return false;
    // The camel split takes "YoY" apart ("Yo Y").
    const t = levelTokens(String(name).replace(/([YQMW])o\1(?![a-z])/g, (s) => " " + s.toLowerCase() + " ").trim());
    if (t.length === 0 || t.some((x) => AMOUNT_WORDS.has(x))) return false;
    const last = t[t.length - 1];
    return t.some((x) => PERIOD_CHANGE_WORDS.has(x)) || PERIOD_CHANGE_LAST_WORDS.has(last) || ATTAINMENT_LAST_WORDS.has(last);
}

/** Words that name a rate once the numbers are shown as percents, and may be an amount or a count otherwise ("Discount" is
 *  0.15 or 1,250). As the last word, before a word of `after`; a name with a word of `never` says how a whole is divided. The
 *  "gt", "ct" and "rt" are Power BI's own names for a share of a total ("%GT Discount"). The numbers have no say: 60% and 40%
 *  churn add up to one whole by accident, and a filter would turn an average into a sum. */
export const PERCENT_RATE_WORDS = {
    last: ["churn", "conversion", "discount", "return", "attrition", "penetration", "sla", "growth", "retention", "satisfaction", "completion", "adoption"],
    after: ["goal", "target", "performance", "delivery", "q", "fy", "ytd", "qtd", "mtd"],
    never: ["of", "to", "mix", "split", "allocation", "contribution", "distribution", "breakdown", "composition", "gt", "ct", "rt"],
} as const;

/** Is a percent column of this NAME a rate, whatever its numbers add up to? */
export function nameIsRateInPercents(name: string | null | undefined): boolean {
    const has = (words: readonly string[], w: string | undefined) => w !== undefined && words.includes(w);
    const t = levelTokens(String(name ?? "").replace(/%/g, " ")).filter((x) => !/^\d+$/.test(x));   // "Churn %" is "Churn"
    if (t.some((x) => has(PERCENT_RATE_WORDS.never, x))) return false;
    while (t.length > 1 && has(PERCENT_RATE_WORDS.after, t[t.length - 1])) t.pop();
    const last = t[t.length - 1];
    return has(PERCENT_RATE_WORDS.last, last) || (last === "time" && t[t.length - 2] === "on");
}

/** A VARIANCE THAT IS AN AMOUNT. "Budget Variance" is a difference of two amounts and adds up; "Delivery Variance" may be the
 *  statistic, which doesn't. The name can't tell them apart, so the column's format decides: money, or a number without
 *  decimals. Not the sign of its numbers: a filter that leaves only the positive ones would turn a sum into an average.
 *  "Variance of X" is what a host calls the statistic, in the format of X ("Variance de X" in French). Any other word that says
 *  rate still does, and so does "per". */
export function varianceIsAnAmount(name: string | null | undefined, shownAs: AggregationNumbers["shownAs"] | undefined): boolean {
    if (shownAs !== "currency" && shownAs !== "whole") return false;
    const t = levelTokens(String(name ?? ""));
    if (!t.includes("variance") || t.includes("per")) return false;
    if (t.some((x, i) => x === "variance" && VARIANCE_OF.has(t[i + 1]))) return false;
    return !nameLooksIntensiveRate(t.filter((x) => x !== "variance").join(" "));
}
const VARIANCE_OF = new Set(["of", "de", "des", "du", "d"]);

// ── the classifier ───────────────────────────────────────────────────────────────────────────

const NUMERIC_DATATYPE = /int|double|decimal|single|float|number|currency|money/i;

function natureOf(col: AggregationColumn): AggNature {
    const declared = String(col?.valueNature ?? "").trim().toLowerCase();
    if (declared === "categorical") return "Categorical";
    if (declared === "ordinal") return "Ordinal";
    if (declared === "continuous") return "Continuous";
    // No measured nature (an older client, or a payload column a host assembled itself). Fall
    // back the same way the card's own isMeasureColumn does: role first, type as the backstop.
    if (col?.isMeasure === true) return "Continuous";
    return NUMERIC_DATATYPE.test(String(col?.dataType ?? "")) ? "Continuous" : "Categorical";
}

function isNumericLike(col: AggregationColumn): boolean {
    return col?.isMeasure === true || NUMERIC_DATATYPE.test(String(col?.dataType ?? ""));
}

/**
 * ONE verdict per column, both axes, from every signal in priority order.
 *
 * The additivity ladder mirrors the server-side resolver deliberately, including its one
 * subtlety: a MEASURED "additive" is NOT conclusive when it came from a default aggregation
 * prefix, because Power BI applies Sum to every numeric column dropped in a measure well —
 * "Sum of LatencyMs" is evidence about the host, not about the quantity. Every other measured
 * value is trusted outright: part_of_whole and intensive_rate are decided, not defaulted.
 */
export function classifyForAggregation(col: AggregationColumn | null | undefined): AggregationClass {
    const c = col ?? {};
    const nature = natureOf(c);

    // A dimension has no additivity question to answer.
    if (nature !== "Continuous") {
        return { nature, additivity: "unknown", basis: "role", suppressed: false };
    }

    // COORDINATES FIRST. A latitude is a coordinate whatever else is true of it, and the check
    // has to precede the measured flag: a host that summed it would report "additive".
    if (nameLooksPositional(c.name)) {
        return { nature, additivity: "positional", basis: "name", suppressed: true };
    }

    const measured = String(c.additivity ?? "").trim().toLowerCase();
    const additiveFromDefaultAgg = measured === "additive" && hasDefaultAggPrefix(c.name);
    if (!additiveFromDefaultAgg) {
        if (measured === "additive") return { nature, additivity: "additive", basis: "measured", suppressed: false };
        if (measured === "part_of_whole") return { nature, additivity: "part_of_whole", basis: "measured", suppressed: false };
        if (measured === "intensive_rate") return { nature, additivity: "intensive_rate", basis: "measured", suppressed: false };
    }

    if (c.discourageAggregationAcrossGroups === true) {
        return { nature, additivity: "intensive_rate", basis: "host-flag", suppressed: false };
    }
    const n = c.numbers;
    if (nameLooksIntensiveRate(c.name) && !varianceIsAnAmount(c.name, n?.shownAs)) {
        return { nature, additivity: "intensive_rate", basis: "name", suppressed: false };
    }
    if (nameLooksLevelNotSum(c.name)) {
        return { nature, additivity: "intensive_rate", basis: "name", suppressed: false };
    }
    if (n && n.shownAs !== "currency" && (n.shownAs === "percent" || n.canBeRates) && nameSuggestsRate(c.name)) {
        return { nature, additivity: "intensive_rate", basis: "name", suppressed: false };
    }
    if (n?.shownAs === "percent" && nameIsRateInPercents(c.name)) {
        return { nature, additivity: "intensive_rate", basis: "name", suppressed: false };
    }
    // Shown as percents: a rate, unless they are the shares of one whole.
    if (n?.shownAs === "percent") {
        return { nature, additivity: n.makeAWhole ? "part_of_whole" : "intensive_rate", basis: "format", suppressed: false };
    }
    return { nature, additivity: "additive", basis: "default", suppressed: false };
}

/**
 * The MENU: every aggregation that is honest for this column, best first — so `[0]` is also the
 * answer to "what does Auto mean here".
 *
 * `count` and `distinctcount` are legal for everything because they are questions about the
 * ROWS, not about the quantity. `first` likewise, and it is the only one that earns its place on
 * a dimension.
 */
export function allowedAggregations(col: AggregationColumn | null | undefined): AggKind[] {
    const k = classifyForAggregation(col);
    const c = col ?? {};

    if (k.nature === "Categorical") return ["first", "distinctcount", "count"];
    if (k.nature === "Ordinal") {
        // An ordinal STRING domain (Low / Medium / High) has an order we do not carry here, so
        // min/max would be alphabetical and wrong. Numeric ordinals (a 1-5 rating, a year, a
        // 0-100 score) do have one.
        //
        // MEDIAN LEADS, AVERAGE IS AVAILABLE. The mean of a rank is formally meaningless - the
        // distance between "Good" and "Very Good" is not defined - so the default must not be
        // the mean. But a numeric ordinal in practice is very often averaged on purpose ("4.2
        // stars"), and refusing it outright would substitute median for a user who deliberately
        // asked for average, which is a surprise rather than a protection. SUM stays off either
        // way, which is the part that would be wrong rather than merely arguable.
        return isNumericLike(c)
            ? ["median", "average", "min", "max", "first", "distinctcount", "count"]
            : ["first", "distinctcount", "count"];
    }

    switch (k.additivity) {
        case "positional":
            // Legal, and the reason `suppressed` is a separate flag: min/max IS the bounding
            // box of the selection. Sum and average are absent on purpose.
            return ["min", "max", "count", "distinctcount", "first"];
        case "intensive_rate":
            return ["average", "median", "min", "max", "count", "distinctcount", "first"];
        case "part_of_whole":
        case "additive":
        case "unknown":
        default:
            return ["sum", "average", "median", "min", "max", "count", "distinctcount", "first"];
    }
}

/** What "Auto — sum amounts, average rates" actually means for THIS column. The settings panel
 *  has promised exactly this since the aggregation control shipped; until 2026-09-01 the code
 *  resolved the blank to `sum` for every column alike. */
export function defaultAggregation(col: AggregationColumn | null | undefined): AggKind {
    return allowedAggregations(col)[0];
}

/** Is `agg` honest for this column? The one predicate a surface needs when the user has CHOSEN
 *  an aggregation globally and it has to be applied per column. */
export function isAggregationAllowed(
    col: AggregationColumn | null | undefined, agg: AggKind): boolean {
    return allowedAggregations(col).indexOf(agg) >= 0;
}

/** A SHARE-OF-TOTAL is honest only when the parts sum to the whole — which needs BOTH an
 *  additive aggregation AND an additive column. The card had the first half and printed
 *  "12.3% of total" beside a total of latitudes for want of the second. */
export function shareOfTotalIsHonest(
    col: AggregationColumn | null | undefined, agg: AggKind): boolean {
    if (agg !== "sum" && agg !== "count") return false;
    if (agg === "count") return true;             // a count of rows always composes
    const k = classifyForAggregation(col);
    return k.additivity === "additive" || k.additivity === "part_of_whole" || k.additivity === "unknown";
}
