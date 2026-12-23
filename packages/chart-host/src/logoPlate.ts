/*
    A LOGO THAT DOESN'T STAND OUT GETS A WHITE PLATE BEHIND IT.

    A chart can draw its owner's logo: an SVG <image> whose href is a data URI in the saved code. The logo was made for the
    owner's own page, usually a white one, so on a dark canvas its dark lettering can disappear - and the reader who sees that
    is often not the person who chose it, and can't fix it.

    The logo itself is never changed: no inverting, no recoloring, no outline. Its size and place stay too. When a real share of
    its own visible pixels has less than 3:1 contrast with what is behind it, a white plate with rounded corners is drawn under
    it, and only when white is the better background of the two. A light logo on a dark canvas and a dark one on a light canvas
    get nothing.

    DECIDED WHEN THE CHART IS DRAWN, from the background of that moment, so one saved chart is right on a light page, a dark
    page and in high contrast. The pixels are read in this browser and go nowhere. A picture is decoded once; after that the
    answer for it is immediate, so a redraw doesn't flash.

    A picture that covers a large part of the chart is a texture and a faint one is a watermark: neither is a logo.
    Nothing here throws, and a picture that can't be read is left as it is.
*/
import { toRGBA, compositeOver, relativeLuminance, contrastRatio } from "./labelContrast";

type RGB = [number, number, number];

/** The class the plate carries, so a reader of the DOM can tell it from the chart's own shapes. */
export const LOGO_PLATE_CLASS = "lch-logo-plate";
/** Share of a logo's visible pixels that must fail before it gets a plate. */
export const LOGO_PLATE_MIN_SHARE = 0.2;
/** Below this contrast with its background a pixel doesn't stand out. */
export const LOGO_MIN_CONTRAST = 3;
/** The plate's room around the logo and its corner radius, in screen pixels. */
export const LOGO_PLATE_PAD = { x: 8, y: 6, radius: 4 } as const;
/** A picture larger than this share of the chart is a texture, not a logo. */
export const LOGO_MAX_SHARE = 0.25;
/** More pictures than this and the pass declines: a chart draws one or two logos, and a flag table draws hundreds of icons. */
export const LOGO_CAP = 12;

/** A logo's visible colors, each with its share of the visible pixels. The shares sum to 1. */
export type LogoColors = { rgb: RGB; share: number }[];

export interface LogoPlateOptions {
    /** The page color behind the chart. Default white. */
    pageBg?: string;
    /** Reads a picture's colors and natural size; for tests. Null: can't be read. */
    read?: (href: string) => Promise<LogoPicture | null>;
}

export interface LogoPicture { width: number; height: number; colors: LogoColors }

export interface LogoPlateReport {
    /** Logos looked at. */
    logos: number;
    /** Logos that have a plate now. */
    plated: number;
}

/** The share of the logo that doesn't stand out from this background. */
export function lostShare(colors: LogoColors, bg: RGB): number {
    const l = relativeLuminance(bg);
    return colors.reduce((s, c) => s + (contrastRatio(relativeLuminance(c.rgb), l) < LOGO_MIN_CONTRAST ? c.share : 0), 0);
}

/** Whether the logo needs the plate on these backgrounds (one per sampled point under it). */
export function needsPlate(colors: LogoColors, backgrounds: RGB[]): boolean {
    if (!colors.length || !backgrounds.length) return false;
    const lost = backgrounds.reduce((s, b) => s + lostShare(colors, b), 0) / backgrounds.length;
    return lost >= LOGO_PLATE_MIN_SHARE && lostShare(colors, [255, 255, 255]) < lost;
}

