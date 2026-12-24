/*
    SPDX-License-Identifier: Apache-2.0
    Copyright 2026 CodeX Enterprises LLC.

    This file carried the closed-source header from the repository it was extracted
    from. That header is void here: this package is Apache-2.0 (see LICENSE), and a
    per-file reservation of rights inside an Apache-2.0 distribution would be a
    contradiction a reader is entitled to resolve against us.
*/

"use strict";

import { LLMColumnWithValue } from "./models";
import { detectOrdinalDomain, safeDistinctValuesToShip, isOrdinalFriendlyName } from "./ordinalDetector";
import { detectGeo } from "./geoDetector";
import { summarizeCountryRegionsWeighted, summarizeGeoExtent, countryRegion, type GeoExtentSummary } from "./geoExtent";
import { measureAdmin1Columns } from "./admin1Signals";
import { pointRoleMatchPct } from "./geoPointRoles";

import { detectFormatSignature } from "./formatDetector";
import { monthLookupFor, monthWordReadings, normalizeMonthKey, splitMonthPeriod } from "./monthNames";
import { monthFirstLocale, readTextDateColumn } from "./textDate";
import Papa from 'papaparse';
import { STR, GET_RANDOM, SIMPLE_STRING_HASH, nameWords, parseDateStable, wholeDayIso, quantileSorted, datesCarryTimeOfDay, datesAreTimeOfDayOnly, utcWallClock } from "./util";
import { nameLetterRuns, foldName } from "./nameReader";
import { localizedYearWordIn } from "./vocab/calendarWords";
import { coordinateAxisOfWords } from "./vocab/coordinates";
import { readPeriodCode } from "./vocab/periodCodes";
import { localizedIdentifierWordIn } from "./vocab/identifierWords";
import { namesARecordNumber, namesAPerson, namesARate, namesANumberOrAChannel, namesAnotherChannel, namesASplitByChannel,
    namesABirthDate, textHoldsADate, namesACalendarCode, namesAPlaceCode, everyValueIsADay,
    isABareLongNumber, mostlyLongNumbers, areOfficialNumbers, isAWholeNumber, isASpacedLongNumber, isACalendarDay,
    aListLabelHoldsANumber, boundsToOneDigit } from "./recordNumbers";
import { maskSampleText } from "./sampleMask";
import { collapseRepeatedAggPrefix, tellApartRepeatedNames, codeNeedsLegacyAggNames, englishAggAliasContradicted, englishImplicitAggNames, foldAccents, localizedHostAggHint } from "./aggregation";
import { codeReadsColumn } from "./codeColumnReads";
import { measureCadence, parseTemporalPoint } from "./cadence";
import { measureCycles } from "./cycleDiscrimination";
import { measureSeriesCompleteness, pickSeriesColumn, type SeriesKeyCandidate } from "./seriesCompleteness";
import { measurePersistenceFromStamps, MEASURE_PERSISTENCE_MIN_POINTS } from "./measurePersistence";
import { measureTwoSetPairing } from "./twoSetPairing";
import { measureScoreSeparation } from "./scoreSeparation";
import { readNumericText } from "./numberText";

// ============================================================================
// ValueNature classification (Continuous / Ordinal / Categorical)
// ----------------------------------------------------------------------------
// Ground-up rewrite (2026-06-01). The prior heuristic scored continuity
// from range-DENSITY (distinctCount / value-span) + a heavy isMeasure weight.
// Density measures CONSECUTIVENESS (are the integers packed together?), which
// is ORTHOGONAL to continuity: a wide-range measured quantity (AnnualIncome,
// $12K–$240K) is sparse → it was scored NON-continuous and fell to Categorical,
// so a density-contour request (needs 2 continuous axes) was silently
// disqualified even though income is the most continuous field in the data.
//
// New model — the standard "type → cardinality → semantics" ladder:
//   • CARDINALITY / UNIQUENESS is the backbone. A measured quantity has many,
//     mostly-unique values; a category is a small set of repeated labels.
//   • DENSITY is used ONLY to tell an ordered numeric AXIS (Hour 0-23) from a
//     gappy code in the discrete branch — never as a continuity signal.
//   • ROLE (isMeasure) is a strong signal when PRESENT (the user bound it as a
//     measured value), but its ABSENCE must NOT force categorical.
//   • Semantic NAME hints disambiguate the edges (identifiers → nominal;
//     Hour/Month/Year/Rank → ordinal).
// Ordinal counts as BOTH continuous- and categorical-like downstream
// (ChartFilter.IsContinuousLike / IsCategoricalLike), so an ordered numeric
// still serves line/scatter AND bar/heatmap axes.

// At/below this many distinct values a NON-measure numeric is a discrete set of
// levels/codes, never made continuous by the uniqueness rule (so a 3-value code
// in a tiny sample can't sneak in via a high distinct-ratio).
const DISCRETE_NUMERIC_MAX_DISTINCT = 12;
// A numeric with at least this many distinct values is a measured quantity at
// scale (income, price, score) → Continuous on absolute cardinality alone,
// regardless of how repeated or wide-ranged the values are.
const CONTINUOUS_ABS_DISTINCT = 100;
// …or Continuous when at least this fraction of non-blank rows are distinct
// (values are mostly unique → a measurement, not a repeating label).
const CONTINUOUS_DISTINCT_RATIO = 0.30;
// Rule (d2), a small table's own numbers (2026-11-23): at least this many distinct values (two cannot tell a quantity from a
// pair of codes), and at least this fraction of the non-blank rows holding a value of their own (bins repeat; one coincidence
// in six rows does not make a measured quantity a category).
const SMALL_SET_MIN_VALUES = 3;
const SMALL_SET_OWN_VALUE_RATIO = 0.75;
// Consecutiveness (distinct / value-span) at/above this = densely consecutive
// integers → eligible to be an ORDINAL axis (Hour 0-23), vs a gappy code set.
const CONTIGUOUS_DENSITY = 0.9;
// An ordinal-NAMED numeric is treated as an ordered axis only up to this many
// distinct values (beyond it, it's a continuous measure, not an axis).
const ORDINAL_AXIS_MAX_DISTINCT = 120;
// Value-range tells for ordinal axes without a name hint: calendar years, and
// a small 0..N level scale.
const ORDINAL_YEAR_MIN = 1900;
const ORDINAL_YEAR_MAX = 2100;
const ORDINAL_SMALL_MIN = 0;
const ORDINAL_SMALL_MAX = 20;

// Identifier name tokens — a numeric whose name's LAST token is one of these is
// NOMINAL even when unique (LoanID, StoreId, Zip, ProductCode). Conservative on
// purpose: false-flagging a real measure as an identifier (→ Categorical) is
// worse than missing one, so only unambiguous identifier tokens are listed.
/** The English words that name a coordinate column (whole letter runs, lower-cased). getGeoExtent reads them; a
 *  stand-in (obfuscate.ts) keeps them in a masked name so the pair is still found. */
export const LATITUDE_NAME_WORDS: ReadonlySet<string> = new Set(["lat", "latitude"]);
export const LONGITUDE_NAME_WORDS: ReadonlySet<string> = new Set(["lon", "lng", "long", "longitude"]);

const IDENTIFIER_NAME_TOKENS: Set<string> = new Set([
    "id", "ids", "uuid", "guid", "key",
    "zip", "zipcode", "postal", "postalcode", "ssn",
    "code", "codes", "sku", "isbn", "msisdn", "imei",
]);

export function isIdentifierName(name: string): boolean {
    if (!name) return false;
    const tokens = nameWords(name);
    if (tokens.length === 0) return false;
    if (IDENTIFIER_NAME_TOKENS.has(tokens[tokens.length - 1])) return true;
    // Another language's identifier word (vocab/identifierWords.ts), in the position its language puts
    // it, read only where the English words find nothing: `Kundennummer`, `Código Postal`, `客户编号`.
    return localizedIdentifierWordIn(name) !== null;
}

export type ValueNature = "Continuous" | "Ordinal" | "Categorical";

// Temporal-axis detection (2026-06-05). Runs on the ACTUAL cell values, so
// it catches temporal axes the server's summary model can't see — a year-as-
// integer, or PERIOD STRINGS like "2024-Q1" / "2024-01" / "Jan 2024". Ships only
// a boolean (isTemporal); never the raw values. The server's ChartFilter temporal
// gates (HasDate / NeedsTimeProgression) trust this flag first. Conservative on
// the year-integer branch (real values in a plausible calendar range) so a
// non-time integer can't masquerade as a time axis.
// Tested against nameWords(), not the raw name (2026-09-04) — "OlympicYear" and "fiscal_year" are
// year columns and `\b` could see neither. Whole WORDS only, so "yearly" and "Yearbook" stay out,
// and no letter-to-digit split, so "FY2024" is still not a year name.
// Another language's word for year (vocab/calendarWords.ts) is read only where these find nothing:
// `Jahr`, `Año`, `Geschäftsjahr`, `회계연도`, `السنة`.
const TEMPORAL_YEAR_WORDS: Set<string> = new Set(["year", "yr", "fy"]);
/** A column name that reads as a year (`Year`, `fiscal_year`, `Jahr`). Exported for the stand-in (obfuscate.ts). */
export const hasYearName = (name: string): boolean =>
    nameWords(name).some(w => TEMPORAL_YEAR_WORDS.has(w)) || localizedYearWordIn(name) !== null;
// 2024 | 2024-Q1 | 2024Q1 | Q1-2024 | 2024-01 | 2024-1 | 202401 | 2024-W12 |
// Jan 2024 | January-2024  (case-insensitive)
const TEMPORAL_PERIOD_RE =
    /^(?:(?:19|20)\d{2}(?:[-/ ]?(?:q[1-4]|w(?:0?[1-9]|[1-4]\d|5[0-3])|(?:0?[1-9]|1[0-2])))?|q[1-4][-/ ](?:19|20)\d{2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[-/ ]?(?:19|20)?\d{2})$/i;

// YYYYMM (202406) / YYYYMMDD (20260615) integer period keys — a time axis that evades
// every name-based signal (2026-07-17 — a production dataset whose period column held 202606..202608).
// Verified by VALUE PATTERN, name-agnostic; matches the server's own period-key test.
function isYyyymm(v: number): boolean {
    if (!Number.isInteger(v) || v < 190001 || v > 210012) return false;
    const mm = v % 100; return mm >= 1 && mm <= 12;
}
function isYyyymmdd(v: number): boolean {
    if (!Number.isInteger(v) || v < 19000101 || v > 21001231) return false;
    const mm = Math.floor(v / 100) % 100, dd = v % 100;
    return mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31;
}

// FULL CALENDAR DATES STORED AS TEXT (2026-08-19). A CSV import, a text-typed model column, a
// locale the host did not recognise - the date arrives as a String and every value-level
// temporal signal above misses it, because TEMPORAL_PERIOD_RE wants a PERIOD (a year, a
// quarter, a month) and these are DAYS. Genesis: a real user's project schedule with four
// date columns as text - nothing saw a date, every time chart was ineligible, and the user
// got a network diagram whose nodes were dates.
//
// Two questions are answered here, and they are different:
//   (1) IS it a date?  - a value is a full date when it has three numeric fields that fit
//       year / month / day in one of the shapes below, with a FOUR-digit year. Two-digit
//       years are not accepted: "12/05/24" has too many readings to call a date safely.
//   (2) HOW is it read? - ISO (year first) is unambiguous. For "a/b/yyyy" the ORDER is decided
//       by the values when any value can decide it (a first field over 12 is a day, a second
//       field over 12 is a month), and by the host locale otherwise - en-US reads month
//       first, the rest of the world day first. A column can be a date (answer 1) whose order
//       stays undecided by its values (answer 2); the locale breaks that tie, because that is
//       what a human reading the same column would do. EXCEPT a dotted date (`05.03.2024`):
//       the dot is the day-first countries' separator, so the locale has nothing to add and
//       the column reads day first whoever asks.
//
// The result is a strptime / d3.timeParse specifier ("%d/%m/%Y") rather than an enum, because
// that one vocabulary is read verbatim by d3.timeParse AND by Python's strptime and pandas
// to_datetime - one field, every renderer. A pattern is opaque to every source value, so it
// ships at every privacy tier.
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?Z?)?$/;
const YMD_SLASH_RE = /^(\d{4})([\/.])(\d{1,2})\2(\d{1,2})$/;
const DMY_OR_MDY_RE = /^(\d{1,2})([\/.\-])(\d{1,2})\2(\d{4})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/;

export interface TextDateDetection {
    /** strptime / d3.timeParse specifier, e.g. "%d/%m/%Y". */
    pattern: string;
    /** How the day/month order was settled: by the shape alone (`iso`: a year first; `shape`: a dotted
     *  date, which is day first), by a value that decided it, or by the locale. */
    orderFrom: "iso" | "shape" | "values" | "locale";
}

// Examines the distinct values of one column. Returns null unless at least 80% of the
// sampled values are full dates that agree on ONE shape (the same separator, the same
// field order), mirroring the period branch's 80% floor so a stray "TBD" does not sink a
// real date column and a mostly-free-text column cannot sneak in on a few dates.
export function detectTextDatePattern(values: Iterable<string>, locale?: string): TextDateDetection | null {
    // The values are walked ONCE (a Map's key iterator cannot be walked twice), and the sample the
    // legacy shapes saw is the sample the fuller reader below sees.
    const sample: string[] = [];
    let legacyShaped = 0;
    const legacy = detectLegacyTextDatePattern(values, locale, sample, () => { legacyShaped++; });
    if (legacy) return legacy;
    // SHAPES THE THREE EXPRESSIONS ABOVE NEVER KNEW (year first with spaces and a closing dot,
    // `2024. 3. 15.`; the CJK markers; a year-first hyphen date that is not zero-padded; spaced or
    // dot-closed day-first dates): read by the text-date reader, with the same 80% floor. Only for a
    // column in which NO value has a legacy shape - a column that mixes the two has always been
    // refused, and one pattern would misparse half of it.
    if (legacyShaped > 0 || sample.length < 2) return null;
    const col = readTextDateColumn(sample, { locale, floor: 0.8 });
    if (!col || !col.pattern || col.form === "named") return null;
    return { pattern: col.pattern, orderFrom: col.orderFrom === "shape" ? (col.order === "ymd" ? "iso" : "shape") : col.orderFrom };
}

function detectLegacyTextDatePattern(
    values: Iterable<string>, locale: string | undefined, sample: string[], onLegacyShape: () => void,
): TextDateDetection | null {
    let n = 0;
    let iso = 0, isoWithTime = 0, isoWithSeconds = 0;
    let ymd = 0; let ymdSep = "";
    let dmyOrMdy = 0; let dmSep = ""; let dmWithTime = 0; let dmWithSeconds = 0;
    let firstOver12 = 0, secondOver12 = 0;   // evidence for the a/b/yyyy order
    let shapeConflict = false;

    for (const raw of values) {
        if (raw == null) continue;
        const s = String(raw).trim();
        if (s === "") continue;
        n++;
        sample.push(s);
        let m: RegExpExecArray | null;
        if ((m = ISO_DATE_RE.exec(s))) {
            onLegacyShape();
            const mo = +m[2], d = +m[3];
            if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
                iso++;
                if (m[4] !== undefined) isoWithTime++;
                if (m[6] !== undefined) isoWithSeconds++;
            }
        } else if ((m = YMD_SLASH_RE.exec(s))) {
            onLegacyShape();
            const mo = +m[3], d = +m[4];
            if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
                if (ymdSep && ymdSep !== m[2]) shapeConflict = true;
                ymdSep = m[2];
                ymd++;
            }
        } else if ((m = DMY_OR_MDY_RE.exec(s))) {
            onLegacyShape();
            const a = +m[1], b = +m[3];
            // Both fields must be plausible as SOME day/month reading, or it is not a date.
            if (a >= 1 && a <= 31 && b >= 1 && b <= 31 && (a <= 12 || b <= 12)) {
                if (dmSep && dmSep !== m[2]) shapeConflict = true;
                dmSep = m[2];
                dmyOrMdy++;
                if (a > 12) firstOver12++;
                if (b > 12) secondOver12++;
                if (m[5] !== undefined) dmWithTime++;
                if (m[7] !== undefined) dmWithSeconds++;
            }
        }
        if (n >= 200) break;   // a long column has told us what it is well before this
    }
    if (n < 2) return null;
    const hits = iso + ymd + dmyOrMdy;
    if (hits / n < 0.8) return null;
    // The column must agree on ONE shape: mixed ISO and slash dates are two columns' worth
    // of formats in one, and a single pattern would misparse one of them silently.
    const shapes = (iso > 0 ? 1 : 0) + (ymd > 0 ? 1 : 0) + (dmyOrMdy > 0 ? 1 : 0);
    if (shapes !== 1 || shapeConflict) return null;

    if (iso > 0) {
        // Time-of-day is part of the pattern only when EVERY dated value carries it; a
        // mixed column is read to the day, which every value supports.
        if (isoWithTime === iso) {
            return { pattern: isoWithSeconds === iso ? "%Y-%m-%dT%H:%M:%S" : "%Y-%m-%dT%H:%M", orderFrom: "iso" };
        }
        return { pattern: "%Y-%m-%d", orderFrom: "iso" };
    }
    if (ymd > 0) {
        return { pattern: `%Y${ymdSep}%m${ymdSep}%d`, orderFrom: "iso" };
    }
    // a/b/yyyy - settle the order. Values decide when they can; both directions claiming
    // is a column that is not one consistent date shape at all.
    if (firstOver12 > 0 && secondOver12 > 0) return null;
    let dayFirst: boolean;
    let orderFrom: TextDateDetection["orderFrom"];
    if (firstOver12 > 0) { dayFirst = true; orderFrom = "values"; }
    else if (secondOver12 > 0) { dayFirst = false; orderFrom = "values"; }
    else if (dmSep === ".") { dayFirst = true; orderFrom = "shape"; }
    else { dayFirst = !monthFirstLocale(locale); orderFrom = "locale"; }
    const date = dayFirst ? `%d${dmSep}%m${dmSep}%Y` : `%m${dmSep}%d${dmSep}%Y`;
    if (dmWithTime === dmyOrMdy) {
        return { pattern: date + (dmWithSeconds === dmyOrMdy ? " %H:%M:%S" : " %H:%M"), orderFrom };
    }
    return { pattern: date, orderFrom };
}

// A localized "<month> <year>" / "<year> <month>" period, using the SAME Intl month
// lookup the unshredder uses (Spanish "Ene 2024", German "Januar-2024", Polish "Luty 2024").
// The numeric TEMPORAL_PERIOD_RE already covers English + all-numeric forms.
function looksLikeLocalizedMonthPeriod(s: string, monthMap: Record<string, number> | null): boolean {
    if (!monthMap) return false;
    if (!/\b(?:19|20)\d{2}\b/.test(s)) return false;            // must carry a plausible year
    const rest = s.replace(/\b(?:19|20)\d{2}\b/g, "").replace(/[-/.,]/g, " ").trim();
    if (!rest) return false;
    const key = normalizeMonthKey(rest);
    return key.length > 0 && monthMap[key] !== undefined;
}

