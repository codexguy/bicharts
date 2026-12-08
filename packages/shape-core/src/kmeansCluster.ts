// CLUSTER ROWS BY THEIR MEASURES (k-means), ONLY WHERE THE DATA HAS CLUSTERS.
//
// k-means always returns k groups, even on data with no groups in it, so the whole of this module is the
// question "is there structure here at all?", and the labels are only handed back when the answer is yes.
// A cluster label is an inference, not a regrouping of what is there: a host that shows it discloses it
// (the method, k and the columns), and the reader-facing words for that live with the host, not here.
//
// THE TEST. Each column is put through a Yeo-Johnson transform fitted to it (so a skewed measure, which is not a
// cluster, cannot pose as one, while the empty space between real groups survives - a rank transform was measured
// and rejected: it makes every column's spread exactly normal, so groups split along one measure vanished) and
// standardized. The best SIMPLIFIED silhouette over k = kMin..kMax (each row's
// distance to its own centre against the nearest other centre, O(n k), so every scored row counts) is then
// compared with the same statistic on draws from a Gaussian with the data's own correlation: a cloud of the
// same shape with no groups in it. The data must beat the best of those draws by `excessFloor`. Measured on
// controls in 2, 3 and 5 dimensions: Gaussian clouds stay at or below +0.001, skewed and correlated-skewed ones
// at +0.022, uniform ones at +0.044; two groups split along one measure reach +0.06 to +0.11 and separated
// groups up to +0.25, also after a skewing transform. The default floor is 0.07. A distance-to-uniform statistic (Hopkins) was measured too
// and rejected: a single Gaussian scores as high as real groups on it.
//
// THE COLUMNS. Continuous measures only, chosen by the caller. A column with too few distinct values is
// dropped (it is a category, not a measure), and so is a column mostly made of one value (a block of zeros
// makes "zero or not" groups, which only restate whether a value is there). Both are reported.
//
// DETERMINISM. One seeded generator (SplitMix32), consumed in a fixed order, and the rows are put in a canonical
// order (by their values) before anything is sampled, so the same data gives the same labels whatever order
// its rows arrive in. Clusters are numbered by their centres, lowest first on the first column, so a label
// keeps its meaning (and a colour keeps its cluster) across refreshes.
//
// COST. Choosing k and the null comparison run on a seeded sample of at most `scoringSample` rows; the
// final labelling runs on every complete row, started from the sample's centres.

import { SplitMix32 } from "./splitMix32";

export interface ClusterColumnInput {
    name: string;
    /** One entry per row; null, undefined and non-finite values make that row unlabelled. */
    values: ReadonlyArray<number | null | undefined>;
}

export interface ClusterOptions {
    seed?: number;
    kMin?: number;
    kMax?: number;
    /** Fewer complete rows than this and nothing is computed. */
    minRows?: number;
    /** A column with fewer distinct values than this is a category, not a measure, and is dropped. */
    minDistinct?: number;
    /** A column whose most common value is more than this share of its values is dropped. */
    maxModalShare?: number;
    /** The structure test: the data's silhouette must beat the null's best by at least this. */
    excessFloor?: number;
    scoringSample?: number;
    nullDraws?: number;
    maxIterations?: number;
    /** Label the rows into exactly this many clusters on exactly these columns, with no structure test and no column
     *  dropped: for a host re-drawing a chart that already uses the column, on rows that may since have changed. */
    forceK?: number;
}

export const CLUSTER_DEFAULTS: Required<Omit<ClusterOptions, "forceK">> = {
    seed: 0x2545f491,
    kMin: 2,
    kMax: 6,
    minRows: 200,
    minDistinct: 20,
    maxModalShare: 0.3,
    excessFloor: 0.07,
    scoringSample: 2000,
    nullDraws: 5,
    maxIterations: 60,
};

export type ClusterDropReason = "too-few-values" | "mostly-one-value";

export interface ClusterDropped {
    name: string;
    reason: ClusterDropReason;
}

export interface ClusterScores {
    /** The chosen k. */
    k: number;
    /** The data's best simplified silhouette (at k). */
    silhouette: number;
    /** The best simplified silhouette over the null draws. */
    nullSilhouette: number;
    /** silhouette - nullSilhouette. */
    excess: number;
}

