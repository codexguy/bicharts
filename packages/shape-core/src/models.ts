import type { TemporalCadence } from "./cadence";
import type { SeriesCompleteness } from "./seriesCompleteness";
import type { MeasurePersistence } from "./measurePersistence";
import type { CycleDiscriminationEntry } from "./cycleDiscrimination";
export type { TemporalCadence, TemporalRun } from "./cadence";
export type { SeriesCompleteness, SeriesCoverage } from "./seriesCompleteness";
export type { MeasurePersistence } from "./measurePersistence";
export type { CycleDiscriminationEntry } from "./cycleDiscrimination";

export type LLMRequestModifier =
    {
        code: string,
        not: boolean,
        userText?: string
    };

export type SimpleColumn =
    {
        name: string,
        dataType: string,
        tableName: string
    }

export type VegaRendererPayload =
    {
        vegaType: string,
        vegaMode: string,
        configSpec?: string
    }

/**
 * TWO-SET PAIRING, long form (2026-10-09): the table holds the SAME RECORDS TWICE, once per set, and one
 * column identifies the record. `key` names that column and `discriminator` names the column with exactly
 * two non-blank values that says which set a row belongs to; both columns carry this one object.
 *
 * Counts, one integer percentage, two column names and an enum - never a value - so it ships at every
 * privacy tier. A = the discriminator's FIRST value in `setOrder`; B = the other.
 *
 * Measured on the rows the engine holds. The visual and the chart MCP collapse byte-for-byte duplicate
 * rows before the engine sees them, so a row repeated exactly inside one set is invisible to the
 * duplicate counts; a key repeated with ANY differing value is counted.
 */
export type TwoSetPairing =
    {
        /** "wide" is reserved for the chart's own build. */
        form: "long",
        key: string,
        discriminator: string,
        /** Distinct keys present in set A / set B / both sets. A row with a blank key joins no key. */
        keysA: number,
        keysB: number,
        keysBoth: number,
        /** Keys appearing in two or more rows of that set. > 0 means the key is NOT unique per record. */
        duplicateKeysA: number,
        duplicateKeysB: number,
        /**
         * Integer 0-100: the share of `keysBoth` whose every COMPARED field is equal (every column but the
         * key and the discriminator). Text is compared on the trimmed cell, numbers as numbers and exactly,
         * a blank equals a blank. A key repeated inside a set is compared by its first row there. 100 only
         * when every key in both sets is identical, and 0 only when none is, however the share rounds.
         */
        identicalPct: number,
        /** Rows whose discriminator cell is blank: they belong to neither set (never a third set). */
        discriminatorBlankRows: number,
        /**
         * Keys of that set that merge with another key of the SAME set under `looseNameKey` (case,
         * punctuation and accents ignored), counted as the keys involved. A loose form under four characters
         * is a code and is never merged.
         */
        looseCollisionsA: number,
        looseCollisionsB: number,
        /**
         * How A was chosen. "temporal": the discriminator is a time column whose two values read as calendar
         * points, and A is the earlier. "none": A is the alphabetically first value (UTF-16 order of the
         * cell text), the fallback for any other column and for a time column whose values do not read as
         * calendar points ("Jan" / "Feb" alone carry no year, so they order as text).
         */
        setOrder: "temporal" | "none",
    }

/**
 * SCORE SEPARATION (2026-10-09), one entry per yes/no outcome a numeric column could rank. The statistic
 * is the area under the ROC curve with the RARER outcome value as the positive class and a HIGHER score
 * as the positive direction, so no outcome value ever ships: a consumer that knows the class it flags for
 * reads `1 - aucMinorityHigh` when that is the other value, and `1 - auc` again when lower scores point at
 * it. Scores tied across the two classes count half. An exact tie of the two class counts takes the
 * alphabetically first value (UTF-16 order of the cell text) as the rare one.
 *
 * Counts, a count of tied rows and a probability rounded to four places, with the outcome's column name:
 * never a value, so it ships at every privacy tier.
 */
export type ScoreSeparationEntry =
    {
        /** The outcome column's name. */
        outcome: string,
        /** AUC, rare value positive, higher score positive. 4 decimal places. */
        aucMinorityHigh: number,
        /** Rows of the rarer / the commoner outcome value that carry a score. */
        nMinority: number,
        nMajority: number,
        /** Rows that share their score with at least one other row, among the rows counted above. */
        ties: number,
    }

