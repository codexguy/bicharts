import { describe, it, expect } from "vitest";
import { clusterRows, clusterCandidateFromShape, CLUSTER_DEFAULTS, yeoJohnson, yeoJohnsonLambda, type ClusterColumnInput, type ClusterResult } from "../src/kmeansCluster";

// CLUSTER ROWS ONLY WHERE THE DATA HAS CLUSTERS. The fixtures are drawn from this file's own generator (a
// plain LCG with Box-Muller), never from the module under test, and the truth for the grouped fixtures is
// the group each row was drawn from.

function lcg(seed: number) {
    let s = seed >>> 0;
    const u = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 4294967296; };
    const normal = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
    return { u, normal };
}

/** k groups in d dimensions, `per` rows each; centres on a simplex-like spread `sep` apart. */
function blobs(k: number, d: number, per: number, sep: number, seed: number) {
    const g = lcg(seed);
    const cols: number[][] = Array.from({ length: d }, () => []);
    const truth: number[] = [];
    for (let c = 0; c < k; c++) {
        for (let r = 0; r < per; r++) {
            for (let j = 0; j < d; j++) cols[j].push((j === c % d ? sep * (c + 1) : sep * c * 0.5) + g.normal());
            truth.push(c);
        }
    }
    return { cols, truth };
}

const asInput = (cols: number[][], names?: string[]): ClusterColumnInput[] =>
    cols.map((values, j) => ({ name: names?.[j] ?? `M${j + 1}`, values }));

/** The share of rows whose found cluster is the majority cluster of their true group. */
function purity(labels: Int32Array, truth: number[]): number {
    const byTruth = new Map<number, Map<number, number>>();
    truth.forEach((t, i) => {
        const m = byTruth.get(t) ?? new Map<number, number>();
        m.set(labels[i], (m.get(labels[i]) ?? 0) + 1);
        byTruth.set(t, m);
    });
    let hit = 0;
    for (const m of byTruth.values()) hit += Math.max(...m.values());
    return hit / truth.length;
}

describe("clusterRows: the structure test", () => {
    it("finds three well-separated groups and labels them as drawn", () => {
        const { cols, truth } = blobs(3, 2, 300, 6, 11);
        const r = clusterRows(asInput(cols));
        expect(r.ok).toBe(true);
        const ok = r as ClusterResult;
        expect(ok.k).toBe(3);
        expect(ok.scores.excess).toBeGreaterThanOrEqual(CLUSTER_DEFAULTS.excessFloor);
        expect(purity(ok.labels, truth)).toBeGreaterThan(0.98);
        expect(ok.sizes.reduce((a, b) => a + b, 0)).toBe(900);
    });

    for (const d of [2, 3, 5]) {
        it(`refuses uniform noise in ${d} dimensions`, () => {
            const g = lcg(100 + d);
            const cols = Array.from({ length: d }, () => Array.from({ length: 1500 }, () => g.u()));
            const r = clusterRows(asInput(cols));
            expect(r.ok).toBe(false);
            if (!r.ok) {
                expect(r.reason).toBe("no-structure");
                expect(r.scores!.excess).toBeLessThan(CLUSTER_DEFAULTS.excessFloor);
            }
        });
    }

    // The harness's two structureless datasets, by their own recipes (regenerated here, not copied): customer_rfm_noise is
    // 3,000 customers whose ln days, ln orders and ln spend are independent and uniform; customer_lasso_null is 400 rows of
    // independent attributes with the planted fixture's ranges.
    it("refuses the harness's structureless RFM recipe (independent uniform logs)", () => {
        const g = lcg(201);
        const days = Array.from({ length: 3000 }, () => Math.exp(g.u() * Math.log(365)));
        const orders = Array.from({ length: 3000 }, () => Math.round(Math.exp(g.u() * Math.log(40))));
        const spend = Array.from({ length: 3000 }, () => Math.exp(Math.log(50) + g.u() * Math.log(400)));
        const r = clusterRows(asInput([days, orders, spend], ["DaysSinceLastOrder", "Orders", "Revenue"]));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.reason).toBe("no-structure");
    });

    it("refuses the harness's lasso null recipe (independent attributes)", () => {
        const g = lcg(202);
        const tenure = Array.from({ length: 400 }, () => 1 + Math.floor(g.u() * 60));
        const hours = Array.from({ length: 400 }, () => Math.round(g.u() * 400) / 10);
        const spend = Array.from({ length: 400 }, () => Math.round((40 + g.u() * 260) * 100) / 100);
        const r = clusterRows(asInput([tenure, hours, spend], ["Tenure (months)", "Support Hours", "Monthly Spend"]));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.reason).toBe("no-structure");
    });

    it("finds two groups split along ONE measure (a rank transform would hide them)", () => {
        const g = lcg(203);
        const a: number[] = [], b: number[] = [], truth: number[] = [];
        for (let i = 0; i < 1000; i++) { const grp = i < 500 ? 0 : 1; a.push(g.normal() + (grp ? 6 : 0)); b.push(g.normal()); truth.push(grp); }
        const r = clusterRows(asInput([a, b]));
        expect(r.ok).toBe(true);
        expect(purity((r as ClusterResult).labels, truth)).toBeGreaterThan(0.98);
    });

    it("refuses one Gaussian cloud", () => {
        const g = lcg(7);
        const cols = Array.from({ length: 3 }, () => Array.from({ length: 1500 }, () => g.normal()));
        const r = clusterRows(asInput(cols));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.reason).toBe("no-structure");
    });

    it("refuses one skewed, correlated cloud: skew is not a cluster", () => {
        const g = lcg(8);
        const a: number[] = [], b: number[] = [];
        for (let i = 0; i < 1500; i++) {
            const x = g.normal(), y = 0.8 * x + 0.6 * g.normal();
            a.push(Math.exp(x)); b.push(Math.exp(y));
        }
        const r = clusterRows(asInput([a, b]));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.reason).toBe("no-structure");
    });

    it("still finds groups after a skewing transform", () => {
        const { cols, truth } = blobs(3, 2, 300, 6, 12);
        const skewed = cols.map((c) => c.map((v) => Math.exp(v / 3)));
        const r = clusterRows(asInput(skewed));
        expect(r.ok).toBe(true);
        expect(purity((r as ClusterResult).labels, truth)).toBeGreaterThan(0.98);
    });
});