// ANOTHER LANGUAGE'S MONTH, BESIDE A YEAR, WITH NO LOCALE NAMED: `Januar 2024`, `enero de 2024`,
// `janvier 2024`, `январь 2024 г.`, `2024年1月`, `2024년 1월`. The month words of every supported language
// are one table (monthNames.ts), and a column is read in ONE language of it. Counted among the values
// the English pattern and the named locale missed, on the precedent the period codes below set:
//   - English month words (and the words English shares with the language) join the count but never
//     make one, so a column only English reads is decided exactly as before: the language must own at
//     least one month word English does not (`maj`, `okt`, `Januar`);
//   - and the column must show that language THREE DISTINCT month words, so `Pro 2024` and `Pro 2025`
//     (two product labels; `pro` is also a Croatian month abbreviation) are not a month axis;
//   - the language is decided on every value, the count is of the values still missed;
//   - the CJK marker form (`2024年1月`) needs no such company: a year, a number and 月 is a month.
function monthPeriodLabels(seen: readonly string[], missed: readonly string[]): number {
    const words = new Map<string, Set<string>>();       // every month word the language reads in the column
    const owned = new Map<string, Set<string>>();       // the ones English does not
    for (const v of seen) {
        const period = splitMonthPeriod(v);
        if (!period || "month" in period) continue;
        const readings = monthWordReadings(period.word);
        const english = readings.some(r => r.lang === "en");
        const key = normalizeMonthKey(period.word);
        for (const lang of new Set(readings.map(r => r.lang))) {
            if (lang === "en") continue;
            if (!words.has(lang)) { words.set(lang, new Set()); owned.set(lang, new Set()); }
            words.get(lang)!.add(key);
            if (!english) owned.get(lang)!.add(key);
        }
    }
    const candidates = [...words.keys()].filter(lang => words.get(lang)!.size >= 3 && owned.get(lang)!.size >= 1);
    let marked = 0;
    const perLanguage = new Map<string, number>(candidates.map(lang => [lang, 0]));
    for (const v of missed) {
        const period = splitMonthPeriod(v);
        if (!period) continue;
        if ("month" in period) { marked++; continue; }
        const readings = monthWordReadings(period.word);
        if (readings.length === 0) continue;
        const english = readings.some(r => r.lang === "en");
        for (const lang of candidates) {
            if (english || readings.some(r => r.lang === lang)) perLanguage.set(lang, perLanguage.get(lang)! + 1);
        }
    }
    return marked + Math.max(0, ...perLanguage.values());
}

// ANOTHER LANGUAGE'S QUARTER AND WEEK LABELS, BESIDE A YEAR (vocab/periodCodes.ts): `T1 2024`, `2024-K3`,
// `1er trimestre 2024`, `KW 12/2024`, `2024年第1四半期`, `3 кв. 2023`. Counted among the values the English
// period pattern missed, in the ONE language that reads the most of them. English labels the pattern
// never took (`Qtr 1 2024`) join that language's count but never make one on their own, so a column only
// English reads is decided exactly as before. A four-digit year is required, as the English pattern
// requires one: a bare `T1` is a tier as often as a quarter.
const HAS_FOUR_DIGIT_YEAR = /(?:19|20)[0-9]{2}/;

function localizedPeriodLabels(values: readonly string[]): number {
    const own = new Map<string, number>();
    let english = 0;
    for (const v of values) {
        if (!HAS_FOUR_DIGIT_YEAR.test(foldName(v))) continue;
        const langs = new Set(readPeriodCode(v)
            .filter(r => r.yearDigits === 4 && (r.grain === "quarter" || r.grain === "week"))
            .map(r => r.lang));
        if (langs.size === 0) continue;
        if (langs.has("en")) { english++; continue; }
        for (const l of langs) own.set(l, (own.get(l) ?? 0) + 1);
    }
    let best = 0;
    for (const count of own.values()) best = Math.max(best, count);
    return best > 0 ? best + english : 0;
}

export function classifyTemporal(args: {
    dataType: string; name: string; isMeasure: boolean; distinctCount: number;
    minNum?: number | null; maxNum?: number | null; sampleValues?: Iterable<string>;
    locale?: string;
}): boolean {
    const { dataType, name, isMeasure, distinctCount } = args;
    if (dataType === "DateTime") return true;
    if (isMeasure) return false;
    if (dataType === "Integer" || dataType === "Decimal") {
        const lo = args.minNum, hi = args.maxNum;
        const bothInt = lo != null && hi != null && Number.isFinite(lo) && Number.isFinite(hi)
            && Number.isInteger(lo) && Number.isInteger(hi) && hi >= lo;
        if (!bothInt) return false;

        // Year-as-integer within a plausible calendar window: a year-ish NAME (any language's
        // gate is weak, so ALSO...) OR a FULLY-CONSECUTIVE fill (distinct == span+1) which is a
        // year dimension whatever it's called — a real measure almost never occupies every
        // integer in its range. Name-independent path catches 'Jahr' / 'Año' / unnamed years.
        const inYearRange = lo >= 1900 && hi <= 2100;
        if (inYearRange && distinctCount >= 2 && hasYearName(name)) return true;
        if (inYearRange && distinctCount >= 3 && distinctCount === (hi - lo + 1)) return true;

        // Integer PERIOD KEYS: endpoints fit YYYYMM or YYYYMMDD, and (when we have the actual
        // cells) EVERY sampled value fits the same pattern — so a plain integer range that merely
        // overlaps the key window can't masquerade as one.
        const endpointsYyyymm = isYyyymm(lo) && isYyyymm(hi);
        const endpointsYyyymmdd = isYyyymmdd(lo) && isYyyymmdd(hi);
        if (endpointsYyyymm || endpointsYyyymmdd) {
            if (!args.sampleValues) return true;   // no cells to verify → trust the endpoints (server parity)
            let n = 0, ok = 0;
            for (const v of args.sampleValues) {
                if (v == null || v === "") continue;
                n++;
                const num = Number(String(v).trim());
                if (Number.isFinite(num) && (endpointsYyyymm ? isYyyymm(num) : isYyyymmdd(num))) ok++;
                if (n >= 60) break;
            }
            if (n >= 2 && ok === n) return true;
        }
        return false;
    }
    // String / categorical: most distinct values look like calendar periods — numeric forms
    // (2024-Q1, 2024-01, 202401, Jan 2024) OR localized month-name periods for the report locale.
    if (args.sampleValues) {
        const monthMap = args.locale ? monthLookupFor(args.locale) : null;
        let n = 0, hit = 0;
        const seen: string[] = [];
        const missed: string[] = [];
        for (const v of args.sampleValues) {
            if (v == null || v === "") continue;
            n++;
            const s = String(v).trim();
            seen.push(s);
            if (TEMPORAL_PERIOD_RE.test(s) || looksLikeLocalizedMonthPeriod(s, monthMap)) hit++;
            else missed.push(s);
            if (n >= 60) break;
        }
        if (n >= 2 && hit / n >= 0.8) return true;
        if (n >= 2 && (hit + localizedPeriodLabels(missed) + monthPeriodLabels(seen, missed)) / n >= 0.8) return true;
        // FULL DATES AS TEXT (2026-08-19) - "2024-03-15", "15/03/2024". The period regex is
        // for periods; a day-level date stored as a string is a time axis too, and the
        // commonest way a real date arrives untyped. Same 80% floor, same sample.
        if (detectTextDatePattern(seen, args.locale) !== null) return true;
    }
    return false;
}

export type Additivity = "additive" | "part_of_whole" | "intensive_rate" | "unknown";

// Parse the host's chosen aggregation out of the DELIVERED measure name. When a
// column is dropped into the Values well, Power BI applies a default summarize
// and prefixes the name ("Sum of Revenue", "Average of Margin", "Count of Id").
// That prefix is the author/host's aggregation DECISION surfaced in the name —
// a real signal, not a semantic guess. Explicit DAX measures arrive WITHOUT a
// prefix (already scalar) → returns null and the caller heuristic takes over.
export function hostAggHint(name: string): "sum" | "avg" | "count" | "min" | "max" | null {
    const n = foldAccents((name || "").trim().toLowerCase());
    if (n.startsWith("sum ") || n.startsWith("total ")) return "sum";
    if (n.startsWith("average ") || n.startsWith("avg. ")) return "avg";
    if (n.startsWith("count ") || n.startsWith("distinct count ") || n.startsWith("count (distinct) ")) return "count";
    if (n.startsWith("min ") || n.startsWith("minimum ")) return "min";
    if (n.startsWith("max ") || n.startsWith("maximum ")) return "max";
    // THE SAME DECISION, WRITTEN IN THE MODEL'S LANGUAGE (2026-09-12). A localized
    // AVERAGE prefix is the strongest evidence this file has that a quantity is already a mean:
    // it routes straight to intensive_rate below, where a name token only reaches the server's
    // fallback. `Media de <metric>` is a real name from that corpus and had neither. The labels, and
    // the aggregation each one names, are data in aggregation.ts (LOCALIZED_AGG_KINDS), and a host that
    // writes its label after the name (`Amount osszege`) is read there too.
    return localizedHostAggHint(name);
}

// Classify a MEASURE column's additivity from the REAL data + the host's
// aggregation hint. Pure (rows + indices in, enum out). The part_of_whole test
// is GROUND TRUTH: a share/% of total is exactly a measure whose parts sum to a
// CONSTANT whole (1 or 100) under grouping — additive measures sum to group
// totals that VARY with group size, independent rates sum to neither. The
// additive-vs-intensive split is best-effort (host agg hint primary, range
// fallback). Conservative on partial loads: the constant-whole test simply
// fails to confirm (→ falls to additive/intensive), it does not false-confirm,
// so no hard load-complete gate is needed here.
export function classifyAdditivity(args: {
    rows: any[];
    measureColIdx: number;
    measureName: string;
    // Non-measure columns (potential series / partition dimensions).
    candidateDims: { idx: number; distinct: number; name: string }[];
    minNum: number | null;
    maxNum: number | null;
    // Host metadata: DataViewMetadataColumn.discourageAggregationAcrossGroups —
    // the model marked this measure non-summable (a ratio / average / model
    // measure). Authoritative intensive signal; checked AFTER the part-of-whole
    // data test (a share is discourageAgg too but DOES stack to 100%), BEFORE the
    // name-prefix heuristic. Closes the explicit-DAX-measure gap that otherwise
    // ships as "unknown".
    discourageAgg?: boolean;
}): { additivity: Additivity; partOfWholeDim?: string } {
    const { rows, measureColIdx, measureName, candidateDims, minNum, maxNum, discourageAgg } = args;

    // --- part_of_whole test (ground truth) ---
    // For each candidate series dim C, group rows by ALL OTHER non-measure dims
    // and sum the measure across C within each group. If those per-group sums
    // cluster on a constant whole (100 or 1) across >=90% of multi-C-level
    // groups, the measure is a part-of-whole partitioned by C.
    const SERIES_CARD_CAP = 100;   // C must look like a series, not an ID
    const TOL_FRAC = 0.01;         // within 1% of the whole
    const SEP = "\x01";
    for (const c of candidateDims) {
        if (c.distinct < 2 || c.distinct > SERIES_CARD_CAP) continue;
        const otherDims = candidateDims.filter(d => d.idx !== c.idx).map(d => d.idx);
        const groups = new Map<string, { sum: number; cset: Set<string> }>();
        for (const row of rows) {
            const mv = row[measureColIdx];
            if (typeof mv !== "number" || !Number.isFinite(mv)) continue;
            const key = otherDims.length ? otherDims.map(di => String(row[di])).join(SEP) : "";
            let g = groups.get(key);
            if (!g) { g = { sum: 0, cset: new Set<string>() }; groups.set(key, g); }
            g.sum += mv;
            g.cset.add(String(row[c.idx]));
        }
        let n100 = 0, n1 = 0, tot = 0;
        for (const g of groups.values()) {
            if (g.cset.size < 2) continue;   // need multiple C-levels to be a "whole"
            tot++;
            if (Math.abs(g.sum - 100) <= 100 * TOL_FRAC) n100++;
            else if (Math.abs(g.sum - 1) <= 1 * TOL_FRAC) n1++;
        }
        if (tot >= 2) {
            if (n100 / tot >= 0.9 || n1 / tot >= 0.9) {
                return { additivity: "part_of_whole", partOfWholeDim: c.name };
            }
        }
    }

    // Host metadata says don't aggregate this across groups (ratio / average /
    // non-summable model measure) AND it isn't a part-of-whole share → intensive.
    if (discourageAgg) return { additivity: "intensive_rate" };

    // --- additive vs intensive_rate (proxy) ---
    const agg = hostAggHint(measureName);
    // avg/min/max are a DELIBERATE aggregation choice → real evidence the quantity is
    // intensive. Assert it.
    if (agg === "avg" || agg === "min" || agg === "max") return { additivity: "intensive_rate" };
    // sum/count are NOT evidence: Power BI applies Sum BY DEFAULT to every numeric column
    // dropped in a measure well, so "Sum of LatencyMs" tells us what the host did, not what
    // the quantity is. Asserting "additive" here made a default outrank the one real signal
    // about the quantity — its NAME — because the server trusts a client flag over its own
    // name test (observed: latency stayed stackable, so Streamgraph ranked #1 on a
    // measure nobody would ever total). Return "unknown" and let the server decide: it owns
    // the intensive-name list, so there is no second copy here to drift out of sync, and its
    // fallback still lands on Additive for the ordinary "Sum of Revenue" case — identical
    // behaviour everywhere except where the name says otherwise. (2026-08-08)
    if (agg === "count") return { additivity: "additive" };   // COUNT of rows is additive by construction
    if (agg === "sum") return { additivity: "unknown" };
    // Bare DAX measure (no host prefix): a value range pinned to [0,1] is almost
    // certainly a rate/proportion → intensive. OTHERWISE we are NOT confident
    // additive-vs-intensive from data alone (a 0-100 column could be a count OR a
    // percentage), so return "unknown" and let the SERVER decide via its name
    // regex. That keeps the genesis backstop intact — e.g. a bare "UptimePct"
    // (0-100, no agg prefix) stays unknown here so the server's regex flags it
    // intensive, instead of us wrongly asserting "additive" and letting it be
    // summed/stacked.
    if (minNum != null && maxNum != null && Number.isFinite(minNum) && Number.isFinite(maxNum)
        && minNum >= 0 && maxNum <= 1.0001 && maxNum > 0) {
        return { additivity: "intensive_rate" };
    }
    return { additivity: "unknown" };
}

// Classify ONE numeric (Integer/Decimal) column. `distinct` is the count of
// distinct NON-BLANK values; `nonblank` the count of non-blank rows; `prec` the
// max decimal precision seen; `minval`/`maxval` the numeric extent. Pure.
export function classifyNumericValueNature(i: {
    dataType: string; isMeasure: boolean; name: string;
    distinct: number; nonblank: number; prec: number;
    maxval: number; minval: number;
    /** The measure-inference (promotion) path sets this. Rule (b) reads a DENSE RUN OF WHOLE NUMBERS as an ordered
     *  axis; its density test (distinct / (max - min + 1)) means nothing for fractional values, so on this path a
     *  column holding any fractional value (prec > 0) is not an axis by rule (b) and falls through to rule (d).
     *  Every other caller leaves it unset, so the nature stamped on every column - and on every bound measure - is
     *  exactly as before. */
    ordinalNeedsWholeNumbers?: boolean;
}): ValueNature {
    const { dataType, isMeasure, name, distinct, nonblank, prec, maxval, minval } = i;
    const span = maxval - minval + 1;
    const density = span > 0 ? distinct / span : 1;        // consecutiveness (axis-vs-code only)
    const ratio = nonblank > 0 ? distinct / nonblank : 0;  // uniqueness (continuity backbone)
    const fractional = dataType === "Decimal" || prec > 0;

    // (a) Identifiers are NOMINAL regardless of cardinality - unless the host AGGREGATED the column into a
    //     measure ("Count of OrderID", an ID column dropped in a value well, "Contagem de ID do Pedido"): the
    //     host summed or counted it, so what arrives is a quantity whatever the name ends in. Stamped
    //     Categorical, it counted as no number at all and a year column stood in for it (2026-10-04).
    if (!isMeasure && isIdentifierName(name)) return "Categorical";

    // (b) Ordered numeric AXIS: an ordinal-friendly name at axis scale, or a
    //     value range that reads as calendar years / a small 0..N level scale,
    //     when the integers are densely consecutive. Only ever yields Ordinal
    //     (continuous-like downstream), so it can't demote a real measure.
    if (density >= CONTIGUOUS_DENSITY && !(i.ordinalNeedsWholeNumbers && prec > 0)) {
        if (isOrdinalFriendlyName(name) && distinct <= ORDINAL_AXIS_MAX_DISTINCT) return "Ordinal";
        if (minval >= ORDINAL_YEAR_MIN && maxval <= ORDINAL_YEAR_MAX) return "Ordinal";
        if (minval >= ORDINAL_SMALL_MIN && maxval <= ORDINAL_SMALL_MAX) return "Ordinal";
    }

    // (c) A bound MEASURE is a measured quantity → Continuous. Role is a strong
    //     signal when PRESENT; its absence must NOT force categorical.
    if (isMeasure) return "Continuous";

    // (c2) A CONTIGUOUS RUN OF WHOLE NUMBERS, EACH VALUE ONCE, is a list of codes, not a measured quantity: a supplier or
    //      store numbered 1..N bound as a field arrives one row per code, so its uniqueness ratio is 1.0 and rule (d) below
    //      would call it Continuous - and the measure inference would turn the only category into a second measure,
    //      leaving no category to chart by. Names and ranges that read as an ordered axis (Year, Rank, Age, 0..20) were
    //      answered by rule (b) above, identifier names by rule (a), a bound measure by rule (c). Whole numbers only: a
    //      Decimal-typed column is left to rule (d).
    if (!fractional
        && Number.isFinite(span)
        && distinct > DISCRETE_NUMERIC_MAX_DISTINCT
        && distinct === nonblank
        && span === distinct) {
        return "Categorical";
    }

    // (d) NON-measure numeric → classify by DATA SHAPE (never range-density):
    //     more than a handful of distinct values AND (fractional, OR large in
    //     absolute count, OR mostly-unique) → a measured quantity.
    if (distinct > DISCRETE_NUMERIC_MAX_DISTINCT
        && (fractional || distinct >= CONTINUOUS_ABS_DISTINCT || ratio >= CONTINUOUS_DISTINCT_RATIO)) {
        return "Continuous";
    }

    // (d2) A SMALL TABLE'S OWN NUMBERS (2026-11-23). Rule (d) needs more than twelve distinct values, and a table with twelve rows
    //      or fewer can never have them, so a six-row Region + Attainment bound unsummarised stamped Attainment Categorical and the
    //      server refused every chart that needs a number ("Attainment is a category field"). What still tells a quantity from a
    //      code at this size: nearly every row has its OWN value, and the values are not a run of consecutive whole numbers (store
    //      101..106 is a list of codes; rule (c2) answers the same question above twelve). Bins repeat, so they fail the ratio and
    //      stay categories; a large table with a handful of values has a ratio near zero, so it never reaches here. Whole numbers
    //      that read as years or carry an ordered-axis name are left alone: a sparse 2015/2018/2024 skips rule (b)'s dense-run test
    //      and would otherwise be promoted and summed.
    if (distinct >= SMALL_SET_MIN_VALUES
        && ratio >= SMALL_SET_OWN_VALUE_RATIO
        && (fractional
            || (density < CONTIGUOUS_DENSITY
                && !isOrdinalFriendlyName(name)
                && !(minval >= ORDINAL_YEAR_MIN && maxval <= ORDINAL_YEAR_MAX)))) {
        return "Continuous";
    }
    // Otherwise a small / heavily-repeated set of numeric codes → discrete nominal.
    return "Categorical";
}

/** A measure that counts its column (`Count of Customer ID`, `Anzahl von Kundennummer`) holds counts, not identifiers. */
function countsItsValues(col: LLMColumnWithValue): boolean {
    return /count/i.test(col.hostAggregation ?? "") || /^\s*(?:distinct|count|number\s+of)\b/i.test(col.name ?? "")
        || localizedHostAggHint(col.name) === "count";
}

/**
 * THE MEASURE-INFERENCE VERDICT for one column - the one rule both the stats pass and inferredMeasureFlags use, so a
 * host that renders without profiling hands its code the same flags the shape carried. A column already a measure,
 * one the caller declared a dimension, and anything but an Integer/Decimal are never promoted.
 */