export type LLMColumnWithValue =
    {
        name: string,
        // What the HOST called this column, when the engine renamed it (2026-09-04). Set only
        // by the doubled-aggregation-prefix collapse in IndexedText.setColumns - `Sum of Sum of
        // Revenue` arrives, `Sum of Revenue` is what the shape, the prompt, the generated code
        // and the dataset all then use. Absent whenever the host's name survived unchanged, so
        // its PRESENCE is the signal that a rename happened.
        //
        // Ships on the wire and the server does not model it, so it is dropped there silently -
        // deliberately: nothing server-side may act on it, because the server never sees the
        // data and the renamed column IS the data's column. It exists for the host (the legacy
        // alias below) and for triage, where "the host called it X" is otherwise unrecoverable.
        hostName?: string,
        dataType: string,
        modelDesc?: string,
        lowValue?: any,
        highValue?: any,
        // The two above are each rounded away from the data to one leading digit, because the column holds the numbers of
        // particular people, accounts or documents (recordNumbers.ts). The range is a size: an end equals a value of the column
        // only where that value was round already. Its average, median and sum are then absent. For dates of birth the two are the
        // first and the last day of their years. Set only when true.
        boundsRounded?: boolean,
        avgValue?: any,
        medianValue?: any,
        distinctCount?: number,
        blankCount?: number,
        avgLength?: number,
        modelFormat?: string,
        dateWithTime?: boolean,
        // A TIME OF DAY WITH NO DATE: every value is a clock reading on the spreadsheet epoch's day zero (1899-12-30), the
        // way Power BI's Time type and an Excel time cell store it (util.datesAreTimeOfDayOnly). The date part is storage,
        // never a day anyone observed, so a consumer draws such a column on a 0-24 h axis, prints no date, and reads no span
        // in days off it. Set only when true, on a DateTime column with dateWithTime; a boolean, so it ships at every tier.
        timeOfDayOnly?: boolean,
        isMeasure: boolean,
        numericPrecision?: number,
        topCategories?: number[],
        valueNature?: string,
        // Client-side temporal classification (2026-06-05). The client has the
        // ACTUAL cell values, so it can recognise temporal axes the server's
        // summary model can't — a DateTime column, a year-as-integer, OR a
        // PERIOD STRING ("2024-Q1", "2024-01", "Jan 2024"). Ships a boolean (never
        // the raw values). The server's ChartFilter temporal gates (HasDate /
        // NeedsTimeProgression) trust this flag first, falling back to their own
        // DateTime/year-int heuristic for older clients that don't send it.
        isTemporal?: boolean,
        // A DATE STORED AS TEXT, and how to read it (2026-08-19). Set ONLY on a String
        // column whose values are full calendar dates - "2024-03-15", "15/03/2024",
        // "03.15.2024" - so that isTemporal above is true for a reason the server and the
        // generated code can ACT on. Genesis: a real user's project schedule arrived with
        // four date columns typed as text (a CSV import, Spanish locale); nothing
        // recognised them as dates, every time-based chart was ineligible, and the user
        // was handed a network diagram whose nodes were dates. A boolean alone would have
        // made Gantt ELIGIBLE and then left the code parsing "15/03/2024" with
        // new Date(), which is Invalid Date - so the PATTERN ships with the flag.
        //
        // The value is a strptime / d3.timeParse specifier - "%Y-%m-%d", "%d/%m/%Y",
        // "%m/%d/%Y", "%d.%m.%Y", "%Y-%m-%dT%H:%M:%S" - because that one vocabulary is
        // read verbatim by d3.timeParse AND by Python's strptime / pandas to_datetime,
        // so a single field serves every renderer. Day/month ORDER is resolved from the
        // values when any value decides it (a first field over 12 is a day), and from
        // the host locale otherwise (en-US reads month-first; the rest of the world
        // day-first), except a dotted date ("05.03.2024"), which is day-first in every
        // locale. A pattern, never a value: it is opaque to every source cell and
        // ships at EVERY privacy tier. Absent on DateTime columns (they need no
        // parsing), on measures, on period strings ("2024-Q1"), and on older clients.
        temporalTextPattern?: string,
        // NUMBERS STORED AS TEXT (2026-12-01). Set ONLY on a String column (dimension or measure) whose every non-blank
        // value is a number once ONE unit token is taken off it: "12.5%", "₹4,20,000", "R$ 1.234,56", "(300)". A KPI
        // handed over as text (a FORMAT() measure, a text column) is otherwise profiled a category, and a server that reads
        // only dataType / valueNature draws its values as diagram nodes. dataType and valueNature are NOT changed: the host
        // cannot rebind the column, and a consumer reading the rows still finds text. See readNumericText (numberText.ts).
        //   numericText:     true; absent (never false) on every other column, so other shapes are byte-identical.
        //   numericTextUnit: "percent" | "currency:<ISO 4217 code>" (e.g. "currency:INR") | "plain".
        //   numericTextMin / numericTextMax: the smallest and largest parsed number, as written (12.5 for "12.5%").
        // The flag and unit are opaque to every source value and ship at every privacy tier; the range is values, so it
        // rides the pl >= 20 gate lowValue / highValue ride. It is absent at every tier when any value is a bare run of seven
        // digits or more ("5550101234"), because the smallest and largest of those are somebody's numbers.
        numericText?: boolean,
        numericTextUnit?: string,
        numericTextMin?: number,
        numericTextMax?: number,
        // Client-measured ADDITIVITY of a measure column (2026-06-05). The client
        // has the real cell values, so it can MEASURE whether a measure stacks /
        // sums meaningfully instead of guessing from the column NAME (the old
        // server-side regex approach that mislabeled "Channel_Revenue_Share" as a
        // forbidden rate). Ships an enum only — never raw values.
        //   "additive"       — sums/stacks meaningfully (revenue, counts). Group
        //                       sums vary with group size.
        //   "part_of_whole"  — a share / % of total: the parts sum to a CONSTANT
        //                       whole (1 or 100) under grouping, so it legitimately
        //                       stacks to 100%. partOfWholeDim names the dimension
        //                       it partitions; wholeWasPercent distinguishes 100 vs 1.
        //   "intensive_rate" — an independent rate/ratio (margin, NPS, uptime%):
        //                       summing is meaningless → use mean/median, never stack.
        //   "unknown"        — undecidable here (data still loading, or no host
        //                       aggregation hint on a bare DAX measure). The server
        //                       falls back to its legacy name-regex for these.
        // Only set on measure columns. See classifyAdditivity in IndexedText.ts.
        additivity?: "additive" | "part_of_whole" | "intensive_rate" | "unknown",
        partOfWholeDim?: string,
        // Host metadata (DataViewMetadataColumn.discourageAggregationAcrossGroups,
        // 2026-06-05): the model marked this measure non-summable (ratio/average/
        // model measure). Fed into classifyAdditivity as an authoritative intensive
        // signal (after the part-of-whole data test). Closes the explicit-DAX gap.
        discourageAggregationAcrossGroups?: boolean,
        // The aggregation the HOST applied to this measure before the rows arrived
        // (for example "Sum"), when the host knows it. The server reads only whether
        // it is present on a measure: then a refusal for too few raw rows also says
        // to set the measures to Don't summarize. Hosts that never aggregate omit it.
        hostAggregation?: string,
        skewness?: number,
        // Tier 1 statistical-shape additions (2026-05-21). Aggregates over
        // the WHOLE column — describe shape, never reveal raw values.
        // Computed in IndexedText.updateColumnStats20 (O(n) per column,
        // reuses existing scans, no extra round-trip).
        //   stdDev:          population standard deviation. Numeric only.
        //                    Combined with avgValue, gives σ/μ — the
        //                    cleanest "is this measure flat?" signal.
        //   sum:             total of all numeric values. Lets the server
        //                    pre-compute Top-N share for rule (e) without
        //                    waiting for codegen runtime self-check.
        //   modalShare:      0.0-1.0 fraction of non-blank rows in the
        //                    most-common categorical value. Detects
        //                    dominance patterns ("Country=US=87%").
        //   sortedDirection: "asc" / "desc" / "none" — was the source
        //                    column already in order? Helps detect
        //                    implicit time series.
        stdDev?: number,
        sum?: number,
        modalShare?: number,
        sortedDirection?: "asc" | "desc" | "none",
        // Tier 2 shape additions (2026-05-25). Both gated to pl >= 20 (same
        // privacy class as sampleCsv) — they're a richer view of what the
        // raw rows already permit, not a new leak class.
        //   topCategoryValues: the actual VALUE LABELS of the top-K most
        //                      common categorical entries, paired by index
        //                      with the first K entries of topCategories
        //                      (the counts). Without these, the LLM saw
        //                      shape (long-tail vs uniform) but had to
        //                      guess semantic type from the column NAME
        //                      alone. With them, airport-code / ISO-country
        //                      / weekday / id-like recognition is direct.
        //                      K=5 keeps the wire small (~150B per column).
        //   quantiles:         p05/p25/p75/p95 for numeric columns. Lets
        //                      the LLM decide log-scale / axis-truncation
        //                      from explicit outlier signal instead of
        //                      inferring from min/max/avg/median. Powers
        //                      the "outlier-squashed-bars" failure class
        //                      (Image-1 case from the 2026-05-16 review).
        topCategoryValues?: string[],
        quantiles?: { p05?: number, p25?: number, p75?: number, p95?: number },
        // Format-signature derived from raw values BEFORE obfuscation (see
        // formatDetector.ts). Populated only for String-dataType columns —
        // replaces topCategoryValues for those, which used to ship
        // class-preserving obfuscated tokens for the LLM to back-infer
        // format from. Now the inference is done once on the client and
        // shipped as a single enum-like string (e.g. "ALL_UPPER_FIXED_3"
        // for IATA codes, "TITLE_CASE_WORDS" for proper names, "EMAIL_LIKE",
        // "OPAQUE_ID_ALPHANUMERIC", etc.). Non-String dataTypes still
        // ship raw topCategoryValues — their values aren't private and
        // the LLM needs them verbatim (Boolean true/false, etc.). The exception is a
        // column named for an identifier: its numbers belong to particular people or
        // accounts, so it ships none (a place's codes and a date key still do).
        formatSignature?: string,
        // Client-side ordinal-scale detection (2026-05-26). Set when this
        // categorical column's distinct values match a known ordinal catalog
        // pattern — Likert agreement / satisfaction / quality, frequency,
        // intensity, severity, importance, etc. (see ordinalDetector.ts).
        //   ordinalPattern: catalog name, e.g. "likert5_agreement". Telemetry +
        //                   server-side conditional logic. NULL when no match.
        //   orderedDomain:  the user's ORIGINAL value strings (preserving
        //                   their capitalization / spacing / pluralization)
        //                   sorted into the catalog pattern's inherent order.
        //                   The LLM passes this array directly into a
        //                   `domain(...)` call at render time so the axis
        //                   honors Likert order (Strongly Disagree → Strongly
        //                   Agree) rather than alphabetical or count-desc.
        // Detection runs BEFORE obfuscation. Shipping the matched values is
        // not a privacy concern — Likert / frequency / intensity terminology
        // is public-domain, and the LLM-emitted code reads the same strings
        // out of data.rows at render time anyway.
        ordinalPattern?: string,
        orderedDomain?: string[],
        // Tier B safe short-code values (2026-05-31). Set when a categorical is
        // NOT a recognized ordinal but its values are clearly non-PII short
        // codes (≤2 alphabetic chars each, ≤15 distinct — see
        // safeDistinctValuesToShip). Carries the ACTUAL distinct values
        // (unobfuscated, NO order claim) so the LLM derives the axis domain
        // from real data instead of guessing labels it can't see (the freemium
        // empty-filter failure, a production incident). Privacy: this ships actual
        // user values, so — like orderedDomain — it is gated to privacy level
        // >= 20 ("+Include Column Detailed Stats") in IndexedText and omitted
        // below that. See the Privacy Level setting description.
        safeDistinctValues?: string[],
        // Set on columns that came from the "Group by" well (2026-05-28). These
        // are the user-declared PRIMARY grouping/series dimension(s) and map to
        // the leading matrix hierarchy levels. The server turns this into a
        // codegen directive ("lead the visualization with these as the series /
        // breakdown"); the host also mints group-level selectionIds for them so
        // drill-through / context-menu act at the group granularity.
        isGrouping?: boolean,
        // Date-hierarchy unshred tags (2026-06-27). When PBI shredded a Date into
        // Year/Quarter/Month/Day, the client KEEPS those parts (isDatePart=true) and
        // ADDS one reassembled DateTime column (isReassembledDate=true); both carry the
        // same dateGroupId. Lets the server treat the whole hierarchy as ONE dimension
        // (don't double-count parts + Date in flow/coverage gates) and hide the synthetic
        // Date from the displayed SourceFieldList. Absent on non-date / legacy clients.
        isDatePart?: boolean,
        isReassembledDate?: boolean,
        dateGroupId?: string,
        // THE FIELD A REASSEMBLED DATE CAME FROM (2026-09-23). Set on the isReassembledDate
        // column only: the source date field's own name, taken from the hierarchy's query-name
        // stem ("Sales.Order date.Variation.Date Hierarchy" -> "Order date"). The column's NAME
        // stays the generic "Date" / "Date 2", because saved charts read that name and the
        // schema hash must not move; this is what lets a consumer say WHICH date it is when a
        // binding carries two hierarchies. Absent when the stem names no field.
        sourceField?: string,
        // HOW THE TIME VALUES ARE SPACED, and where they stop (2026-09-12). Set on a
        // temporal non-measure column with at least three readable points; the measurement, and
        // why no threshold on it lives here, are in cadence.ts.
        //
        // lowValue / highValue / distinctCount describe a time column as an interval and a
        // count, and those three together cannot tell sixteen consecutive days from sixteen
        // readings taken in two weeks a month apart. A consumer that CONNECTS points with a
        // line needs that difference: the second draws a line over days nobody observed. A
        // production sensor chart did exactly that — one monotone curve plus an OLS trend across a
        // 23-day hole — while three separate rules in its own prompt forbade it, because
        // nothing on the wire could tell the model the hole was there.
        //
        // Counts, ratios and an inferred period NAME, so the descriptor ships at every privacy
        // tier. `runBounds` is the exception and names calendar dates, so it rides the pl>=20
        // gate lowValue / highValue already ride; a consumer must still work without it.
        temporalCadence?: TemporalCadence,
        // WHICH SERIES OF THIS TIME AXIS ARE SHORT (2026-09-24). On the same temporal column as
        // temporalCadence: temporalCadence says whether the COLUMN skips periods, this says which
        // series of one categorical (seriesColumn) miss periods the axis has - a late start, an
        // early end, a hole - and how much of the axis each covers. A panel whose date column is
        // perfectly contiguous can still have half its series starting late, and a chart drawing
        // one line or lane per series zero-fills them into falls no observation supports.
        //
        // ABSENT when no series is missing a period, when fewer than half the (series x period)
        // cells hold an observation (an event log or an identifier, not a panel), when no regular
        // grain resolved, or when no column qualifies as the series key. The measurement, the key
        // rule and the thresholds are in seriesCompleteness.ts.
        //
        // Counts, ratios and the column's name ship at every privacy tier. Inside each series,
        // `first` / `last` name calendar periods and ride the pl>=20 gate runBounds rides; `name`
        // is a category value and ships only where that column's values already ship verbatim.
        // A consumer must phrase the fact without either.
        seriesCompleteness?: SeriesCompleteness,
        // HOW THIS MEASURE MOVES ALONG THE TIME AXIS (measurePersistence.ts). Two scale-free ratios of the
        // measure's series in date order - the median step over the median value, and the von Neumann
        // ratio of the residuals of a straight-line fit - plus the series count and the median points
        // per series. A level read at a point in time (a closing price, a gauge, a balance) carries each
        // value over from the last; an amount that accrues (revenue, units) does not, and the two look
        // alike in a column's summary statistics. The series run along the first temporal column that is
        // not a measure or a date part, cut by the same key `seriesCompleteness` reads.
        //
        // ABSENT when the table has no such time column, when no series has six points with some
        // variation, and on any column that is not a measure. Counts and ratios, so it ships at every
        // privacy tier. MEASUREMENT only: what counts as persistent enough is the consumer's policy.
        persistence?: MeasurePersistence,
        // Per-column value-set OVERLAP statistic (2026-06-07). For each OTHER
        // non-measure column, the PERCENT of THIS column's distinct values that
        // also appear in that column. A STATISTIC about values (never the values
        // themselves) — lets the server KNOW, not guess, whether two categorical
        // dimensions share members (a node that is both a source and a target →
        // bidirectional flow → don't colour nodes by role) or are disjoint
        // (bipartite). Computed in IndexedText; privacy-safe (a percent + a column
        // name the server already has).
        sharedValueRatioWithOthers?: { otherColumn: string, percentShared: number }[]
        // Per-column CATEGORICAL-PAIR fill statistic (2026-06-13). For each OTHER
        // low-cardinality non-measure column, how DENSELY the two columns co-occupy
        // their value grid (fillPct = distinct (this,other) pairs / cardThis*cardOther),
        // and whether THIS column 1:1-determines the other (determinesOther). Privacy-
        // safe (counts/ratios + a column name the server has). Lets the server pick an
        // INDEPENDENT dense axis pair for heatmap/matrix charts instead of crossing two
        // functionally-dependent categoricals (a denormalized spec table → a diagonal).
        // minCellCount (2026-06-20): smallest co-occurring (this,other) cell row
        // count — the sparsest group a distribution chart (box/violin) would draw
        // when split by this pair. A box/whisker on a handful of points overstates
        // quartile precision; the server suppresses box geometry below a threshold.
        // distinctCombinations (2026-07-27): the RAW distinct (this,other) pair count
        // fillPct was already derived from (fillPct = round(distinctCombinations /
        // (cardThis*cardOther) * 100)) but never itself shipped — a downstream consumer
        // could only reconstruct it approximately from a rounded percentage. Added so a
        // HIERARCHY chart's true leaf count is a fact the server can read, not a guess:
        // for a well-formed hierarchy, the (deepest-child, its 1:1 parent) pair's
        // distinctCombinations equals the TRUE leaf count of the whole chain, however
        // many coarser levels sit above it, because each intermediate level is itself
        // 1:1-determined (primaryParentColumn below) — no separate N-way count needed.
        // Genesis: a Dendrogram's own leaf count was estimated server-side as the single
        // largest column's DistinctCount (34, Subcategory alone) when the true nested
        // (Department,Category,Subcategory) leaf count was 40 — 4 subcategory NAMES
        // legitimately repeat under different parent categories, which only a real
        // pairwise count (not a single column's cardinality) can see. Consumption is
        // a later release; this ships the fact now so it exists.
        categoricalPairStats?: { otherColumn: string, fillPct: number, determinesOther: boolean, minCellCount?: number, distinctCombinations?: number }[]
        // NESTING DIRECTION (2026-06-18). determinesOther is bidirectional; this resolves it:
        // when THIS column 1:1-determines a STRICTLY coarser column, THIS column is NESTED
        // UNDER it and primaryParentColumn names that (coarsest) parent. nestingRatio =
        // cardParent/cardThis (<1). Lets the server deterministically detect a parent-nested
        // stack / partition (a series that is the parent of the x dimension) instead of asking
        // the LLM to spot the 1:1 relationship. Absent when the column nests under nothing.
        primaryParentColumn?: string
        nestingRatio?: number
        // TASK GRAIN OF A DATE (2026-12-18), date columns only: the COARSEST non-measure, non-date
        // column whose every value carries exactly one value of this date, with its distinct count.
        // Voyages under vessels: each voyage has one sail date, a vessel sails many, so the sail date's
        // grain is the voyage. Lets the server tell an interval chart that a bar per vessel would only
        // span its first start to its last end. A column that repeats on fewer than two rows per value
        // on average is row identity, which fixes every date trivially, and is never named. Absent when
        // no such column exists. Privacy-safe: a column name the server has and a count.
        fixedBy?: { column: string, distinctCount: number }
        // NEAR TASK GRAIN (2026-12-18), date columns only: the coarsest column of the same kind whose every value keeps
        // this date within a small spread (5% of the date's own range), and the widest such spread in whole days, rounded
        // up. A voyage that loads at three ports sails on three days, so fixedBy is absent, but all three fall within a
        // few days of a table that spans a year: the voyage is still the task. maxSpreadDays 0 is the exact grain.
        nearFixedBy?: { column: string, distinctCount: number, maxSpreadDays: number }
        // CONSTANT-SUM COMPOSITION (2026-08-27), numeric columns only. When three or more
        // numeric columns sum to the SAME total on every row — 100, or 1.0, or any fixed
        // figure — those columns are PARTS OF A WHOLE rather than independent measures, and
        // this names the group they belong to. Every participating column carries the same
        // descriptor, so a consumer can read it off whichever column it happens to hold.
        //
        // WHY IT IS WORTH MEASURING. Whether a set of numbers is a composition is arithmetic,
        // and nothing computed it before — so a chart that is only honest on parts of a whole
        // had no way to tell a genuine split from three unrelated columns that happen to be
        // numeric. Normalising a set that does NOT sum to a constant produces a figure for
        // every segment and means nothing.
        //
        // TWO INDEPENDENT GUARDS, chosen by sweeping 141 real datasets and reading what each
        // setting flagged rather than by eye:
        //   • A LOOSE tolerance finds only false positives. At 5% the hits were a year column
        //     plus three medal counts, and a visit number plus two vital signs — nonsense
        //     compositions every time. At 1% none of the non-composition datasets qualifies,
        //     so that is where the noise stops.
        //   • TOLERANCE ALONE CANNOT SEE SWAMPING, which is what those false positives were.
        //     One large column (a year, ~2000) plus small ones (medals, ~20) sums to something
        //     that barely moves, so it reads as constant at any loose tolerance however
        //     unrelated the parts are. So every part must also carry a real SHARE of the
        //     total; a part contributing almost nothing is not a part.
        // matchedPct is the fraction of rows inside the tolerance — real percentage exports
        // round, so rows landing on 99.9 and 100.1 are expected and must not disqualify a
        // genuine split.
        //
        // Privacy-safe at every tier: column names the consumer already has, a ratio, and one
        // aggregate over three or more columns. No single value is recoverable from a total
        // that at least three columns contributed to.
        constantSumGroup?: { columns: string[], total: number, matchedPct: number }
        // TWO-SET PAIRING (2026-10-09), non-measure columns only: the table holds the same records
        // twice, once per set (a customer master in two snapshots, a ledger as budget and actual). The
        // KEY column and the DISCRIMINATOR column carry the same object, like constantSumGroup's
        // members, so a consumer reads it off whichever column it holds and no host plumbs it.
        // Absent when no key/set pair has a key in both sets, above 500,000 rows, and on a client that
        // predates it - so absence is never evidence the table is not two-set. Full contract on the type.
        twoSetPairing?: TwoSetPairing
        // SCORE SEPARATION (2026-10-09), numeric columns only: how well this column RANKS each yes/no
        // outcome beside it, for the cutoff charts that need a score, an outcome and a direction. One entry
        // per outcome (the flagged columns first, then any other two-valued one), at most six outcomes
        // against twelve scores. It is on the SCORE, bound as a measure or as a group-by column alike, and
        // the outcome may be a 0/1 measure. Absent below three distinct scores, above 500,000 rows, and on
        // a client that predates it - so absence is never evidence a column does not separate anything.
        // Full contract on the type.
        scoreSeparation?: ScoreSeparationEntry[]
        // GROUP-DISCRIMINATION statistics (2026-06-19), measure columns only.
        // relativeDispersion = (p90-p10)/|median| over the non-blank values, linearly
        // interpolated quantiles; exactly 0 when every value is identical; ABSENT below
        // four values (no 10th/90th percentile exists). Near 0 ⇒ nine in ten values sit
        // together - whether that makes a measure "constant" is the server's policy.
        // groupDiscrimination[dim].eta2 =
        // SS_between/SS_total (0..1) — the fraction of this measure's variance
        // explained by each low-cardinality categorical; near 0 ⇒ that dimension
        // does NOT differentiate the measure (no chartable signal when grouping/
        // colouring/faceting by it). Thresholds applied SERVER-side. Privacy-safe
        // (ratios + a column name the server has, never raw values).
        relativeDispersion?: number
        groupDiscrimination?: { otherColumn: string, eta2: number }[]
        // SPREAD-DISCRIMINATION (2026-08-23). eta2 above asks whether the group
        // MEANS differ, and that is only half of what a distribution-comparison chart
        // (ridgeline / violin / box by group) exists to show. Two groups can share a mean
        // exactly and still have completely different SHAPES — one tight, one long-tailed —
        // and drawing that IS the point. So eta2 alone cannot separate "these groups are
        // indistinguishable" from "same centre, different width", and a picker rule built on
        // eta2 alone would demote the second case wrongly.
        //   spreadDiscrimination[dim].spreadRatio = (max_g IQR_g − min_g IQR_g) / IQR_overall
        // 0 ⇒ every group has the same dispersion; larger ⇒ the groups differ in WIDTH even
        // where their centres agree. Same contract as its sibling: a pure ratio plus a column
        // name the server already has, thresholds applied SERVER-side, low-cardinality dims
        // only, privacy-safe at every tier because no value is recoverable from it.
        spreadDiscrimination?: { otherColumn: string, spreadRatio: number }[]
        // CYCLE DISCRIMINATION, measure columns only: does this measure move with the day of the week, or the month of the
        // year? One entry per date column's cycle that the dates can show; see cycleDiscrimination.ts. Ratios, a count and a
        // column name, never a value, so it ships at every tier. ABSENT when the dates are too few or too gappy: not measured,
        // never "flat". What counts as flat is the server's decision.
        cycleDiscrimination?: ({ otherColumn: string } & CycleDiscriminationEntry)[]
        // NON-BLANK GROUP COUNT (2026-09-08), measure columns only. How many distinct values of
        // each low-cardinality categorical hold AT LEAST ONE non-blank value of this measure.
        //
        // The question it answers is "how many marks could a chart that draws one per group
        // actually draw from this column", and nothing else on the wire answers it. blankCount
        // says HOW MANY rows are empty but never WHERE they fall, so a measure blank on 81% of
        // rows whose remaining values all sit in ONE group is indistinguishable, by every count a
        // consumer has, from one spread evenly across forty. The first draws a single mark under a
        // full legend; the second is an ordinary sparse column.
        //
        // nonBlankGroupCount <= 1 means a per-group chart on this measure has exactly one mark to
        // draw. Distinct from an ALL-blank measure (blankCount === rowCount), which is a different
        // and separately-handled case.
        //
        // Same contract as its two siblings above: counts plus a column name the consumer already
        // has, never a value, thresholds applied consumer-side, low-cardinality dims only - so it
        // ships at every privacy tier.
        nonBlankGroups?: { otherColumn: string, nonBlankGroupCount: number }[]
        // minGroupCount (2026-06-20): row count of this column's RAREST value — the
        // sparsest group a single-categorical distribution split (box/violin) would
        // draw. Pair-wise sparsity is on categoricalPairStats.minCellCount.
        minGroupCount?: number
        // isBinaryFlag (2026-06-20): a 2-value boolean/outcome categorical (true/false,
        // yes/no, 0/1, or a 2-value column with an outcome name). Lets the server refuse
        // the circular pattern — split/facet by it AND colour by a rate OF it (within-cell
        // rate is 100%/0%). The recurring default-rate heatmap bug (recurring in production).
        isBinaryFlag?: boolean
        // collinearWithMeasures (Layer C, 2026-06-20): for a MEASURE, the names of the
        // OTHER measures it is ~collinear with (|Pearson r| >= 0.97 over the rows where
        // both are present) — they encode the SAME axis (e.g. Views and 2×Views, a value
        // and its running total). Lets the server KNOW whether two INDEPENDENT continuous
        // axes exist: a correlation chart (scatter/regression/bubble) on collinear-only
        // measures is a trivial diagonal. Only present (and only on measures that ARE
        // collinear with something) when the client computed it; absent ⇒ no signal.
        collinearWithMeasures?: string[]
        // correlatedWithMeasures: for a MEASURE, the other measures it MOVES WITH below the
        // collinear cut - 0.8 <= |r| < 0.97, signed r to three places, strongest first, at most
        // eight. Not the same axis (a scatter of the pair is a real chart), but a colour or size
        // channel carrying one while the other sits on an axis repeats that axis in a legend. The
        // server decides where "moves together" begins; absent ⇒ no such pair, or an older client.
        correlatedWithMeasures?: { otherColumn: string, r: number }[]
        // maxAbsMeasureCorrelation: for a MEASURE, its strongest |Pearson r| against any other
        // measure, at any strength, to three places, over the rows where both are present - the one
        // number the two lists above cannot give, since both start at 0.8. A statistic, never a
        // value. Absent ⇒ not measured (fewer than two measures, a constant measure, under five
        // shared rows, or an older client) - never read it as zero.
        maxAbsMeasureCorrelation?: number
        // isFreeText (Layer C, 2026-06-20): a non-measure categorical whose values are
        // WORDS (word-like format signature + non-trivial average length), as opposed to
        // IDs / codes / dates / booleans. A word cloud needs words; the server prefers
        // this flag over re-deriving from formatSignature. Absent ⇒ fall back to format.
        isFreeText?: boolean
        // GEO detection (geo/choropleth Phase 0, 2026-07-21). Set when this column's
        // distinct values resolve to a geographic dimension (see geoDetector.ts). All
        // three are a summary — an enum + a percent + a bool, NEVER raw values — so they
        // ship unconditionally (privacy-safe, like isTemporal), independent of the
        // pl>=20 actual-value gate.
        //   geoKind:      the most specific kind matched — "country-iso3" | "country-iso2"
        //                 | "country-name" | "us-state-code" | "us-state-name" | "us-zip5"
        //                 | "us-county-fips". The server's ChartFilter offers the matching
        //                 choropleth type only when a geo dim of the right kind exists
        //                 (Phase 1 gate); inert until then.
        //   geoMatchPct:  % of distinct values that resolved (server gate re-checks
        //                 against sysparm LLMGeoMinMatchPct).
        //   geoAmbiguous: a known single-column code collision (ISO-2 vs USPS, ZIP vs
        //                 county-FIPS, country-name vs US-state-name) that can't be
        //                 disambiguated from this column alone → the gate stays conservative.
        geoKind?: string
        geoMatchPct?: number
        geoAmbiguous?: boolean
        //   pointRoleMatchPct: set only on a state/province or ZIP kind - the share of distinct values the HOST would
        //                 place in that point-map role (shape-core pointRoleMatchPct, the number resolvePointRoles
        //                 measures). The server offers a point map on the column only at ROLE_MATCH_PCT or above;
        //                 absent = unknown, and the gate lets it through.
        pointRoleMatchPct?: number
        // WHICH MAP FITS, as opposed to whether the column is geographic at all. Set only on
        // country-kind columns, ROW-WEIGHTED over the distinct values: forty US rows and one
        // Japanese row is a US dataset, and counting distinct values alone would call it
        // 50/50 global. Answers the case where a country column clears the world-choropleth
        // floor and then draws a world that is grey everywhere except one continent — legal,
        // and the regional frame would have been better.
        //   dominantGeoRegion:    "north-america" | "south-america" | "europe" | "africa"
        //                         | "asia" | "oceania" | "antarctica"
        //   dominantGeoRegionPct: share of resolved rows in that region, 0..100
        //   geoRegionCount:       distinct regions present — 1 is the grey-world case, and a
        //                         spread of four is a genuinely global dataset
        // Absent on older clients ⇒ no signal ⇒ today's behaviour, so this fails open.
        dominantGeoRegion?: string
        dominantGeoRegionPct?: number
        geoRegionCount?: number
        // The share of resolved rows in the Middle East frame (an overlapping frame beside the partition above), 0..100.
        // Sent only when some row is there; absent on older clients, so the Middle East map is simply not offered.
        middleEastPct?: number
        // PROVINCES, read through the hosted admin-1 lookup (absent until a host registers it). On a CITY column: the
        // share of its distinct (city, country) pairs that resolve to exactly one province, and how many provinces and
        // countries they reach; dominantGeoRegion/Pct then describe where those rows sit. On a PROVINCE column
        // (geoKind admin1-code / admin1-name): how many provinces and countries its values reach.
        admin1RollupPct?: number
        admin1RegionCount?: number
        admin1CountryCount?: number
        // Sent only when that count is 1: is the one country the United States? A US table has the USA maps, so the North America
        // province map leaves it to them; Canada or Mexico alone has no map of its own. Absent (an older client) = not known.
        admin1OnlyUs?: boolean
    }

