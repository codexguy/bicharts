import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import {
    readStyleRecord, resolveStyleFolder, mergeStyle, STYLE_IMAGE_CAP, STYLE_TEXT_CAP_CHARS,
    STYLE_PALETTE_ROLES, listedPaletteRole, STYLE_PALETTE_ROLE_MAX_CHARS,
    type StyleRecord, type StyleBlock, type StyleFolder,
} from "../src/index";

// Style scopes: the record, the "Automatic" search and the property-by-property merge. The case table is shared with the
// server's mirror of the merge, so a case here is a promise both sides keep.

interface Case { name: string; op: "pipeline" | "resolve" | "read"; record: string | null; input: any; expect: any; }
const table = JSON.parse(fs.readFileSync(new URL("./fixtures/styleScopeCases.json", import.meta.url), "utf8")) as {
    records: Record<string, unknown>; cases: Case[];
};

function recordOf(name: string): StyleRecord {
    const { record, notices } = readStyleRecord(table.records[name]);
    expect(notices).toEqual([]);
    return record!;
}

function runCase(c: Case): unknown {
    if (c.op === "read") return readStyleRecord(c.input.raw);
    const record = recordOf(c.record!);
    const res = resolveStyleFolder({
        record, named: c.input.named, pick: c.input.pick, chartProject: c.input.chartProject, documentProject: c.input.documentProject,
    });
    if (c.op === "resolve") return res;
    return mergeStyle({
        record, path: res.path, namedBlock: res.namedBlock, chartType: c.input.chartType, textCap: c.input.textCap,
        pick: res.pick, found: res.found, notices: res.notices,
    });
}

describe("the shared style-scope case table", () => {
    it("has unique case names, and every record it names exists", () => {
        const names = table.cases.map(c => c.name);
        expect(new Set(names).size).toBe(names.length);
        for (const c of table.cases) if (c.record !== null) expect(table.records[c.record], c.name).toBeDefined();
    });

    for (const c of table.cases) {
        it(c.name, () => {
            expect(runCase(c)).toEqual(c.expect);
        });
    }
});

const block = (label: string, over: Partial<StyleBlock> = {}): StyleBlock =>
    ({ label, appliesWhen: "always", text: "", palette: [], images: [], ...over });
const folder = (path: string, blocks: StyleBlock[], over: Partial<StyleFolder> = {}): StyleFolder =>
    ({ path, chartTypes: null, default: false, blocks, ...over });
const img = (name: string) => ({ name, description: "", placement: "", mediaType: "image/png", dataUri: "data:image/png;base64," + name });

describe("readStyleRecord", () => {
    it("never throws on input that isn't a record, and says why", () => {
        for (const raw of [null, undefined, 3, "x", [], [{ version: 1 }]]) {
            const r = readStyleRecord(raw);
            expect(r.record).toBeNull();
            expect(r.notices.map(n => n.code)).toEqual(["record-unreadable"]);
        }
    });

    it("reads a record with no folder list as an empty tree, with a notice", () => {
        const r = readStyleRecord({ version: 1 });
        expect(r.record).toEqual({ version: 1, folders: [] });
        expect(r.notices.map(n => n.code)).toEqual(["record-folders-missing"]);
    });

    it("keeps only the first default folder", () => {
        const r = readStyleRecord({ version: 1, folders: [folder("A", [], { default: true }), folder("B", [], { default: true })] });
        expect(r.record!.folders.map(f => f.default)).toEqual([true, false]);
        expect(r.notices).toEqual([{ code: "folder-default-duplicate", params: { path: "B" } }]);
    });

    it("allows exactly four levels", () => {
        const r = readStyleRecord({ version: 1, folders: [folder("1/2/3/4", []), folder("1/2/3/4/5", [])] });
        expect(r.record!.folders.map(f => f.path)).toEqual(["1/2/3/4"]);
    });

    it("leaves out a second block of the same label in one folder, ignoring case", () => {
        const r = readStyleRecord({ version: 1, folders: [folder("", [block("Brand", { text: "1" }), block("brand", { text: "2" })])] });
        expect(r.record!.folders[0].blocks.map(b => b.text)).toEqual(["1"]);
        expect(r.notices).toEqual([{ code: "block-duplicate", params: { path: "", block: "brand" } }]);
    });
});

