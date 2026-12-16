// STYLE SCOPES: a tree of style folders, and the one merge every host and store agrees on.
//
// THE TREE. The root (path "") applies to everything; a folder below it is a scope (a customer, say), a folder inside that a
// narrower one (a project), up to four levels. "/" separates levels. A folder may be marked "customer" or "project", but the
// mark is a label for pickers and the indicator only: precedence reads depth, never the mark.
//
// THE RECORD has one shape wherever it is kept: the account store on the server, an exported file, or an app's own folder of
// files. The server mirrors the merge in its own language, and both sides run the same case table
// (tests/fixtures/styleScopeCases.json), so the two can't drift apart unnoticed.
//
// THE MERGE, property by property:
//   SLOTS (one value each): the palette as a whole list, and each palette role. The nearest folder on the path wins.
//   ADDITIVE: text rules, in order, root first (the prompt says the later rule wins where two disagree); images by name, a
//   nearer image replacing a farther one of the same name.
//   A folder named by its path also takes the folders below it: they add their items and fill only EMPTY slots. Where two of
//   them set the same slot, the first by path wins and a notice says so.
//   Only "always" blocks apply by themselves; a block marked "named" applies only when it is the one named or picked, and
//   then it stands in for its folder's own blocks (its ancestors still apply beneath it). That is what lets today's blocks
//   move into the root unchanged: the old default becomes the root's "always" block, and a named block still applies alone.
//
// NEVER SILENT. A name or path that isn't there finds nothing and says so; nothing falls back quietly. Every notice is a
// code with parameters, never words: each host words it in its own language.

/** The record's own format version. A reader refuses a record whose version it does not know. */
export const STYLE_RECORD_VERSION = 1;
/** The deepest a folder may sit below the root. */
export const STYLE_FOLDER_MAX_DEPTH = 4;
/** The most images one chart carries, nearest kept. */
export const STYLE_IMAGE_CAP = 4;
/** The most text-rule characters one chart carries by default, nearest kept. */
export const STYLE_TEXT_CAP_CHARS = 8000;

/**
 * The palette roles a style offers by name. Any other text is still a role (the owner's "other" choice), kept as typed and
 * matched without regard to case; only these names are listed in an editor.
 */
export const STYLE_PALETTE_ROLES = ["series", "background", "border", "text", "selected", "highlight", "muted"] as const;
export type StylePaletteRole = typeof STYLE_PALETTE_ROLES[number];

/** The longest role text kept; longer, or with a line break, and the colour is refused (it rides into a prompt line). */
export const STYLE_PALETTE_ROLE_MAX_CHARS = 40;

/** True for a colour of the series list: no role, or the listed role "series" (the same list as untagged colours). */
export const isSeriesColor = (c: StylePaletteColor): boolean => c.role === null || key(c.role) === "series";

/** The role's listed name when it is one of {@link STYLE_PALETTE_ROLES} (any case), else null: an "other" role. */
export function listedPaletteRole(role: string | null | undefined): StylePaletteRole | null {
    const k = String(role ?? "").trim().toLowerCase();
    return (STYLE_PALETTE_ROLES as readonly string[]).includes(k) ? (k as StylePaletteRole) : null;
}

export type StyleFolderKind = "customer" | "project";
export type StyleAppliesWhen = "always" | "named";

export interface StylePaletteColor {
    hex: string;
    /** A role such as "border" or "selected"; null for a colour of the plain palette list. */
    role: string | null;
}

export interface StyleImage {
    /** The image's identity in the merge: the name chart code asks for. */
    name: string;
    description: string;
    placement: string;
    mediaType: string;
    dataUri: string;
}

export interface StyleBlock {
    label: string;
    appliesWhen: StyleAppliesWhen;
    text: string;
    palette: StylePaletteColor[];
    images: StyleImage[];
}

export interface StyleFolder {
    /** "" is the root; "/" separates levels. */
    path: string;
    kind?: StyleFolderKind;
    /** The chart types this folder's blocks apply to; null for every type. A soft filter: it never changes the type. */
    chartTypes: string[] | null;
    /** The account's default folder, used by "Automatic" when no project key finds one. */
    default: boolean;
    blocks: StyleBlock[];
}

export interface StyleRecord {
    version: number;
    folders: StyleFolder[];
}

/** How a search for the folder in force ended. */
export type StyleFound = "picked" | "named" | "chart-project" | "document-project" | "default-folder" | "root" | "none";