// Raw setting/viewport/shape state shipped on every Generate. Server's
// ModifierResolver turns this into LEGENDRULES / LABELDENSITY /
// LEGENDPLACEMENT / INCTITLE / INCDPVALS / GENTYPE_* / SUGGESTEDCHART /
// LIMITTO / LIMITCNT / OTHERSLABEL / DATESUM / FONTFAMILY / USERTEXT /
// LIKEVER+CHANGETEXT modifiers — single source of truth for what was
// previously duplicated in visual.ts and harness/client.py. The visual
// keeps client-emitting only modifiers driven by state the server can't
// see: AVOIDERR (last-attempt error), PLOTLY_INTERACTIVE (renderer wire).

/** One measure's direction of good, as the reader set it (LLMClientHints.directionOfGood). */
export type LLMDirectionOfGood = { measure: string, better: "higher" | "lower" };

export type LLMClientHints =
    {
        viewportWidth?: number,
        viewportHeight?: number,
        rowCount?: number,
        maxNonMeasureCardinality?: number,
        // Python-env device facts (2026-07-17, from production). Proactive
        // self-report so the server can steer the AUTO renderer pick away from pyodide lanes.
        // pyProbeOk = active pyodide smoke-test verdict (undefined until the probe has run).
        pyWasmOk?: boolean,
        pyEnvFailedBefore?: boolean,
        pyProbeOk?: boolean,
        // Distinct count of the non-measure dimension tuple (leaf grain). Lets the server
        // decide deterministically whether an implicit row count aggregates or is degenerate.
        leafCardinality?: number,
        // WHETHER EVERY ROW ARRIVED (2026-10-09), each stated by the host only when it knows it.
        // dataComplete: false = rows the reader did NOT choose to remove never reached the chart (a row
        // cap, a stalled load, a host memory ceiling, a query limit); true = none were cut. A reader's
        // own filter is a view, not a cut. ABSENT MEANS UNKNOWN, never true. rowsWithheld: how many rows
        // the cut left out, sent only when exact. rowsFilteredOut: rows the reader's own filter hides
        // inside the bound range - kept apart so it never reads as a cut. Built by dataCompletenessFields.
        dataComplete?: boolean,
        rowsWithheld?: number,
        rowsFilteredOut?: number,
        // VALUES A CUT ERASED WHOLE: for each low-cardinality non-measure column, the values seen ONLY in
        // rows the host withheld (a row cap), so the reader and the model can be told "no rows for X were
        // loaded". Sent only beside dataComplete false, and only when exact. The column and the count
        // alone, at every privacy level: the values themselves are never sent.
        // ABSENT MEANS NONE KNOWN, never "none withheld". Built by valuesWithheldWholeField.
        valuesWithheldWhole?: { column: string; count: number }[],
        randomSeed?: number,
        favorTitle?: string,           // "", "1", "0"
        legendPlacement?: string,      // "", "outside", "inside"
        favorDPValues?: string,        // "", "1", "0"
        favorGeneralType?: string,     // "", "NT", "TR"
        allowGeneratedMeasures?: string, // "", "YES", "NO" — Leave to Visual / explicit yes / explicit no
        industryContext?: string,      // "" = N/A, else an industry label (e.g. "Logistics & shipping") for domain-aware metric naming
        favorStyle?: string,
        /**
         * WHICH PROJECTION the reader picked, when the row they clicked was a projected one
         * (servers from 2026-09-03). The "What fits?" list offers a projected type once per
         * projection that admits it - the same chart at two grains, 3 marks or 4 - so the pick
         * has to name one. This is the projection's KEY (`viaProjectionKey` from the row), never
         * its prose label. Absent means "decide for me", which is what every earlier client sends
         * and what the auto-pick path always sends: the server falls back to the first projection
         * that admits the type.
         */
        favorProjection?: string,
        /**
         * The order the "What fits?" list comes back in (older servers ignore it and use their default): "fit" ranks by how
         * well each type suits the data, "variety" by the picker's selection order, which favors newer
         * and less-common types. Read on qualify only. Absent means the server's own default, and a
         * server that predates the field ignores it. Build it with `qualifyOrderField`.
         */
        qualifyOrder?: "fit" | "variety",
        /**
         * Does this host let the reader CHOOSE a grain, and send it back as `favorProjection`?
         *
         * Only a client that answers true is offered a projected type more than once. One that
         * renders both rows and remembers only the chart name would let the reader pick a grain
         * the server then re-decides - an offer nothing can honour. Absent or false is the safe
         * answer, and the only answer before this existed.
         */
        supportsProjectionChoice?: boolean,
        /**
         * Does this client read the `dataset` global, rather than the legacy headerless
         * CSV_STRING? Declare it and the server stops inferring the data channel from your
         * version number - which it otherwise does by comparing against 2.0.0.0, quietly making
         * that number load-bearing for any host numbered on its own line.
         *
         * Absent means "infer from my version", which is what a frozen 1.0 client can never do
         * anything but.
         */
        supportsDatasetGlobal?: boolean,
        /**
         * Does this host put the Mermaid diagram library on the `d3` object before a chart runs?
         *
         * Some chart types generate code that calls a library the server cannot ship inside the
         * code itself. The type declares what it needs and the host declares what it has, which
         * is a capability question and never a version one: the hosts number themselves on
         * unrelated schemes, so no threshold separates "has the library" from "does not".
         *
         * Declare it from whether the loader actually EXISTS in this build, never as a constant
         * set beside one. Absent or false means the type is not offered and an explicit pick is
         * not honoured - the safe answer, and automatically the answer for every build made
         * before the loader shipped.
         */
        supportsMermaid?: boolean,
        /**
         * Does this host picture a chart that mounts SEVERAL svgs by the one it stamps?
         *
         * A chart drawn as an HTML scene - a carousel turning one face to the front, with the faces
         * either side of it peeking in - puts one <svg> per face in the container, and the first in
         * document order is a peek. A host that takes "the first svg" for its thumbnail, its frame
         * grow, its legend pass or its label fit acts on a face the reader can barely see. Declare
         * this only when every one of those reads the stamped svg first (chart-host's chartSvgOf /
         * SNAPSHOT_SVG_ATTR). Absent or false means such a type is not offered - the safe answer, and
         * automatically the answer for every build made before the host learned it.
         */
        supportsHtmlScene?: boolean,
        /**
         * Can this host draw the lasso: a gesture over a chart's points that publishes the rows inside?
         *
         * Some chart types are only meaningful where that gesture exists - an explainer whose whole answer arrives from the
         * selection draws a panel nothing can fill in a host that has none. Declare this only in the build that passes
         * `lasso: { capable: true, ... }` to chart-host for a chart whose capabilities carry it, and derive it from the code
         * that honors it rather than setting it beside a constant. Absent or false means such a type is not offered and an
         * explicit pick of it is refused - the safe answer, and automatically the answer for every build made before the
         * host learned the gesture.
         */
        supportsLasso?: boolean,
        /**
         * Can this host draw a PROVINCE map: load the hosted admin-1 lookup before profiling, fetch a continent's province
         * geometry and build the province join (chart-host's "@bicharts/chart-host/provinces" entry)? Absent or false
         * means province maps are not offered, and an explicit pick of one is refused.
         */
        supportsProvinceMaps?: boolean,
        favorLimitTo?: string,
        favorLimitCount?: number,
        groupToOthersLabel?: string,
        // Allow Group to Others (2026-06-05, default true). ON → a limit groups the
        // remainder into an 'Others' bucket (nothing dropped). OFF → the remainder
        // is dropped (leaderboard). Governs all Favor Limit To modes.
        allowGroupToOthers?: boolean,
        // User-favored analytical overlay (2026-06-05) — "" = leave to visual,
        // else moving_avg / trend_line / anomaly / confidence_band / forecast / yoy.
        // A STRONG SUGGESTION to the validator (or codegen when no validator pass):
        // add it where it fits the chart + data. Safe to honor for freemium (enum,
        // not free text) — the only structured overlay channel a freemium user has.
        favorEnhancement?: string,
        favorDateSum?: string,
        suggestFontFamily?: string,
        userCommentary?: string,
        inChartCaption?: boolean,
        useDifferentFromLast?: boolean,
        useSimilar?: boolean,
        codeVersion?: number,
        hoverSimText?: string,
        // "Generate New" variety set (design B): every chart type shown this session.
        // On a Generate New the server avoids these so repeated clicks cycle through
        // different types; the client is the memory (no server-side DB read).
        avoidChartTypes?: string[],
        // Validator "adventurousness" override (2026-06-23): probability [0..1] that
        // the engine favors an atypical-but-still-valid chart over the obvious best
        // fit, for cross-instance variety. undefined = use the server default
        // (SystemParameter LLMValidatorAdventurousPct). Blank client setting → undefined.
        adventurousPct?: number,
        // Auto-regen diagnostic (2026-06-24): decision-term breakdown the server logs
        // to the server log so a spurious "Change Creates New" regen is DB-traceable.
        regenDiag?: string,
        // Ceiling on how many distinct places a point map will plot (the host's "Max Map
        // Points" setting, default 2000) before the type stops being offered. A HARD gate —
        // applies even to an explicit chart-type pick, since it bounds mark count, not
        // aesthetics. Undefined on older clients → server falls back to its own default.
        maxMapPoints?: number,
        // WHERE THE COORDINATES ACTUALLY SIT — a cross-column signal, so it rides here rather
        // than on any one column. Present only when the data carries a latitude/longitude pair
        // the client could measure; absent ⇒ no signal ⇒ today's behaviour.
        //
        // It exists because the lat/lon gate is a NAME heuristic with no idea where the points
        // land: a table of European cities with coordinates satisfies it and is then offered a
        // North America basemap, with every point off the map or piled at its edge. pctUsa and
        // pctNa answer that; the p5/p95 envelope describes the bulk of the data without letting
        // one null-island row rewrite it; and n is carried because a percentage from three rows
        // is not the same claim as one from three thousand.
        geoExtent?: {
            pctUsa: number, pctNa: number,
            latP5: number, latP95: number, lonP5: number, lonP95: number,
            n: number,
            // The continent frames' shares and the one holding most points (wire-additive; a server without them ignores them).
            regionPct?: Record<string, number>, dominantFrame?: string, dominantFramePct?: number,
        },
        // LEVEL OF DETAIL: "High" | "Medium" | "Low", or absent for "Leave to
        // visual". How much of the data the viewer wants to SEE - every observation as its own
        // mark, the distribution, or one mark per category.
        //
        // A STRONG NUDGE, never a gate: the server applies it as a scoring multiplier that can
        // only demote, so it reorders charts that already fit and can never make one impossible.
        // An explicitly picked chart type still wins outright.
        //
        // Typed as a plain string rather than a union ON PURPOSE - an unrecognised value must be
        // ignored by the server (it maps to multiplier 1.0), so the wire stays forgiving across
        // client/server version skew in both directions.
        levelOfDetail?: string,
        // THE CLUSTER COLUMN, the reader's setting: "" (or absent) = Offered, "Never", "Always". A plain string for the same
        // reason as levelOfDetail: a server that does not know it ignores it.
        clusterColumn?: string,
        // The host can add the k-means Cluster column to the rows before the chart runs. Without it nothing is offered.
        supportsClusterColumn?: boolean,
        // What clusterRows measured, when the rows have groups in them: k, the measures, the scores and the group sizes.
        // Names and counts only, never a label or a value.
        clusterCandidate?: { k: number; columns: string[]; excess: number; silhouette: number; sizes: number[]; rows: number },
        // WHICH WAY IS GOOD, the reader's own setting per measure: for a chart that judges a measure (a variance against a
        // target, a rank, ahead or behind), whether a higher or a lower value is good. `measure` is the column name as sent.
        // The reader's setting outranks anything the server would infer; a measure not listed is left to the server.
        // Omitted when the reader set none, so a request without it is unchanged.
        directionOfGood?: LLMDirectionOfGood[],
        // WHERE THE CLIENT ID CAME FROM: "persisted" (a minted id the host keeps), "fingerprint" (derived from the
        // browser - chart-host's stableFingerprintOptions) or "session" (neither was available, so it lives for this
        // session only). Telemetry, never a gate: it measures on every request how durable each host's identity is.
        // Absent from a host with no identity of its own; the service derives one.
        clientIdSource?: "persisted" | "fingerprint" | "session",
    };

