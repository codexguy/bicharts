import { describe, it, expect } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import ts from "typescript";
// @ts-expect-error - a plain script with no type file of its own
import { relativePaths, withExtensions } from "../scripts/typeFileExtensions.mjs";

// THE PUBLISHED TYPES WORK FOR A CONSUMER THAT RESOLVES THE WAY NODE DOES.
//
// The type files used to import each other without extensions. Under `moduleResolution: "NodeNext"` that is error TS2834 in
// every one of them, and `skipLibCheck: true` - which nearly every project sets - hides the error, not its effect: every export
// was `any`. A misspelled field on a parsed response compiled, in our own Power BI visual among others.
const root = resolve(__dirname, "..");
const packages = ["shape-core", "chart-host"].map((name) => {
    const dir = resolve(root, "packages", name);
    const entries = Object.values(JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).exports as Record<string, any>)
        .map((e) => e?.types).filter((t): t is string => typeof t === "string").map((t) => resolve(dir, t));
    return { name, dir, entries };
});
const built = packages.every((p) => existsSync(join(p.dir, "dist/types/index.d.ts")));

const NODE_NEXT: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts"], types: [], noEmit: true, jsx: ts.JsxEmit.ReactJSX,
};
const say = (d: ts.Diagnostic) => `${d.file?.fileName ?? ""} TS${d.code} ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`;

describe("the published type files under Node's module resolution", () => {
    // SKIPPED, NOT PASSED, without a build, like the eager-load gate; CI and the release build first.
    for (const p of packages) {
        it.skipIf(!built)(`${p.name}: every entry's types load with no error`, () => {
            expect(p.entries.length).toBeGreaterThan(0);
            const program = ts.createProgram(p.entries, { ...NODE_NEXT, skipLibCheck: false });
            const own = program.getSourceFiles().filter((f) => f.fileName.replace(/\\/g, "/").includes(`/packages/${p.name}/dist/types/`));
            expect(own.length).toBeGreaterThan(1);
            const errors = own.flatMap((f) => [...program.getSyntacticDiagnostics(f), ...program.getSemanticDiagnostics(f)]).map(say);
            expect(errors.slice(0, 5)).toEqual([]);
        }, 60_000);
    }

    // The probe is held in memory: a real file here would show up in the tests that walk the repo while this one runs.
    const probeErrors = (options: ts.CompilerOptions) => {
        const probe = resolve(root, "types-probe.mts");
        const text = [
            `import { parseGenerateResponse } from "./packages/shape-core/dist/types/index.js";`,
            `import { hostText } from "./packages/chart-host/dist/types/index.js";`,
            `export const missing = parseGenerateResponse({} as any).noSuchField;`,
            `export const wrong: number = hostText;`,
        ].join("\n");
        const host = ts.createCompilerHost(options);
        const read = host.getSourceFile.bind(host), exists = host.fileExists.bind(host);
        const isProbe = (f: string) => resolve(f) === probe;
        host.fileExists = (f) => isProbe(f) || exists(f);
        host.getSourceFile = (f, v, ...rest) => (isProbe(f) ? ts.createSourceFile(f, text, v) : read(f, v, ...rest));
        const program = ts.createProgram([probe], options, host);
        return program.getSemanticDiagnostics(program.getSourceFile(probe)).map((d) => d.code);
    };
    // TS2339 "Property ... does not exist", TS2322 "Type ... is not assignable". An untyped package reports neither.
    it.skipIf(!built)("two known mistakes are errors with skipLibCheck on, under Node's resolution and a bundler's", () => {
        expect(probeErrors({ ...NODE_NEXT, skipLibCheck: true })).toEqual([2339, 2322]);
        expect(probeErrors({ ...NODE_NEXT, skipLibCheck: true, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler })).toEqual([2339, 2322]);
    }, 60_000);
});

describe("the extension rewrite", () => {
    const text = [
        `import { a } from "./util";`,
        `export * from "./testing";`,
        `export type { B } from "../models.js";`,
        `import type { FC } from "react";`,
        `export declare const c: import("./util").Thing;`,
        `/** an example in a comment: import { x } from "./not-a-file" */`,
        `export declare const words: "./not-a-path";`,
    ].join("\n");

    it("finds import, export and import-type paths, and nothing in comments, strings or packages", () => {
        expect(relativePaths(text).map((n: any) => n.text)).toEqual(["./util", "./testing", "../models.js", "./util"]);
    });

    it("gives a file its .js, a folder its index.js, leaves the rest alone, and is safe to run twice", () => {
        const dir = mkdtempSync(join(tmpdir(), "type-ext-"));
        try {
            mkdirSync(join(dir, "src/testing"), { recursive: true });
            for (const f of ["src/util.d.ts", "src/testing/index.d.ts", "models.d.ts"]) writeFileSync(join(dir, f), "export {};\n");
            writeFileSync(join(dir, "src/index.d.ts"), text);
            expect(withExtensions(dir)).toEqual({ files: 1, paths: 3 });
            expect(readFileSync(join(dir, "src/index.d.ts"), "utf8")).toBe(text
                .replace(`from "./util"`, `from "./util.js"`).replace(`from "./testing"`, `from "./testing/index.js"`)
                .replace(`import("./util")`, `import("./util.js")`));
            expect(withExtensions(dir)).toEqual({ files: 0, paths: 0 });
        } finally { rmSync(dir, { recursive: true, force: true }); }
    });

    it("stops the build on a path no type file answers", () => {
        const dir = mkdtempSync(join(tmpdir(), "type-ext-"));
        try {
            writeFileSync(join(dir, "index.d.ts"), `export * from "./gone";\n`);
            expect(() => withExtensions(dir)).toThrow(/index\.d\.ts: "\.\/gone"/);
        } finally { rmSync(dir, { recursive: true, force: true }); }
    });
});