/** A notice: a code and its parameters. Hosts word it; nothing here is reader-facing text. */
export interface StyleNotice {
    code: string;
    params: Record<string, string | number | null | string[]>;
}

/** Where one property in force came from. `property` is "palette", "role:<role>", "rules" or "image:<name>". */
export interface StyleSource {
    property: string;
    from: string;
    block: string;
}

/** What a generate answer carries so every host draws the same "style in force" line and table. */
export interface StyleInForce {
    pick: string;
    found: StyleFound;
    path: string | null;
    kind: StyleFolderKind | null;
    sources: StyleSource[];
    notices: StyleNotice[];
}

export interface StyleRuleInForce { from: string; block: string; text: string; }
export interface StyleImageInForce extends StyleImage { from: string; block: string; }

export interface MergedStyle {
    path: string | null;
    /** Text rules in prompt order, root first. */
    rules: StyleRuleInForce[];
    /** The plain list first, then one colour per role (roles in name order). */
    palette: StylePaletteColor[];
    images: StyleImageInForce[];
    styleInForce: StyleInForce;
}

// ---------------------------------------------------------------------------------------------------------------------
// Paths and names
// ---------------------------------------------------------------------------------------------------------------------

const key = (s: string): string => s.trim().toLowerCase();

/** A path's levels, each trimmed; null when a level is empty ("a//b", "/a"). The root is []. */
function segmentsOf(path: string): string[] | null {
    if (path.trim() === "") return [];
    const segs = path.split("/").map(s => s.trim());
    return segs.some(s => s === "") ? null : segs;
}

/** Path order: level by level, ignoring case, then by exact text; a folder comes before the folders inside it. */
function comparePaths(a: string, b: string): number {
    const sa = a === "" ? [] : a.split("/");
    const sb = b === "" ? [] : b.split("/");
    for (let i = 0; i < Math.min(sa.length, sb.length); i++) {
        const c = cmp(sa[i].toLowerCase(), sb[i].toLowerCase()) || cmp(sa[i], sb[i]);
        if (c !== 0) return c;
    }
    return sa.length - sb.length;
}

/** Ordinal comparison by UTF-16 code unit, so another language's ordinal compare gives the same order. */
function cmp(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
}

function findFolder(record: StyleRecord, path: string): StyleFolder | null {
    const segs = segmentsOf(path);
    if (segs === null) return null;
    const k = key(segs.join("/"));
    return record.folders.find(f => key(f.path) === k) ?? null;
}

/** The root, whether or not the record lists it: an unlisted root is an empty folder. */
function folderOrRoot(record: StyleRecord, path: string): StyleFolder | null {
    const f = findFolder(record, path);
    if (f) return f;
    return segmentsOf(path)?.length === 0 ? { path: "", chartTypes: null, default: false, blocks: [] } : null;
}

// ---------------------------------------------------------------------------------------------------------------------
// Reading a record
// ---------------------------------------------------------------------------------------------------------------------

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const str = (v: unknown): string => (typeof v === "string" ? v : "");

/**
 * A record read from a file or a store: checked, never trusted, and never a throw. What can't be read is left out with a
 * notice (a folder deeper than four levels, a bad path, a second folder or block of the same name, a colour or image that
 * isn't one). `record` is null only when the input isn't a style record of a version this code reads.
 */
export function readStyleRecord(raw: unknown): { record: StyleRecord | null; notices: StyleNotice[] } {
    const notices: StyleNotice[] = [];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return { record: null, notices: [{ code: "record-unreadable", params: {} }] };
    }
    const r = raw as Record<string, unknown>;
    if (r.version !== STYLE_RECORD_VERSION) {
        return { record: null, notices: [{ code: "record-version-unknown", params: { version: typeof r.version === "number" ? r.version : null } }] };
    }
    const folders: StyleFolder[] = [];
    const rawFolders = Array.isArray(r.folders) ? r.folders : [];
    if (!Array.isArray(r.folders)) notices.push({ code: "record-folders-missing", params: {} });
    let sawDefault = false;
    rawFolders.forEach((rf, index) => {
        const o = (rf && typeof rf === "object" ? rf : {}) as Record<string, unknown>;
        const segs = typeof o.path === "string" ? segmentsOf(o.path) : null;
        if (segs === null) {
            notices.push({ code: "folder-path-invalid", params: { index, path: typeof o.path === "string" ? o.path : null } });
            return;
        }
        const path = segs.join("/");
        if (segs.length > STYLE_FOLDER_MAX_DEPTH) {
            notices.push({ code: "folder-too-deep", params: { path, depth: segs.length, max: STYLE_FOLDER_MAX_DEPTH } });
            return;
        }
        if (folders.some(f => key(f.path) === key(path))) {
            notices.push({ code: "folder-duplicate", params: { path } });
            return;
        }
        // An empty filter would make a folder that never applies: read it as no filter.
        const types = Array.isArray(o.chartTypes) ? o.chartTypes.filter((t): t is string => typeof t === "string" && t.trim() !== "").map(t => t.trim()) : [];
        let isDefault = o.default === true;
        if (isDefault && sawDefault) {
            notices.push({ code: "folder-default-duplicate", params: { path } });
            isDefault = false;
        }
        sawDefault = sawDefault || isDefault;
        const folder: StyleFolder = { path, chartTypes: types.length ? types : null, default: isDefault, blocks: readBlocks(o.blocks, path, notices) };
        if (o.kind === "customer" || o.kind === "project") folder.kind = o.kind;
        folders.push(folder);
    });
    return { record: { version: STYLE_RECORD_VERSION, folders }, notices };
}

