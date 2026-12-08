import { describe, it, expect } from "vitest";
import { SplitMix32 } from "../src/splitMix32";

// The sequence is pinned. The expected values were computed by an independent implementation of the same steps (a Weyl
// step of 0x9e3779b9, then xor-shift 16, multiply 0x21f0aaad, xor-shift 15, multiply 0x735a2d97, xor-shift 15, in
// unbounded integers masked to 32 bits), not by this class.
const REFERENCE: Array<[number, number[]]> = [
    [1, [1580013426, 350525680, 3524174333, 3011703609, 643872864]],
    [42, [551831576, 144025891, 322543647, 3034809370, 908029994]],
    [0x2545f491, [1982512986, 346383556, 2121618155, 1762233691, 2199035937]],
];

describe("SplitMix32", () => {
    for (const [seed, ints] of REFERENCE) {
        it(`gives the pinned sequence for seed ${seed}`, () => {
            const g = new SplitMix32(seed);
            expect(Array.from({ length: 5 }, () => g.uint32())).toEqual(ints);
        });
    }

    it("gives floats in [0, 1) from the same sequence", () => {
        const a = new SplitMix32(42), b = new SplitMix32(42);
        for (let i = 0; i < 1000; i++) {
            const f = a.float();
            expect(f).toBeGreaterThanOrEqual(0);
            expect(f).toBeLessThan(1);
            expect(f).toBe(b.uint32() / 4294967296);
        }
    });

    it("refuses a seed that is not an integer", () => {
        expect(() => new SplitMix32(1.5)).toThrow(TypeError);
    });
});