describe("resolveStyleFolder", () => {
    const record: StyleRecord = {
        version: 1,
        folders: [folder("", [block("House")]), folder("Contoso", [block("Brand")], { default: true }), folder("Contoso/Q4", [block("Board")])],
    };

    it("a name in the ask beats the host's pick", () => {
        expect(resolveStyleFolder({ record, named: "Contoso/Q4", pick: "Contoso" })).toMatchObject({ found: "named", path: "Contoso/Q4" });
    });

    it("a host pick beats the project keys and the default folder", () => {
        expect(resolveStyleFolder({ record, pick: "Board", chartProject: "Contoso" }))
            .toEqual({ pick: "Board", found: "picked", path: "Contoso/Q4", namedBlock: "Board", notices: [] });
    });

    it("a folder path wins over a block of the same name", () => {
        const r: StyleRecord = { version: 1, folders: [folder("", [block("Contoso")]), folder("Contoso", [])] };
        expect(resolveStyleFolder({ record: r, named: "Contoso" })).toMatchObject({ path: "Contoso", namedBlock: null });
    });

    it("a blank project key is no key", () => {
        expect(resolveStyleFolder({ record, chartProject: "  ", documentProject: "Contoso/Q4" })).toMatchObject({ found: "document-project" });
    });

    it("an unknown document key does not fall through to the default folder", () => {
        expect(resolveStyleFolder({ record, documentProject: "Gone" })).toMatchObject({ found: "none", path: null });
    });
});

describe("mergeStyle", () => {
    it("the root in force does not take every folder below it", () => {
        const record: StyleRecord = { version: 1, folders: [folder("", [block("House", { text: "R" })]), folder("A", [block("A", { text: "A" })])] };
        expect(mergeStyle({ record, path: "" }).rules.map(r => r.text)).toEqual(["R"]);
    });

    it("a named block does not take the folders below its folder", () => {
        const record: StyleRecord = { version: 1, folders: [
            folder("A", [block("Only", { appliesWhen: "named", text: "O" })]), folder("A/B", [block("B", { text: "B" })])] };
        expect(mergeStyle({ record, path: "A", namedBlock: "only" }).rules.map(r => r.text)).toEqual(["O"]);
        expect(mergeStyle({ record, path: "A" }).rules.map(r => r.text)).toEqual(["B"]);
    });

    it("a named block applies over its folder's ancestors, in place of its folder's own blocks", () => {
        const record: StyleRecord = { version: 1, folders: [
            folder("", [block("House", { text: "R" })]),
            folder("A", [block("Always", { text: "AL" }), block("Named", { appliesWhen: "named", text: "N" })])] };
        expect(mergeStyle({ record, path: "A", namedBlock: "Named" }).rules.map(r => r.text)).toEqual(["R", "N"]);
    });

    it("within one folder, the later always block wins a slot", () => {
        const record: StyleRecord = { version: 1, folders: [folder("", [
            block("One", { palette: [{ hex: "#111111", role: null }] }), block("Two", { palette: [{ hex: "#222222", role: null }] })])] };
        const m = mergeStyle({ record, path: "" });
        expect(m.palette).toEqual([{ hex: "#222222", role: null }]);
        expect(m.styleInForce.sources).toEqual([{ property: "palette", from: "", block: "Two" }]);
    });

    it("a role is a slot of its own: a nearer plain palette leaves a farther role in force", () => {
        const record: StyleRecord = { version: 1, folders: [
            folder("", [block("House", { palette: [{ hex: "#111111", role: null }, { hex: "#999999", role: "Selected" }] })]),
            folder("A", [block("A", { palette: [{ hex: "#AAAAAA", role: null }] })])] };
        expect(mergeStyle({ record, path: "A" }).palette).toEqual([{ hex: "#AAAAAA", role: null }, { hex: "#999999", role: "Selected" }]);
    });

    it("children with the same value for a slot are no conflict", () => {
        const record: StyleRecord = { version: 1, folders: [
            folder("A", []),
            folder("A/x", [block("X", { palette: [{ hex: "#ABCDEF", role: null }] })]),
            folder("A/y", [block("Y", { palette: [{ hex: "#abcdef", role: null }] })])] };
        const m = mergeStyle({ record, path: "A" });
        expect(m.styleInForce.notices).toEqual([]);
        expect(m.styleInForce.sources).toEqual([{ property: "palette", from: "A/x", block: "X" }]);
    });

    it("children come in path order, a folder before the folders inside it", () => {
        const record: StyleRecord = { version: 1, folders: [
            folder("A", []),
            folder("A/b c", [block("3", { text: "3" })]),
            folder("A/b/z", [block("2", { text: "2" })]),
            folder("A/B", [block("1", { text: "1" })])] };
        expect(mergeStyle({ record, path: "A" }).rules.map(r => r.text)).toEqual(["1", "2", "3"]);
    });

    it("the image cap drops images from the folders below before any on the path", () => {
        const record: StyleRecord = { version: 1, folders: [
            folder("", [block("House", { images: [img("r1"), img("r2")] })]),
            folder("A", [block("A", { images: [img("a1"), img("a2")] })]),
            folder("A/kid", [block("Kid", { images: [img("k1")] })])] };
        const m = mergeStyle({ record, path: "A" });
        expect(m.images.map(i => i.name)).toEqual(["r1", "r2", "a1", "a2"]);
        expect(m.images).toHaveLength(STYLE_IMAGE_CAP);
        expect(m.styleInForce.notices).toEqual([{ code: "image-dropped", params: { name: "k1", from: "A/kid", block: "Kid", cap: 4 } }]);
    });

    it("the default text cap is the shared constant", () => {
        const long = "x".repeat(STYLE_TEXT_CAP_CHARS);
        const record: StyleRecord = { version: 1, folders: [folder("", [block("House", { text: "far" })]), folder("A", [block("A", { text: long })])] };
        const m = mergeStyle({ record, path: "A" });
        expect(m.rules.map(r => r.text.length)).toEqual([STYLE_TEXT_CAP_CHARS]);
        expect(m.styleInForce.notices.map(n => n.code)).toEqual(["rules-dropped"]);
    });

    it("a named block its folder doesn't have applies nothing and says so", () => {
        const record: StyleRecord = { version: 1, folders: [folder("", [block("House", { text: "R" })]), folder("A", [])] };
        const m = mergeStyle({ record, path: "A", namedBlock: "Ghost" });
        expect(m.rules).toEqual([]);
        expect(m.styleInForce).toMatchObject({ found: "none", path: null,
            notices: [{ code: "style-not-found", params: { asked: "A/Ghost", source: "block" } }] });
    });

    it("an unknown path applies nothing and says so", () => {
        const record: StyleRecord = { version: 1, folders: [folder("", [block("House", { text: "R" })])] };
        expect(mergeStyle({ record, path: "Nope" }).styleInForce).toMatchObject({ found: "none",
            notices: [{ code: "style-not-found", params: { asked: "Nope", source: "path" } }] });
    });

    it("does not change the record it merges", () => {
        const record = recordOf("children");
        const before = JSON.stringify(record);
        mergeStyle({ record, path: "Contoso" });
        expect(JSON.stringify(record)).toBe(before);
    });
});