function readBlocks(raw: unknown, path: string, notices: StyleNotice[]): StyleBlock[] {
    const blocks: StyleBlock[] = [];
    if (!Array.isArray(raw)) return blocks;
    raw.forEach((rb, index) => {
        const o = (rb && typeof rb === "object" ? rb : {}) as Record<string, unknown>;
        const label = str(o.label).trim();
        if (!label) {
            notices.push({ code: "block-invalid", params: { path, index } });
            return;
        }
        if (blocks.some(b => key(b.label) === key(label))) {
            notices.push({ code: "block-duplicate", params: { path, block: label } });
            return;
        }
        // Anything but "always" applies only when named: the safe reading, since it can't change a chart by itself.
        const appliesWhen: StyleAppliesWhen = o.appliesWhen === "always" ? "always" : "named";
        const palette: StylePaletteColor[] = [];
        for (const rc of Array.isArray(o.palette) ? o.palette : []) {
            const c = (rc && typeof rc === "object" ? rc : {}) as Record<string, unknown>;
            const hex = str(c.hex).trim();
            if (!HEX.test(hex)) {
                notices.push({ code: "palette-color-invalid", params: { path, block: label, hex: typeof c.hex === "string" ? c.hex : null } });
                continue;
            }
            const role = str(c.role).trim();
            // A role rides into the code prompt as one short line: over the cap or with any control character
            // (a line break, a tab), the colour is refused.
            if (role.length > STYLE_PALETTE_ROLE_MAX_CHARS || /[\u0000-\u001f\u007f-\u009f]/.test(role)) {
                notices.push({ code: "palette-role-invalid", params: { path, block: label, hex } });
                continue;
            }
            // A listed role is kept in its listed spelling ("  Border " -> "border"); other text is kept as typed.
            palette.push({ hex, role: role ? (listedPaletteRole(role) ?? role) : null });
        }
        const images: StyleImage[] = [];
        for (const ri of Array.isArray(o.images) ? o.images : []) {
            const i = (ri && typeof ri === "object" ? ri : {}) as Record<string, unknown>;
            const name = str(i.name).trim();
            const dataUri = str(i.dataUri);
            if (!name || !dataUri.startsWith("data:")) {
                notices.push({ code: "image-invalid", params: { path, block: label, name: name || null } });
                continue;
            }
            if (images.some(x => key(x.name) === key(name))) {
                notices.push({ code: "image-duplicate", params: { path, block: label, name } });
                continue;
            }
            images.push({ name, description: str(i.description), placement: str(i.placement), mediaType: str(i.mediaType), dataUri });
        }
        blocks.push({ label, appliesWhen, text: str(o.text), palette, images });
    });
    return blocks;
}

// ---------------------------------------------------------------------------------------------------------------------
// Which folder is in force ("Automatic")
// ---------------------------------------------------------------------------------------------------------------------

export interface StyleFolderResolution {
    /** The host's pick as the answer reports it: "automatic", "none", or the name picked. */
    pick: string;
    found: StyleFound;
    /** The folder in force; null when found is "none". */
    path: string | null;
    /** The block named or picked, in the folder at `path`; null when a folder (or nothing) was. */
    namedBlock: string | null;
    notices: StyleNotice[];
}