export interface ClusterResult {
    ok: true;
    method: "k-means";
    /** How the columns were put on one scale before clustering. */
    scaling: "yeo-johnson";
    k: number;
    /** The columns clustered on, in the caller's order. */
    columns: string[];
    dropped: ClusterDropped[];
    /** One per input row: 0..k-1, or -1 when the row lacks a value in a clustered column. */
    labels: Int32Array;
    /** Rows per cluster. */
    sizes: number[];
    /** Per cluster, per clustered column: the mean in the column's own units. */
    centroids: number[][];
    /** Complete rows clustered. */
    rows: number;
    scores: ClusterScores;
}

export type ClusterRefusalReason = "mismatched-lengths" | "too-few-columns" | "too-few-rows" | "no-structure";

export interface ClusterRefusal {
    ok: false;
    reason: ClusterRefusalReason;
    columns: string[];
    dropped: ClusterDropped[];
    rows: number;
    scores?: ClusterScores;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Cluster the rows on the given measures, or say why not. Pure and deterministic for a given seed. */
export function clusterRows(columns: ReadonlyArray<ClusterColumnInput>, options?: ClusterOptions): ClusterResult | ClusterRefusal {
    const forceK = options?.forceK !== undefined && options.forceK >= 2 ? Math.floor(options.forceK) : 0;
    const o = { ...CLUSTER_DEFAULTS, ...(options ?? {}), ...(forceK ? { kMin: forceK, kMax: forceK, minRows: forceK } : {}) };
    const n = columns.length ? columns[0].values.length : 0;
    if (columns.some((c) => c.values.length !== n)) {
        return { ok: false, reason: "mismatched-lengths", columns: [], dropped: [], rows: 0 };
    }

    // ---- the columns
    const dropped: ClusterDropped[] = [];
    const kept: ClusterColumnInput[] = [];
    for (const c of columns) {
        const counts = new Map<number, number>();
        let present = 0;
        for (const v of c.values) {
            if (!isNum(v)) continue;
            present++;
            counts.set(v, (counts.get(v) ?? 0) + 1);
        }
        let modal = 0;
        for (const m of counts.values()) if (m > modal) modal = m;
        if (forceK) kept.push(c);
        else if (counts.size < o.minDistinct) dropped.push({ name: c.name, reason: "too-few-values" });
        else if (present > 0 && modal / present > o.maxModalShare) dropped.push({ name: c.name, reason: "mostly-one-value" });
        else kept.push(c);
    }
    const names = kept.map((c) => c.name);
    if (kept.length < 2) return { ok: false, reason: "too-few-columns", columns: names, dropped, rows: 0 };

    // ---- the complete rows, in a canonical order (by value), so row order never changes the answer
    const d = kept.length;
    const complete: number[] = [];
    for (let i = 0; i < n; i++) if (kept.every((c) => isNum(c.values[i]))) complete.push(i);
    const m = complete.length;
    if (m < o.minRows) return { ok: false, reason: "too-few-rows", columns: names, dropped, rows: m };
    complete.sort((a, b) => {
        for (const c of kept) {
            const x = c.values[a] as number, y = c.values[b] as number;
            if (x !== y) return x < y ? -1 : 1;
        }
        return 0;
    });

    // ---- Yeo-Johnson (fitted per column), standardized; Z is m x d, row-major, in canonical order
    const Z = new Float64Array(m * d);
    for (let j = 0; j < d; j++) {
        const vals = complete.map((i) => kept[j].values[i] as number);
        const lambda = yeoJohnsonLambda(vals);
        let mean = 0;
        for (let r = 0; r < m; r++) {
            const z = yeoJohnson(vals[r], lambda);
            Z[r * d + j] = z;
            mean += z;
        }
        mean /= m;
        let ss = 0;
        for (let r = 0; r < m; r++) ss += (Z[r * d + j] - mean) ** 2;
        const sd = Math.sqrt(ss / m) || 1;
        for (let r = 0; r < m; r++) Z[r * d + j] = (Z[r * d + j] - mean) / sd;
    }

    const rng = new SplitMix32(o.seed);

    // ---- the scoring sample
    const S = Math.min(m, o.scoringSample);
    const pick = sampleIndices(m, S, rng);
    const X = new Float64Array(S * d);
    pick.forEach((r, s) => { for (let j = 0; j < d; j++) X[s * d + j] = Z[r * d + j]; });

    const kMax = Math.min(o.kMax, S - 1);
    const best = bestSimplified(X, S, d, o.kMin, kMax, rng, o.maxIterations);
    if (!best) return { ok: false, reason: "too-few-rows", columns: names, dropped, rows: m };

    // ---- the null: Gaussian draws with the sample's own correlation (skipped when the caller forces k)
    const L = forceK ? identity(d) : cholesky(correlation(X, S, d), d);
    let nullBest = -Infinity;
    const G = new Float64Array(S * d);
    const e = new Float64Array(d);
    for (let draw = 0; draw < (forceK ? 0 : o.nullDraws); draw++) {
        for (let s = 0; s < S; s++) {
            for (let j = 0; j < d; j++) e[j] = gaussian(rng);
            for (let j = 0; j < d; j++) {
                let v = 0;
                for (let t = 0; t <= j; t++) v += L[j * d + t] * e[t];
                G[s * d + j] = v;
            }
        }
        const nb = bestSimplified(G, S, d, o.kMin, kMax, rng, o.maxIterations);
        if (nb && nb.silhouette > nullBest) nullBest = nb.silhouette;
    }
    if (!Number.isFinite(nullBest)) nullBest = 0;
    const scores: ClusterScores = {
        k: best.k,
        silhouette: round4(best.silhouette),
        nullSilhouette: round4(nullBest),
        excess: round4(best.silhouette - nullBest),
    };
    if (!forceK && best.silhouette - nullBest < o.excessFloor) {
        return { ok: false, reason: "no-structure", columns: names, dropped, rows: m, scores };
    }

    // ---- label every complete row, started from the sample's centres
    const k = best.k;
    const full = lloyd(Z, m, d, k, best.centers, o.maxIterations);

    // ---- number the clusters by their centres (lowest first on the first column, then the next)
    const order = Array.from({ length: k }, (_, c) => c).sort((a, b) => {
        for (let j = 0; j < d; j++) {
            const x = full.centers[a * d + j], y = full.centers[b * d + j];
            if (x !== y) return x - y;
        }
        return a - b;
    });
    const rename = new Int32Array(k);
    order.forEach((c, newIndex) => { rename[c] = newIndex; });

    const labels = new Int32Array(n).fill(-1);
    const sizes = new Array<number>(k).fill(0);
    const sums = Array.from({ length: k }, () => new Array<number>(d).fill(0));
    for (let r = 0; r < m; r++) {
        const row = complete[r];
        const c = rename[full.labels[r]];
        labels[row] = c;
        sizes[c]++;
        for (let j = 0; j < d; j++) sums[c][j] += kept[j].values[row] as number;
    }
    const centroids = sums.map((s, c) => s.map((v) => (sizes[c] ? v / sizes[c] : NaN)));

    return { ok: true, method: "k-means", scaling: "yeo-johnson", k, columns: names, dropped, labels, sizes, centroids, rows: m, scores };
}

/** What a host sends the server when its rows have groups in them, and the labels it keeps for the chart. */
export interface ClusterCandidateResult {
    candidate: { k: number; columns: string[]; excess: number; silhouette: number; sizes: number[]; rows: number };
    labels: Int32Array;
}

/**
 * The measured shape's continuous measures (numeric, not a date, with enough distinct values), clustered on the rows the
 * host holds. The candidate when the rows have groups in them, else null. Rows are read by column name.
 */
export function clusterCandidateFromShape(
    shape: ReadonlyArray<{ name: string; dataType?: string; isMeasure?: boolean; isTemporal?: boolean; distinctCount?: number }>,
    rows: ReadonlyArray<Record<string, unknown>>,
    options?: ClusterOptions,
): ClusterCandidateResult | null {
    const minDistinct = options?.minDistinct ?? CLUSTER_DEFAULTS.minDistinct;
    const numeric = /^(double|decimal|int|integer|int64|number|float|currency|single|whole number|fixed decimal number)$/i;
    const measures = shape.filter((c) => c && c.isMeasure && !c.isTemporal && numeric.test(String(c.dataType ?? "")) && (c.distinctCount ?? 0) >= minDistinct);
    if (measures.length < 2) return null;
    const r = clusterRows(measures.map((m) => ({ name: m.name, values: rows.map((row) => row[m.name] as number | null) })), options);
    if (!r.ok) return null;
    return {
        candidate: { k: r.k, columns: r.columns, excess: r.scores.excess, silhouette: r.scores.silhouette, sizes: r.sizes, rows: r.rows },
        labels: r.labels,
    };
}

// ---------------------------------------------------------------------------------------------- the parts

const round4 = (v: number) => Math.round(v * 10000) / 10000;

/** The Yeo-Johnson transform of one value at lambda. */
export function yeoJohnson(x: number, lambda: number): number {
    if (x >= 0) return Math.abs(lambda) < 1e-12 ? Math.log1p(x) : (Math.pow(x + 1, lambda) - 1) / lambda;
    const l2 = 2 - lambda;
    return Math.abs(l2) < 1e-12 ? -Math.log1p(-x) : -(Math.pow(1 - x, l2) - 1) / l2;
}

/** The profile log-likelihood of the Yeo-Johnson transform at lambda (the normal fit of the transformed values plus the
 *  transform's Jacobian), the quantity a maximum-likelihood fit of lambda maximizes. */
function yeoJohnsonLogLik(vals: number[], lambda: number): number {
    const n = vals.length;
    let mean = 0;
    const y = vals.map((v) => yeoJohnson(v, lambda));
    for (const v of y) mean += v;
    mean /= n;
    let ss = 0;
    for (const v of y) ss += (v - mean) ** 2;
    const variance = ss / n;
    if (!(variance > 0) || !Number.isFinite(variance)) return -Infinity;
    let jac = 0;
    for (const v of vals) jac += Math.sign(v) * Math.log1p(Math.abs(v));
    return -n / 2 * Math.log(variance) + (lambda - 1) * jac;
}

/** The maximum-likelihood lambda on [-3, 3], by golden-section search (the log-likelihood is unimodal in lambda). */
export function yeoJohnsonLambda(vals: number[]): number {
    const g = (Math.sqrt(5) - 1) / 2;
    let a = -3, b = 3;
    let c = b - g * (b - a), d = a + g * (b - a);
    let fc = yeoJohnsonLogLik(vals, c), fd = yeoJohnsonLogLik(vals, d);
    for (let i = 0; i < 60 && b - a > 1e-6; i++) {
        if (fc >= fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = yeoJohnsonLogLik(vals, c); }
        else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = yeoJohnsonLogLik(vals, d); }
    }
    return (a + b) / 2;
}