export type LLMRequestCode =
    {
        licenseKey: string,
        licensee: string,
        secretKey: string,
        freemiumKey?: string,
        clientVersion?: string,
        identifier?: string,
        cultureCode?: string,
        genNew?: boolean,
        version?: number,
        // Set when re-pulling the SAME version because the server's
        // cachedVersionOutputHash differed from our stored cachedOutputHash (an
        // in-place history-editor edit). Tells the server to skip the cached-serve
        // charge — syncing the user's own edit is free (verified server-side
        // against owned unlocked clones).
        editSync?: boolean,
        // RECOVERY POLL (2026-08-19, from a production incident). A client that lost the transport
        // mid-generate - or re-mounted with a persisted pending-generate marker -
        // asks for the version that generate would have produced (genNew:false,
        // version:N). With this flag the server only ever FETCHES: a miss comes
        // back as isVersionNotFound, never as a fresh (billed) generation.
        fetchOnly?: boolean,
        // RECOVERY POLL, KEYED BY CORRELATION (2026-08-26, from a production incident). A
        // version number is NOT a safe handle for a recovery. `version` is numbered per data
        // SHAPE on the server, not per visual, so a client that lost its answer and asks for
        // "my version 1" is asking for the first chart ANYONE ever made against that data.
        // Seen in production: the fetch returned an unrelated chart generated weeks earlier by
        // a different visual, and the client painted it as the user's own. When this is set on
        // a fetchOnly request the server ignores `version` and returns the generation THIS
        // correlation produced: the only handle a client owns that nobody else's activity can
        // move. A miss is isVersionNotFound, as before. Servers from 2026-08-26; older servers
        // ignore it and fall back to `version`, which is why the client sends both and
        // verifies servedCorrelationId on the way back.
        fetchCorrelationId?: string,
        // WHEN THE GENERATE A CORRELATION POLL LOOKS FOR WAS STARTED: the host's pending-generate
        // marker time, Unix epoch MILLISECONDS on the host's own clock, a whole number. Sent only
        // beside fetchCorrelationId. It lets the server tell a generate that died with a server
        // restart (started before the running process, no record of it) from one still running, and
        // answer the first with a final pollOutcome of "lost-in-restart" instead of "not yet" until
        // the window closes. The unit is in the name because the server binds a whole number: a
        // string or a fraction fails the whole request instead of being ignored. Gated by absence -
        // a request without it gets exactly the answers it always did, and a server that predates
        // the field drops it unread, so a poll against one simply keeps polling.
        fetchArmedAtMs?: number,
        // WHEN AND WHY THE STREAM A CORRELATION POLL RECOVERS WAS CUT: epoch MILLISECONDS on the host's own clock
        // (the clock fetchArmedAtMs uses), a positive whole number, and a short cause. Sent only beside
        // fetchCorrelationId and only through fetchFields; the server logs them and stores them on the recovery
        // row, and decides nothing on them. An older server drops both.
        fetchCutAtMs?: number,
        fetchCause?: string,
        model?: string,
        // Requested renderer — the "Render Type" setting ("" / VISUAL = leave to
        // visual, or explicit D3 / PLOTLY / PYMATPLOT / VEGA).
        renderer?: string,
        // Requested output LANGUAGE — the "Language" setting ("" = none, "javascript"
        // → D3/Vega, "python" → Plotly/matplotlib). On the AUTO (VISUAL) renderer path
        // the server narrows the pick to this language's engines; ignored when renderer
        // is concrete. Shared with the MCP/SDK client (bicApi sends the same field).
        language?: string,
        // Resolved (actual) renderer of the code currently shown, derived from
        // codeLang. On a code-revision the server pins to this so the edit reuses
        // the original render contract (e.g. D3 options.palette) instead of
        // re-running the picker. Empty when no code yet. (2026-06-19)
        resolvedRenderer?: string,
        totalRows: number,
        width: number,
        height: number,
        palette?: string,
        backgroundColor?: string,
        backgroundOpacity?: number,
        // Report theme foreground/background + high-contrast state (host colorPalette),
        // so the codegen prompt can theme chrome/text and honor high-contrast for every
        // renderer (Python bakes; D3 also reads these live from render options).
        themeBg?: string,
        themeFg?: string,
        isHighContrast?: boolean,
        // User-forced continuous colour-scale endpoints (Format > Colors pickers;
        // empty = automatic palette-anchored scale). General: any colormap, any chart
        // type. Python renderers bake at codegen; D3 also reads the same values live
        // from render options (options.colorScaleLow/High) — never forces a regen.
        colorScaleLow?: string,
        colorScaleHigh?: string,
        // Map fill colours (Format > Colors pickers; empty = automatic light grey).
        // LAND = the basemap, i.e. everywhere the data doesn't reach; NO-DATA = a region
        // that IS in the data's geography but has no value for this view (empty = follows
        // land). D3 reads both live from render options and needs nothing here — these
        // ride the request purely so the BAKED renderers (Plotly/matplotlib), which can
        // only honor a colour at codegen, can honor them too. Never forces a regen.
        geoLandColor?: string,
        geoNoDataColor?: string,
        // Forced display aggregation for the chart's own per-group summarization
        // (sum/average/median/min/max/count/distinct; "" = Auto). Python bakes; D3
        // reads options.aggregation live. Never forces a regen.
        aggregation?: string,
        // Forced chart orientation ("horizontal"/"vertical"; "" = auto). Primarily a
        // prose→settings-mapper / MCP directive; codegen honors it where a chart has a
        // meaningful orientation. Never forces a regen.
        orientation?: string,
        temp?: number,
        modifiers?: LLMRequestModifier[],
        shape?: LLMColumnWithValue[],
        sampleCsv?: string,
        clientId?: string,
        instanceKey?: string,
        triesLeft: number,
        maxTries: number,
        rendererSpecificPayload?: string,
        reasoningMode?: string,
        // Capability flag — server uses this to avoid picking Vega when the
        // client can't render it (server-side default is true to keep older
        // clients without this field working). Mirrors VEGA_RENDERER_ENABLED.
        supportsVega?: boolean,
        // Per-renderer capability flags for Plotly + D3. Optional on the wire:
        // when absent the server falls back to a client-version check
        // (`>= 2.0.0.0`) so existing 2.0 visuals that pre-date these fields
        // keep working. 1.0 visuals (which lack Plotly/D3 applyRenderAsync
        // branches) don't send them either, and the version-fallback returns
        // false — server's renderer picker then clamps to PYMATPLOT instead
        // of handing back unrenderable code. Mirrors PLOTLY_RENDERER_ENABLED
        // and D3_RENDERER_ENABLED in settings.ts.
        supportsPlotly?: boolean,
        supportsD3?: boolean,
        // This build can read an NDJSON streaming response from /api/LLMChart.
        // When true, the server streams progress lines + a final result line
        // (keeps bytes flowing so intermediary timeouts don't sever a long
        // Generate). Absent/false → server returns a single buffered JSON.
        supportsStreaming?: boolean,
        // Per-Generate correlation ID minted by the client. Server stamps
        // every LogServer line with "corr=<id>"; client batches use the same
        // ID in their diagnostic headers. Correlate the server-side logs by this
        // CorrelationID to follow one Generate end-to-end across client + server logs.
        correlationId?: string,
        // User-facing "Compactness" setting from the visual's formatting
        // pane. Empty string = leave to visual (server rolls a fresh
        // per-request density value); "spacious" / "balanced" / "compact"
        // are deterministic per request. Server reads this in
        // AppendCardinalityAggregationHints to size the cardinality-aware
        // axis threshold (px-per-label divisor).
        compactness?: string,
        // Raw client state for the server-side ModifierResolver. Optional
        // for backwards compatibility — older clients that don't send it
        // get legacy behavior (server uses `modifiers` as-is). See
        // LLMClientHints for the full schema and which modifiers the
        // resolver owns vs which stay client-emitted.
        clientHints?: LLMClientHints,
        // WHAT THE READER WAS LOOKING AT WHEN THEY CHOSE.
        //
        // The server can re-run its own picker, but it cannot reproduce the list a reader
        // actually saw: weights, sysparms, the catalogue and the RDF strength all move, and
        // dev and prod deliberately run different values. So a replay months later answers a
        // different question than the one in front of the reader. This carries the answer they
        // had.
        //
        // Set ONLY when the "what fits?" shortlist was open before this generate. Absent means
        // the reader generated without consulting it - which is itself the finding, and is why
        // absent must never be confused with "nothing was offered".
        offeredShortlist?: LLMOfferedShortlist
    };