describe("clusterRows: determinism and stable labels", () => {
    it("gives the same labels and scores on the same data", () => {
        const { cols } = blobs(4, 3, 250, 5, 21);
        const a = clusterRows(asInput(cols)) as ClusterResult;
        const b = clusterRows(asInput(cols)) as ClusterResult;
        expect(a.ok && b.ok).toBe(true);
        expect(Array.from(a.labels)).toEqual(Array.from(b.labels));
        expect(a.scores).toEqual(b.scores);
    });

    it("gives every row the same label whatever order the rows arrive in", () => {
        const { cols } = blobs(3, 2, 300, 6, 31);
        const n = cols[0].length;
        const g = lcg(5);
        const perm = Array.from({ length: n }, (_, i) => i);
        for (let i = n - 1; i > 0; i--) { const j = Math.floor(g.u() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
        const shuffled = cols.map((c) => perm.map((p) => c[p]));
        const a = clusterRows(asInput(cols)) as ClusterResult;
        const b = clusterRows(asInput(shuffled)) as ClusterResult;
        expect(a.ok && b.ok).toBe(true);
        perm.forEach((orig, pos) => expect(b.labels[pos]).toBe(a.labels[orig]));
    });

    it("numbers the clusters by their centres, lowest first on the first column", () => {
        const { cols } = blobs(3, 2, 300, 6, 41);
        const r = clusterRows(asInput(cols)) as ClusterResult;
        const first = r.centroids.map((c) => c[0]);
        expect([...first].sort((x, y) => x - y)).toEqual(first);
    });
});

describe("clusterRows: columns and rows", () => {
    it("drops a column that is mostly one value, and one with too few values", () => {
        const { cols } = blobs(3, 2, 300, 6, 51);
        const g = lcg(52);
        const zeros = cols[0].map((_, i) => (i % 2 === 0 ? 0 : g.u() * 100));
        const rating = cols[0].map((_, i) => (i % 5) + 1);
        const r = clusterRows(asInput([cols[0], zeros, cols[1], rating], ["A", "Zeros", "B", "Rating"]));
        expect(r.dropped).toEqual([
            { name: "Zeros", reason: "mostly-one-value" },
            { name: "Rating", reason: "too-few-values" },
        ]);
        expect(r.columns).toEqual(["A", "B"]);
    });

    it("refuses when fewer than two measures are left", () => {
        const g = lcg(61);
        const a = Array.from({ length: 500 }, () => g.normal());
        const zeros = a.map((_, i) => (i % 2 ? 0 : g.u()));
        const r = clusterRows(asInput([a, zeros]));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.reason).toBe("too-few-columns");
    });

    it("refuses too few complete rows", () => {
        const { cols } = blobs(2, 2, 50, 6, 71);
        const r = clusterRows(asInput(cols));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.reason).toBe("too-few-rows");
    });

    it("leaves a row with a missing value unlabelled", () => {
        const { cols } = blobs(3, 2, 300, 6, 81);
        const withGap = cols.map((c) => c.slice() as Array<number | null>);
        withGap[1][10] = null;
        const r = clusterRows(asInput(withGap as number[][])) as ClusterResult;
        expect(r.ok).toBe(true);
        expect(r.labels[10]).toBe(-1);
        expect(r.rows).toBe(899);
    });

    it("refuses columns of different lengths", () => {
        const r = clusterRows([{ name: "A", values: [1, 2, 3] }, { name: "B", values: [1, 2] }]);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.reason).toBe("mismatched-lengths");
    });
});

