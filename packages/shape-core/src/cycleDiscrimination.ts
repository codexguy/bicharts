// DOES A MEASURE MOVE WITH ITS PLACE IN A CALENDAR CYCLE?
//
// A chart that lines up the days of a week or the months of a year is worth drawing when the measure changes with them.
// groupDiscrimination cannot say: the weekday is not a column, and beside a strong category or a trend its share of the
// raw variance is lost. So the rows are first reduced to one value per date, the slow movement is taken out (a centered
// average one cycle long), and what is left is split by place in the cycle.
//
// Taken twice, because the two can disagree: the average bill is the same on every weekday while Saturday has twice the
// bills. A consumer reads the one its chart draws.

const DAY = 86400000;
const MIN_CYCLES = 3;            // fewer repeats than this and one odd week is the pattern
const GAP_CEILING = 9999;        // a mean of (almost) zero has no honest percentage

export interface CycleDiscriminationEntry {
    /** "weekday": the days of the week. "month": the months of the year. */
    cycle: "weekday" | "month";
    /** How many dates (or months) the numbers rest on, after the slow movement was taken out. */
    periods: number;
    /** Share of the variance (0..1) the place in the cycle explains, of the totals per date. */
    totalEta2: number;
    /** The highest place less the lowest, in percent of the mean, of the totals per date. */
    totalGapPct: number;
    /** The same two for the averages per date. */
    averageEta2: number;
    averageGapPct: number;
}

interface Period { at: number; place: number; sum: number; n: number }

/** One entry per cycle the dates can show; empty when they are too few, too gappy or not daily / monthly. */
export function measureCycles(stamps: (number | null)[], values: (number | null)[]): CycleDiscriminationEntry[] {
    const days = new Map<number, Period>();
    const months = new Map<number, Period>();
    const datesInMonth = new Map<number, Set<number>>();
    for (let i = 0; i < stamps.length; i++) {
        const ms = stamps[i], v = values[i];
        if (ms === null || v === null) continue;
        const day = Math.floor(ms / DAY), d = new Date(ms);
        const month = d.getUTCFullYear() * 12 + d.getUTCMonth();
        add(days, day, ((day % 7) + 7) % 7, v);
        add(months, month, d.getUTCMonth(), v);
        let seen = datesInMonth.get(month);
        if (!seen) datesInMonth.set(month, seen = new Set());
        seen.add(day);
    }
    const out: CycleDiscriminationEntry[] = [];
    // The days a week holds here: seven, six for a shop that closes on Sundays, or five for a business that closes on
    // weekends. A window of six is one day longer (its two ends count half), so it runs from one Monday to the next.
    const week = new Set([...days.values()].map(p => p.place)).size;
    if (week >= 5) push(out, "weekday", ordered(days), week, w => w[w.length - 1].at - w[0].at <= (week % 2 === 0 ? 7 : 6));

    // A first or last month that the data cuts short has a small total, not a quiet month.
    let ms = ordered(months);
    if ([...datesInMonth.values()].some(s => s.size > 1)) ms = ms.slice(1, -1);
    push(out, "month", ms, 12, w => w[w.length - 1].at - w[0].at === w.length - 1);
    return out;
}

function add(to: Map<number, Period>, at: number, place: number, v: number): void {
    const p = to.get(at);
    if (p) { p.sum += v; p.n++; } else to.set(at, { at, place, sum: v, n: 1 });
}

const ordered = (m: Map<number, Period>) => [...m.values()].sort((a, b) => a.at - b.at);

function push(out: CycleDiscriminationEntry[], cycle: "weekday" | "month", ps: Period[], length: number, whole: (window: Period[]) => boolean): void {
    const total = split(ps, p => p.sum, length, whole), average = split(ps, p => p.sum / p.n, length, whole);
    if (!total || !average) return;
    out.push({
        cycle, periods: total.periods,
        totalEta2: total.eta2, totalGapPct: total.gapPct, averageEta2: average.eta2, averageGapPct: average.gapPct,
    });
}

/** What is left of each period once a centered average one cycle long is taken off, split by place in the cycle. */
function split(ps: Period[], read: (p: Period) => number, length: number, whole: (window: Period[]) => boolean) {
    // An even cycle has no middle, so its window is one longer and its two ends count half.
    const half = Math.floor(length / 2), even = length % 2 === 0;
    const rest: { place: number; v: number }[] = [];
    let level = 0;
    for (let i = half; i + half < ps.length; i++) {
        const w = ps.slice(i - half, i + half + 1);
        if (!whole(w)) continue;
        let mean = 0;
        for (let k = 0; k < w.length; k++) mean += read(w[k]) * (even && (k === 0 || k === w.length - 1) ? 0.5 : 1);
        mean /= length;
        rest.push({ place: ps[i].place, v: read(ps[i]) - mean });
        level += mean;
    }
    if (rest.length < length * (MIN_CYCLES - 1) || new Set(rest.map(r => r.place)).size < length) return null;
    level /= rest.length;
    const grand = rest.reduce((s, r) => s + r.v, 0) / rest.length;
    const places = new Map<number, { s: number; n: number }>();
    let all = 0;
    for (const r of rest) {
        all += (r.v - grand) * (r.v - grand);
        const p = places.get(r.place);
        if (p) { p.s += r.v; p.n++; } else places.set(r.place, { s: r.v, n: 1 });
    }
    const means = [...places.values()].map(p => p.s / p.n);
    let between = 0;
    for (const p of places.values()) between += p.n * (p.s / p.n - grand) * (p.s / p.n - grand);
    const gap = Math.max(...means) - Math.min(...means);
    const flat = all <= 1e-12 * Math.max(1, level * level);
    return {
        periods: rest.length,
        eta2: flat ? 0 : Math.round((between / all) * 10000) / 10000,
        gapPct: flat ? 0 : Math.min(GAP_CEILING, Math.round((gap / Math.max(Math.abs(level), 1e-12)) * 1000) / 10),
    };
}