export interface ResolveStyleFolderInput {
    record: StyleRecord;
    /** A block or folder the ask names: a folder path, "folder/label", or a bare label. */
    named?: string | null;
    /** The host's pick: "" or "automatic" (also "default") for Automatic, "none" for no style, else a block or folder. */
    pick?: string | null;
    /** The chart's own project key: a folder path. */
    chartProject?: string | null;
    /** The document's project key (a workbook's, a spreadsheet's): a folder path. */
    documentProject?: string | null;
}

type NameHit = { path: string; block: string | null } | { ambiguous: string[] } | null;

/** A name as a folder path first, then as "folder/label", then as a bare label anywhere in the tree. */
function lookUpName(record: StyleRecord, name: string): NameHit {
    const folder = findFolder(record, name);
    if (folder) return { path: folder.path, block: null };
    const segs = segmentsOf(name);
    if (segs === null || segs.length === 0) return null;
    if (segs.length > 1) {
        const parent = folderOrRoot(record, segs.slice(0, -1).join("/"));
        const b = parent?.blocks.find(x => key(x.label) === key(segs[segs.length - 1]));
        return parent && b ? { path: parent.path, block: b.label } : null;
    }
    const hits: { path: string; block: string }[] = [];
    for (const f of [...record.folders].sort((a, b) => comparePaths(a.path, b.path))) {
        const b = f.blocks.find(x => key(x.label) === key(segs[0]));
        if (b) hits.push({ path: f.path, block: b.label });
    }
    if (hits.length === 1) return hits[0];
    if (hits.length > 1) return { ambiguous: hits.map(h => (h.path === "" ? h.block : `${h.path}/${h.block}`)) };
    return null;
}

/**
 * The folder in force, and how it was found. The search: a block or folder named in the ask, then the host's pick (a name,
 * or "none" for no style), then the chart's project key, then the document's, then the account's default folder, then the
 * root. A name or key given but not found stops the search with found "none" and a notice: it never falls through.
 * (Named before picked: a name typed into the ask is the latest word, as today.)
 */
export function resolveStyleFolder(input: ResolveStyleFolderInput): StyleFolderResolution {
    const { record } = input;
    const rawPick = (input.pick ?? "").trim();
    const pickKey = rawPick.toLowerCase();
    const automatic = pickKey === "" || pickKey === "automatic" || pickKey === "default";
    const pick = automatic ? "automatic" : pickKey === "none" ? "none" : rawPick;
    const none = (notices: StyleNotice[]): StyleFolderResolution => ({ pick, found: "none", path: null, namedBlock: null, notices });

    const byName = (name: string, found: "named" | "picked"): StyleFolderResolution => {
        const hit = lookUpName(record, name);
        if (hit === null) return none([{ code: "style-not-found", params: { asked: name, source: found } }]);
        if ("ambiguous" in hit) return none([{ code: "style-ambiguous", params: { asked: name, source: found, matches: hit.ambiguous } }]);
        return { pick, found, path: hit.path, namedBlock: hit.block, notices: [] };
    };
    const byProject = (path: string, found: "chart-project" | "document-project"): StyleFolderResolution => {
        const f = findFolder(record, path);
        if (!f) return none([{ code: "style-not-found", params: { asked: path, source: found } }]);
        return { pick, found, path: f.path, namedBlock: null, notices: [] };
    };

    const named = (input.named ?? "").trim();
    if (named) return byName(named, "named");
    if (pick === "none") return none([]);
    if (!automatic) return byName(rawPick, "picked");
    const chart = (input.chartProject ?? "").trim();
    if (chart) return byProject(chart, "chart-project");
    const doc = (input.documentProject ?? "").trim();
    if (doc) return byProject(doc, "document-project");
    const dflt = record.folders.find(f => f.default);
    if (dflt) return { pick, found: "default-folder", path: dflt.path, namedBlock: null, notices: [] };
    return { pick, found: "root", path: "", namedBlock: null, notices: [] };
}

// ---------------------------------------------------------------------------------------------------------------------
// The merge
// ---------------------------------------------------------------------------------------------------------------------

export interface MergeStyleInput {
    record: StyleRecord;
    /** The folder in force (resolveStyleFolder's path); null for none. */
    path: string | null;
    /** The block named or picked in that folder: it applies even when "named", in place of the folder's own blocks. */
    namedBlock?: string | null;
    /** The engine's chart type, for the folders' soft filter. Absent: no folder is filtered. */
    chartType?: string | null;
    /** The text-rule cap in characters (default STYLE_TEXT_CAP_CHARS). */
    textCap?: number;
    /** Carried into styleInForce from resolveStyleFolder. Defaults: "automatic", and "none" / "root" / "picked" by path. */
    pick?: string;
    found?: StyleFound;
    /** Notices that came before the merge (resolveStyleFolder's), carried first. */
    notices?: StyleNotice[];
}