// The shortlist as SHOWN, not as recomputed. See LLMRequestCode.offeredShortlist.
export type LLMOfferedShortlist =
    {
        // How long before this generate the list was displayed. A pick acted on immediately and
        // one acted on four minutes later are different behaviours, and neither timestamp
        // survives anywhere else.
        ageMs?: number,
        // TOTAL types offered - deliberately separate from charts.length, which is truncated.
        // A reader shown 37 options and one shown 2 had different experiences even when the
        // top of both lists looks the same, and that difference is the whole reason this
        // exists - a tile offering two types and one offering thirty are not the same
        // product, and no other field records which one happened.
        count?: number,
        // The type picked in the modal, or absent when the reader skipped. NOT the type the
        // generation ended up using - the server may substitute, and the difference between
        // "what they asked for" and "what they got" is exactly what this makes visible.
        picked?: string,
        // The head of the list as rendered, in the order rendered. Truncated by the sender;
        // `count` carries the untruncated total.
        charts?: {
            name?: string,
            rank?: number,
            score?: number,
        }[],
    };

// Result of POST /api/LLMChart/qualify (2026-07-10): the FULL list of chart
// types that MIGHT QUALIFY for the currently-bound field-well shape — the server
// picker's deterministic qualification stage (shape gates + draft strip + time
// prune + small-viewport) with NO top-X trim, NO LLM call, NO credit cost.
// Shown in the "What fits my data?" modal; qualifying names also decorate the
// chart-type dropdowns.
//
// ORDER IS MEANINGFUL (2026-08-07): the list arrives sorted by the picker's own
// deterministic chart-type score, best first — not alphabetically — so the first
// entries are the types the auto-picker most favours for this data. Render it in
// the order given. A trailing group may carry no rank: those qualify on data shape
// but have no auto-pick lane, and are still explicitly choosable.
export type LLMQualifyResult =
    {
        errorMessage?: string,
        // WHICH MESSAGE errorMessage carries (servers from 2026-09-25); absent on success.
        errorCode?: string,
        charts?: {
            name?: string,
            description?: string,
            // 1 = best fit. Absent for the unranked tail described above.
            rank?: number,
            // 0..100 relative weight, top-ranked chart = 100. Not a probability.
            score?: number,
            // Only on a renderer- or language-scoped qualify; absent when the caller
            // named neither, since the renderer is chosen at generation time.
            renderer?: string,
            language?: string,
            // SUITABILITY, not selection weight (2026-08-08). `false` marks a type the
            // ontology calls INFEASIBLE for this shape - a required channel cannot be
            // properly satisfied - while the structural gates still admit it. Those are
            // the charts that render but MISLEAD, so they belong in a second, quieter
            // section rather than interleaved with the good answers.
            //
            // Deliberately NOT derived from `score`: score is a SELECTION weight and
            // carries a non-traditional boost, an appeal dial, recency and telemetry, so
            // it demotes plain traditional charts on purpose. A suitability question
            // needs a suitability signal. Absent = not assessed; render one flat list.
            recommended?: boolean,
            // Present when the type qualifies only after the data is AGGREGATED, and
            // names the projection that gets it there. Those entries are ranked against
            // the projected shape, so their ranks restart at 1 - group them under their
            // own heading or the numbering reads as a contradiction.
            viaProjection?: string,
            /**
             * The projection's stable identity, beside `viaProjection`'s prose (servers from
             * 2026-09-03). Null on a direct offer. A type several projections admit appears once
             * per projection - each row a different grain - so a host that lets the reader pick
             * one must send this back as `clientHints.favorProjection`, or the server re-decides
             * the grain by its own ordering.
             */
            viaProjectionKey?: string,
            // The catalogue marks this type as newer and less proven. NOT a gate: a
            // preview type is offered, ranked, pickable and rendered exactly like any
            // other - the difference is only that the list says so. Absent on older
            // servers, and an unbadged list is the correct degradation.
            isPreview?: boolean,
            // One of the "also worth a look" picks (servers from rev 499): a fit below the top few, drawn by selection
            // weight so an agent offering choices can show something different. A hint, never a gate. Absent = not marked.
            alsoWorthALook?: boolean,
            // Why this type moved, in the reader's own terms, when a level-of-detail
            // preference is set. A short sentence - "shows every observation; you asked
            // for a summary". The demoted type STAYS in the list carrying its reason and
            // never disappears: a nudge that silently removes options is a gate wearing a
            // nudge's clothes. Absent when nothing was asked for or this type is
            // unaffected.
            detailNote?: string,
        }[],
        // Active chart types that did NOT qualify, and why - added 2026-08-27.
        //
        // `charts` above answers "what fits". A host that shows the reader the WHOLE
        // catalogue - a dropdown, a gallery - also has to say something about everything
        // else, and greying an entry with no explanation is the reason this exists: the
        // server knows the reason, computes it already, and used to keep it.
        //
        // ABSENT, NOT EMPTY, when the server did not assess refusals, so an older server
        // and a newer one that declined are the same shape on the wire. Populated on the
        // renderer-agnostic qualify - the one a host with a greyable list actually calls.
        refused?: {
            name?: string,
            // A whole sentence naming ONE requirement the data provably fails - "an Arc
            // diagram needs at least 2 category fields, and this data has 1 (Region)".
            //
            // ABSENT IS A REAL ANSWER AND HOSTS MUST HANDLE IT. The server walks only the
            // chart's DECLARED structural requirements and stays silent when the blocker
            // turns on a runtime signal it cannot see, because a fabricated reason is
            // worse than none. The row still ships: "refused, and we cannot say which
            // requirement did it" is a different message from silence, and a host needs
            // the membership to know the greying is an ANSWER rather than a decoration
            // that failed to load.
            reason?: string,
            // WHICH GATE wrote `reason`, as a stable code - one per sentence template, so a host can word
            // it for itself (servers from 2026-09-25). Absent exactly when `reason` is.
            reasonCode?: string,
            // IS THIS AN IMPOSSIBILITY OR A PREFERENCE? Added 2026-09-01.
            //
            // True means a required CHANNEL IS ABSENT and no rebinding of these columns
            // supplies it - "needs a date or time field, and this data has none". False (or
            // absent) means the gate declined to OFFER the type: a threshold about how GOOD
            // the result would be - a row floor, a legibility cap, a keyframe count. The
            // honour-though-ugly path draws the second kind on request and every such gate
            // carries a written degrade; nothing draws the first.
            //
            // A HOST CANNOT DERIVE THIS, and the cost of conflating the two was measured
            // rather than argued: read as one verdict, a gate rejection would have refused
            // 25.5% of the explicit picks the real path went on to HONOUR. So the chooser
            // offers a waivable refusal as a PICKABLE row and a veto as reason-text with no
            // control - the user may overrule our taste, but asking for a chart whose
            // required channel does not exist can only return the sentence already beside it.
            //
            // ABSENT IS THE SAFE DIRECTION, which is why it is the default rather than a
            // required field: an older server sends nothing, every row reads waivable, and
            // the host offers an option that would be refused - a wasted click. The inverse
            // error hides a chart the user wanted and gives them no way to say so.
            isVeto?: boolean,
        }[],
        // THE HEADLINE for an empty `charts`, when the server can state a FACT instead of
        // the host guessing - added 2026-08-30. A finished sentence, or absent.
        //
        // WHY. Every host led its no-fit branch with a fixed guess about FIELDS: the Power
        // BI visual said "Try binding at least one measure and one category", the Excel
        // pane said "try including a category column and a numeric one". Driven at a
        // 1236x29 tile, that advice sat directly above this server's own evidence saying
        // the real cause was the 29 pixels - over a binding that already HAD a measure and
        // two categories. One wrong sentence in three places, each free to disagree with
        // the gate that produced the evidence beneath it.
        //
        // ABSENT WHENEVER NOTHING CERTAIN CAN BE SAID, which is precisely what makes it
        // safe to LEAD with. It is not a summary of `refused` and not a vote among those
        // reasons - it cannot be, because the refusal walk reports the FIRST failing
        // requirement per type, so a type that is also too small may be reported as missing
        // a field. It answers a separate question that has a definite answer: is the tile
        // below the floor of the SMALLEST type in the catalogue? Below that, no field
        // combination can help.
        //
        // A HOST THAT IGNORES IT IS STILL CORRECT, just less specific: absent means "keep
        // your own wording", so an older client and a server that declined to claim
        // anything are the same shape on the wire.
        noFitSummary?: string,
    }

