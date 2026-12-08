import { describe, it, expect } from "vitest";
import { buildRenderPayload } from "../src/payload";

// THE DERIVED CLUSTER COLUMN. A chart the server built with a k-means Cluster category reads a column the host adds: the
// payload labels its own rows at the server's k on the named measures and appends the labels last.

function lcg(seed: number) {
    let s = seed >>> 0;
    const u = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 4294967296; };
    return { normal: () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()) };
}

function groups() {
    const g = lcg(7);
    const rows: Array<Record<string, unknown>> = [];
    for (let i = 0; i < 600; i++) {
        const c = i % 3;
        rows.push({ Customer: `C${i}`, Spend: 10 * c + g.normal(), Visits: 20 * (c % 2) + g.normal() });
    }
    const cols = [{ name: "Customer", dataType: "String", isMeasure: false }, { name: "Spend", dataType: "Double", isMeasure: true },
                  { name: "Visits", dataType: "Double", isMeasure: true }];
    return { rows, cols };
}

describe("buildRenderPayload: the derived Cluster column", () => {
    it("appends the labels last, 1 to k, under the server's name", () => {
        const { rows, cols } = groups();
        const p = buildRenderPayload(cols, rows, null, null, null, { cluster: { name: "Cluster", columns: ["Spend", "Visits"], k: 3 } });
        const last = p.columns[p.columns.length - 1];
        expect(last.name).toBe("Cluster");
        expect(last.isMeasure).toBe(false);
        const values = new Set(p.rows.map((r) => r[r.length - 1]));
        expect([...values].sort()).toEqual(["1", "2", "3"]);
    });

    it("labels the same rows the same way every time", () => {
        const { rows, cols } = groups();
        const opts = { cluster: { name: "Cluster", columns: ["Spend", "Visits"], k: 3 } };
        const a = buildRenderPayload(cols, rows, null, null, null, opts).rows.map((r) => r[r.length - 1]);
        const b = buildRenderPayload(cols, rows, null, null, null, opts).rows.map((r) => r[r.length - 1]);
        expect(a).toEqual(b);
    });

    it("leaves a row missing a measure unlabelled", () => {
        const { rows, cols } = groups();
        rows[5].Visits = null;
        const p = buildRenderPayload(cols, rows, null, null, null, { cluster: { name: "Cluster", columns: ["Spend", "Visits"], k: 3 } });
        expect(p.rows[5][p.rows[5].length - 1]).toBeNull();
    });

    it("keeps the column, all null, when the rows can no longer be clustered", () => {
        const { cols } = groups();
        const rows = [{ Customer: "A", Spend: 1, Visits: 2 }];
        const p = buildRenderPayload(cols, rows, null, null, null, { cluster: { name: "Cluster", columns: ["Spend", "Visits"], k: 3 } });
        expect(p.columns[p.columns.length - 1].name).toBe("Cluster");
        expect(p.rows[0][p.rows[0].length - 1]).toBeNull();
    });

    it("never shadows a column the data already has, and changes nothing when absent", () => {
        const { rows, cols } = groups();
        const plain = buildRenderPayload(cols, rows, null, null, null, null);
        const clash = buildRenderPayload(cols, rows, null, null, null, { cluster: { name: "Spend", columns: ["Spend", "Visits"], k: 3 } });
        expect(clash.columns.map((c) => c.name)).toEqual(plain.columns.map((c) => c.name));
        expect(JSON.stringify(clash.rows)).toBe(JSON.stringify(plain.rows));
    });
});

describe("clusterColumnRef", () => {
    it("accepts a well-formed reference in either casing and refuses anything else", async () => {
        const { clusterColumnRef } = await import("../src/payload");
        expect(clusterColumnRef({ name: "Cluster", k: 4, columns: ["A", "B"] })).toEqual({ name: "Cluster", k: 4, columns: ["A", "B"] });
        const pascal = (o: unknown, n: string) => (o as Record<string, unknown>)[n.charAt(0).toUpperCase() + n.slice(1)];
        expect(clusterColumnRef({ Name: "Cluster", K: 3, Columns: ["A", "B"] }, pascal)).toEqual({ name: "Cluster", k: 3, columns: ["A", "B"] });
        for (const bad of [null, "x", { name: "", k: 4, columns: ["A", "B"] }, { name: "C", k: 1, columns: ["A", "B"] },
                           { name: "C", k: 51, columns: ["A", "B"] }, { name: "C", k: 4, columns: ["A"] }, { name: "C", k: 4, columns: ["A", 2] }]) {
            expect(clusterColumnRef(bad), JSON.stringify(bad)).toBeNull();
        }
    });
});