describe("clusterRows: cost", () => {
    it("labels 100,000 rows in reasonable time", () => {
        const { cols } = blobs(4, 3, 25000, 5, 91);
        const t0 = Date.now();
        const r = clusterRows(asInput(cols));
        expect(r.ok).toBe(true);
        expect(Date.now() - t0).toBeLessThan(20000);
    });
});

describe("yeoJohnson", () => {
    it("is the log at lambda 0 and the identity at lambda 1, on both signs", () => {
        expect(yeoJohnson(3, 0)).toBeCloseTo(Math.log(4), 12);
        expect(yeoJohnson(3, 1)).toBeCloseTo(3, 12);
        expect(yeoJohnson(-3, 1)).toBeCloseTo(-3, 12);
        expect(yeoJohnson(-3, 2)).toBeCloseTo(-Math.log(4), 12);
    });

    it("fits a lambda near 0 to log-normal data and near 1 to normal data", () => {
        const g = lcg(301);
        const normal = Array.from({ length: 4000 }, () => 50 + 5 * g.normal());
        const logNormal = Array.from({ length: 4000 }, () => Math.exp(2 + 0.8 * g.normal()));
        expect(Math.abs(yeoJohnsonLambda(normal) - 1)).toBeLessThan(0.35);
        expect(Math.abs(yeoJohnsonLambda(logNormal))).toBeLessThan(0.2);
    });
});

describe("clusterRows: forceK and clusterCandidateFromShape", () => {
    it("forceK labels into exactly k clusters with no structure test and no column dropped", () => {
        const g = lcg(401);
        const a = Array.from({ length: 300 }, () => g.u()), b = Array.from({ length: 300 }, () => g.u());
        expect(clusterRows(asInput([a, b])).ok, "uniform noise is refused normally").toBe(false);
        const r = clusterRows(asInput([a, b]), { forceK: 3 }) as ClusterResult;
        expect(r.ok).toBe(true);
        expect(r.k).toBe(3);
        expect(new Set(Array.from(r.labels)).size).toBe(3);
        expect(r.dropped).toEqual([]);
    });

    it("clusterCandidateFromShape uses the continuous measures and returns the candidate and labels", () => {
        const { cols } = blobs(3, 2, 300, 6, 411);
        const rows = cols[0].map((_, i) => ({ Region: i % 4 ? "East" : "West", When: i, A: cols[0][i], B: cols[1][i], Rating: (i % 5) + 1 }));
        const shape = [
            { name: "Region", dataType: "String", isMeasure: false, distinctCount: 2 },
            { name: "When", dataType: "Integer", isMeasure: false, isTemporal: true, distinctCount: 900 },
            { name: "A", dataType: "Double", isMeasure: true, distinctCount: 900 },
            { name: "B", dataType: "Double", isMeasure: true, distinctCount: 900 },
            { name: "Rating", dataType: "Integer", isMeasure: true, distinctCount: 5 },
        ];
        const res = clusterCandidateFromShape(shape, rows);
        expect(res).not.toBeNull();
        expect(res!.candidate.columns).toEqual(["A", "B"]);
        expect(res!.candidate.k).toBe(3);
        expect(res!.labels.length).toBe(900);
    });

    it("clusterCandidateFromShape is null on structureless measures", () => {
        const g = lcg(421);
        const rows = Array.from({ length: 900 }, () => ({ A: g.normal(), B: g.normal() }));
        const shape = [{ name: "A", dataType: "Double", isMeasure: true, distinctCount: 900 }, { name: "B", dataType: "Double", isMeasure: true, distinctCount: 900 }];
        expect(clusterCandidateFromShape(shape, rows)).toBeNull();
    });
});