/** S of 0..m-1, chosen by the generator, returned in ascending order. */
function sampleIndices(m: number, S: number, rng: SplitMix32): number[] {
    if (S >= m) return Array.from({ length: m }, (_, i) => i);
    const a = Array.from({ length: m }, (_, i) => i);
    for (let i = 0; i < S; i++) {
        const j = i + Math.floor(rng.float() * (m - i));
        const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a.slice(0, S).sort((x, y) => x - y);
}

function gaussian(rng: SplitMix32): number {
    const u1 = 1 - rng.float(), u2 = rng.float();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function correlation(X: Float64Array, n: number, d: number): Float64Array {
    const mean = new Float64Array(d), sd = new Float64Array(d);
    for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) mean[j] += X[i * d + j];
    for (let j = 0; j < d; j++) mean[j] /= n;
    for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) sd[j] += (X[i * d + j] - mean[j]) ** 2;
    for (let j = 0; j < d; j++) sd[j] = Math.sqrt(sd[j] / n) || 1;
    const R = new Float64Array(d * d);
    for (let a = 0; a < d; a++) {
        for (let b = a; b < d; b++) {
            let s = 0;
            for (let i = 0; i < n; i++) s += (X[i * d + a] - mean[a]) * (X[i * d + b] - mean[b]);
            const r = a === b ? 1 : s / n / (sd[a] * sd[b]);
            R[a * d + b] = r;
            R[b * d + a] = r;
        }
    }
    return R;
}

