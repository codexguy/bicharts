// SPLITMIX32, a small seeded pseudo-random number generator, so a computation that samples or initialises at random
// gives the same answer every time it runs on the same data.
//
// A Weyl sequence (the state steps by the golden-ratio constant 0x9e3779b9) passed through a 32-bit integer mixing
// function (xor-shift, multiply, xor-shift, multiply, xor-shift). The construction follows SplitMix and the mixer's
// constants are a well-known public-domain 32-bit hash; neither carries a licence condition. tests/splitMix32.test.ts
// pins the sequence.

export class SplitMix32 {
    private state: number;

    constructor(seed: number) {
        if (!Number.isInteger(seed)) throw new TypeError("seed must be an integer");
        this.state = seed | 0;
    }

    /** A 32-bit unsigned integer, 0 <= r < 2^32. */
    uint32(): number {
        this.state = (this.state + 0x9e3779b9) | 0;
        let t = this.state ^ (this.state >>> 16);
        t = Math.imul(t, 0x21f0aaad);
        t ^= t >>> 15;
        t = Math.imul(t, 0x735a2d97);
        t ^= t >>> 15;
        return t >>> 0;
    }

    /** A float, 0 <= r < 1. */
    float(): number {
        return this.uint32() / 4294967296;
    }
}