/** The colors of raw RGBA pixels, grouped to 16 levels a channel. Pixels less than half opaque don't count. */
export function colorsOf(data: ArrayLike<number>): LogoColors {
    const seen = new Map<number, [number, number, number, number]>();
    let n = 0;
    for (let i = 0; i + 3 < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        n++;
        const k = (data[i] >> 4) << 8 | (data[i + 1] >> 4) << 4 | data[i + 2] >> 4;
        const e = seen.get(k);
        if (e) { e[0] += data[i]; e[1] += data[i + 1]; e[2] += data[i + 2]; e[3]++; }
        else seen.set(k, [data[i], data[i + 1], data[i + 2], 1]);
    }
    return [...seen.values()].map(([r, g, b, c]) => ({ rgb: [r / c, g / c, b / c] as RGB, share: c / n }));
}

const pictures = new Map<string, LogoPicture | null>();
const PICTURES_KEPT = 24;
const READ_MAX = 128;

async function readPicture(href: string): Promise<LogoPicture | null> {
    try {
        const im = new Image();
        im.src = href;
        await im.decode();
        const w = im.naturalWidth, h = im.naturalHeight;
        if (!(w > 0) || !(h > 0)) return null;
        const k = Math.min(1, READ_MAX / Math.max(w, h));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(w * k));
        c.height = Math.max(1, Math.round(h * k));
        const g = c.getContext("2d", { willReadFrequently: true });
        if (!g) return null;
        g.drawImage(im, 0, 0, c.width, c.height);
        return { width: w, height: h, colors: colorsOf(g.getImageData(0, 0, c.width, c.height).data) };
    } catch {
        return null;                                    // not a picture, or this browser won't let it be read
    }
}

const hrefOf = (el: Element) => el.getAttribute("href") || el.getAttribute("xlink:href") || "";

/** The chart's logos: pictures it carries itself, drawn on the page (not inside a pattern), neither faint nor large. */
export function logosIn(container: Element): SVGImageElement[] {
    const all = Array.from(container.querySelectorAll<SVGImageElement>("svg image")).filter(el => hrefOf(el).startsWith("data:image/"));
    if (all.length > LOGO_CAP) return [];
    return all.filter(el => {
        if (el.closest("defs, pattern, mask, clipPath, symbol, marker")) return false;
        if (parseFloat(el.getAttribute("opacity") ?? "1") < 0.5) return false;
        const svg = el.ownerSVGElement, b = el.getBoundingClientRect(), f = svg?.getBoundingClientRect();
        return !!f && b.width > 0 && b.height > 0 && b.width * b.height <= LOGO_MAX_SHARE * f.width * f.height;
    });
}

interface Box { x: number; y: number; w: number; h: number }

/** Where the picture is really drawn inside its <image> box: the box can be wider than the picture's own shape. */
export function drawnBox(box: Box, picture: { width: number; height: number }, preserve: string | null): Box {
    const p = (preserve || "xMidYMid meet").trim();
    if (p.startsWith("none") || /slice/.test(p)) return box;
    const k = Math.min(box.w / picture.width, box.h / picture.height), w = picture.width * k, h = picture.height * k;
    const at = (axis: "x" | "Y", room: number) => new RegExp(`${axis}Min`).test(p) ? 0 : new RegExp(`${axis}Max`).test(p) ? room : room / 2;
    return { x: box.x + at("x", box.w - w), y: box.y + at("Y", box.h - h), w, h };
}

/** The colors under a few points of the logo: every filled shape drawn before it, over the page. */
function backgroundsUnder(el: SVGImageElement, b: Box, toScreen: DOMMatrix, page: RGB): RGB[] {
    const svg = el.ownerSVGElement!, root = svg.ownerSVGElement ?? svg;
    const shapes = Array.from(root.querySelectorAll<SVGGeometryElement>("rect, path, circle, ellipse, polygon"))
        .filter(s => !s.classList.contains(LOGO_PLATE_CLASS) && !s.closest("defs, pattern, mask, clipPath, symbol, marker")
            && (s.compareDocumentPosition(el) & 4) !== 0);
    const frame = el.getBoundingClientRect(), near = shapes.filter(s => {
        const r = s.getBoundingClientRect();
        return r.left < frame.right && r.right > frame.left && r.top < frame.bottom && r.bottom > frame.top;
    }).map(s => {
        const cs = getComputedStyle(s), c = toRGBA(cs.fill), m = s.getScreenCTM?.();
        const alpha = c ? c[3] * (parseFloat(cs.fillOpacity) || 0) * (parseFloat(cs.opacity) || 0) : 0;
        return { s, c, alpha, inv: m && alpha > 0.02 ? m.inverse() : null };
    }).filter(n => n.inv);
    const out: RGB[] = [];
    for (const fx of [0.1, 0.5, 0.9]) for (const fy of [0.2, 0.8]) {
        const p = new DOMPoint(b.x + b.w * fx, b.y + b.h * fy).matrixTransform(toScreen);
        let bg = page;
        for (const n of near) if (n.s.isPointInFill(p.matrixTransform(n.inv!))) bg = compositeOver([n.c![0], n.c![1], n.c![2], n.alpha], bg);
        out.push(bg);
    }
    return out;
}