/** One block's place in the merge. `rank` is how far it is from the folder in force: 0 is nearest; folders below come last. */
interface Layer { from: string; block: StyleBlock; rank: number; child: boolean; }

interface SlotValue { value: StylePaletteColor[]; from: string; block: string; child: boolean; }

const filteredOut = (f: StyleFolder, chartType: string | null): boolean =>
    chartType !== null && f.chartTypes !== null && !f.chartTypes.some(t => key(t) === key(chartType));

/** The slots one block sets: "palette" (its plain list, when it has one) and "role:<role>" for each role (the first of each). */
function slotsOf(b: StyleBlock): Map<string, StylePaletteColor[]> {
    const m = new Map<string, StylePaletteColor[]>();
    const plain = b.palette.filter(isSeriesColor);
    if (plain.length) m.set("palette", plain.map(c => ({ hex: c.hex, role: null })));
    for (const c of b.palette) {
        if (isSeriesColor(c)) continue;
        const k = "role:" + key(c.role);
        if (!m.has(k)) m.set(k, [{ hex: c.hex, role: c.role }]);
    }
    return m;
}

const sameValue = (a: StylePaletteColor[], b: StylePaletteColor[]): boolean =>
    a.length === b.length && a.every((c, i) => c.hex.toLowerCase() === b[i].hex.toLowerCase());