/** Lower-triangular L with L L' = R; a near-singular R gets a growing ridge until it factors. */
function cholesky(R: Float64Array, d: number): Float64Array {
    for (let jitter = 1e-9; ; jitter *= 10) {
        const L = new Float64Array(d * d);
        let ok = true;
        for (let i = 0; i < d && ok; i++) {
            for (let j = 0; j <= i; j++) {
                let s = R[i * d + j] + (i === j ? jitter : 0);
                for (let t = 0; t < j; t++) s -= L[i * d + t] * L[j * d + t];
                if (i === j) {
                    if (s <= 0) { ok = false; break; }
                    L[i * d + i] = Math.sqrt(s);
                } else {
                    L[i * d + j] = s / L[j * d + j];
                }
            }
        }
        if (ok || jitter > 1) return ok ? L : identity(d);
    }
}

function identity(d: number): Float64Array {
    const I = new Float64Array(d * d);
    for (let j = 0; j < d; j++) I[j * d + j] = 1;
    return I;
}

function dist2(X: Float64Array, i: number, C: Float64Array, c: number, d: number): number {
    let s = 0;
    for (let j = 0; j < d; j++) { const t = X[i * d + j] - C[c * d + j]; s += t * t; }
    return s;
}

/** k-means++ starting centres. */
function seedCenters(X: Float64Array, n: number, d: number, k: number, rng: SplitMix32): Float64Array {
    const C = new Float64Array(k * d);
    const first = Math.floor(rng.float() * n);
    for (let j = 0; j < d; j++) C[j] = X[first * d + j];
    const D2 = new Float64Array(n).fill(Infinity);
    for (let c = 1; c < k; c++) {
        let total = 0;
        for (let i = 0; i < n; i++) {
            const v = dist2(X, i, C, c - 1, d);
            if (v < D2[i]) D2[i] = v;
            total += D2[i];
        }
        let chosen = n - 1;
        if (total > 0) {
            let r = rng.float() * total;
            for (let i = 0; i < n; i++) { r -= D2[i]; if (r < 0) { chosen = i; break; } }
        } else {
            chosen = Math.floor(rng.float() * n);
        }
        for (let j = 0; j < d; j++) C[c * d + j] = X[chosen * d + j];
    }
    return C;
}