/** The page color with the background of every element between the container and the picture's svg over it. */
function pageUnder(el: SVGImageElement, container: Element, pageBg: string): RGB {
    const page = toRGBA(pageBg);
    let bg: RGB = page ? compositeOver(page, [255, 255, 255]) : [255, 255, 255];
    const up: Element[] = [];
    for (let n: Element | null = el.parentElement; n && n !== container; n = n.parentElement) up.push(n);
    for (const n of up.reverse()) {
        const c = toRGBA(getComputedStyle(n).backgroundColor);
        if (c && c[3] > 0) bg = compositeOver(c, bg);
    }
    return bg;
}

/** The plate's box: the logo's plus its room, kept inside the chart and off any text beside it. A side that has to give
 *  way takes the opposite side with it, so the logo stays in the middle of its plate. All in screen pixels. */
export function plateBox(logo: Box, frame: Box, texts: Box[]): Box {
    let l = logo.x - LOGO_PLATE_PAD.x, r = logo.x + logo.w + LOGO_PLATE_PAD.x, t = logo.y - LOGO_PLATE_PAD.y, b = logo.y + logo.h + LOGO_PLATE_PAD.y;
    l = Math.max(l, Math.min(frame.x, logo.x)); r = Math.min(r, Math.max(frame.x + frame.w, logo.x + logo.w));
    t = Math.max(t, Math.min(frame.y, logo.y)); b = Math.min(b, Math.max(frame.y + frame.h, logo.y + logo.h));
    for (const x of texts) {
        if (x.x >= r || x.x + x.w <= l || x.y >= b || x.y + x.h <= t) continue;
        if (x.x + x.w <= logo.x) l = Math.max(l, x.x + x.w);
        else if (x.x >= logo.x + logo.w) r = Math.min(r, x.x);
        else if (x.y + x.h <= logo.y) t = Math.max(t, x.y + x.h);
        else if (x.y >= logo.y + logo.h) b = Math.min(b, x.y);
    }
    const px = Math.min(logo.x - l, r - logo.x - logo.w), py = Math.min(logo.y - t, b - logo.y - logo.h);
    return { x: logo.x - px, y: logo.y - py, w: logo.w + 2 * px, h: logo.h + 2 * py };
}

/** The plate's outline: a rectangle with rounded corners, as polygon points. */
export function platePoints(p: Box, rx: number, ry: number): string {
    const ax = Math.min(rx, p.w / 2), ay = Math.min(ry, p.h / 2), out: string[] = [];
    for (const [cx, cy, from] of [[p.x + p.w - ax, p.y + ay, -90], [p.x + p.w - ax, p.y + p.h - ay, 0], [p.x + ax, p.y + p.h - ay, 90], [p.x + ax, p.y + ay, 180]])
        for (let d = 0; d <= 90; d += 15) {
            const a = (from + d) * Math.PI / 180;
            out.push(`${+(cx + ax * Math.cos(a)).toFixed(2)},${+(cy + ay * Math.sin(a)).toFixed(2)}`);
        }
    return out.join(" ");
}

const boxOf = (r: DOMRect): Box => ({ x: r.left, y: r.top, w: r.width, h: r.height });

