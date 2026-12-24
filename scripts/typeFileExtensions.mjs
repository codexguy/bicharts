// Give every relative import in a package's emitted type files its file extension.
//
// tsc copies a module's import paths into its .d.ts exactly as written, and the sources import without extensions
// ("./util"), which a bundler resolves and Node's own rules do not. So a consumer compiling with `module` / `moduleResolution`
// NodeNext (or Node16) got error TS2834 in every type file - and, with the usual `skipLibCheck: true`, got no error at all:
// every export of the package was silently `any`, so a misspelled field or a wrong type compiled.
//
// The path a type file needs is the one its JavaScript would have: "./util" -> "./util.js", and a folder "./testing" ->
// "./testing/index.js". TypeScript reads "./util.js" as util.d.ts under every resolution mode, so consumers that resolve as a
// bundler see no difference. A path that matches no emitted type file stops the build: publishing it would ship the defect
// this script exists to remove.
//
// Usage: withExtensions(folder) after the declaration emit, or `node scripts/typeFileExtensions.mjs <folder>`.

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const typeFiles = (dir) => readdirSync(dir).sort().flatMap((e) => {
    const p = join(dir, e);
    return statSync(p).isDirectory() ? typeFiles(p) : p.endsWith(".d.ts") ? [p] : [];
});

/** Every relative module path a type file names: import and export declarations, import("...") types, module augmentations. */
export function relativePaths(text, name = "file.d.ts") {
    const found = [];
    const take = (node) => {
        if (node && ts.isStringLiteralLike(node) && /^\.\.?(\/|$)/.test(node.text)) found.push(node);
    };
    const visit = (node) => {
        if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) take(node.moduleSpecifier);
        else if (ts.isExternalModuleReference(node)) take(node.expression);
        else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) take(node.argument.literal);
        else if (ts.isModuleDeclaration(node)) take(node.name);
        ts.forEachChild(node, visit);
    };
    visit(ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true));
    return found;
}

/** The path with its extension, or null when no emitted type file answers it. */
function extended(path, from) {
    if (/\.(js|mjs|cjs|json)$/.test(path)) return path;
    const at = resolve(dirname(from), path);
    if (existsSync(at + ".d.ts")) return path + ".js";
    if (existsSync(join(at, "index.d.ts"))) return path.replace(/\/$/, "") + "/index.js";
    return null;
}

/** Rewrite every type file under `dir` in place. Returns { files, paths } - how many files and import paths changed. */
export function withExtensions(dir) {
    let files = 0, paths = 0;
    const missing = [];
    for (const file of typeFiles(dir)) {
        let text = readFileSync(file, "utf8"), changed = 0;
        // last first, so an earlier path's position stays true
        for (const node of relativePaths(text, file).sort((a, b) => b.pos - a.pos)) {
            const to = extended(node.text, file);
            if (to === null) { missing.push(`${relative(dir, file)}: "${node.text}"`); continue; }
            if (to === node.text) continue;
            text = text.slice(0, node.getStart() + 1) + to + text.slice(node.getEnd() - 1);
            changed++;
        }
        if (changed) { writeFileSync(file, text); files++; paths += changed; }
    }
    if (missing.length) throw new Error("type files import a path no emitted type file answers:\n  " + missing.join("\n  "));
    return { files, paths };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const r = withExtensions(resolve(process.argv[2] ?? "."));
    console.log(`type files: ${r.paths} import paths in ${r.files} files given their extension`);
}
