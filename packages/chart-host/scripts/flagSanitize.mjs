// THE FLAG SET'S ALLOW-LIST. Every vendored flag is rebuilt from the tags and attributes named here, and a file holding
// anything else is REFUSED (the vendor step stops), never quietly trimmed: a flag that needs something new is a decision
// to read, not a byte to drop. What it keeps out: scripts and event handlers, links (href in any namespace), foreign
// content, style elements and attributes, and any url() reference, so a flag drawn as an image from a data address can
// reach nothing outside itself.
//
// Shared by scripts/vendorFlags.mjs (writes src/flags.generated.ts) and the test that re-checks the generated file.

export const SVG_NS = "http://www.w3.org/2000/svg";
export const ALLOWED_ELEMENTS = new Set(["svg", "g", "path", "circle", "ellipse"]);
// attribute -> the form its value must take
const NUM = /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i;
const PAINT = /^(none|#[0-9a-f]{3}|#[0-9a-f]{6}|[a-z]{3,20})$/i;
const PATH_D = /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]+$/;
const VIEWBOX = /^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/;
export const ALLOWED_ATTRS = {
    xmlns: v => v === SVG_NS,
    viewBox: v => VIEWBOX.test(v),
    d: v => PATH_D.test(v),
    fill: v => PAINT.test(v),
    stroke: v => PAINT.test(v),
    "stroke-width": v => NUM.test(v),
    "stroke-miterlimit": v => NUM.test(v),
    "stroke-linejoin": v => /^(miter|round|bevel)$/.test(v),
    "fill-rule": v => /^(nonzero|evenodd)$/.test(v),
    "clip-rule": v => /^(nonzero|evenodd)$/.test(v),
    opacity: v => NUM.test(v),
    cx: v => NUM.test(v), cy: v => NUM.test(v), r: v => NUM.test(v), rx: v => NUM.test(v), ry: v => NUM.test(v),
};
// Present in the set and meaningless without a stylesheet (none is ever allowed), so dropped by name.
const DROPPED_ATTRS = new Set(["class"]);

/** The flag rebuilt from allowed parts only; throws naming the first thing that is not allowed. */
export function sanitizeFlagSvg(src, label = "flag") {
    const s = String(src).replace(/^﻿/, "").trim().replace(/^<\?xml[^>]*\?>\s*/, "");
    const out = [];
    const open = [];
    let at = 0;
    const TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+\s*=\s*"[^"<>]*")*)\s*(\/?)>/y;
    while (at < s.length) {
        const ws = /\s*/y; ws.lastIndex = at; ws.exec(s); at = ws.lastIndex;
        if (at >= s.length) break;
        TAG.lastIndex = at;
        const m = TAG.exec(s);
        if (!m) throw new Error(`${label}: unexpected content at ${at}: ${JSON.stringify(s.slice(at, at + 40))}`);
        at = TAG.lastIndex;
        const [, close, name, attrText, selfClose] = m;
        if (!ALLOWED_ELEMENTS.has(name)) throw new Error(`${label}: element <${name}> is not allowed`);
        if (close) {
            if (open.pop() !== name) throw new Error(`${label}: </${name}> does not close the open element`);
            out.push(`</${name}>`);
            if (!open.length) { if (s.slice(at).trim()) throw new Error(`${label}: content after the root element`); break; }
            continue;
        }
        if (!open.length && name !== "svg") throw new Error(`${label}: the root must be <svg>`);
        if (open.length && name === "svg") throw new Error(`${label}: a nested <svg> is not allowed`);
        const kept = [];
        for (const a of attrText.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) {
            const [, an, av] = a;
            if (DROPPED_ATTRS.has(an)) continue;
            const ok = Object.prototype.hasOwnProperty.call(ALLOWED_ATTRS, an) ? ALLOWED_ATTRS[an](av) : false;
            if (!ok) throw new Error(`${label}: attribute ${an}="${av.slice(0, 40)}" on <${name}> is not allowed`);
            kept.push(`${an}="${av}"`);
        }
        if (name === "svg" && !kept.some(k => k.startsWith("xmlns="))) throw new Error(`${label}: <svg> without the SVG namespace`);
        out.push(`<${name}${kept.length ? " " + kept.join(" ") : ""}${selfClose ? "/" : ""}>`);
        if (!selfClose) open.push(name);
        if (!open.length) {
            const rest = s.slice(at).trim();
            if (rest) throw new Error(`${label}: content after the root element`);
            break;
        }
    }
    if (open.length) throw new Error(`${label}: <${open[open.length - 1]}> is never closed`);
    if (!out.length) throw new Error(`${label}: empty`);
    return out.join("");
}