export function promotesToMeasure(col: LLMColumnWithValue, declaredDimension: boolean,
    s: { distinct: number; nonblank: number; prec: number; minval: unknown; maxval: unknown }): boolean {
    if (!col || col.isMeasure || declaredDimension) return false;
    if (col.dataType !== "Integer" && col.dataType !== "Decimal") return false;
    return classifyNumericValueNature({
        dataType: col.dataType, isMeasure: false, name: col.name,
        distinct: s.distinct, nonblank: s.nonblank, prec: s.prec,
        maxval: typeof s.maxval === "number" ? s.maxval : 0, minval: typeof s.minval === "number" ? s.minval : 0,
        // A fractional column is not a consecutive-integer axis (rule (b)), so it can be promoted.
        ordinalNeedsWholeNumbers: true,
    }) === "Continuous";
}

export interface IValueCollection {
    addRow(colvals: any[], originalIdx?: number): boolean;
    setColumns(cols: LLMColumnWithValue[]): void;
    reset(): void;
    getRowCount(): number;
    getLeafCardinality(): number;
    getGeoExtent(): { pctUsa: number, pctNa: number, latP5: number, latP95: number,
                      lonP5: number, lonP95: number, n: number } | null;
    getCSVAsync(forSample: boolean): Promise<string>;
    getCSVHeaderLine(): string;
    getColumnsWithStats(privacyLevel: string, locale?: string): LLMColumnWithValue[];
    getColumns(): LLMColumnWithValue[];
    inferredMeasureFlags?(): readonly boolean[];
    toObjectArray(): Record<string, any>[];
    // Returns the original dataView.table row index for the i-th accumulated row,
    // or -1 if no original index was supplied. Used to build per-row Power BI
    // SelectionIds for cross-filter / drill-through on interactive renderers.
    getOriginalRowIndex(i: number): number;
    // ON THE INTERFACE because the HOST is who sets it, and a host holds this type rather than
    // the class (2026-09-04). See the field on IndexedText for what it does and when to set it;
    // optional so an existing implementer stays valid.
    emitLegacyAggAliases?: boolean;
    // The host's Date cells are the reader's LOCAL wall clock. See the field on IndexedText. Optional so an existing
    // implementer stays valid.
    dateCellsAreLocalWallClock?: boolean;
    // A COLUMN'S SECOND NAME, for cached code (2026-09-17). See ColumnNameAlias and the methods of
    // the same names on IndexedText. Optional for the same reason as the field above.
    setHostQueryNames?(names: ReadonlyArray<string | null | undefined> | null | undefined): void;
    aliasesForCode?(code: string | null | undefined): ColumnNameAlias[];
    armAliasesForCode?(code: string | null | undefined): ColumnNameAlias[];
    getArmedAliases?(): ColumnNameAlias[];
    setGenerationColumns?(cols: ReadonlyArray<{ n: string; q: string }> | null | undefined): void;
}

/**
 * A second name a column answers to, for chart code that was generated against it.
 *
 * Two causes, and both concern FROZEN code - a chart saved in a report and re-rendered against
 * freshly measured data:
 *  - `doubled-agg-prefix`: the engine renamed the column (`Sum of Sum of Revenue` became
 *    `Sum of Revenue`, see setColumns) and the code still reads the host's original name.
 *  - `english-implicit-agg`: the host named an automatic aggregation in the viewer's language
 *    (`Suma de Volume`) and the code, generated in an English session, reads `Sum of Volume`. The
 *    English name is recomposed from the column's query name (englishImplicitAggNames).
 *  - `stored-query-name`: the host named the column differently for the session that generated the code (any language), and
 *    the host kept, with the saved chart, the name and query name each column had then (setGenerationColumns). A stored name
 *    whose query name is a live column's query name answers for that column. Excel and MCP hosts never rename a column per
 *    viewer and send no query names, so they never arm one.
 */
export interface ColumnNameAlias {
    /** The column's name as the dataset carries it now. */
    name: string;
    /** The other name the code reads it by. */
    alias: string;
    reason: "doubled-agg-prefix" | "english-implicit-agg" | "stored-query-name" | "reassembled-date-source-field";
}

/**
 * A CATEGORY DOES NOT END IN A SPACE (2026-09-24). `'Student Rush '` and `'Student Rush'` are two grouping keys to
 * every chart, so one category was split in two and the smaller half pooled into an 'Other' of one member. Excel,
 * MCP and React already trim at ingest (ingest's convert, the MCP csvAdapter); the Power BI visual handed its matrix
 * values through untouched. This is the one seam every host's rows pass, and both the shape (getColumnsWithStats)
 * and the rows the chart reads (toObjectArray, getCSVAsync) are built from what it stores - so a trim here reaches
 * them together.
 *
 * Strings only, and only their leading and trailing whitespace: a blank stays a blank (never null), so code that
 * reads "" keeps reading it. The row's array is copied only when a cell actually changes. Cross-filter is untouched:
 * `data-row-idx` carries row indices, and the visual's group identities come from the matrix values, not from here.
 */
export function trimmedCells(colvals: any[]): any[] {
    let out: any[] | null = null;
    for (let i = 0; i < colvals.length; i++) {
        const v = colvals[i];
        if (typeof v !== "string" || v.length === 0) continue;
        const t = v.trim();
        if (t.length === v.length) continue;
        if (!out) out = colvals.slice();
        out[i] = t;
    }
    return out || colvals;
}

// A second name armed for one column: the live name it was armed for, the alias, whether the alias takes the column's CSV
// header slot, and which source proposed it (see ColumnNameAlias).
type ArmedNameAlias = { name: string; alias: string; headerName: boolean; reason: "english-implicit-agg" | "stored-query-name" | "reassembled-date-source-field" };

export class IndexedText implements IValueCollection {
    private _computedStatsForLevel: string = null;
    private _cols: LLMColumnWithValue[] = [];
    private _rows: any[][] = [];
    private _origIndices: number[] = [];
    private _rowHashes: Set<number> = new Set<number>();
    // The host's query name per column, parallel to _cols. HOST-SIDE ONLY: a query name spells the
    // model's table, which the shape has never carried, so it lives here and not on the column
    // objects the wire serialises.
    private _hostQueryNames: (string | null)[] = [];
    // English aliases armed for the code about to render: column index -> the live name it was
    // armed for and the alias. `headerName` is false when the same code ALSO reads the column's
    // live name, so the one positional CSV header slot keeps the live name.
    private _englishAliases: Map<number, ArmedNameAlias> = new Map();
    // The name and query name each column had when the code about to render was generated (GenerationColumns.c), from the host.
    private _generationColumns: { n: string; q: string }[] = [];
    private _generationColumnsSig = "[]";
    // Columns whose dimension role the CALLER stated (see declareDimensions). Keyed by the column
    // object, not its name or position: setColumns may rename a column (the doubled-prefix
    // collapse) and a later setColumns brings new objects, which are rightly not declared.
    private _declaredDimensions: WeakSet<LLMColumnWithValue> = new WeakSet();
    // The columns whose own numbers the last stats pass kept with the data (withholdNumbers), so a sample row masks them too.
    private _withheldCols: Set<LLMColumnWithValue> = new Set();
    // inferredMeasureFlags() result; null until asked and again whenever rows, columns or declarations change.
    private _inferredMeasureFlags: readonly boolean[] | null = null;
    // Each column's own fields as the host set them, taken just before the first stats pass wrote to it, and the keys
    // that pass added. A re-measure (rows appended, or invalidateStats) puts the column back to the first and drops the
    // second before measuring again, so a flag the earlier pass set on fewer rows cannot survive into the new profile.
    // Keys a host adds AFTER the stats pass (ingest's modelFormat / modelDesc) are in neither list and are kept.
    private _preStatsFields: (Record<string, unknown> | null)[] | null = null;
    private _statsAddedKeys: string[][] | null = null;

    /**
     * Collapse value-identical rows on addRow. DEFAULT TRUE — the long-standing behaviour,
     * and the right one for shape measurement. See addRow for when to turn it off.
     *
     * A public field rather than a constructor argument so it stays additive: existing
     * callers construct IndexedText with no arguments and are unaffected.
     */
    public dedupRows: boolean = true;

    /**
     * Tell columns that arrive with the same name apart (see setColumns). DEFAULT TRUE. A host may turn it off for a source
     * whose repeated names are the layout's own wording and are resolved before charting.
     */
    public tellApartNames: boolean = true;
    // The renames setColumns made to tell repeated names apart, for the host's log. Reset by every setColumns and reset().
    private _renamedRepeats: Array<{ index: number; from: string; to: string }> = [];

    /** Which columns setColumns renamed because their name repeated an earlier column's (index, old name, new name). */
    public getRenamedRepeats(): ReadonlyArray<{ index: number; from: string; to: string }> { return this._renamedRepeats; }

    /**
     * ALSO key each row by the host's ORIGINAL column name, for columns the doubled-prefix
     * collapse renamed (see setColumns). OFF by default, and it must stay off for anything
     * freshly generated: the shape carries only the collapsed name, so new code asks for that,
     * and a second key would show up as a duplicate column in anything that walks the row (a
     * pandas DataFrame built from the dataset, most obviously).
     *
     * A host turns it on for ONE reason — it is about to re-render code that was generated
     * BEFORE the collapse existed and that therefore reads `row["Sum of Sum of Revenue"]`.
     * `codeNeedsLegacyAggNames` answers that question from the code text, and charts in exactly
     * that state were measured to exist before this shipped (2026-09-04). Self-retiring:
     * regenerating any one of them stops the flag ever being set for it again.
     */
    public emitLegacyAggAliases: boolean = false;

    /**
     * THE READER'S "DERIVE PROVINCES" SETTING (default on). Off, a province map is offered only on a real province
     * column: no city column is measured for how it rolls up to provinces, and coordinates are not offered for placing
     * by province, so the server, which reads those figures, offers nothing that rests on a derivation. Province
     * columns are still recognized either way. Set before the first getColumnsWithStats.
     */
    public deriveProvinces: boolean = true;

    /**
     * SET BY A HOST WHOSE DATE CELLS ARE THE READER'S LOCAL WALL CLOCK (a Power BI date-time field). When on, every date
     * column that carries a time of day (datesCarryTimeOfDay over the whole column) is profiled - bounds, distinct keys,
     * cadence - and written to CSV at its UTC wall clock (utcWallClock), so what the server reads names the reader's own
     * times. The rows themselves are untouched: toObjectArray still hands out the host's Dates, and each renderer decides
     * (chart-host's payload option localWallClock, gated on whether the chart reads local time). Whole-day columns are never
     * affected. Off by default: a host that builds Dates in UTC (Excel serials) must leave it off.
     */
    public dateCellsAreLocalWallClock: boolean = false;

    // The column indexes dateCellsAreLocalWallClock re-anchors, recomputed per call (one pass per date column).
    private wallClockColumnIndexes(): Set<number> {
        const out = new Set<number>();
        if (!this.dateCellsAreLocalWallClock || !this._cols) return out;
        for (let c = 0; c < this._cols.length; c++) {
            const col = this._cols[c];
            if (!col || !/date|time/i.test(String(col.dataType ?? ""))) continue;
            if (datesCarryTimeOfDay(this._rows.map(r => r[c]))) out.add(c);
        }
        return out;
    }

    private STR(v: any): string {
        if (v === null || v === undefined) {
            return "";
        }
        // A Date's toString() is "Thu Mar 14 2024 17:00:00 GMT-0700 (Pacific Daylight Time)":
        // the machine's locale, its timezone name, and a day that is wrong west of Greenwich.
        // That string was the distinct-value MAP KEY, so it became topCategoryValues, avgLength
        // and the sample every detector was handed. A whole-day Date keys by its calendar day;
        // anything else by its ISO instant. Both read the same on every machine.
        if (v instanceof Date) {
            return this.wholeDayIso(v) ?? (isNaN(v.getTime()) ? "" : v.toISOString());
        }
        return v.toString();
    }

    private getPrecision(value: number): number {
        if (!isFinite(value)) return 0;
        const valueStr = value.toString();
        const decimalPart = valueStr.split('.')[1];
        return decimalPart ? decimalPart.length : 0;
    }

    public getColumns(): LLMColumnWithValue[] {
        return this._cols;
    }

    /**
     * Which columns are measures as the shape would say - the flags the stats pass ends with - WITHOUT running that pass and
     * without changing any column. A host that renders code generated against the shape (and has not profiled since its
     * data was last indexed) reads this to hand the code the flags it was written for. One scan of the numeric columns
     * not already measures; cached until rows or columns change.
     */
    public inferredMeasureFlags(): readonly boolean[] {
        if (this._inferredMeasureFlags) return this._inferredMeasureFlags;
        const out = this._cols.map(c => !!(c && c.isMeasure));
        this._cols.forEach((col, cidx) => {
            if (!col || col.isMeasure || this._declaredDimensions.has(col)) return;
            if (col.dataType !== "Integer" && col.dataType !== "Decimal") return;
            // The scan mirrors the stats loop's own reads (STR(val) != "" for blank, the distinct key is STR(val),
            // min/max over the raw values, precision for Decimal only): that is what keeps the two verdicts equal.
            const vals = new Set<string>();
            let nonblank = 0, prec = 0;
            let minval: any = null, maxval: any = null;
            for (const row of this._rows) {
                const val = row[cidx];
                const strVal = this.STR(val);
                if (strVal == "") continue;
                vals.add(strVal);
                nonblank++;
                if (minval === null || val < minval) minval = val;
                if (maxval === null || val > maxval) maxval = val;
                if (col.dataType == "Decimal") { const dp = this.getPrecision(val); if (dp > prec) prec = dp; }
            }
            out[cidx] = promotesToMeasure(col, false, { distinct: vals.size, nonblank, prec, minval, maxval });
        });
        // Frozen: the same array is handed to every caller until the index changes, so one caller's write must not reach the next.
        Object.freeze(out);
        this._inferredMeasureFlags = out;
        return out;
    }

    /**
     * Mark columns as dimensions BY DECLARATION, so measure inference in getColumnsWithStats
     * never promotes them. Pass the same objects given to setColumns, before the stats pass.
     *
     * A column arriving isMeasure=false says nothing on its own: a host that drops a whole table
     * into one binding hands its quantities over the same way, and inference exists to catch
     * those. A caller that NAMES a column a dimension has said something the values cannot
     * overrule - latitude in a lanes table is continuous and still not a quantity. ingest()
     * calls this for its `dimensions` option; a host that never calls it is unaffected.
     */
    public declareDimensions(cols: Iterable<LLMColumnWithValue>): void {
        this._inferredMeasureFlags = null;
        for (const c of cols) if (c) this._declaredDimensions.add(c);
    }

    /**
     * The calendar day a WHOLE-DAY Date stands for, as "YYYY-MM-DD" - or null when the Date
     * carries a real time of day.
     *
     * THE RULE ITSELF NOW LIVES IN `util.wholeDayIso`, and this is a thin delegate rather than a
     * second copy (2026-09-09). It moved because chart-host's selection card has to answer the
     * same question - which clock does this Date print on - to render a date the way its source
     * renders it, and a rule this subtle kept in two places disagrees the first time either is
     * touched. The delegate stays so this class's own call sites, and the reasoning attached to
     * them, do not have to change.
     */
    private wholeDayIso(date: any): string | null {
        return wholeDayIso(date);
    }

    private hasTimeComponent(date: any): boolean {
        if (!(date instanceof Date) || isNaN(date.getTime())) {
            return false;
        }
        return this.wholeDayIso(date) === null;
    }