export type LLMRequestCodeResult =
    {
        errorMessage?: string,
        code?: string,
        version?: number,
        codeSummary?: string,
        // Canonical chart-type name the server landed on. The client accumulates
        // these into its session variety set; a name already in the set means the
        // server cycled back (pool exhausted) → restart the cycle. (design B)
        chartName?: string,
        isServiceError: boolean,
        // A VERDICT, NOT A FAILURE (servers from 2026-09-03). True when the server declined
        // before any model ran - an unchartable shape, a renderer with no lane, an explicit
        // pick the shape gate refuses - so asking again gets the same answer at the same price
        // of nothing. A host's retry loop must stop on it; see isDeterministicRefusal(). Absent
        // on older servers, which reads as false.
        isRefusal?: boolean,
        // WHICH REFUSAL, as a code rather than a sentence (servers from 2026-09-23). "FREEMIUM_COLUMN_CAP"
        // for the free tier's field cap - a wall that spent nothing, so a host keeps the reader's chart-type
        // pick through it. Hosts recognised that answer by matching its wording, and the wording is
        // edited (it gained a date-hierarchy clause the same day); the code is what they read first, the
        // wording only for an older server. Absent on success and on every other answer.
        refusalCode?: string,
        // WHICH MESSAGE errorMessage carries, as a stable code (servers from 2026-09-25): set on every
        // errorMessage, absent on success. A host decides by this and never by the sentence - the sentence
        // is display text and is due to be translated, which would silently blind any host that matched
        // it. See messageCodes.ts for the codes hosts branch on. Absent from an older server.
        errorCode?: string,
        // Whether sending the SAME request again can get a different answer (servers from 2026-09-25):
        // true only for the transient classes (a provider timeout, an unreachable or overloaded provider,
        // a preparation step that failed before anything ran); false for every verdict, throttle and
        // undiagnosed failure; absent on success and from an older server, which a host reads as "not
        // said" and decides as it did before.
        retryable?: boolean,
        // The composed warningMessage, sentence by sentence, each with the code that names it (servers
        // from 2026-09-25). Joining the texts in order gives warningMessage exactly. A host that knows a
        // code may word it itself; one that does not shows the text. Absent when warningMessage is empty.
        notices?: LLMResultNotice[],
        // Blocked by the per-DEVICE/IP rate limit (not per-key credit exhaustion).
        // The client shows a coherent "daily device limit" message instead of the
        // contradictory "Freemium: 0% used" banner. 2026-06-21.
        isRateLimited?: boolean,
        // Seconds until the per-device window would accept the next generate, when
        // isRateLimited came from that tier and the wait is known (servers from 2026-08-19).
        // The errorMessage already says it in words; this lets a client render a local
        // clock time and know that retrying inside the chain is pointless.
        retryAfterSeconds?: number,
        // A version FETCH found no such version (the input exists without it, or -
        // fetchOnly - no input at all). "Not there YET" for the recovery poll, as a
        // flag rather than a sentence to parse. Servers from 2026-08-19.
        isVersionNotFound?: boolean,
        // THE GENERATION WAS CANCELLED, SO NOTHING WILL EVER BE READY (2026-09-23). Set on a
        // correlation-keyed recovery fetch whose generation the server abandoned because the
        // client's connection dropped mid-generate - nothing was charged. isVersionNotFound is
        // set beside it so an older client keeps its old reading; a host that knows this field
        // stops polling, shows errorMessage (which says so in words) and lets the reader
        // generate again. See chart-host `recoveryAnswerIsCancelled`.
        isGenerationCancelled?: boolean,
        // A recovery poll's FINAL answer (2026-10-04): nothing is coming for that correlation, ever -
        // pollOutcome says which ending ("cancelled", "failed" in the generation's own errorMessage
        // and errorCode, "not-received": nothing ran, nothing was charged, or "lost-in-restart": the
        // generate died with a server restart, and nothing is claimed about a charge). isVersionNotFound
        // is set beside it for older clients. See chart-host `recoveryFinalOutcome`.
        isPollFinal?: boolean,
        pollOutcome?: string | null,
        // The correlation id of the generation this response actually SERVED (2026-08-26).
        // Set on a correlation-keyed recovery fetch so the client can prove the chart it is
        // about to paint is its own before painting it - the check that would have stopped the
        // mis-recovery described above. Absent from older servers, and from ordinary generates
        // where the client already knows (it minted the correlation for this very request).
        servedCorrelationId?: string,
        creditBalanceBefore: number,
        creditCost: number,
        outputHash: string,
        warningMessage?: string,
        // HONOR-THOUGH-UGLY (2026-07-15, server rev 111): true when the explicit
        // chart pick was honored despite failing a legibility cap (too many category
        // values). warningMessage carries the advisory naming the crowded column + a
        // better-fitting alternative; the client force-opens the hover panel over the
        // rendered chart regardless of hover settings so the advice is unmissable.
        advisoryForceShow?: boolean,
        overrideThumbnailUpload: boolean,
        forceClientLogging: boolean,
        language?: string,
        rendererSpecificPayload?: string,
        // Server-signed token "<LLMRequestID>.<sig>" minted on successful
        // licensed generations. The visual persists this as
        // cachedSignedLLMRequestID and replays it on every GetLicenseStatus2
        // call. Null for freemium and for error responses.
        signedLLMRequestID?: string,
        // Encrypted "edit code-behind" deep-link token (AES-GCM blob of the version +
        // account). The hover-panel "Edit code-behind" button opens
        // /account?llmedit=<this>. Null for freemium / error responses (same gate as
        // signedLLMRequestID). Persisted as data.editCodeKey.
        editCodeKey?: string,
        // Freemium state piggyback. Server stamps post-call freemium state
        // (percent used, exhausted, status message) onto the response so the
        // client can fold it into licenseStatus atomically with the credit
        // charge — without this, an overrun on v1 leaves the v2 Generate
        // button enabled against stale cached state until the next periodic
        // getLicenseStatus poll. Null on licensed calls.
        freemiumPercentUsed?: number,
        // Uncapped share-of-cap (the capped twin above maxes at 100). Drives the
        // freemium-overuse watermark, which must distinguish at-cap (100) from
        // far-over-cap (e.g. 475). 2026-06-13.
        freemiumPercentUsedRaw?: number,
        freemiumExhausted?: boolean,
        freemiumStatusMessage?: string,
        // WHICH freemium state freemiumStatusMessage states (servers from 2026-09-25). FREEMIUM_ATTEMPT_SPENT
        // is the one message that claims no chart was produced - the one a chart already on screen
        // contradicts. Absent when there is no message, and from an older server.
        freemiumStatusCode?: string,
        // Author-facing reply from the codegen LLM (modify requests only).
        // Surfaces in the visual's hover panel during edit mode so the report
        // author knows whether their change request was honored, partially
        // honored, or declined-with-reason. Empty/null when not a modify
        // request, the LLM omitted the line, or extraction failed.
        userReply?: string,
        userReplyOutcome?: string,  // "fulfilled" | "partial" | "declined"
        // Forward-looking "you could make this better" hint authored by the
        // proofread LLM (// IMPROVE: line). One concise, user-actionable idea —
        // may reference a typical extra dimension/measure the user must add to
        // their data model. Surfaced in the hover panel, set apart (italic +
        // distinct colour). Empty/null when the chart's already a good fit.
        improvementSuggestion?: string,
        // Family-scoped client flag (chartfamilies.json SuppressSelectionGlyph).
        // True for flow/relationship charts (Sankey/Chord/Arc) → the visual
        // skips the cross-filter selection glyph. Persisted into data.suppressGlyph
        // so cached re-renders also honor it. 2026-05-31.
        suppressSelectionGlyph?: boolean,
        // Geo choropleth render contract (geo/choropleth Phase 1, 2026-07-21). When the
        // final chart is a geo type and the shape has a matching geo dimension, the
        // server names that source column (geoColumn) and its resolved geoKind. The
        // render-data builder appends a deterministic __geoIso__ join column (normal-form
        // code via toGeoIso; unmatched → null) beside __rowIdx__ in BOTH the Plotly
        // dataset and the D3 payload, and surfaces the unmatched count via
        // options.geoUnmatched. Persisted so cached re-renders rebuild __geoIso__ too.
        // Null for every non-geo chart.
        geoColumn?: string,
        geoKind?: string,
        // A continent map names its continent (geoRegion) and a province map its level (geoGrain "admin1") and what
        // placed its rows (geoSource: "admin1", "latlon" or "city"), so the host loads the continent's province geometry
        // and builds the province join. Absent on every other chart, and on an older server.
        geoRegion?: string,
        geoGrain?: string,
        geoSource?: string,
        // POINT-map render contract (2026-07-25). Sibling of geoColumn/geoKind but a
        // different job: those name ONE column whose values become a polygon join key;
        // these name the SEVERAL columns a COORDINATE can be resolved from, because the
        // cascade is cross-column (a city needs its state to disambiguate). Any subset may
        // be set; the render-data builder appends __geoLat__/__geoLon__ and surfaces what
        // the resolution achieved via options.geoPoint. Null for every non-point chart.
        pointCityColumn?: string,
        pointStateColumn?: string,
        pointZipColumn?: string,
        pointLatColumn?: string,
        pointLonColumn?: string,
        // Also a PLACEMENT of last resort since the country precision tier, not only a
        // narrowing constraint on city matching. The server has named it since 2026-08-02.
        pointCountryColumn?: string,
        // THE ROUTE'S SECOND ENDPOINT (origin-destination flow map, 2026-08-15). The six
        // fields above name the ORIGIN and these name the DESTINATION; the host resolves each
        // through the SAME cascade and appends __geoLatD__/__geoLonD__/__geoPrecisionD__ beside
        // the origin's three. Null on every other chart, which is also how the client knows to
        // bind a route rather than a point.
        destPointCityColumn?: string,
        destPointStateColumn?: string,
        destPointZipColumn?: string,
        destPointLatColumn?: string,
        destPointLonColumn?: string,
        destPointCountryColumn?: string
    };