/** Lloyd's iterations from the given centres; a centre that loses every row keeps its place. */
function lloyd(X: Float64Array, n: number, d: number, k: number, start: Float64Array, maxIterations: number) {
    const C = Float64Array.from(start);
    const labels = new Int32Array(n).fill(-1);
    for (let it = 0; it < maxIterations; it++) {
        let changed = false;
        for (let i = 0; i < n; i++) {
            let bc = 0, bv = Infinity;
            for (let c = 0; c < k; c++) { const v = dist2(X, i, C, c, d); if (v < bv) { bv = v; bc = c; } }
            if (labels[i] !== bc) { labels[i] = bc; changed = true; }
        }
        if (!changed) break;
        const sums = new Float64Array(k * d), counts = new Int32Array(k);
        for (let i = 0; i < n; i++) {
            const c = labels[i];
            counts[c]++;
            for (let j = 0; j < d; j++) sums[c * d + j] += X[i * d + j];
        }
        for (let c = 0; c < k; c++) if (counts[c] > 0) for (let j = 0; j < d; j++) C[c * d + j] = sums[c * d + j] / counts[c];
    }
    return { labels, centers: C };
}

/** The mean simplified silhouette: (b - a) / max(a, b), a = distance to own centre, b = to the nearest other. */
function simplifiedSilhouette(X: Float64Array, n: number, d: number, k: number, labels: Int32Array, C: Float64Array): number {
    let total = 0;
    for (let i = 0; i < n; i++) {
        const own = labels[i];
        const a = Math.sqrt(dist2(X, i, C, own, d));
        let b = Infinity;
        for (let c = 0; c < k; c++) if (c !== own) { const v = Math.sqrt(dist2(X, i, C, c, d)); if (v < b) b = v; }
        const mx = Math.max(a, b);
        total += mx > 0 ? (b - a) / mx : 0;
    }
    return total / n;
}

function bestSimplified(X: Float64Array, n: number, d: number, kMin: number, kMax: number, rng: SplitMix32, maxIterations: number) {
    let best: { k: number; silhouette: number; centers: Float64Array } | null = null;
    for (let k = Math.max(2, kMin); k <= kMax; k++) {
        const fit = lloyd(X, n, d, k, seedCenters(X, n, d, k, rng), maxIterations);
        const used = new Set<number>(fit.labels).size;
        if (used < 2) continue;
        const s = simplifiedSilhouette(X, n, d, k, fit.labels, fit.centers);
        if (!best || s > best.silhouette) best = { k, silhouette: s, centers: fit.centers };
    }
    return best;
}