function plateUnder(el: SVGImageElement, picture: LogoPicture, container: Element, pageBg: string): boolean {
    const m = el.getScreenCTM();
    // A rotated or skewed picture has no upright box to pad.
    if (!m || Math.abs(m.b) > 1e-6 || Math.abs(m.c) > 1e-6 || !(m.a > 0) || !(m.d > 0)) return false;
    const n = (v: SVGAnimatedLength) => v.baseVal.value;
    let user: Box = { x: n(el.x), y: n(el.y), w: n(el.width), h: n(el.height) };
    if (!(user.w > 0) || !(user.h > 0)) { const b = el.getBBox(); user = { x: b.x, y: b.y, w: b.width, h: b.height }; }
    const drawn = drawnBox(user, picture, el.getAttribute("preserveAspectRatio"));
    if (!needsPlate(picture.colors, backgroundsUnder(el, drawn, m, pageUnder(el, container, pageBg)))) return false;
    const svg = el.ownerSVGElement!, root = svg.ownerSVGElement ?? svg;
    const screen: Box = { x: drawn.x * m.a + m.e, y: drawn.y * m.d + m.f, w: drawn.w * m.a, h: drawn.h * m.d };
    const texts = Array.from(root.querySelectorAll("text")).map(t => boxOf(t.getBoundingClientRect())).filter(b => b.w > 0 && b.h > 0);
    const p = plateBox(screen, boxOf(root.getBoundingClientRect()), texts);
    // A polygon and not a rect: a chart that updates its bars in place may ask for every rect it has, and would take this for one.
    const r = el.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "polygon");
    r.setAttribute("points", platePoints({ x: (p.x - m.e) / m.a, y: (p.y - m.f) / m.d, w: p.w / m.a, h: p.h / m.d },
        LOGO_PLATE_PAD.radius / m.a, LOGO_PLATE_PAD.radius / m.d));
    r.setAttribute("class", LOGO_PLATE_CLASS);
    // A style, so a chart's own rule for its shapes doesn't repaint it.
    r.setAttribute("style", "fill:#ffffff;fill-opacity:1;stroke:none;opacity:1;pointer-events:none");
    r.setAttribute("aria-hidden", "true");
    const tf = el.getAttribute("transform");
    if (tf) r.setAttribute("transform", tf);
    el.parentNode!.insertBefore(r, el);
    return true;
}

/**
 * Draw a plate behind every logo in the container that needs one, and take away one that no longer does. Call it after each
 * render. Pictures read before are answered at once, before this returns; a new one is decoded first.
 */
export function applyLogoPlates(container: HTMLElement | null | undefined, opts: LogoPlateOptions = {}): Promise<LogoPlateReport> {
    const report: LogoPlateReport = { logos: 0, plated: 0 };
    if (!container) return Promise.resolve(report);
    const pageBg = opts.pageBg || "#ffffff", read = opts.read ?? readPicture;
    const waiting: Promise<void>[] = [];
    try {
        for (const old of Array.from(container.querySelectorAll(`.${LOGO_PLATE_CLASS}`))) old.remove();
        for (const el of logosIn(container)) {
            report.logos++;
            const href = hrefOf(el);
            const draw = (p: LogoPicture | null) => {
                try {
                    if (!p || !el.isConnected || hrefOf(el) !== href || el.previousElementSibling?.classList.contains(LOGO_PLATE_CLASS)) return;
                    if (plateUnder(el, p, container, pageBg)) report.plated++;
                } catch { /* a plate is never the reason a delivered chart fails */ }
            };
            if (pictures.has(href)) { draw(pictures.get(href)!); continue; }
            waiting.push(read(href).catch(() => null).then(p => {
                if (pictures.size >= PICTURES_KEPT) pictures.delete(pictures.keys().next().value!);
                pictures.set(href, p);
                draw(p);
            }));
        }
    } catch { /* never costs a render */ }
    return Promise.all(waiting).then(() => report);
}