// One sentence of a generate result's composed warningMessage, with its code (servers from 2026-09-25).
export type LLMResultNotice =
    {
        // Stable, kebab-case: "summed-rate", "projection-disclosure", "pick-substituted", ...
        code?: string,
        // "blocked" | "substituted" | "data" | "advisory" - the reader's priority.
        severity?: string,
        text?: string,
    };

/** The share-and-rate block a landing status answer may carry (GetLicenseStatusResult.shareAsk, and the Excel
 *  view-status answer's). Either casing is accepted, because the hosts' status calls serialise differently. */
export interface ShareAskWire {
    productUrl?: string; ProductUrl?: string;
    rateUrl?: string; RateUrl?: string;
    targets?: ShareTargetWire[]; Targets?: ShareTargetWire[];
}

/** One network in a ShareAskWire: its short id ("li", "fb", "x"), its name as drawn, and its compose window. */
export interface ShareTargetWire {
    id?: string; Id?: string;
    label?: string; Label?: string;
    url?: string; Url?: string;
}

export type GetLicenseStatusResult =
    {
        errorMessage: string,
        // WHICH MESSAGE errorMessage carries (servers from 2026-09-25): CLIENT_SECRET_MISMATCH,
        // LICENSE_EXPIRED, TRIAL_EXPIRED, ... A host decides by this, never by the sentence. Absent on an
        // answer with no message and from an older server.
        errorCode?: string,
        // WHICH freemium state freemiumStatusMessage states (servers from 2026-09-25).
        freemiumStatusCode?: string,
        canContinue: boolean,
        creditsLeft?: number,
        warnCredits: boolean,
        priceSheet: string[],
        charts: string[],
        forceClientLogging: boolean,
        forceThumbnails?: boolean,
        exception: boolean,
        freemiumEnabled?: boolean,
        freemiumTrialEndsUtc?: string,
        freemiumPercentUsed?: number,
        // Uncapped share-of-cap (capped twin maxes at 100). Drives the
        // freemium-overuse watermark. 2026-06-13.
        freemiumPercentUsedRaw?: number,
        freemiumWarnAtPercent?: number,
        freemiumExhausted?: boolean,
        freemiumStatusMessage?: string,
        // FREEMIUM COLUMN CAP, so a host can ANTICIPATE it (2026-09-17).
        //
        // The cap is ENFORCED only on the server and always will be. These let a host that already
        // knows its bound column count refuse in 0 ms in the SERVER'S OWN WORDS rather than pay a
        // round trip to be told. In production the server answered a 20-field binding in 31 ms naming
        // exactly how many fields to drop, the response was lost through the reader's corporate
        // proxy, and what they read was "We couldn't reach the charting service".
        //
        // The templates carry `{n}` and `{fields}` unfilled — the server does not know the reader's
        // count at status time — and the server is their only author, so an operator override
        // travels with them. Use `freemiumColumnCapRefusal()`; never re-author the sentence in a
        // host. All four are absent from an older server, which reads correctly as "this server
        // cannot be anticipated" and leaves the host's behaviour exactly as it is today.
        freemiumMaxShapeColumns?: number,
        freemiumColumnCapMessageFew?: string,
        freemiumColumnCapMessageMany?: string,
        freemiumColumnCapPivot?: number,
        // Per-model cost multipliers keyed by ModelCode (e.g. "AZDS4PRO" → 1.0,
        // "AZGPT5MINI" → 0.25). Baseline = 1.0; the client shows this next to
        // the selected model in the freemium picker (× 0.25 / × 3 / etc.).
        modelCostMultipliers?: Record<string, number>,
        // Per-model human descriptions keyed by ModelCode. Sourced from
        // LLMModel.LongDesc; rendered as an italicised one-liner under the
        // freemium picker so users understand the trade-offs of each model.
        modelDescriptions?: Record<string, string>,
        // Per-model display names keyed by ModelCode, sourced from
        // LLMModel.ModelName, built from the SAME active-model filter as
        // modelCostMultipliers. This IS the server's authoritative active set —
        // the client builds the freemium picker from these keys so DB
        // activation/expiry/ExcludeFreemium changes auto-reflect on every
        // client without a rebuild. The client prefers its own curated label
        // when it has one for the code, falling back to this server name.
        modelDisplayNames?: Record<string, string>,
        // Account-level model override (Account.OverrideLLMModelID resolved
        // to ModelCode). Present only for licensed users whose account has
        // pinned a model. When present, the client locks the picker to this
        // code and surfaces a note that the choice is account-controlled.
        overrideModelCode?: string,
        // Live trial offer from the server's "sitetrial" Product (UseCredits /
        // DaysDuration). Drives the licensed-setup help text; undefined when absent.
        trialUseCredits?: number,
        trialDaysDuration?: number,
        // Latest PUBLISHED visual version (Control.PublishedVersion) + whether it's a
        // pre-release. The landing page shows a "newer version available" notice when the
        // running BUILD_VERSION is older than this. Undefined when the server didn't send it.
        latestVersion?: string,
        latestVersionIsPreview?: boolean,
        // HOW LONG THE SERVER ITSELF TOOK, in ms (2026-09-03).
        //
        // A client measures wall time, which for a browser includes DNS, TLS, connection
        // queueing and its own scheduling. Over three weeks of production this call read a
        // median of 836 ms and a p90 of 8,576 ms, while the server's own daily counters over
        // the same window averaged 175 ms across 4,058 calls - so almost none of that latency
        // was execution. Carrying the server's elapsed time back in the RESPONSE puts both
        // halves on the one line the client already writes, which is the only way to tell a
        // slow call from a queued one without adding log volume to an endpoint whose volume
        // was the original complaint.
        //
        // Undefined from a server older than this field, which reads correctly as "no split
        // available" rather than as zero server time.
        serverMs?: number,
        // THE SHARE-AND-RATE ASK. Present = the landing page may draw its quiet "share it / rate it"
        // line with these URLs; absent = draw nothing. The service decides (the author has drawn a
        // chart, a listing exists) and builds every URL; the client never builds one. Undefined from
        // a server older than this field, which reads correctly as "don't ask".
        shareAsk?: ShareAskWire | null,
        // ModelCode of the catalog's default (LLMModel.IsDefault=1) row,
        // pre-filtered to active and within its effective window. The
        // client uses this to order the freemium picker so the default
        // appears first and is the natural fallback when a persisted
        // choice has expired. Null when no active default exists.
        defaultModelCode?: string,
        // True when the active license is a trial (Product.ProductCode ==
        // "sitetrial"). Reported for diagnostics; the actual post-expiry
        // render block keys on `everPaid` (account-wide history) rather
        // than `isTrial` (current license only).
        isTrial?: boolean,
        // True when this account has EVER held a non-sitetrial paid
        // AccountProduct (active or historical). When canContinue=false AND
        // everPaid===false, the visual blocks ALL cached rendering — no
        // unlock carve-out. Trial-only accounts never get eternal-cache
        // access on their unlocked versions; only accounts that ever paid
        // for a real license retain the unlocked-after-expiry benefit.
        everPaid?: boolean,
        // True when the visual sent a valid cachedSignedLLMRequestID AND the
        // referenced LLMRequest row is owned by this account AND has
        // ClonedFromLLMRequestID NOT NULL (= paid-to-unlock via the
        // LLMHISTUNLOCK flow). Only consulted when canContinue=false AND
        // isTrial=false (the "paid expired" gate). NEVER persist this:
        // it's a fresh server decision per licenseStatus call so an
        // attacker can't store a stale "true" in the pbip and bypass.
        cachedVersionUnlocked?: boolean,
        // Deterministic hash of the CURRENT server-side code for the version our
        // cachedSignedLLMRequestID points to (unlocked clones only). On load the
        // visual compares it to its stored cachedOutputHash and, if different, re-pulls
        // the code (editSync) so an in-place history-editor edit reaches the report.
        cachedVersionOutputHash?: string,
        // DISTRIBUTION PIN (2026-07-03). True when the referenced unlocked clone
        // has been pinned for distribution/sharing (LLMRequest.DistributionLockedDate).
        // On an AUTHORITATIVE response the visual runs the one-way pin transition:
        // persist pin+unlock markers, re-sign the cached code with pinned=true, then
        // STRIP license/secret/freemium credentials from the report in the same batch.
        // Like cachedVersionUnlocked this is a fresh server decision — but unlike it,
        // the pin DOES persist client-side (the self-signed pin marker): after the
        // strip there are no credentials left to resolve the account with, so the
        // pinned visual must be self-sufficient offline forever.
        cachedVersionPinned?: boolean
    }