describe("palette roles", () => {
    it("lists exactly the seven named roles, and reads any other text as an other role", () => {
        expect([...STYLE_PALETTE_ROLES]).toEqual(["series", "background", "border", "text", "selected", "highlight", "muted"]);
        expect(listedPaletteRole(" Border ")).toBe("border");
        expect(listedPaletteRole("hover glow")).toBeNull();
        expect(listedPaletteRole(null)).toBeNull();
    });
});

describe("palette roles in the merge", () => {
    const rec = (palette: unknown[]) => ({ version: 1, folders: [{ path: "", blocks: [{ label: "B", appliesWhen: "always", text: "", palette, images: [] }] }] });
    it("a series colour joins the plain list, not a role slot of its own", () => {
        const { record } = readStyleRecord(rec([{ hex: "#111111", role: null }, { hex: "#222222", role: "Series" }, { hex: "#333333", role: "border" }]));
        const m = mergeStyle({ record: record!, path: "" });
        expect(m.palette.filter(c => c.role === null).map(c => c.hex)).toEqual(["#111111", "#222222"]);
        expect(m.styleInForce.sources.map(s => s.property)).toContain("role:border");
        expect(m.styleInForce.sources.map(s => s.property)).not.toContain("role:series");
    });
    it("refuses a role over the cap or with a line break, with a notice, and keeps the rest", () => {
        const long = "x".repeat(STYLE_PALETTE_ROLE_MAX_CHARS + 1);
        const r = readStyleRecord(rec([{ hex: "#111111", role: long }, { hex: "#222222", role: "a\nb" }, { hex: "#333333", role: "x".repeat(STYLE_PALETTE_ROLE_MAX_CHARS) }]));
        expect(r.record!.folders[0].blocks[0].palette.map(c => c.hex)).toEqual(["#333333"]);
        expect(r.notices.filter(n => n.code === "palette-role-invalid").length).toBe(2);
    });
    it("refuses a role with any control character, a tab included", () => {
        const r = readStyleRecord(rec([{ hex: "#111111", role: "a\tb" }, { hex: "#222222", role: "a\u0085b" }, { hex: "#333333", role: "ok" }]));
        expect(r.record!.folders[0].blocks[0].palette.map(c => c.hex)).toEqual(["#333333"]);
        expect(r.notices.filter(n => n.code === "palette-role-invalid").length).toBe(2);
    });
    it("keeps a listed role in its listed spelling and other text as typed, trimmed; blank is no role", () => {
        const r = readStyleRecord(rec([{ hex: "#111111", role: "  Border " }, { hex: "#222222", role: "  Axis Lines " }, { hex: "#333333", role: "   " }]));
        expect(r.record!.folders[0].blocks[0].palette.map(c => c.role)).toEqual(["border", "Axis Lines", null]);
    });
});