/** The style in force at a folder: root, then each folder down to it, then (for a folder, not a block) the folders below it. */
export function mergeStyle(input: MergeStyleInput): MergedStyle {
    const { record } = input;
    const chartType = input.chartType ? input.chartType : null;
    const textCap = typeof input.textCap === "number" && input.textCap >= 0 ? Math.floor(input.textCap) : STYLE_TEXT_CAP_CHARS;
    const notices: StyleNotice[] = [...(input.notices ?? [])];
    const pick = input.pick ?? "automatic";
    const namedLabel = (input.namedBlock ?? "").trim();
    const defaultFound: StyleFound = input.path === null ? "none" : input.path.trim() === "" ? "root" : "picked";
    const empty = (found: StyleFound, path: string | null, kind: StyleFolderKind | null): MergedStyle => ({
        path, rules: [], palette: [], images: [],
        styleInForce: { pick, found, path, kind, sources: [], notices },
    });

    if (input.path === null) return empty(input.found ?? "none", null, null);
    const target = folderOrRoot(record, input.path);
    if (!target) {
        notices.push({ code: "style-not-found", params: { asked: input.path, source: "path" } });
        return empty("none", null, null);
    }
    const kind = target.kind ?? null;
    let named: StyleBlock | null = null;
    if (namedLabel) {
        named = target.blocks.find(b => key(b.label) === key(namedLabel)) ?? null;
        if (!named) {
            notices.push({ code: "style-not-found", params: { asked: target.path === "" ? namedLabel : `${target.path}/${namedLabel}`, source: "block" } });
            return empty("none", null, null);
        }
    }

    // The path, root first.
    const segs = target.path === "" ? [] : target.path.split("/");
    const chain: StyleFolder[] = [];
    for (let d = 0; d <= segs.length; d++) {
        const f = folderOrRoot(record, segs.slice(0, d).join("/"));
        if (f) chain.push(f);
    }
    const layers: Layer[] = [];
    const skipped = (f: StyleFolder, blocks: StyleBlock[]): boolean => {
        if (!filteredOut(f, chartType)) return false;
        if (blocks.length) notices.push({ code: "folder-skipped-chart-type", params: { path: f.path, chartType } });
        return true;
    };
    chain.forEach((f, d) => {
        const isTarget = f === target;
        const blocks = isTarget && named ? [named] : f.blocks.filter(b => b.appliesWhen === "always");
        if (skipped(f, blocks)) return;
        for (const b of blocks) layers.push({ from: f.path, block: b, rank: chain.length - 1 - d, child: false });
    });
    // The folders below a folder named by its path, in path order. Not for the root (it would take every folder) and not
    // for a named block (a block is one style, not a folder's contents).
    if (!named && target.path !== "") {
        const prefix = key(target.path) + "/";
        const below = record.folders.filter(f => key(f.path).startsWith(prefix)).sort((a, b) => comparePaths(a.path, b.path));
        below.forEach((f, i) => {
            const blocks = f.blocks.filter(b => b.appliesWhen === "always");
            if (skipped(f, blocks)) return;
            for (const b of blocks) layers.push({ from: f.path, block: b, rank: chain.length + i, child: true });
        });
    }

    // Slots: along the path a later (nearer) block replaces; below it, only an empty slot is filled, first by path.
    const slots = new Map<string, SlotValue>();
    for (const l of layers) {
        for (const [prop, value] of slotsOf(l.block)) {
            const had = slots.get(prop);
            if (!l.child || !had) { slots.set(prop, { value, from: l.from, block: l.block.label, child: l.child }); continue; }
            if (had.child && had.from !== l.from && !sameValue(had.value, value)) {
                notices.push({ code: "children-conflict", params: { property: prop, applied: had.from, other: l.from } });
            }
        }
    }

    // Images by name: along the path a nearer one replaces a farther one; below it, only a new name is added.
    const imgs = new Map<string, { img: StyleImage; layer: Layer }>();
    for (const l of layers) {
        for (const img of l.block.images) {
            const k = key(img.name);
            const had = imgs.get(k);
            if (had && l.child) {
                if (had.layer.child && had.layer.from !== l.from) {
                    notices.push({ code: "children-conflict", params: { property: "image:" + had.img.name, applied: had.layer.from, other: l.from } });
                }
                continue;
            }
            imgs.delete(k);
            imgs.set(k, { img, layer: l });
        }
    }
    let imageList = [...imgs.values()];
    if (imageList.length > STYLE_IMAGE_CAP) {
        const byNearness = imageList.map((e, i) => ({ e, i })).sort((a, b) => a.e.layer.rank - b.e.layer.rank || a.i - b.i);
        const keep = new Set(byNearness.slice(0, STYLE_IMAGE_CAP).map(x => x.e));
        for (const { e } of byNearness.slice(STYLE_IMAGE_CAP)) {
            notices.push({ code: "image-dropped", params: { name: e.img.name, from: e.layer.from, block: e.layer.block.label, cap: STYLE_IMAGE_CAP } });
        }
        imageList = imageList.filter(e => keep.has(e));
    }

    // Text rules in order, root first; over the cap, the nearest are kept whole and the one that crosses it is cut.
    const ruleLayers = layers.filter(l => l.block.text.trim() !== "");
    const kept = new Map<Layer, string>();
    let used = 0;
    const byNearness = ruleLayers.map((l, i) => ({ l, i })).sort((a, b) => a.l.rank - b.l.rank || a.i - b.i);
    for (const { l } of byNearness) {
        const t = l.block.text;
        if (used + t.length <= textCap) { kept.set(l, t); used += t.length; continue; }
        if (used < textCap) {
            kept.set(l, t.slice(0, textCap - used));
            notices.push({ code: "rules-truncated", params: { from: l.from, block: l.block.label, cap: textCap } });
            used = textCap;
            continue;
        }
        notices.push({ code: "rules-dropped", params: { from: l.from, block: l.block.label, cap: textCap } });
    }
    const rules: StyleRuleInForce[] = ruleLayers.filter(l => kept.has(l)).map(l => ({ from: l.from, block: l.block.label, text: kept.get(l)! }));

    // The answer: the plain list, then each role in name order; sources in the same order, then rules, then images.
    const roleKeys = [...slots.keys()].filter(k => k !== "palette").sort(cmp);
    const palette: StylePaletteColor[] = [...(slots.get("palette")?.value ?? []), ...roleKeys.flatMap(k => slots.get(k)!.value)];
    const sources: StyleSource[] = [];
    const pal = slots.get("palette");
    if (pal) sources.push({ property: "palette", from: pal.from, block: pal.block });
    for (const k of roleKeys) sources.push({ property: k, from: slots.get(k)!.from, block: slots.get(k)!.block });
    for (const r of rules) sources.push({ property: "rules", from: r.from, block: r.block });
    const images: StyleImageInForce[] = imageList.map(e => ({ ...e.img, from: e.layer.from, block: e.layer.block.label }));
    for (const i of images) sources.push({ property: "image:" + i.name, from: i.from, block: i.block });

    return {
        path: target.path, rules, palette, images,
        styleInForce: { pick, found: input.found ?? defaultFound, path: target.path, kind, sources, notices },
    };
}