    public getColumnsWithStats(privacyLevel: string, locale?: string): LLMColumnWithValue[] {
        if (this._computedStatsForLevel == privacyLevel) {
            return this._cols;
        }
        // A RE-MEASURE STARTS FROM THE HOST'S COLUMNS, not from what the last pass wrote (see _preStatsFields).
        if (this._preStatsFields && this._statsAddedKeys && this._preStatsFields.length === this._cols.length) {
            this._cols.forEach((col, i) => {
                const before = this._preStatsFields![i];
                if (!col || !before) return;
                for (const k of this._statsAddedKeys![i] ?? []) delete (col as any)[k];
                for (const k of Object.keys(before)) (col as any)[k] = before[k];
            });
        } else {
            this._preStatsFields = this._cols.map(c => (c ? { ...(c as any) } : null));
        }
        // The keys each column holds as this pass starts: whatever the pass adds beyond them is the pass's own.
        const keysAtStart = this._cols.map(c => new Set(c ? Object.keys(c) : []));
        // `locale` (host.locale) is stable per session, so it isn't part of the cache key —
        // it only steers classifyTemporal's localized month-name matching below.

        // Compute stats based on the privacy level
        let cidx = 0;
        const pl = parseInt(privacyLevel);
        const wallClock = this.wallClockColumnIndexes();
        // Per-column distinct value-sets, captured during the loop for the
        // cross-column overlap pass below (null for measures / high-cardinality).
        const colValueSets: (Set<string> | null)[] = [];
        // Per column: how many distinct non-blank values, and the two of them when there are exactly two.
        const colDistinct: number[] = [];
        const colTwoValues: (readonly [string, string] | null)[] = [];
        // The columns whose own numbers stay with the data (withholdNumbers).
        const somebodys: { col: LLMColumnWithValue; distinct: number; nonblank: number }[] = [];
        for (const col of this._cols) {
            const declaredMeasure = col.isMeasure;
            const vals = new Map<string, number>();
            const arr: any[] = [];
            let datalen = 0;
            let nonblank = 0;
            let prec = 0;
            let minval: any = null;
            let maxval: any = null;
            let sumval: number = null;
            let hastime = false;
            // Sorted-direction tracking (Tier 1 shape signal, 2026-05-21).
            // Walk consecutive non-blank values across raw row order. Both
            // monoAsc and monoDesc start true; the first counter-evidence
            // for each flips it false. After the scan: both true (all
            // equal) → "none"; only monoAsc → "asc"; only monoDesc → "desc";
            // both false → "none". String comparisons use < / > naturally.
            let monoAsc = true;
            let monoDesc = true;
            let prevForOrder: any = null;
            let sawPrev = false;
            const anchor = wallClock.has(cidx);
            for (const row of this._rows) {
                const raw = row[cidx];
                const val = anchor && raw instanceof Date ? utcWallClock(raw) : raw;
                const strVal = this.STR(val);
                if (strVal != "") {
                    datalen += strVal.length;
                    vals.set(strVal, (vals.get(strVal) || 0) + 1);
                    nonblank++;
                    if (col.dataType == "Integer" || col.dataType == "Decimal" || col.dataType == "DateTime") {
                        if (minval === null || val < minval) {
                            minval = val;
                        }
                        if (maxval === null || val > maxval) {
                            maxval = val;
                        }
                        if (col.dataType == "Integer" || col.dataType == "Decimal") {
                            if (sumval === null) {
                                sumval = val;
                            } else {
                                sumval += val;
                            }
                            if (col.dataType == "Decimal") {
                                const dp = this.getPrecision(val);
                                if (dp > prec) {
                                    prec = dp;
                                }
                            }
                            arr.push(val);
                        } else {
                            hastime = hastime || this.hasTimeComponent(val);
                        }
                    }
                    // Order tracking — uses raw `val` comparison (works for
                    // numbers, strings, and DateTime). Equal-to-prev is
                    // neutral (keeps both flags alive).
                    if (sawPrev) {
                        if (val < prevForOrder) monoAsc = false;
                        else if (val > prevForOrder) monoDesc = false;
                    }
                    prevForOrder = val;
                    sawPrev = true;
                }
            }
            // Resolve sortedDirection. Skip the assignment when fewer than
            // 3 non-blank rows — the signal is too weak to be meaningful.
            if (nonblank >= 3) {
                if (monoAsc && !monoDesc) col.sortedDirection = "asc";
                else if (monoDesc && !monoAsc) col.sortedDirection = "desc";
                else col.sortedDirection = "none";
            }
            // Modal share — fraction of non-blank rows in the most-common
            // categorical value. Detects dominance patterns. Only meaningful
            // when there ARE categories (non-measure, distinct < total).
            if (nonblank > 0 && vals.size > 0 && !col.isMeasure) {
                let topCount = 0; let minCount = Number.MAX_SAFE_INTEGER;
                for (const v of vals.values()) {
                    if (v > topCount) topCount = v;
                    if (v < minCount) minCount = v;
                }
                col.modalShare = topCount / nonblank;
                // smallest value's row count: the sparsest group a single-categorical
                // box/violin split would draw (pairs use minCellCount). 2026-06-20
                col.minGroupCount = minCount === Number.MAX_SAFE_INTEGER ? null : minCount;
                // BINARY-OUTCOME FLAG (2026-06-20): a 2-value boolean-ish categorical
                // (true/false, yes/no, 0/1) — or a 2-value column with an outcome NAME.
                // Lets the server KNOW the column is a binary OUTCOME so it can refuse
                // the circular pattern (split/facet by it AND colour by a rate OF it →
                // within-cell rate is 100%/0%; the 1978/2012 default-rate heatmap bug).
                if (vals.size === 2) {
                    const ks = [...vals.keys()].map(k => STR(k).trim().toLowerCase()).sort();
                    const boolPairs = [["false", "true"], ["no", "yes"], ["n", "y"], ["0", "1"], ["f", "t"]];
                    const valuesBoolean = boolPairs.some(p => ks[0] === p[0] && ks[1] === p[1]);
                    if (valuesBoolean || nameReadsAsOutcome(col.name)) col.isBinaryFlag = true;
                }
            } else if (col.isMeasure && (col.dataType === "Integer" || col.dataType === "Decimal")
                && vals.size === 2 && vals.has("0") && vals.has("1")) {
                // A 0/1 MEASURE (2026-10-09): the total of a flag at case grain (Sum of Churned) is the
                // outcome column of a table whose rows are cases, and the dimension arm above never sees it.
                // The non-blank values are exactly 0 and 1; a measure of 0, 1 and 2 is a count, not a flag.
                col.isBinaryFlag = true;
            }
            if (col.dataType == "DateTime") {
                col.dateWithTime = hastime;
                // A clock reading with no date (models.ts timeOfDayOnly). Set only when true, so every other column's profile
                // is unchanged on the wire.
                if (hastime && datesAreTimeOfDayOnly(anchor ? this._rows.map(r => r[cidx] instanceof Date ? utcWallClock(r[cidx]) : r[cidx])
                                                            : this._rows.map(r => r[cidx]))) col.timeOfDayOnly = true;
                else delete col.timeOfDayOnly;
            }
            // Temporal-axis flag from the ACTUAL values (year-int / period strings /
            // DateTime). Ships a boolean only; vals holds the distinct value labels.
            col.isTemporal = classifyTemporal({
                dataType: col.dataType, name: col.name, isMeasure: col.isMeasure,
                distinctCount: vals.size,
                minNum: typeof minval === "number" ? minval : null,
                maxNum: typeof maxval === "number" ? maxval : null,
                sampleValues: vals.keys(),
                locale,
            });
            // A DATE STORED AS TEXT carries its reading (2026-08-19): the flag says "time
            // axis", the pattern says how to parse it. String columns only - a DateTime needs
            // no pattern, and a measure is never a date. UNGATED: a strptime specifier is
            // opaque to every source value, so it ships at every privacy tier - which is the
            // whole point, because the generation that motivated this ran at the strictest
            // one, where not a single value reaches the server. See models.ts.
            if (col.isTemporal && col.dataType === "String" && !col.isMeasure) {
                const det = detectTextDatePattern(vals.keys(), locale);
                if (det) col.temporalTextPattern = det.pattern;
            }
            // NUMBERS STORED AS TEXT (2026-12-01; models.ts numericText). Any String column, a measure too (a FORMAT()
            // measure arrives as text), that is not a time axis. Set only when true; the range is values and rides pl >= 20,
            // and is left out when any value is a bare run of seven digits or more: the smallest and largest of those are two
            // phone or account numbers. An amount written as one (`$1,234,567`) keeps its range.
            if (col.dataType === "String" && !col.isTemporal && vals.size > 0) {
                const nt = readNumericText(vals.keys(), locale);
                if (nt) {
                    col.numericText = true;
                    col.numericTextUnit = nt.unit;
                    if (pl >= 20 && !Array.from(vals.keys()).some(v => isABareLongNumber(v) || isASpacedLongNumber(v))) {
                        col.numericTextMin = nt.min;
                        col.numericTextMax = nt.max;
                    }
                }
            }
            // HOW THOSE TIME VALUES ARE SPACED (2026-09-12). isTemporal says the
            // column is an axis; this says whether the axis is CONTINUOUS or stops and starts,
            // which is the difference between a line a consumer may draw and one that invents
            // observations. Runs off the same distinct-value map every other signal here uses,
            // so it costs one pass over the keys and no extra scan of the rows.
            //
            // runBounds names calendar dates and so rides the pl>=20 gate that lowValue /
            // highValue already ride; every count and ratio in the descriptor ships below it.
            //
            // A clock time with no date (timeOfDayOnly) is not a timeline: the gaps between two readings of a day are not
            // missing periods, and measured as one it reports a grain its own point count contradicts. No cadence claim.
            if (col.timeOfDayOnly) delete col.temporalCadence;
            else if (col.isTemporal && !col.isMeasure) {
                const cad = measureCadence(vals.keys(), {
                    includeBounds: pl >= 20,
                    pattern: col.temporalTextPattern,
                    locale,
                });
                if (cad) col.temporalCadence = cad;
            }
            this.updateColumnStats10(pl, col, nonblank, vals, prec, maxval, minval);
            this.updateColumnStats20(pl, arr, nonblank, sumval, col, datalen, hastime, minval, maxval, prec, vals, locale);

            // MEASURE INFERENCE (2026-06-27). Users don't always bind numeric quantities
            // to a measures well — they often drag the whole table into one well, so a real
            // measure (Sum of CaloriesBurned) arrives isMeasure=false and the measure-aware
            // passes below (additivity, η², dispersion) — and the server's measure logic —
            // silently skip it (seen in production). Promote a numeric column the classifier
            // calls CONTINUOUS to a measure. Conservative by construction: classifyNumericValueNature
            // returns Ordinal for Year/Day/small level-scales and Categorical for id-like, so only
            // genuine quantities flip. isMeasure is NOT part of the schema hash (name+dataType only),
            // so existing cached charts are undisturbed — this only sharpens NEW generations.
            //
            // It fills a GAP in the caller's roles and never overrules one. It was written for
            // a host whose only role signal is a binding, and it ran after ingest() had applied
            // a caller's explicit `dimensions` - so it overrode them: in a lanes table with every
            // coordinate declared a dimension, the 40-valued destination latitude/longitude came
            // back measures while the 12-valued origin ones did not, and a flow chart sized its
            // arcs by a latitude. A column the caller declared (declareDimensions) is skipped.
            if (promotesToMeasure(col, this._declaredDimensions.has(col), { distinct: vals.size, nonblank, prec, minval, maxval })) {
                col.isMeasure = true;
                // updateColumnStats10 stamped this column's nature BEFORE this promotion, with rule (b) still in force,
                // so a fractional column promoted here would otherwise go out as an Ordinal measure. Stamp what the
                // promotion measured. Every column promoted before the whole-number test already read Continuous.
                col.valueNature = "Continuous";
                // A PROMOTED MEASURE IS NOT A PLACE, AND THE GEO GUARD RAN TOO EARLY TO
                // KNOW IT. The geo block inside updateColumnStats20 above is guarded by
                // `!col.isMeasure`, which is exactly right — and it evaluated BEFORE this
                // promotion, while the column still looked like a dimension. So a numeric
                // quantity a host hands over unbound gets stamped with a geoKind and is
                // THEN promoted to a measure, ending up carrying both.
                //
                // Observed in the field: a column of physical measurements, unbound and so
                // arriving isMeasure=false, was stamped geoKind "us-zip5" at geoMatchPct
                // 100 — its values were five-digit integers, which land squarely in the US
                // ZIP range and are indistinguishable from ZIPs on values alone. Downstream
                // that is not a cosmetic mislabel: eligibility reads geoKind to admit point
                // maps, so geographic charts were offered for data with no geography in it,
                // and the chart picker weighted them heavily.
                //
                // Clearing here rather than reordering the detection keeps the guard's own
                // stated intent — a measure is not a place — and touches nothing else: a
                // column that was ALREADY a measure never reached the detection, and one
                // that stays a dimension keeps every signal it earned.
                col.geoKind = undefined;
                col.geoMatchPct = undefined;
                col.geoAmbiguous = undefined;
                col.dominantGeoRegion = undefined;
                col.dominantGeoRegionPct = undefined;
                col.geoRegionCount = undefined;
            }

            // Read after the promotion above, because a number nobody gave a role is judged as what it became, and applied
            // after every pass below, because those measure the real values.
            if (this.isSomebodysNumber(col, vals, declaredMeasure) || this.isABirthDate(col, cidx, vals)) somebodys.push({ col, distinct: vals.size, nonblank });

            // Capture distinct value-set for the overlap pass (skip measures and
            // very high-cardinality / id-like columns — those never share usefully
            // and the intersection cost is not worth it).
            colValueSets[cidx] = (col.isMeasure || vals.size > 2000) ? null : new Set(vals.keys());
            colDistinct[cidx] = vals.size;
            colTwoValues[cidx] = vals.size === 2 ? ([...vals.keys()].sort() as [string, string]) : null;

            cidx++;
        }

        // PROVINCE pass: province kinds and city rollup measurements, through the hosted admin-1 lookup. A no-op until a
        // host registers the lookup, so a profile taken before (or without) it is exactly what it always was.
        measureAdmin1Columns(this._cols, this._rows, { cities: this.deriveProvinces }).forEach((sig, i) => {
            const c = this._cols[i];
            if (sig.kind) {
                c.geoKind = sig.kind; c.geoMatchPct = sig.matchPct;
                if (sig.ambiguous) c.geoAmbiguous = true;
            }
            if (sig.rollupPct !== undefined) c.admin1RollupPct = sig.rollupPct;
            if (sig.regionCount !== undefined) c.admin1RegionCount = sig.regionCount;
            if (sig.countryCount !== undefined) c.admin1CountryCount = sig.countryCount;
            if (sig.onlyUs !== undefined) c.admin1OnlyUs = sig.onlyUs; else delete c.admin1OnlyUs;
            if (sig.dominantRegion) { c.dominantGeoRegion = sig.dominantRegion; c.dominantGeoRegionPct = sig.dominantRegionPct; }
        });

        // POINT-ROLE MATCH: for a column read as a state/province or ZIP kind, the share the host itself would place in
        // that point-map role - the number resolvePointRoles measures, from the same helper, so the two cannot drift. Run
        // after the province pass so its admin1 kinds are in. A percentage, opaque to every source value.
        this._cols.forEach((c, i) => {
            delete c.pointRoleMatchPct;
            if (c.isMeasure || !c.geoKind) return;
            const pct = pointRoleMatchPct(c.geoKind, this._rows.map(r => r[i]));
            if (pct !== undefined) c.pointRoleMatchPct = pct;
        });

        // COORDINATES' FRAME: the latitude column of a lat/lon pair carries the continent frame holding most of the points,
        // so a continent map can be offered on where the points draw. Its admin1RollupPct (the share a province map can
        // place, i.e. the points inside that frame) is only sent while the reader derives provinces: coordinates placed
        // by province are a derivation, the same as cities rolled up.
        const ext = this.getGeoExtent();
        if (ext && ext.dominantFrame && this._geoExtentLatIdx >= 0) {
            const lat = this._cols[this._geoExtentLatIdx];
            if (!lat.geoKind) {
                lat.dominantGeoRegion = ext.dominantFrame;
                lat.dominantGeoRegionPct = ext.dominantFramePct;
                if (this.deriveProvinces) lat.admin1RollupPct = ext.dominantFramePct;
            }
        }

        // Relational ADDITIVITY pass (2026-06-05). Runs AFTER the per-column loop
        // so every column's isMeasure / distinctCount / numeric extent is known.
        // For each MEASURE column, classify how it aggregates (additive /
        // part_of_whole / intensive_rate) from the REAL rows + the host
        // aggregation hint, and ship the enum (never raw values). Lets the server
        // stop guessing additivity from column NAMES. Bounded, one-time cost:
        // O(measures x dims x rows); skipped when there are no dims to partition by.
        const dimCols: { idx: number; distinct: number; name: string }[] = [];
        this._cols.forEach((c, i) => {
            if (!c.isMeasure) dimCols.push({ idx: i, distinct: c.distinctCount ?? 0, name: c.name });
        });
        this._cols.forEach((c, i) => {
            if (!c.isMeasure) return;
            const lo = typeof c.lowValue === "number" ? c.lowValue : null;
            const hi = typeof c.highValue === "number" ? c.highValue : null;
            const r = classifyAdditivity({
                rows: this._rows,
                measureColIdx: i,
                measureName: c.name,
                candidateDims: dimCols,
                minNum: lo,
                maxNum: hi,
                discourageAgg: !!c.discourageAggregationAcrossGroups,
            });
            c.additivity = r.additivity;
            if (r.partOfWholeDim) c.partOfWholeDim = r.partOfWholeDim;
        });

        // GROUP-DISCRIMINATION pass (2026-06-19). For each MEASURE, ship two pure
        // statistics so the server KNOWS — not guesses — whether a measure carries
        // chartable signal across the available dimensions:
        //   • relativeDispersion = (p90-p10)/|median| over the non-blank values, with
        //     linearly interpolated quantiles; exactly 0 for a run of identical values;
        //     absent below four values. Near 0 ⇒ nine in ten values sit together.
        //   • groupDiscrimination[dim].eta2 = SS_between / SS_total (0..1) — the
        //     fraction of the measure's variance EXPLAINED by each low-cardinality
        //     categorical. Near 0 ⇒ that dimension does NOT differentiate the
        //     measure (all group means ~equal), so colouring/faceting/grouping the
        //     measure by it shows no signal (e.g. tip% is identical across meal
        //     periods). The thresholds that turn these numbers into prompt guidance
        //     live SERVER-side (SystemParameter-tunable); the client only emits the
        //     raw ratios. Privacy-safe: ratios + a column name the server already
        //     has, never raw values. Bounded: O(measures × dims × rows), low-card
        //     dims only.
        const DISCRIM_DIM_CAP = 50;   // only dims a viewer could read as groups
        const RELATIVE_DISPERSION_MIN_VALUES = 4;   // the same floor iqrOf uses below
        const discrimDims = dimCols.filter(d => d.distinct >= 2 && d.distinct <= DISCRIM_DIM_CAP);
        this._cols.forEach((c, mi) => {
            if (!c.isMeasure) return;
            const xs: number[] = [];
            for (const row of this._rows) {
                const v = row[mi];
                if (v === null || v === undefined || v === "") continue;
                const n = typeof v === "number" ? v : parseFloat(v);
                if (!isNaN(n)) xs.push(n);
            }
            if (xs.length === 0) return;
            const sorted = [...xs].sort((a, b) => a - b);
            // RELATIVE DISPERSION: INTERPOLATED, AND ONLY WHERE A 10th AND 90th PERCENTILE EXIST. Taken by floor
            // index, p10 over ten or fewer values is always the minimum and p90 is never the maximum, so ANY two
            // values read a spread of 0 and a consumer reports a measure that plainly moves as constant. Linear
            // interpolation keeps every value in play. Below four values there is no percentile to speak of, so the
            // statistic is withheld, as iqrOf withholds an IQR below. A run of identical values is exact at any size
            // and still reports 0.
            //
            // A ZERO MEDIAN HAS NO RELATIVE SPREAD, SO NONE IS REPORTED (2026-09-23). The ratio is taken against
            // the median, and a measure that is 0 on most rows - stock on hand, returns, defects - has a median of
            // 0. This used to fall back to dividing by the MAXIMUM, which on a zero-inflated column reads ~0: a
            // stock measure with hundreds of distinct values, up to tens of thousands, went out as "relative spread 0%" and was
            // described downstream as effectively constant. There is no honest denominator here, so the statistic
            // is withheld, exactly as it is below four values - absent means "not measured", never "flat". A run
            // of identical zeros is still an exact 0 by the branch above.
            if (sorted[0] === sorted[sorted.length - 1]) {
                c.relativeDispersion = 0;
            } else if (sorted.length >= RELATIVE_DISPERSION_MIN_VALUES) {
                const median = quantileSorted(sorted, 0.5), p10 = quantileSorted(sorted, 0.10), p90 = quantileSorted(sorted, 0.90);
                c.relativeDispersion = Math.abs(median) > 1e-9
                    ? Math.round(((p90 - p10) / Math.abs(median)) * 1000) / 1000
                    : undefined;
            } else {
                c.relativeDispersion = undefined;   // explicit: omitted from the wire, never a stale value
            }

            // NON-BLANK GROUP COUNT (2026-09-08). How many groups of each low-cardinality
            // dimension hold at least one non-blank value of this measure — i.e. how many marks a
            // chart that draws one per group could actually draw from it. `blankCount` says how
            // many rows are empty but never WHERE they fall, so a measure blank on most rows whose
            // remaining values all sit in ONE group looks identical, to every count downstream, to
            // one spread evenly across forty. The first is a single mark under a full legend.
            //
            // COMPUTED BEFORE the eta² early-return below, deliberately: a CONSTANT measure exits
            // there (variance undefined), and a constant measure trapped in one group is exactly
            // the case this needs to report. The blank test is the one blankCount itself uses, so
            // the two can never disagree about which rows are empty.
            const nonBlankGroups: { otherColumn: string, nonBlankGroupCount: number }[] = [];
            for (const d of discrimDims) {
                const seen = new Set<string>();
                for (const row of this._rows) {
                    const mv = row[mi];
                    if (mv === null || mv === undefined || mv === "") continue;
                    seen.add(this.STR(row[d.idx]) + "");
                }
                nonBlankGroups.push({ otherColumn: d.name, nonBlankGroupCount: seen.size });
            }
            if (nonBlankGroups.length > 0) c.nonBlankGroups = nonBlankGroups;

            let grand = 0; for (const x of xs) grand += x; grand /= xs.length;
            let ssTotal = 0; for (const x of xs) ssTotal += (x - grand) * (x - grand);
            if (ssTotal <= 1e-12) return;   // constant measure: eta² undefined
            const out: { otherColumn: string; eta2: number }[] = [];
            // SPREAD, alongside location. eta² answers "do the group MEANS
            // differ"; a ridgeline/violin/box-by-group is equally justified when the group
            // WIDTHS differ at an identical mean, and eta² is blind to that. Computed in the
            // same grouping loop so the extra cost is one IQR per group.
            const spreadOut: { otherColumn: string; spreadRatio: number }[] = [];
            const iqrOf = (v: number[]) => {
                if (v.length < 4) return NaN;              // too few points for a stable IQR
                const s = [...v].sort((a, b) => a - b);
                const at = (p: number) => s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))];
                return at(0.75) - at(0.25);
            };
            const iqrAll = iqrOf(xs);
            for (const d of discrimDims) {
                const groups = new Map<string, { s: number; n: number; vals: number[] }>();
                for (const row of this._rows) {
                    const mv = row[mi];
                    if (mv === null || mv === undefined || mv === "") continue;
                    const n = typeof mv === "number" ? mv : parseFloat(mv);
                    if (isNaN(n)) continue;
                    const key = this.STR(row[d.idx]) + "";
                    const g = groups.get(key);
                    if (g) { g.s += n; g.n++; g.vals.push(n); }
                    else groups.set(key, { s: n, n: 1, vals: [n] });
                }
                let ssBetween = 0;
                for (const g of groups.values()) { const gm = g.s / g.n; ssBetween += g.n * (gm - grand) * (gm - grand); }
                out.push({ otherColumn: d.name, eta2: Math.round((ssBetween / ssTotal) * 10000) / 10000 });

                // Only groups with enough points to have a meaningful IQR take part; a group of
                // two would otherwise report a spread of ~0 and fake a difference.
                const iqrs: number[] = [];
                for (const g of groups.values()) { const q = iqrOf(g.vals); if (!isNaN(q)) iqrs.push(q); }
                if (iqrs.length >= 2 && isFinite(iqrAll) && iqrAll > 1e-9) {
                    const ratio = (Math.max(...iqrs) - Math.min(...iqrs)) / iqrAll;
                    spreadOut.push({ otherColumn: d.name, spreadRatio: Math.round(ratio * 10000) / 10000 });
                }
            }
            if (out.length > 0) c.groupDiscrimination = out;
            if (spreadOut.length > 0) c.spreadDiscrimination = spreadOut;
        });

        // MEASURE-INDEPENDENCE pass (Layer C, 2026-06-20). For each PAIR of measures,
        // compute Pearson |r| over the rows where BOTH are present; a pair at/above
        // COLLINEAR_R encodes the SAME axis (Views and 2×Views, a value and its running
        // total). collinearWithMeasures[m] then lists the other measures m is ~collinear
        // with, so the server KNOWS whether two INDEPENDENT continuous axes exist — a
        // correlation chart (scatter/regression/bubble) on collinear-only measures is a
        // trivial diagonal. A STATISTIC (a column name the server already has), never raw
        // values. Bounded O(measures² × rows); measures are few.
        //
        // BELOW THE COLLINEAR CUT, the pair still MOVES TOGETHER, and that is a different question
        // with the same arithmetic. A fare that rises with trip distance at r 0.966 is not the same
        // axis - it would make a real scatter - but colouring distance-plotted dots by fare repeats
        // the y axis in a legend. correlatedWithMeasures carries every pair from CORRELATED_MIN_R up
        // to the collinear cut WITH its signed r, so where "moves together" starts is decided by the
        // server's configuration, not by this release. The floor is 0.7, not 0.8: a field that moves
        // with a plotted axis at 0.7 to 0.8 still echoes that axis (a Selection explainer sets such a
        // field aside), and a server can only see the echo if the pair is shipped.
        //
        // AND THE STRONGEST PAIR AT ANY STRENGTH. Both lists start at 0.7 or above, so a shape whose
        // measures relate at 0.6 reads exactly like one whose measures relate at 0.1. maxAbsMeasureCorrelation
        // is each measure's strongest |r| against any other measure, from the same loop, so the server
        // can ask "do these measures move together at all" with its own floor. Present only on a
        // measure with at least one measurable pair; absent means unmeasured, never zero.
        const COLLINEAR_R = 0.97;
        const CORRELATED_MIN_R = 0.7;
        const CORRELATED_PER_MEASURE = 8;
        const MIN_CORR_ROWS = 5;
        const measureIdx = this._cols.map((c, i) => ({ c, i })).filter(x => x.c.isMeasure);
        for (let a = 0; a < measureIdx.length; a++) {
            for (let b = a + 1; b < measureIdx.length; b++) {
                const ia = measureIdx[a].i, ib = measureIdx[b].i;
                let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
                for (const row of this._rows) {
                    const va = row[ia], vb = row[ib];
                    if (va === null || va === undefined || va === "" || vb === null || vb === undefined || vb === "") continue;
                    const x = typeof va === "number" ? va : parseFloat(va);
                    const y = typeof vb === "number" ? vb : parseFloat(vb);
                    if (isNaN(x) || isNaN(y)) continue;
                    n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
                }
                if (n < MIN_CORR_ROWS) continue;
                const vx = n * sxx - sx * sx, vy = n * syy - sy * sy;
                if (vx <= 1e-12 || vy <= 1e-12) continue;   // a constant measure — R1 (flat) handles it
                const r = (n * sxy - sx * sy) / Math.sqrt(vx * vy);
                const absR = Math.min(1, Math.round(Math.abs(r) * 1000) / 1000);
                for (const m of [measureIdx[a].c, measureIdx[b].c]) {
                    if (m.maxAbsMeasureCorrelation === undefined || absR > m.maxAbsMeasureCorrelation) m.maxAbsMeasureCorrelation = absR;
                }
                if (Math.abs(r) >= COLLINEAR_R) {
                    const ca = measureIdx[a].c, cb = measureIdx[b].c;
                    if (!ca.collinearWithMeasures) ca.collinearWithMeasures = [];
                    if (!cb.collinearWithMeasures) cb.collinearWithMeasures = [];
                    ca.collinearWithMeasures.push(cb.name);
                    cb.collinearWithMeasures.push(ca.name);
                } else if (Math.abs(r) >= CORRELATED_MIN_R) {
                    const ca = measureIdx[a].c, cb = measureIdx[b].c;
                    const rounded = Math.round(r * 1000) / 1000;
                    if (!ca.correlatedWithMeasures) ca.correlatedWithMeasures = [];
                    if (!cb.correlatedWithMeasures) cb.correlatedWithMeasures = [];
                    ca.correlatedWithMeasures.push({ otherColumn: cb.name, r: rounded });
                    cb.correlatedWithMeasures.push({ otherColumn: ca.name, r: rounded });
                }
            }
        }
        for (const { c } of measureIdx) {
            if (!c.correlatedWithMeasures) continue;
            c.correlatedWithMeasures.sort((p, q) => Math.abs(q.r) - Math.abs(p.r) || (p.otherColumn < q.otherColumn ? -1 : 1));
            c.correlatedWithMeasures.length = Math.min(c.correlatedWithMeasures.length, CORRELATED_PER_MEASURE);
        }

        // VALUE-SET OVERLAP pass (2026-06-07). For each non-measure column, compute —
        // for every OTHER non-measure column — the PERCENT of THIS column's distinct
        // values that ALSO appear in that column. A STATISTIC about values (a percent +
        // the other column's NAME, which the server already has), NEVER the values
        // themselves. Lets the server KNOW, not guess, whether two categorical dims share
        // members (a node that is both a source and a target → bidirectional flow → don't
        // colour nodes by role) or are disjoint (bipartite). Bounded O(dims² × distinct);
        // measures / high-cardinality columns are null in colValueSets and skipped.
        for (let a = 0; a < this._cols.length; a++) {
            const setA = colValueSets[a];
            if (!setA || setA.size === 0) continue;
            const ratios: { otherColumn: string; percentShared: number }[] = [];
            for (let b = 0; b < this._cols.length; b++) {
                if (b === a) continue;
                const setB = colValueSets[b];
                if (!setB || setB.size === 0) continue;
                let shared = 0;
                for (const v of setA) if (setB.has(v)) shared++;
                const pct = Math.round((shared / setA.size) * 100);
                if (pct > 0) ratios.push({ otherColumn: this._cols[b].name, percentShared: pct });
            }
            if (ratios.length > 0) this._cols[a].sharedValueRatioWithOthers = ratios;
        }

        // CATEGORICAL-PAIR FILL pass (2026-06-13). For each pair of LOW-cardinality
        // non-measure columns, count the DISTINCT co-occurring (a,b) value pairs and
        // derive fillPct = distinctPairs / (cardA*cardB) — how densely they fill their
        // value grid — plus a functional-dependency flag (distinctPairs == cardX ⇒ X
        // 1:1-determines the other → the pair collapses to a diagonal). Lets the server
        // steer heatmap/matrix axis selection to an INDEPENDENT dense pair instead of
        // two functionally-dependent categoricals. Privacy-safe: counts + a ratio + a
        // column name the server already has. Bounded: only columns with a value set
        // (non-measure, distinct <= PAIR_CAP), single row-pass over all candidate pairs.
        const PAIR_CAP = 50;   // heatmap-axis readability ceiling; also bounds the grid
        const candIdx: number[] = [];
        for (let i = 0; i < this._cols.length; i++) {
            const s = colValueSets[i];
            if (s && s.size >= 2 && s.size <= PAIR_CAP) candIdx.push(i);
        }
        if (candIdx.length >= 2) {
            // pairKeySets[a][b] (a<b in candIdx order) -> Set of "valA|valB"
            // pairCounts: counting map (was a Set) so we also get per-cell occupancy →
            // minCellCount, the sparsest drawn group when a distribution chart splits by
            // this pair (box/violin on n=4 overstates quartile precision). 2026-06-20
            const pairCounts = new Map<string, Map<string, number>>();
            const pk = (a: number, b: number) => a + ":" + b;
            for (let x = 0; x < candIdx.length; x++)
                for (let y = x + 1; y < candIdx.length; y++)
                    pairCounts.set(pk(candIdx[x], candIdx[y]), new Map<string, number>());
            for (const row of this._rows) {
                for (let x = 0; x < candIdx.length; x++) {
                    const va = this.STR(row[candIdx[x]]) + "\x01";  // sep: guards ("ab","c") vs ("a","bc")
                    for (let y = x + 1; y < candIdx.length; y++) {
                        const vb = String.fromCharCode(1) + this.STR(row[candIdx[y]]);
                        const cm = pairCounts.get(pk(candIdx[x], candIdx[y]))!; const ck = va + "\x01" + vb; cm.set(ck, (cm.get(ck) ?? 0) + 1);
                    }
                }
            }
            // NESTING DIRECTION (2026-06-18): determinesOther is bidirectional and loses
            // direction. When A 1:1-determines a STRICTLY coarser B (cardA > cardB), A is
            // NESTED UNDER B — B is A's parent (Team→Dept: Team child, Dept parent). Record
            // the COARSEST such parent per column so the server can deterministically detect a
            // parent-nested stack / partition (a series that is the parent of the x dimension
            // has no overlap to stack) instead of asking the LLM to spot the 1:1 relationship.
            const parentCand = new Map<number, { name: string; card: number; ratio: number }>();
            for (let x = 0; x < candIdx.length; x++) {
                for (let y = x + 1; y < candIdx.length; y++) {
                    const a = candIdx[x], b = candIdx[y];
                    const cardA = colValueSets[a]!.size, cardB = colValueSets[b]!.size;
                    const cellMap = pairCounts.get(pk(a, b))!; const distinctPairs = cellMap.size; let minCellCount = 0; for (const cval of cellMap.values()) { if (minCellCount === 0 || cval < minCellCount) minCellCount = cval; }
                    const fillPct = Math.round((distinctPairs / (cardA * cardB)) * 100);
                    const aDet = distinctPairs === cardA;   // A 1:1-determines B
                    const bDet = distinctPairs === cardB;   // B 1:1-determines A
                    (this._cols[a].categoricalPairStats ||= []).push(
                        { otherColumn: this._cols[b].name, fillPct, determinesOther: aDet, minCellCount, distinctCombinations: distinctPairs });
                    (this._cols[b].categoricalPairStats ||= []).push(
                        { otherColumn: this._cols[a].name, fillPct, determinesOther: bDet, minCellCount, distinctCombinations: distinctPairs });
                    if (aDet && cardA > cardB) {           // A nested under (strictly coarser) B
                        const cur = parentCand.get(a);
                        if (!cur || cardB < cur.card)
                            parentCand.set(a, { name: this._cols[b].name, card: cardB, ratio: cardB / cardA });
                    }
                    if (bDet && cardB > cardA) {           // B nested under (strictly coarser) A
                        const cur = parentCand.get(b);
                        if (!cur || cardA < cur.card)
                            parentCand.set(b, { name: this._cols[a].name, card: cardA, ratio: cardA / cardB });
                    }
                }
            }
            for (const [i, p] of parentCand) {
                this._cols[i].primaryParentColumn = p.name;
                this._cols[i].nestingRatio = Math.round(p.ratio * 100) / 100;
            }
        }

        // WIDE-CHILD NESTING pass (2026-08-29). The pass above can only
        // see columns of PAIR_CAP distinct values or fewer, because it materialises a value-pair
        // grid. That ceiling is right for the pair STATISTICS it computes and wrong for the
        // NESTING question, where the child is routinely the widest column in the table: a street
        // inside a city, a borrower inside a block, a SKU inside a category. The server requires a
        // measured parent-child pair before it will call a hierarchy chart feasible, so a
        // containment nobody looked for reads as a containment that is not there - and it is not a
        // rare shape. A street name inside a city, over a table of deliveries, is exactly this
        // case: thousands of streets, hundreds of cities, and a real hierarchy that the pair pass
        // could not see because both columns are far too wide for a value grid.
        //
        // ONE ROW WALK PER (child, parent), stopping at the first contradiction, so the cost is
        // bounded by rows x candidates rather than by the value grid the pass above builds.
        //
        // PER-ROW-UNIQUE CHILDREN ARE EXCLUDED, and that exclusion is the substance of the rule
        // rather than a performance guard. When every row carries its own value the column
        // 1:1-determines EVERY other column in the table, so "determines" has stopped measuring
        // containment and started measuring row identity - the observation-ID trap, one pass over.
        // A row-per-borrower ID column is refused here for that reason even though the domain
        // relationship is real; a street name repeated across its city's rows is accepted, because
        // the repetition is what makes the containment observable.
        // EVERY strictly coarser column is a candidate, coarsest first. A cap on how many were tried once
        // missed a voyage inside its vessel, the 9th coarsest column, behind eight that changed within a
        // voyage. A walk that is not the parent stops at its first contradiction, usually within a few rows.
        const wideRows = this._rows.length;
        for (let ci = 0; ci < this._cols.length; ci++) {
            const child = this._cols[ci];
            if (child.isMeasure || child.primaryParentColumn) continue;
            const childCard = child.distinctCount ?? 0;
            if (childCard <= PAIR_CAP) continue;              // the pass above owns these
            if (wideRows > 0 && childCard >= wideRows) continue;   // row identity, not containment

            const parents: number[] = [];
            for (let pi = 0; pi < this._cols.length; pi++) {
                if (pi === ci) continue;
                const p = this._cols[pi];
                if (p.isMeasure) continue;
                const pCard = p.distinctCount ?? 0;
                if (pCard < 2 || pCard >= childCard) continue;   // a parent is STRICTLY coarser
                parents.push(pi);
            }
            parents.sort((a, b) => (this._cols[a].distinctCount ?? 0) - (this._cols[b].distinctCount ?? 0));

            for (const pi of parents) {
                const seenParent = new Map<string, string>();
                let determines = true;
                for (const row of this._rows) {
                    const cv = this.STR(row[ci]) + "";
                    const pv = this.STR(row[pi]) + "";
                    const prev = seenParent.get(cv);
                    if (prev === undefined) seenParent.set(cv, pv);
                    else if (prev !== pv) { determines = false; break; }
                }
                if (!determines) continue;
                // Coarsest candidate first, so the first parent that survives IS the coarsest -
                // the same choice the low-cardinality pass records.
                const pCard = this._cols[pi].distinctCount ?? 0;
                child.primaryParentColumn = this._cols[pi].name;
                child.nestingRatio = Math.round((pCard / childCard) * 100) / 100;
                break;
            }
        }

        // TASK GRAIN pass (2026-12-18). For each date column, the COARSEST non-measure, non-date
        // column whose every value carries exactly one value of the date (see fixedBy in models.ts).
        // Same walk as the wide-child pass: one row walk per (date, key), coarsest key first,
        // stopping at the first contradiction, so the first key that survives IS the coarsest.
        // ROW IDENTITY IS EXCLUDED: a key must repeat on two rows per value on average, or it fixes
        // every date in the table and says nothing about grain (the observation-ID trap again).
        const GRAIN_MAX_KEYS = 12;
        const grainRows = this._rows.length;
        const grainKeys: number[] = [];
        for (let ki = 0; ki < this._cols.length; ki++) {
            const k = this._cols[ki];
            if (k.isMeasure || k.isTemporal || k.isDatePart || k.dataType === "DateTime") continue;
            const kCard = k.distinctCount ?? 0;
            if (kCard < 2 || kCard * 2 > grainRows) continue;
            grainKeys.push(ki);
        }
        grainKeys.sort((a, b) => (this._cols[a].distinctCount ?? 0) - (this._cols[b].distinctCount ?? 0));
        for (let di = 0; di < this._cols.length; di++) {
            const d = this._cols[di];
            if (d.isMeasure || d.isDatePart || !(d.dataType === "DateTime" || d.isTemporal)) continue;
            if ((d.distinctCount ?? 0) < 2) continue;
            for (const ki of grainKeys.slice(0, GRAIN_MAX_KEYS)) {
                const seen = new Map<string, string>();
                let fixes = true;
                for (const row of this._rows) {
                    const kv = this.STR(row[ki]) + "";
                    const dv = this.STR(row[di]) + "";
                    const prev = seen.get(kv);
                    if (prev === undefined) seen.set(kv, dv);
                    else if (prev !== dv) { fixes = false; break; }
                }
                if (!fixes) continue;
                d.fixedBy = { column: this._cols[ki].name, distinctCount: this._cols[ki].distinctCount ?? 0 };
                break;
            }
        }

        // NEAR TASK GRAIN pass (2026-12-18). The same keys, coarsest first, but a key qualifies when each of its values
        // keeps the date within NEAR_GRAIN_PCT of the date's own range (a voyage loading at three ports over a few days,
        // in a table that spans a year). Each walk stops as soon as one value's spread passes the limit. A date cell that
        // does not parse ends the pass for that column: a spread measured on part of the cells would be a guess.
        const NEAR_GRAIN_PCT = 0.05;
        const DAY_MS = 86400000;
        const ms = (v: any): number => v instanceof Date ? v.getTime() : Date.parse(this.STR(v));
        for (let di = 0; di < this._cols.length; di++) {
            const d = this._cols[di];
            if (d.isMeasure || d.isDatePart || !(d.dataType === "DateTime" || d.isTemporal)) continue;
            if ((d.distinctCount ?? 0) < 2) continue;
            let lo = Infinity, hi = -Infinity, parses = true;
            for (const row of this._rows) {
                const raw = row[di];
                if (raw === null || raw === undefined || raw === "") continue;
                const t = ms(raw);
                if (isNaN(t)) { parses = false; break; }
                if (t < lo) lo = t;
                if (t > hi) hi = t;
            }
            if (!parses || !(hi > lo)) continue;
            const limit = (hi - lo) * NEAR_GRAIN_PCT;
            for (const ki of grainKeys.slice(0, GRAIN_MAX_KEYS)) {
                const span = new Map<string, [number, number]>();
                let worst = 0, near = true;
                for (const row of this._rows) {
                    const raw = row[di];
                    if (raw === null || raw === undefined || raw === "") continue;
                    const t = ms(raw);
                    const kv = this.STR(row[ki]) + "";
                    const s = span.get(kv);
                    if (!s) { span.set(kv, [t, t]); continue; }
                    if (t < s[0]) s[0] = t;
                    if (t > s[1]) s[1] = t;
                    const w = s[1] - s[0];
                    if (w > limit) { near = false; break; }
                    if (w > worst) worst = w;
                }
                if (!near) continue;
                d.nearFixedBy = { column: this._cols[ki].name, distinctCount: this._cols[ki].distinctCount ?? 0,
                    maxSpreadDays: Math.ceil(worst / DAY_MS) };
                break;
            }
        }

        // CONSTANT-SUM COMPOSITION pass (2026-08-27). Do three or more numeric columns sum to
        // the SAME total on every row? That makes them parts of a whole rather than independent
        // measures, which is the difference between a composition chart being honest and being
        // arithmetic that runs and means nothing.
        //
        // THE THRESHOLDS WERE MEASURED, not chosen. Swept over 141 real datasets: at a 5%
        // tolerance the only hits were false — a YEAR column plus three medal counts, a visit
        // number plus two vital signs — and at 1% none of them qualified, so 1% is where the
        // noise stops. The false positives share a mechanism a tolerance cannot see: one large
        // column swamps the small ones, so the sum barely moves however unrelated the parts
        // are. Hence MIN_SHARE as a SECOND, independent guard — a part contributing almost
        // nothing is not a part. With both, exactly one dataset of 141 fires, and it is a
        // genuine revenue-mix split.
        //
        // Bounded on purpose: the subset search is combinatorial, so cap the columns considered
        // and the subset size, and sample rows — constancy is a property a sample shows.
        const CS_REL_TOL = 0.01;      // a row's sum may sit 1% from the group's median
        const CS_MIN_SHARE = 0.05;    // every part carries >= 5% of the total
        const CS_MATCH_PCT = 0.95;    // >= 95% of rows inside the tolerance (exports round)
        const CS_MIN_ROWS = 8;        // below this, "constant" is cheap to satisfy by accident
        const CS_MAX_COLS = 8;        // subsets of 3..6 over 8 columns is 210 candidates
        const CS_MAX_SUBSET = 6;
        const CS_MAX_ROWS = 500;

        const numIdx: number[] = [];
        for (let i = 0; i < this._cols.length && numIdx.length < CS_MAX_COLS; i++) {
            const dt = this._cols[i].dataType;
            if (dt === "Double" || dt === "Integer" || dt === "Decimal") numIdx.push(i);
        }
        if (numIdx.length >= 3 && this._rows.length >= CS_MIN_ROWS) {
            const rowCap = Math.min(this._rows.length, CS_MAX_ROWS);
            // Materialise each candidate column once. A column that is BLANK anywhere, or
            // constant, cannot be a part: a constant column would make any set containing it
            // look more constant than it is.
            const series: (number[] | null)[] = numIdx.map(ci => {
                const out: number[] = [];
                for (let r = 0; r < rowCap; r++) {
                    const raw = this._rows[r][ci];
                    const v = typeof raw === "number" ? raw : parseFloat(String(raw).replace(/,/g, ""));
                    if (raw === null || raw === undefined || raw === "" || !isFinite(v)) return null;
                    out.push(v);
                }
                let first = out[0], varies = false;
                for (const v of out) if (v !== first) { varies = true; break; }
                return varies ? out : null;
            });
            const usable = numIdx.map((_, k) => k).filter(k => series[k] !== null);

            const median = (a: number[]) => {
                const s = a.slice().sort((x, y) => x - y);
                const m = s.length >> 1;
                return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
            };

            // Prefer the LARGEST qualifying set: a four-part split that also qualifies as three
            // of its parts plus a rounding coincidence should be reported as the four.
            let best: { cols: number[], total: number, matched: number } | null = null;
            const combo: number[] = [];
            const walk = (start: number) => {
                if (combo.length >= 3) {
                    const parts = combo.map(k => series[k]!);
                    const n = parts[0].length;
                    const sums: number[] = new Array(n);
                    for (let r = 0; r < n; r++) {
                        let t = 0;
                        for (const p of parts) t += p[r];
                        sums[r] = t;
                    }
                    const med = median(sums);
                    if (med > 0) {
                        let ok = 0;
                        for (const s of sums) if (Math.abs(s - med) <= med * CS_REL_TOL) ok++;
                        const matched = ok / n;
                        if (matched >= CS_MATCH_PCT) {
                            let minShare = 1;
                            for (const p of parts) {
                                const sh = median(p) / med;
                                if (sh < minShare) minShare = sh;
                            }
                            if (minShare >= CS_MIN_SHARE
                                && (!best || combo.length > best.cols.length))
                                best = { cols: combo.slice(), total: med, matched };
                        }
                    }
                }
                if (combo.length >= CS_MAX_SUBSET) return;
                for (let k = start; k < usable.length; k++) {
                    combo.push(usable[k]);
                    walk(k + 1);
                    combo.pop();
                }
            };
            walk(0);

            if (best) {
                const chosen = best as { cols: number[], total: number, matched: number };
                const names = chosen.cols.map(k => this._cols[numIdx[k]].name);
                const group = {
                    columns: names,
                    total: Math.round(chosen.total * 1000) / 1000,
                    matchedPct: Math.round(chosen.matched * 100) / 100,
                };
                // Every participating column carries the same descriptor, so a consumer can
                // read it off whichever column it holds without knowing which one "owns" it.
                for (const k of chosen.cols) this._cols[numIdx[k]].constantSumGroup = group;
            }
        }

        this.applyTwoSetPairing(locale, colValueSets);

        this.applyScoreSeparation(colDistinct, colTwoValues);

        this.applySeriesCompleteness(pl, locale, colValueSets, new Set(somebodys.map(s => s.col)));

        this.applyMeasurePersistence(locale, colValueSets);

        // LAST, because every pass above measures the real values.
        this._withheldCols = new Set(somebodys.filter(s => this.withholdNumbers(s.col, s.distinct, s.nonblank)).map(s => s.col));
        this._statsAddedKeys = this._cols.map((c, i) => (c ? Object.keys(c).filter(k => !keysAtStart[i].has(k)) : []));
        this._computedStatsForLevel = privacyLevel;
        return this._cols;
    }

    // TWO-SET PAIRING pass (2026-10-09). Does the table hold the same records twice, once per set - see
    // twoSetPairing.ts. Its OWN row pass, because the signals it could have borrowed from stop short of a
    // key: colValueSets is null for a measure and for any column over 2,000 distinct values, and the
    // categorical-pair pass skips anything over 50.
    //
    // It reads structure and values only, never the privacy level, so a tighter tier changes nothing about
    // whether it is found. The key and the discriminator carry the SAME object.
    private applyTwoSetPairing(locale: string | undefined, colValueSets: (Set<string> | null)[]): void {
        // A second call at another tier re-measures; a descriptor from the last one must not survive it.
        for (const c of this._cols) if (c.twoSetPairing !== undefined) delete c.twoSetPairing;
        const found = measureTwoSetPairing({
            rows: this._rows,
            columns: this._cols.map((c, i) => {
                const values = colValueSets[i];
                return {
                    name: c.name, values,
                    distinct: values ? values.size : (c.distinctCount ?? 0),
                    isMeasure: !!c.isMeasure, isTemporal: !!c.isTemporal, isDatePart: !!c.isDatePart,
                    identifierNamed: isIdentifierName(c.name),
                    temporalTextPattern: c.temporalTextPattern,
                };
            }),
            text: v => this.STR(v),
            locale,
        });
        if (!found) return;
        this._cols[found.key].twoSetPairing = found.pairing;
        this._cols[found.discriminator].twoSetPairing = found.pairing;
    }

    // SCORE-SEPARATION pass (2026-10-09). Which numeric columns rank which yes/no outcome - see
    // scoreSeparation.ts. Its own pass over the rows: the group-discrimination one pairs a measure with a
    // dimension, while a score is routinely a group-by column and the outcome may be a 0/1 measure.
    // Runs after every per-column signal it reads is final (isMeasure after promotion, isBinaryFlag).
    // Reads the privacy level nowhere, so a tighter tier changes nothing about whether it is found.
    private applyScoreSeparation(colDistinct: number[], colTwoValues: (readonly [string, string] | null)[]): void {
        // A second call at another tier re-measures; an entry from the last one must not survive it.
        for (const c of this._cols) if (c.scoreSeparation !== undefined) delete c.scoreSeparation;
        const found = measureScoreSeparation({
            rows: this._rows,
            columns: this._cols.map((c, i) => ({
                name: c.name, dataType: c.dataType, isMeasure: !!c.isMeasure,
                isTemporal: !!c.isTemporal, isDatePart: !!c.isDatePart,
                identifierNamed: isIdentifierName(c.name),
                isBinaryFlag: !!c.isBinaryFlag,
                distinct: colDistinct[i] ?? 0,
                twoValues: colTwoValues[i] ?? null,
            })),
            text: v => this.STR(v),
        });
        for (const [i, entries] of found) this._cols[i].scoreSeparation = entries;
    }

    // PER-SERIES COMPLETENESS pass (2026-09-24). Which series of each time axis miss periods the
    // axis has - see seriesCompleteness.ts. Runs after every per-column signal it reads is final:
    // isMeasure after promotion, geoKind, isBinaryFlag, and the time column's own cadence.
    //
    // The KEY is chosen from structure and name alone, identically at every privacy tier, so a
    // tighter tier changes what is withheld and never which series are described.
    private applySeriesCompleteness(pl: number, locale: string | undefined, colValueSets: (Set<string> | null)[],
        withheld: ReadonlySet<LLMColumnWithValue>): void {
        // A second call at another tier re-measures; a descriptor from the last one must not survive it.
        for (const c of this._cols) if (c.seriesCompleteness !== undefined) delete c.seriesCompleteness;
        const temporal = this._cols
            .map((c, i) => ({ c, i }))
            .filter(({ c }) => c.isTemporal && !c.isMeasure && c.temporalCadence && c.temporalCadence.grain !== "irregular");
        if (temporal.length === 0) return;

        const si = this.seriesKeyIndex(locale, colValueSets);
        if (si < 0) return;
        const sc = this._cols[si];
        const series = this._rows.map(r => this.STR(r[si]));
        // A value ships only where this column's values already would: a non-text column's top
        // values at the detailed-stats tier (never somebody's numbers), or a text column's safe short codes at that tier.
        const includeNames = pl >= 20 && (sc.dataType !== "String" ? !withheld.has(sc) : Array.isArray(sc.safeDistinctValues));

        for (const { c, i } of temporal) {
            const out = measureSeriesCompleteness({
                periods: this._rows.map(r => this.STR(r[i])),
                series,
                seriesColumn: sc.name,
                pattern: c.temporalTextPattern,
                locale,
                includeDates: pl >= 20,
                includeNames,
            });
            if (out) c.seriesCompleteness = out;
        }
    }

    // THE SERIES KEY, chosen once for every pass that cuts a time axis into series (seriesCompleteness.ts,
    // measurePersistence.ts), so the two descriptors always describe the same series. -1 = no column qualifies.
    private seriesKeyIndex(locale: string | undefined, colValueSets: (Set<string> | null)[]): number {
        const idx: number[] = [];
        const cands: SeriesKeyCandidate[] = [];
        this._cols.forEach((c, i) => {
            const set = colValueSets[i];
            if (!set) return;                       // a measure, or wider than any series key
            idx.push(i);
            cands.push({
                name: c.name, dataType: c.dataType, isMeasure: !!c.isMeasure,
                isTemporal: !!c.isTemporal, isDatePart: !!c.isDatePart, isReassembledDate: !!c.isReassembledDate,
                isBinaryFlag: !!c.isBinaryFlag, geoKind: c.geoKind,
                identifierNamed: isIdentifierName(c.name),
                values: set, rows: this._rows.length, locale,
            });
        });
        const pick = pickSeriesColumn(cands);
        return pick < 0 ? -1 : idx[pick];
    }

    // MEASURE PERSISTENCE pass - how each measure moves along the table's time axis, see measurePersistence.ts.
    // The time column is the FIRST temporal column that is not a measure or a date part and holds at least six
    // distinct points: cadence is not required (trading days skip weekends and are still a series), and no
    // privacy tier gates it (ratios and counts). It parses the time column once, then measures every numeric
    // measure against it, cut by the same series key seriesCompleteness reads.
    private applyMeasurePersistence(locale: string | undefined, colValueSets: (Set<string> | null)[]): void {
        // A second call at another tier re-measures; a descriptor from the last one must not survive it.
        for (const c of this._cols) {
            if (c.persistence !== undefined) delete c.persistence;
            if (c.cycleDiscrimination !== undefined) delete c.cycleDiscrimination;
        }
        const measures: number[] = [];
        this._cols.forEach((c, i) => {
            if (c.isMeasure && (c.dataType === "Integer" || c.dataType === "Decimal" || c.dataType === "Double")) measures.push(i);
        });
        if (measures.length === 0 || this._rows.length < MEASURE_PERSISTENCE_MIN_POINTS) return;

        let ti = -1;
        let stamps: (number | null)[] = [];
        for (let i = 0; i < this._cols.length && ti < 0; i++) {
            const c = this._cols[i];
            if (!c.isTemporal || c.isMeasure || c.isDatePart) continue;
            const parsed = this._rows.map(r => parseTemporalPoint(this.STR(r[i]), c.temporalTextPattern, locale)?.ms ?? null);
            if (new Set(parsed.filter((m): m is number => m !== null)).size < MEASURE_PERSISTENCE_MIN_POINTS) continue;
            ti = i;
            stamps = parsed;
        }
        if (ti < 0) return;

        const si = this.seriesKeyIndex(locale, colValueSets);
        const series = si >= 0 ? this._rows.map(r => this.STR(r[si])) : undefined;
        for (const mi of measures) {
            const values = this._rows.map(r => {
                const raw = r[mi];
                if (raw === null || raw === undefined || raw === "") return null;
                const v = typeof raw === "number" ? raw : parseFloat(String(raw).replace(/,/g, ""));
                return Number.isFinite(v) ? v : null;
            });
            const cycles = measureCycles(stamps, values);
            if (cycles.length > 0) this._cols[mi].cycleDiscrimination = cycles.map(e => ({ otherColumn: this._cols[ti].name!, ...e }));
            const out = measurePersistenceFromStamps({ stamps, series, values });
            if (!out) continue;
            this._cols[mi].persistence = {
                timeColumn: this._cols[ti].name,
                ...(si >= 0 ? { seriesColumn: this._cols[si].name } : {}),
                ...out,
            };
        }
    }

    /** Does this column hold the numbers of particular people, accounts or documents? Its name says so. A date key (`DateKey`
     *  20240131, `Period Code` 2024-01) carries an identifier's word and is a calendar, so it is not one - and its name or
     *  its days have to say that too: isTemporal alone also covers an `Account ID` of 201201, 201202, 201305. */
    private holdsRecordNumbers(col: LLMColumnWithValue, distinctValues: Iterable<string>): boolean {
        if (!isIdentifierName(col.name) && !namesARecordNumber(col.name)) return false;
        return col.dataType !== "DateTime" && !namesACalendarCode(col.name) && !everyValueIsADay(distinctValues);
    }

    /** Are this column's own numbers somebody's, so that they stay with the data? A flag, a year or a rating means something to
     *  the reader of a chart and ships as it is; a customer, patient or phone number means one person. The name says so
     *  (`Customer No`), or the name is a word for one person (`Employee`), or the values do: a category holding a number of
     *  seven digits or more that is not a calendar day. A postal code is named like an identifier and is a place, and its name
     *  has to say so as well, because any five digits read as a ZIP code. One-character codes identify nobody.
     *
     *  A BOUND MEASURE NEEDS THE NAME TO SAY SO. Revenue has seven digits too, so its values never decide. A number nobody gave a
     *  role is also read by its values, which have to be a run of official numbers (areOfficialNumbers). A measure that counts
     *  identifiers holds counts, and one worked out per identifier holds amounts.
     *
     *  `Mobile`, `Phone` AND `Policy` ARE ALSO WAYS TO SPLIT A MEASURE. Long numbers make such a column somebody's in any role. Short
     *  ones (an extension, or a month's sessions) are amounts when the column is bound as a measure, when its name says it is split
     *  that way (`Calls by Phone`), or when a numeric column for another channel is beside it. A host hands over a category and a column nobody gave a role in the same words, so without
     *  either sign the numbers stay with the data. */
    private isSomebodysNumber(col: LLMColumnWithValue, vals: Map<string, number>, boundAsMeasure: boolean): boolean {
        const numeric = col.dataType === "Integer" || col.dataType === "Decimal";
        const named = isIdentifierName(col.name) || namesARecordNumber(col.name);
        // `Employee` with no role is inferred to be a measure when its numbers are long; bound as one, it is taken at its word.
        const person = !boundAsMeasure && (numeric || !!col.numericText) && namesAPerson(col.name);
        // Everything below reads the values, and a column can hold hundreds of thousands.
        if (!named && !person && (boundAsMeasure || !numeric)) return false;
        const some = (test: (v: string) => boolean): boolean => {
            for (const v of vals.keys()) if (test(String(v).trim())) return true;
            return false;
        };
        if (!some(v => v.length > 1)) return false;
        if (col.geoKind && namesAPlaceCode(col.name)) return false;
        if (named && this.holdsRecordNumbers(col, vals.keys())) {
            if (col.isMeasure && (countsItsValues(col) || namesARate(col.name))) return false;
            if (!numeric || !namesANumberOrAChannel(col.name) || mostlyLongNumbers(vals.keys())) return true;
            return !boundAsMeasure && !namesASplitByChannel(col.name) && !this._cols.some(c => c !== col
                && (c.dataType === "Integer" || c.dataType === "Decimal") && namesAnotherChannel(c.name, col.name));
        }
        // A -1 or an `n/a` for an unknown person is not a reason to send the others; a percent or a decimal makes it an amount.
        if (person && !everyValueIsADay(vals.keys()) && !some(v => /\p{Nd}/u.test(v) && !isAWholeNumber(v))) return true;
        if (!numeric) return false;
        return col.isMeasure ? !countsItsValues(col) && !namesACalendarCode(col.name) && areOfficialNumbers(vals.keys())
            : some(v => isABareLongNumber(v) && !isACalendarDay(v));
    }

    /** A column of dates of birth: dates, whole numbers written year first (19840312), or dates kept as text. A `Birth Month` whose
     *  dates are all the first of a month holds months. */
    private isABirthDate(col: LLMColumnWithValue, cidx: number, vals: Map<string, number>): boolean {
        if (!namesABirthDate(col.name)) return false;
        if (col.dataType === "Integer") return everyValueIsADay(vals.keys());
        if (col.dataType === "String") { for (const v of vals.keys()) if (textHoldsADate(v)) return true; return false; }
        if (col.dataType !== "DateTime") return false;
        return !/\bmonth\b/i.test(col.name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " "))
            || this._rows.some(r => this.STR(r[cidx]) !== "" && !/^\d+-\d\d-01$/.test(this.wholeDayIso(this.asDate(r[cidx])) ?? ""));
    }

    private asDate(v: unknown): Date {
        return v instanceof Date ? v : (typeof v === "string" ? (parseDateStable(v) ?? new Date(v)) : new Date(v as any));
    }

    /** The year of a date, read from the day the host meant (wholeDayIso). */
    private yearOf(v: unknown): number | null {
        const d = this.asDate(v);
        return isNaN(d.getTime()) ? null : Number((this.wholeDayIso(d) ?? d.toISOString()).split("-", 1)[0]);
    }

    /** Take a column's own numbers off its profile: its common values, its percentiles (each picked from the column), its
     *  median, and its average and sum (over one row, that row's number). The lowest and highest are rounded away from the data
     *  to one digit (boundsRounded), which still says how long the numbers are; over a single value they say nothing and go too.
     *  A date of birth's lowest and highest become the first and the last day of their years.
     *  The counts still ship. A plain 1 to N is left its range: it is the row count said twice, and the answer is then false. */
    private withholdNumbers(col: LLMColumnWithValue, distinct: number, nonblank: number): boolean {
        delete col.topCategoryValues;
        if (namesABirthDate(col.name)) delete col.safeDistinctValues;   // the dates; a short code under a number's name (`S`, `XL`) is no number
        delete col.quantiles;
        const low = col.lowValue, high = col.highValue;
        const measured = typeof low === "number" && typeof high === "number";
        if (measured && (low === 0 || low === 1) && distinct === nonblank && high - low + 1 === nonblank) return false;
        delete col.avgValue;
        delete col.medianValue;
        delete col.sum;
        delete col.numericTextMin;
        delete col.numericTextMax;
        if (col.temporalCadence) delete col.temporalCadence.runBounds;
        const years = col.dataType === "DateTime" ? [this.yearOf(low), this.yearOf(high)] : [];
        if (measured && distinct > 1) {
            [col.lowValue, col.highValue] = boundsToOneDigit(low, high);
            col.boundsRounded = true;
        } else if (years[0] && years[1] && distinct > 1) {
            [col.lowValue, col.highValue] = [`${years[0]}-01-01T00:00:00.000Z`, `${years[1]}-12-31T00:00:00.000Z`];
            col.boundsRounded = true;
        } else {
            delete col.lowValue;
            delete col.highValue;
        }
        return true;
    }

    private updateColumnStats20(pl: number, arr: any[], nonblank: number, sumval: number, col: LLMColumnWithValue, datalen: number, hastime: boolean, minval: any, maxval: any, prec: number, vals: Map<string, number>, locale?: string) {
        if (pl >= 20) {
            const sorted = [...arr].sort((a, b) => a - b);
            const mid = Math.floor(sorted.length / 2);
            if (nonblank > 0 && sumval != null) {
                col.avgValue = col.dataType == "Integer" ? Math.round(sumval / nonblank) : sumval / nonblank;
            } else {
                col.avgValue = null;
            }
            if (nonblank > 0) {
                col.avgLength = datalen / nonblank;
            }
            if (this._rows.length > 0) {
                // A DATE-DECLARED COLUMN MAY NOT HOLD A DATE, and a profiler must not die of it.
                // `new Date(x).toISOString()` throws RangeError on an unparseable value, and the
                // throw takes down the WHOLE getColumnsWithStats call - so one odd cell costs the
                // caller every statistic for every column, not just this one. Seen for real: a
                // host that types a bare time of day ("9:00") as DateTime. Fall back to the raw
                // value, which is what a non-DateTime column does anyway.
                const isoDayOrRaw = (v: any): any => {
                    // A string here is already a converted Date on every shipping path; the
                    // fallback still goes through the stable parser so it cannot reintroduce
                    // the machine-dependent instant the column was just cleaned of.
                    const d = v instanceof Date ? v : (typeof v === "string" ? (parseDateStable(v) ?? new Date(v)) : new Date(v));
                    // wholeDayIso reads the day from the frame the Date is midnight in; a local-
                    // midnight Date put through toISOString() alone comes out a day early west of
                    // Greenwich. Falls back to the instant only for a value that is not whole-day,
                    // which on this branch (hastime is false) should not occur.
                    const day = this.wholeDayIso(d);
                    if (day) return day + "T00:00:00.000Z";
                    return isNaN(d.getTime()) ? v : d.toISOString().slice(0, 10) + "T00:00:00.000Z";
                };
                if (col.dataType != "DateTime" || hastime || !minval) {
                    col.lowValue = minval;
                } else {
                    col.lowValue = isoDayOrRaw(minval);
                }
                if (col.dataType != "DateTime" || hastime || !maxval) {
                    col.highValue = maxval;
                } else {
                    col.highValue = isoDayOrRaw(maxval);
                }
                col.medianValue = sorted.length === 0 ? null : sorted.length % 2 === 0 ? (col.dataType == "Integer" ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : (sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
                col.numericPrecision = prec;
            }
            if (sorted.length > 0) {
                // THE MOMENTS ARE TAKEN ABOUT THE TRUE MEAN. avgValue is ROUNDED for an Integer column (a display value), and a
                // rounded mean inflates the spread and the skew of a small-mean integer: 229 weights of 0, 1 and 4 (mean 1.057)
                // reported skewness 1.351 about 1, against 1.242 about the true mean. sumval / nonblank is that mean: sumval sums
                // exactly the values in arr. A Decimal column's avgValue is already this number, so only Integer columns move.
                const mean = (nonblank > 0 && sumval != null) ? sumval / nonblank : (col.avgValue ?? 0);
                const n = sorted.length;
                let m2 = 0, m3 = 0;
                for (const v of sorted) {
                    const d = v - mean;
                    m2 += d * d;
                    m3 += d * d * d;
                }
                const variance = m2 / n;
                // sd*sd*sd, not Math.pow(sd, 3): Math.pow need not round exactly and V8's result differs between
                // versions, so the same rows profiled differently on Node 20/22 and Node 24. Multiplication is exact.
                const sd = Math.sqrt(variance);
                col.skewness = variance === 0 ? 0 : (m3 / n) / (sd * sd * sd);
                // Tier 1: surface population stdDev directly so the server
                // can compute σ/μ (coefficient of variation) without
                // re-deriving from min/max/median. R7b narrow-range
                // detection uses this — CV < 0.10 is the cleanest "this
                // measure is essentially flat" signal.
                col.stdDev = Math.sqrt(variance);
            }
            // Tier 1: surface raw sum so the server can pre-compute Top-N
            // share for rule (e) before codegen. Only set when sumval was
            // accumulated (Integer / Decimal columns); ratio/rate columns
            // are still summed here but the server's R8 detector handles
            // the "this sum isn't semantically meaningful" gate.
            if (sumval !== null) {
                col.sum = sumval;
            }
            // Sort by descending count so topCategories (counts) and
            // topCategoryValues (labels) are paired by index for the first
            // K entries. topCategories stays at 10 (DataShapeAdvisor walks
            // up to .Count for its cumulative-share recommendedN compute);
            // topCategoryValues at 5 is enough for semantic-type detection
            // and keeps the wire small.
            const topcatEntries = Array.from(vals.entries()).sort((a, b) => b[1] - a[1]);
            col.topCategories = topcatEntries.slice(0, 10).map(e => e[1]);
            if (!col.isMeasure && topcatEntries.length > 0) {
                // String dataType: the format signature and the free-text flag are set below
                // this gate (they ship at every tier), and topCategoryValues is intentionally NOT
                // set for Strings.
                //
                // Non-String dataTypes (Boolean / Integer / Decimal /
                // DateTime) ship raw top values (an identifier's are taken back
                // at the end of this method) — those carry true
                // semantic value (true/false, 0/1, ISO dates) that the
                // LLM needs verbatim and that aren't private.
                if (col.dataType !== "String") {
                    col.topCategoryValues = topcatEntries.slice(0, 5).map(e => e[0]);
                }

                // ACTUAL-VALUE shipping is gated to privacy level >= 20
                // ("+Include Column Detailed Stats"). Below that the user has
                // opted out of sharing column data, so we ship NO actual
                // values — only names + counts (2026-05-31). This covers
                // BOTH the ordinal order-signal (Tier A) and the safe
                // short-code values (Tier B); both run BEFORE obfuscation so
                // they see the RAW strings.
                if (pl >= 20) {
                    const allDistinctRaw = topcatEntries.map(e => e[0]);
                    // Tier A — recognized ordinal scale (Likert / satisfaction /
                    // frequency / severity / weekday / month / quarter / ...).
                    // Ship `ordinalPattern` + `orderedDomain` (the user's own
                    // value strings in canonical order) so the server emits a
                    // pinned-axis-order directive instead of the LLM defaulting
                    // to alphabetical / count-desc and breaking the analytical
                    // story. Pulls from ALL distinct values so a 5-pt Likert
                    // isn't missed when "Neutral" is the 6th most-common entry.
                    const detection = detectOrdinalDomain(allDistinctRaw, locale);
                    // A numbered list is the one pattern whose labels are not known words: it is read from the shape alone,
                    // and under an identifier's name "1 - Marlow" is a person's number and name. The scales and the calendars
                    // still ship there, because every label of theirs came from a known list.
                    const recordNumbers = this.holdsRecordNumbers(col, allDistinctRaw) || namesAPerson(col.name);
                    // A phone number in a label is somebody's under any name.
                    if (detection !== null && !(detection.pattern === "numeric_rank_prefix"
                        && (recordNumbers || allDistinctRaw.some(aListLabelHoldsANumber)))) {
                        col.ordinalPattern = detection.pattern;
                        col.orderedDomain = detection.orderedDomain;
                    } else if (col.dataType === "String") {
                        // Tier B — not a recognized ordinal, but clearly non-PII
                        // short codes (≤2 alpha chars each, ≤15 distinct). Ship
                        // the ACTUAL distinct values (NO order claim) so the LLM
                        // derives the axis domain from real data rather than
                        // guessing labels it can't see (the freemium empty-filter
                        // bug, a production incident). Only for String columns — other
                        // dtypes already ship raw topCategoryValues above.
                        const safe = safeDistinctValuesToShip(allDistinctRaw, recordNumbers);
                        if (safe !== null) {
                            col.safeDistinctValues = safe;
                        }
                    }
                }
            }
            if (sorted.length >= 8 && (col.dataType === "Integer" || col.dataType === "Decimal")) {
                const pick = (p: number) => sorted[Math.floor((sorted.length - 1) * p)];
                col.quantiles = {
                    p05: pick(0.05),
                    p25: pick(0.25),
                    p75: pick(0.75),
                    p95: pick(0.95)
                };
            }
        }

        // FORMAT SIGNATURE AND FREE TEXT — UNCONDITIONAL, for the reason the geo block below is:
        // an enum and a boolean, opaque to every source value, so they ship at every tier. Inside the pl>=20 gate, a lower tier sent a String column with no
        // hint of what its values ARE.
        //
        // String dataType: derive a format-signature from the raw values (pre-obfuscation) and
        // ship THAT instead of the values themselves. Replaces the old class-preserving
        // obfuscation approach — the LLM gets the format-class signal (ID-like / Title Case /
        // email / etc.) explicitly named, can't hardcode an obfuscated literal as a runtime
        // filter (image-bug 2026-05-26 closed by construction), and the wire is smaller. See
        // formatDetector.ts for the catalog and threshold.
        if (!col.isMeasure && col.dataType === "String" && vals.size > 0) {
            // Use ALL distinct values (not just top-5) for the classifier — a longer sample makes
            // the dominant-signature decision more robust against stragglers.
            const allDistinct = Array.from(vals.entries()).sort((a, b) => b[1] - a[1]).map(e => e[0]);
            col.formatSignature = detectFormatSignature(allDistinct);
            // isFreeText (Layer C): the values are WORDS — a word-like format signature (outside
            // the id/machine/date/boolean set) with a non-trivial average length (>= 3 chars
            // filters 1-2 char codes a short-label classifier may label OTHER). Word clouds need
            // words. The length is measured here rather than read from avgLength, which stays a
            // level-20 statistic.
            const avgLen = nonblank > 0 ? datalen / nonblank : undefined;
            const nonWordFmt = /^(UUID|EMAIL_LIKE|URL_LIKE|PHONE_LIKE|NUMERIC_ID|HEX_ID|OPAQUE_ID_ALPHANUMERIC|DATE_STR|BOOLEAN)$/;
            if (col.formatSignature && !nonWordFmt.test(col.formatSignature)
                && (avgLen === undefined || avgLen >= 3))
                col.isFreeText = true;
        }

        // GEO detection — UNCONDITIONAL, outside the pl>=20 gate above, and the history of
        // this placement is worth its length. The block was WRITTEN as unconditional (its
        // original comment said so) but LIVED inside the gate, so at privacy levels 0 and 10
        // no geoKind was emitted, the server's geo gates never fired, and no map was ever
        // offered — silently, because nothing reports a signal that was never computed.
        //
        // The standing rule that resolves it (2026-08-16): the client does everything it can
        // to establish the exact, needed data SHAPE and ships that — a signal is
        // privacy-friendly when it is opaque to every single source value, regardless of the
        // privacy tier. Everything emitted here passes that test: geoKind is an enum,
        // geoMatchPct and dominantGeoRegionPct are percentages, geoAmbiguous is a bool, the
        // region fields are an enum and two small integers. No source value survives into any
        // of them. The tier keeps gating what it always gated — actual values, samples,
        // per-column stats a value could be read from.
        if (!col.isMeasure && vals.size > 0) {
            const geoEntries = Array.from(vals.entries()).sort((a, b) => b[1] - a[1]);
            const geo = detectGeo(geoEntries.map(e => e[0]), col.name, locale);
            if (geo !== null) {
                col.geoKind = geo.geoKind;
                col.geoMatchPct = geo.geoMatchPct;
                if (geo.geoAmbiguous) col.geoAmbiguous = true;
                // WHICH MAP FITS, for a country column. Computed here because this is the
                // only place that already holds every distinct value WITH its row count, and
                // the weighting is the point: forty US rows and one Japanese row is a US
                // dataset, and counting distinct values alone would call it 50/50 global and
                // frame it as a world map.
                if (geo.geoKind.indexOf("country") === 0) {
                    const reg = summarizeCountryRegionsWeighted(
                        geoEntries as ReadonlyArray<readonly [string, number]>);
                    if (reg) {
                        col.dominantGeoRegion = reg.dominantGeoRegion;
                        col.dominantGeoRegionPct = reg.dominantGeoRegionPct;
                        col.geoRegionCount = reg.regionCount;
                        if (reg.middleEastPct > 0) col.middleEastPct = reg.middleEastPct;
                    }
                }
            }
        }
    }

    private updateColumnStats10(pl: number, col: LLMColumnWithValue, nonblank: number, vals: Map<string, number>, prec: number, maxval: any, minval: any) {
        // VALUENATURE AND DISTINCTCOUNT SHIP AT EVERY TIER. Both are opaque
        // to every source value - an enum and a count - so by the standing shape-signal rule (the one
        // the geo block in updateColumnStats20 follows) the tier has no business withholding them, and
        // withholding them cost real charts: a report that sent no count could not have Funnel / Waterfall / Radar
        // offered for stages the reader HAD bound, and the server's tier-blind fallback
        // could only guess the nature. blankCount stays a level-10 statistic.
        const blanks = this._rows.length - nonblank;
        if (pl >= 10) {
            col.blankCount = blanks;
        }
        {
            col.distinctCount = vals.size + (blanks != 0 ? 1 : 0);
            col.valueNature = "Categorical";

            if (nonblank > 0) {
                if (col.dataType === "Integer" || col.dataType === "Decimal") {
                    // Type → cardinality → semantics ladder. `vals.size` is the
                    // distinct count of NON-BLANK values (col.distinctCount adds
                    // 1 for the blank bucket, which must not count toward
                    // uniqueness). See classifyNumericValueNature for the model.
                    col.valueNature = classifyNumericValueNature({
                        dataType: col.dataType,
                        isMeasure: !!col.isMeasure,
                        name: col.name,
                        distinct: vals.size,
                        nonblank,
                        prec,
                        maxval,
                        minval,
                    });
                } else if (col.dataType === "DateTime") {
                    col.valueNature = col.dateWithTime ? "Continuous" : "Ordinal";
                }
            }
        }
    }

    public getRowCount(): number {
        return this._rows.length;
    }

    // LEAF CARDINALITY (2026-07-13) — distinct count of the tuple of NON-MEASURE
    // (grouping) columns: the finest grain at which the data would be counted. The
    // server only has per-column marginals, never this JOINT distinctness — so the
    // client measures it here and ships it, letting AggregationAnalyzer decide whether
    // an implicit row COUNT is meaningful (rows repeat -> RowCount > leaf) or degenerate
    // (each row a unique tuple -> leaf ~ RowCount, a count is all-1s). One pass over the
    // accumulated rows; cached until reset().
    public getLeafCardinality(): number {
        if (this._leafCardinality !== null) return this._leafCardinality;
        const dimIdx: number[] = [];
        this._cols.forEach((c, i) => { if (!c.isMeasure) dimIdx.push(i); });
        if (dimIdx.length === 0) { this._leafCardinality = this._rows.length; return this._leafCardinality; }
        const seen = new Set<string>();
        for (const row of this._rows) {
            // JSON.stringify of the dimension tuple delimits fields unambiguously (no key collision).
            seen.add(JSON.stringify(dimIdx.map(di => row[di])));
        }
        this._leafCardinality = seen.size;
        return this._leafCardinality;
    }
    private _leafCardinality: number | null = null;

    // GEO EXTENT — WHERE the coordinates sit, which is a different question from whether the
    // data is geographic, and the one nothing answered. The lat/lon eligibility gate is a NAME
    // heuristic with no idea where the points land, so a table of European cities WITH
    // coordinates satisfies it and is then offered a North America basemap: every point off the
    // map or piled against its edge.
    //
    // Cross-column by nature (a latitude means nothing without its longitude), so it lives here
    // beside leaf cardinality rather than on any one column, and ships on the hints bag.
    //
    // The COUNTRY column is passed through when there is one, because a bounding box cannot
    // resolve the US/Canada border — southern Ontario sits below Boston, so Toronto and
    // Montreal fall inside any rectangle drawn around the contiguous US. Coordinates alone
    // answer the coarse question; the country makes the fine one right.
    //
    // Null when the data carries no coordinate pair, which is the common case and costs nothing:
    // the scan below is over column NAMES until a pair is actually found.
    public getGeoExtent(): GeoExtentSummary | null {
        if (this._geoExtentComputed) return this._geoExtent;
        this._geoExtentComputed = true;
        this._geoExtent = null;

        // Letter runs in any script, camelCase split: the same words an ASCII name always gave, and a
        // non-ASCII name read whole (`Längengrad` is no longer `l` + `ngengrad`).
        const tok = (n: string) => nameLetterRuns(n, { camel: true });
        let latIdx = -1, lonIdx = -1, countryIdx = -1;
        this._cols.forEach((c, i) => {
            const t = tok(c.name);
            // Coordinates may arrive as a measure or a dimension, so IsMeasure is not filtered;
            // a string-typed column is never a coordinate.
            const numericish = c.dataType === "Integer" || c.dataType === "Decimal";
            if (numericish && latIdx < 0 && t.some(x => LATITUDE_NAME_WORDS.has(x))) latIdx = i;
            else if (numericish && lonIdx < 0 && t.some(x => LONGITUDE_NAME_WORDS.has(x))) lonIdx = i;
            if (countryIdx < 0 && !c.isMeasure && typeof c.geoKind === "string"
                && c.geoKind.indexOf("country") === 0) countryIdx = i;
        });
        // No English pair: another language's words may name one, but only as a PAIR whose values fit their axes
        // (latitude within +-90, longitude within +-180) - `longitud` means length as often as longitude, so a word alone
        // never admits a column. The server applies the same rule to the same words.
        if (latIdx < 0 || lonIdx < 0) {
            const fits = (i: number, lim: number): boolean => {
                let n = 0;
                for (const row of this._rows) {
                    const v = row[i];
                    if (v === null || v === undefined || v === "") continue;
                    const x = Number(v);
                    if (!Number.isFinite(x) || x < -lim || x > lim) return false;
                    n++;
                }
                return n > 0;
            };
            let la = -1, lo = -1;
            this._cols.forEach((c, i) => {
                if (!(c.dataType === "Integer" || c.dataType === "Decimal")) return;
                const t = tok(c.name);
                const axis = t.some(x => LATITUDE_NAME_WORDS.has(x)) ? "lat"
                    : t.some(x => LONGITUDE_NAME_WORDS.has(x)) ? "lon"
                    : coordinateAxisOfWords(t);
                if (axis === "lat" && la < 0 && fits(i, 90)) la = i;
                else if (axis === "lon" && lo < 0 && fits(i, 180)) lo = i;
            });
            if (la < 0 || lo < 0) return null;
            latIdx = la; lonIdx = lo;
        }
        this._geoExtentLatIdx = latIdx;

        const pts: Array<{ lat: number | null, lon: number | null, country?: string | null }> = [];
        for (const row of this._rows) {
            const la = row[latIdx], lo = row[lonIdx];
            // Null/blank BEFORE coercion: +null is 0, and a phantom (0,0) would be counted as a
            // real point in the open Atlantic and drag the envelope toward the equator.
            const lat = (la === null || la === undefined || la === "") ? null : Number(la);
            const lon = (lo === null || lo === undefined || lo === "") ? null : Number(lo);
            pts.push({
                lat, lon,
                country: countryIdx >= 0 && countryRegion(this.STR(row[countryIdx])) ? this.STR(row[countryIdx]) : null,
            });
        }
        this._geoExtent = summarizeGeoExtent(pts);
        return this._geoExtent;
    }
    private _geoExtent: GeoExtentSummary | null = null;
    private _geoExtentComputed: boolean = false;
    private _geoExtentLatIdx: number = -1;

    // Class- and script-preserving mask of one sample value. See sampleMask.ts for why the
    // classes are Unicode categories and the pools are per script (2026-09-24: Cyrillic and
    // CJK values used to ship verbatim, because only ASCII letters counted as letters).
    private obfuscateString(input: string): string {
        return maskSampleText(input, GET_RANDOM);
    }

    /** A sample row's cell of a column whose values stay with the data, whatever type it arrived as: a date of birth becomes the first
     *  day of its year, and a number is masked, the same way each time it comes. */
    private sampleOfWithheld(col: LLMColumnWithValue, v: unknown, masks: Map<string, string>): string | null {
        const text = this.STR(v).trim();
        if (col.dataType == "DateTime") {
            const year = this.yearOf(v);
            return year ? `${year}-01-01T00:00:00.000Z` : null;
        }
        if (namesABirthDate(col.name) && isACalendarDay(text)) return `${text.slice(0, 4)}0101`;
        const key = `#${text}`;
        if (!masks.has(key)) masks.set(key, this.obfuscateNumber(text));
        return masks.get(key)!;
    }

    /** One of somebody's numbers for a sample row: other digits, as many of them. A leading zero would make it shorter. */
    private obfuscateNumber(input: string): string {
        return maskSampleText(input, GET_RANDOM, { keepLength: true }).replace(/^(-?)0(?=\d)/, (_m, sign) => sign + (/^-?1/.test(input) ? "2" : "1"));
    }

    public toObjectArray(): Record<string, any>[] {
        const english = this.liveEnglishAliases();
        return this._rows.map(row => {
            const obj: Record<string, any> = {};
            this._cols.forEach((col, index) => {
                obj[col.name] = row[index];
                // Compatibility key for code generated before the collapse - see
                // emitLegacyAggAliases. Written AFTER the canonical name so a (guarded-against,
                // but cheap to be sure of) collision can never overwrite the real column.
                if (this.emitLegacyAggAliases && col.hostName && col.hostName !== col.name
                    && !Object.prototype.hasOwnProperty.call(obj, col.hostName)) {
                    obj[col.hostName] = row[index];
                }
            });
            // English names for cached code generated in another UI language - see
            // armAliasesForCode. Written after EVERY live name, for the same reason as above.
            for (const [index, a] of english) {
                if (!Object.prototype.hasOwnProperty.call(obj, a.alias)) obj[a.alias] = row[index];
            }
            return obj;
        });
    }

    public async getCSVAsync(forSample: boolean): Promise<string> {
        const rows = [];
        let cnt = forSample ? 25 : 10000000;
        let len = forSample ? 4000 : 10000000;
        const strMap: Map<string, string> = new Map<string, string>();
        const wallClock = this.wallClockColumnIndexes();
        // Which columns hold somebody's numbers is the stats pass's finding. Asked for a sample before one ran, take it here and
        // let the next request measure again, with its own level and locale.
        if (forSample && this._computedStatsForLevel === null) {
            this.getColumnsWithStats("30");
            this._computedStatsForLevel = null;
        }

        for (const r of this._rows) {
            const obj = {};
            for (let c = 0; c < this._cols.length; c++) {
                const col = this._cols[c];
                let v = r[c];
                if (this.STR(v) != "") {
                    if (forSample && col.dataType != "String" && this._withheldCols.has(col)) {
                        v = this.sampleOfWithheld(col, v, strMap);
                    } else if (forSample && col.dataType == "String") {
                        if (strMap.has(v)) {
                            v = strMap.get(v);
                        } else {
                            const nv = this.obfuscateString(v);
                            strMap.set(v, nv);
                            v = nv;
                        }
                    } else {
                        if (col.dataType == "DateTime" && !col.dateWithTime) {
                            const d = v instanceof Date ? v : (typeof v === "string" ? (parseDateStable(v) ?? new Date(v)) : new Date(v));
                            v = (this.wholeDayIso(d) ?? d.toISOString().slice(0, 10)) + "T00:00:00.000Z";
                        } else if (wallClock.has(c) && v instanceof Date) {
                            v = utcWallClock(v);
                        }
                    }
                    len -= this.STR(v).length;
                } else {
                    v = null;
                }
                obj[c] = v;
                --len;
            }
            rows.push(obj);
            --cnt;
            if (cnt <= 0 || len <= 0) {
                break;
            }
        }

        const csv = await Papa.unparse(rows, { header: false });
        return csv;
    }

    // Column-name header line matching getCSVAsync's column ORDER (this._cols, by index).
    // getCSVAsync emits a HEADERLESS body; legacy cached code reads CSV_STRING with a bare
    // pd.read_csv (no names), so the host prepends this line at injection time — otherwise
    // pandas uses row 0 as the header and every column reference KeyErrors (v1->v2 upgrade
    // running cached v1 Python code). Built via Papa so escaping matches the data rows.
    public getCSVHeaderLine(): string {
        // Under emitLegacyAggAliases this line is being written FOR code that names the host's
        // column, so it carries that name INSTEAD of the collapsed one - one name per column,
        // never both. A CSV header is positional; a second column would shift every field.
        //
        // An armed English alias substitutes the same way, except for code that reads the
        // column's live name as well: that code keeps the live name in the one slot there is.
        const english = this.liveEnglishAliases();
        return Papa.unparse([this._cols.map((c, index) => {
            if (this.emitLegacyAggAliases && c.hostName) return this.STR(c.hostName);
            const e = english.get(index);
            return this.STR(e && e.headerName ? e.alias : c.name);
        })]);
    }

    /**
     * The host's query name for each column, parallel to the columns - in Power BI
     * `Sum(Leads.Volume)` for an automatic aggregation and `Leads.Region` for a plain column. The
     * language-invariant twin of a name the host may have composed in the viewer's language; see
     * englishImplicitAggNames. Optional: a host without query names never calls this and never gets
     * an English alias.
     *
     * Kept OFF the column objects on purpose. A query name spells the model's table, which the
     * shape has never carried, and the column objects are what a host serialises for the server.
     *
     * Replacing the names drops any English alias armed against the old ones.
     */
    public setHostQueryNames(names: ReadonlyArray<string | null | undefined> | null | undefined): void {
        this._hostQueryNames = (names ?? []).map(n => (n === null || n === undefined) ? null : this.STR(n));
        this._englishAliases = new Map();
    }

    /**
     * The name and query name each column had when the saved code was generated, as the host stored them with the chart. A
     * stored name whose query name equals a live column's query name becomes a candidate second name for that column, under
     * the same rules as the English one (aliasesForCode). Entries without a query name are ignored. A host passes null when it
     * has none, or when the stored names must not answer (generationColumnsAnswerInLocale).
     *
     * The same list again changes nothing, so a host may call this before every render; a different list drops what was armed.
     */
    public setGenerationColumns(cols: ReadonlyArray<{ n: string; q: string }> | null | undefined): void {
        const next = (cols ?? [])
            .filter(c => !!c && typeof c.n === "string" && c.n !== "" && typeof c.q === "string" && c.q !== "")
            .map(c => ({ n: c.n, q: c.q }));
        const sig = JSON.stringify(next);
        if (sig === this._generationColumnsSig) return;
        this._generationColumns = next;
        this._generationColumnsSig = sig;
        this._englishAliases = new Map();
    }

    /**
     * Every second name a column would answer to for THIS code, without arming anything - the
     * question a host's pre-render guard asks before it decides whether cached code can find its
     * columns. See ColumnNameAlias for the two causes.
     *
     * A doubled-prefix alias follows `codeNeedsLegacyAggNames` exactly (all renamed columns, when
     * the code names any host name). An English alias is stricter, because it can land in a CSV
     * header where a wrong one would displace a live name: the code must READ the English name (a
     * quoted literal, see codeReadsColumn), no column may already answer to it, exactly one of the
     * query name's candidates may be read, and exactly one column may claim it. Anything less
     * aliases nothing - a guess would put one column's data under another column's name.
     */
    public aliasesForCode(code: string | null | undefined): ColumnNameAlias[] {
        const out: ColumnNameAlias[] = codeNeedsLegacyAggNames(code, this._cols) ? this.legacyAliases() : [];
        for (const a of this.englishAliasesFor(code).values()) {
            out.push({ name: a.name, alias: a.alias, reason: a.reason });
        }
        return out;
    }

    /**
     * Arm the aliases THIS code needs and disarm every other, then report what is armed. A host
     * calls it at the entry of every render of cached code, so a regeneration that no longer needs
     * an alias turns it off without waiting for a data rebuild. Sets emitLegacyAggAliases too, so
     * everything that already reads that switch follows.
     */
    public armAliasesForCode(code: string | null | undefined): ColumnNameAlias[] {
        this.emitLegacyAggAliases = codeNeedsLegacyAggNames(code, this._cols);
        this._englishAliases = this.englishAliasesFor(code);
        return this.getArmedAliases();
    }

    /** The aliases toObjectArray and getCSVHeaderLine are emitting right now - what a host passes on
     *  to a renderer that builds its own column list, so every surface answers to the same names. */
    public getArmedAliases(): ColumnNameAlias[] {
        const out: ColumnNameAlias[] = this.emitLegacyAggAliases ? this.legacyAliases() : [];
        for (const a of this.liveEnglishAliases().values()) {
            out.push({ name: a.name, alias: a.alias, reason: a.reason });
        }
        return out;
    }

    private legacyAliases(): ColumnNameAlias[] {
        const out: ColumnNameAlias[] = [];
        for (const c of this._cols) {
            if (c && c.hostName && c.hostName !== c.name) {
                out.push({ name: this.STR(c.name), alias: this.STR(c.hostName), reason: "doubled-agg-prefix" });
            }
        }
        return out;
    }

    private englishAliasesFor(code: string | null | undefined): Map<number, ArmedNameAlias> {
        const armed = new Map<number, ArmedNameAlias>();
        // A rebuilt date answers to its source field without any query name (below), so only an index with neither stops here.
        const anySourceField = (this._cols ?? []).some(c => !!c && !!(c as any).isReassembledDate && !!(c as any).sourceField);
        if (!code || (this._hostQueryNames.length === 0 && !anySourceField) || !this._cols || this._cols.length === 0) return armed;
        const text = String(code);
        // Every name a column already answers to is off limits, the host's pre-collapse names
        // included: an English viewer's `Sum of Volume` needs no alias, and an English
        // `Sum of Sum of Revenue` is already the doubled-prefix alias.
        const taken = new Set<string>();
        for (const c of this._cols) {
            if (!c) continue;
            taken.add(this.STR(c.name));
            if (c.hostName) taken.add(this.STR(c.hostName));
        }
        const claims = new Map<string, number[]>();
        const storedOnly = new Set<string>();
        const sourceOnly = new Set<string>();
        for (let i = 0; i < this._cols.length; i++) {
            if (!this._cols[i]) continue;
            const q = this._hostQueryNames[i];
            // A field re-aggregated since the query name was minted keeps that name: the name or type gives it away.
            const english = englishAggAliasContradicted(q, this._cols[i].name, this._cols[i].dataType)
                ? [] : englishImplicitAggNames(q);
            // The names this field had when the code was generated. No contradiction test here: a query name often spells a
            // function the column no longer holds (Average of X on Sum(T.X)), and the stored name was true when stored. The
            // host withholds a query name it saw re-aggregated in this session, and withholds the whole list in the locale the
            // code was generated in.
            const live = this.STR(this._cols[i].name);
            const stored: string[] = [];
            if (q) {
                for (const g of this._generationColumns) {
                    if (g.q !== q) continue;
                    for (const n of [g.n, collapseRepeatedAggPrefix(g.n)]) {
                        if (n && n !== live && !english.includes(n) && !stored.includes(n)) stored.push(n);
                    }
                }
            }
            // A DATE REBOUND AS A HIERARCHY (item 1399): the host rebuilds one date from the levels, named "Date" (code generated
            // on a hierarchy reads that), with the field it came from beside it. A chart saved on the plain date reads the field's
            // name, so the rebuilt date answers to it too - for code that reads it, and only when no other column claims it.
            const src = (this._cols[i] as any).isReassembledDate ? this.STR((this._cols[i] as any).sourceField) : "";
            const fromSource = src && src !== live && !english.includes(src) && !stored.includes(src) ? [src] : [];
            const read = [...english, ...stored, ...fromSource].filter(n => !taken.has(n) && codeReadsColumn(text, n));
            if (read.length !== 1) continue;
            claims.set(read[0], [...(claims.get(read[0]) ?? []), i]);
            if (stored.includes(read[0])) storedOnly.add(read[0]);
            else if (fromSource.includes(read[0])) sourceOnly.add(read[0]);
        }
        for (const [alias, indexes] of claims) {
            if (indexes.length !== 1) continue;
            const name = this.STR(this._cols[indexes[0]].name);
            armed.set(indexes[0], { name, alias, headerName: !codeReadsColumn(text, name),
                reason: storedOnly.has(alias) ? "stored-query-name" : sourceOnly.has(alias) ? "reassembled-date-source-field" : "english-implicit-agg" });
        }
        return armed;
    }

    // An armed English alias applies only while its column still carries the name it was armed
    // for, so columns replaced after arming can never inherit another column's alias.
    private liveEnglishAliases(): Map<number, ArmedNameAlias> {
        const live = new Map<number, ArmedNameAlias>();
        for (const [index, a] of this._englishAliases) {
            const col = this._cols ? this._cols[index] : null;
            if (col && this.STR(col.name) === a.name) live.set(index, a);
        }
        return live;
    }

    public addRow(colvals: any[], originalIdx?: number) {
        // Value-identical rows are collapsed by DEFAULT: duplicates carry no shape
        // information and inflate every distribution statistic derived from counts.
        //
        // Set `dedupRows = false` when row identity matters more than shape fidelity —
        // the accumulated rows must line up one-to-one with the source for selection
        // round-tripping, or repetition is itself the signal (raw event streams, where
        // the same reading twice is data rather than noise). The hashing is skipped
        // entirely in that mode, so it costs nothing to turn off.
        //
        // The hash reads the values AS THE HOST SENT THEM, before trimmedCells: two source rows that differ only by
        // whitespace stay two rows, so a merge of 'Student Rush ' into 'Student Rush' never costs a row its identity
        // or its measure.
        if (this.dedupRows) {
            let str = "";
            for (const v of colvals) {
                str += this.STR(v) + "~";
            }
            const hash = SIMPLE_STRING_HASH(str);

            if (this._rowHashes.has(hash)) {
                return false;
            }
            this._rowHashes.add(hash);
        }

        this._rows.push(trimmedCells(colvals));
        // A kept row changes every count the profile reports (distinct values, leaf cardinality, the measure verdict), so a
        // profile taken before it - What Fits on a load Power BI was still delivering - must be measured again.
        this.invalidateStats();
        this._origIndices.push(originalIdx === undefined || originalIdx === null ? -1 : originalIdx);
        return true;
    }

    public getOriginalRowIndex(i: number): number {
        if (i < 0 || i >= this._origIndices.length) return -1;
        return this._origIndices[i];
    }

    /**
     * Forget the computed column statistics, keeping the rows, so the next getColumnsWithStats measures again. For a host
     * whose profile changed inputs after the first measurement - the admin-1 lookup arrived, or the reader toggled
     * deriveProvinces - without re-adding every row. addRow calls it for every row it keeps: a profile taken before the
     * last rows arrived describes a table that no longer exists.
     */
    public invalidateStats(): void {
        this._computedStatsForLevel = null;
        this._geoExtentComputed = false;
        this._geoExtent = null;
        this._geoExtentLatIdx = -1;
        // Both read isMeasure, which the stats pass may promote, and both count rows.
        this._leafCardinality = null;
        this._inferredMeasureFlags = null;
    }

    public reset(): void {
        this.invalidateStats(); this._preStatsFields = null; this._statsAddedKeys = null;
        this._inferredMeasureFlags = null;
        this._cols = [];
        this._rows = [];
        this._origIndices = [];
        this._rowHashes = new Set<number>();
        this._leafCardinality = null;
        this._hostQueryNames = [];
        this._englishAliases = new Map();
        this._generationColumns = [];
        this._generationColumnsSig = "[]";
        this._renamedRepeats = [];
    }

    /**
     * THE ONE PLACE A COLUMN NAME ENTERS THE ENGINE, which is why the doubled-aggregation-prefix
     * collapse lives here (2026-09-04). Every host reaches the profiler through this method -
     * the visual's buildIndex, ingest's decoders, the MCP client - so a rule applied here is
     * applied on every surface with no host edit at all.
     *
     * IT HAS TO BE THIS SEAM AND NOT THE SHAPE. The name is not a label, it is a KEY: the same
     * list feeds the shape the server gates on, the prompt the model reads, and `toObjectArray`
     * / `getCSVAsync`, whose keys the generated code indexes by. Collapsing it anywhere later
     * would rename the column in the prompt and leave the data holding the old key, and the
     * chart would draw nothing. Renaming here keeps all four in step by construction.
     *
     * A COLLISION IS LEFT ALONE. Bind `Sum of Revenue` as a dimension and Sum() it as a measure
     * and the host hands us `Sum of Revenue` and `Sum of Sum of Revenue`; collapsing the second
     * onto the first would silently merge two columns into one key and drop a column's data.
     * The host's name wins in that case - an ugly name is a far smaller harm than a lost column.
     *
     * Idempotent (a collapsed name has nothing left to collapse), so the matrix-recovery path's
     * repeated setColumns calls are safe.
     *
     * TWO COLUMNS WITH ONE NAME ARE TOLD APART LAST (tellApartRepeatedNames): the first keeps the
     * name, later ones become `Name (2)`. Last, so a collapsed name that now equals another column's
     * is told apart too. Same seam, same reason: the shape and the rows stay in step. Also idempotent.
     */
    public setColumns(cols: LLMColumnWithValue[]): void {
        this.invalidateStats(); this._preStatsFields = null; this._statsAddedKeys = null;
        this._inferredMeasureFlags = null;
        this._cols = cols;
        this._renamedRepeats = [];
        if (!cols || cols.length === 0) return;
        const taken = new Set<string>(cols.map(c => this.STR(c?.name)));
        for (const c of cols) {
            if (!c) continue;
            const original = this.STR(c.name);
            const collapsed = collapseRepeatedAggPrefix(original);
            if (!collapsed || collapsed === original || taken.has(collapsed)) continue;
            taken.delete(original);
            taken.add(collapsed);
            c.hostName = original;
            c.name = collapsed;
        }
        if (this.tellApartNames) {
            const before = cols.map(c => this.STR(c?.name));
            const after = tellApartRepeatedNames(before);
            for (let i = 0; i < cols.length; i++) {
                if (!cols[i] || after[i] === before[i]) continue;
                this._renamedRepeats.push({ index: i, from: before[i], to: after[i] });
                cols[i].name = after[i];
            }
        }
    }
}

// A NAME THAT SAYS OUTCOME, for the binary-outcome flag. After `is`/`has`, any letter, digit or underscore in any script
// (`isActive`, `hasÄnderung`). Otherwise the name is split into words (camel case and any non-letter, non-digit) and a
// word must BE an outcome word: matched anywhere, `win`, `pass` and `active` read Window, Winter, Passenger, Compass and
// Interactive as outcomes. The short words count whole, with their inflections; the long distinctive stems count at a
// word's start (Churned, Defaulted, Approval, Cancelled, Delinquent).
const OUTCOME_WORDS = new Set([
    "active", "inactive", "flag", "flags", "flagged", "paid", "unpaid", "win", "wins", "won", "winner",
    "pass", "passed", "passes", "fail", "failed", "fails", "failure", "failures",
]);
const OUTCOME_STEM = /^(?:default|churn|fraud|approv|convert|cancel|delinquen)/u;

/** One word of a name (lower case) that nameReadsAsOutcome reads: an outcome word or stem, or the `is`/`has` lead. */
export function isOutcomeNameWord(word: string): boolean {
    const w = word.toLowerCase();
    return w === "is" || w === "has" || OUTCOME_WORDS.has(w) || OUTCOME_STEM.test(w);
}

export function nameReadsAsOutcome(name: string | null | undefined): boolean {
    const n = String(name ?? "");
    if (/^(is|has)[_\p{L}\p{N}]/iu.test(n)) return true;
    const words = n.replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, "$1 $2").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 0);
    return words.some(w => OUTCOME_WORDS.has(w) || OUTCOME_STEM.test(w));
}
