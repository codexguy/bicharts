import { compositeOver, toRGBA } from "./labelContrast";

/**
 * THE ONE COLOR A CHART'S TEXT AND MARKS ARE JUDGED ON: `page`, the color behind the container, under what the chart paints behind
 * all of them. That is its svg and the elements holding it, when it has one, one that fills most of the frame, or layers of one size
 * (Plotly paints its paper on the first). Else, as in a table with a small chart in each row, only what holds every svg counts: one
 * row's band isn't the others' page. `page` comes back as given when the chart paints nothing.
 */
export function chartPageColor(container: HTMLElement, page: string): string {
    const under = toRGBA(page);
    const svgs = Array.from(container.querySelectorAll("svg")).filter(e => !e.parentElement?.closest("svg"));
    if (!svgs.length || !under) return page;
    const box = (e: Element) => e.getBoundingClientRect(), area = (e: Element) => box(e).width * box(e).height;
    const layers = svgs.every(e => e.parentElement === svgs[0].parentElement
        && (["left", "top", "width", "height"] as const).every(k => Math.abs(box(e)[k] - box(svgs[0])[k]) < 1));
    const largest = svgs.reduce((best, e) => area(e) > area(best) ? e : best);
    let from: Element = largest;
    if (!layers && !(area(largest) > 0 && area(largest) >= area(container) / 2))
        while (from !== container && from.parentElement && !svgs.every(e => from.contains(e))) from = from.parentElement;
    const painted: [number, number, number, number][] = [];
    for (let e: Element | null = from; e; e = e === container ? null : e.parentElement) {
        const c = toRGBA(getComputedStyle(e).backgroundColor);
        if (c && c[3] > 0) painted.unshift(c);
    }
    if (!painted.length) return page;
    const [r, g, b] = painted.reduce<[number, number, number]>((below, c) => compositeOver(c, below), [under[0], under[1], under[2]]);
    return `rgb(${r}, ${g}, ${b})`;
}
