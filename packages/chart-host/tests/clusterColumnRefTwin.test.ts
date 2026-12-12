import { describe, it, expect } from "vitest";
import { clusterColumnRef } from "../src/payload";
import { clusterColumnRef as sharedClusterColumnRef } from "@bicharts/shape-core";

// chart-host keeps its own copy of the derived Cluster column check (importing shape-core's would pull its wire module and
// gzip into the eager bundle). The two must agree on every input, in both casings.

const CASES: Array<[string, unknown]> = [
    ["well-formed", { name: "Cluster", k: 3, columns: ["Sales", "Profit"] }],
    ["PascalCase", { Name: "Cluster", K: 4, Columns: ["A", "B", "C"] }],
    ["k at the floor", { name: "Cluster", k: 2, columns: ["A", "B"] }],
    ["k at the ceiling", { name: "Cluster", k: 50, columns: ["A", "B"] }],
    ["k too small", { name: "Cluster", k: 1, columns: ["A", "B"] }],
    ["k too large", { name: "Cluster", k: 51, columns: ["A", "B"] }],
    ["k not whole", { name: "Cluster", k: 2.5, columns: ["A", "B"] }],
    ["k as text", { name: "Cluster", k: "3", columns: ["A", "B"] }],
    ["blank name", { name: "  ", k: 3, columns: ["A", "B"] }],
    ["one column", { name: "Cluster", k: 3, columns: ["A"] }],
    ["an empty column name", { name: "Cluster", k: 3, columns: ["A", ""] }],
    ["columns not a list", { name: "Cluster", k: 3, columns: "A,B" }],
    ["null", null],
    ["a string", "Cluster"],
];

const eitherCasing = (o: unknown, n: string) => {
    const r = o as Record<string, unknown>;
    return r[n] ?? r[n.charAt(0).toUpperCase() + n.slice(1)];
};

describe("chart-host's clusterColumnRef agrees with shape-core's", () => {
    for (const [label, raw] of CASES) {
        it(label, () => {
            expect(clusterColumnRef(raw, eitherCasing)).toEqual(sharedClusterColumnRef(raw, eitherCasing));
            expect(clusterColumnRef(raw)).toEqual(sharedClusterColumnRef(raw, (o, n) => (o as Record<string, unknown>)[n]));
        });
    }
});
