// COUNTRY FLAGS, LOADED LATE. A table whose column names countries draws a small flag beside each name (the table
// helpers draw it; this module only supplies the pictures). The flag set is about 47 KB compressed, so a host that never
// shows a country column must not pay for it: this module holds NO static import of the set. Two ways in, as for the
// map geometry (geoLazy.ts):
//
//   1. await loadFlags()                      - a dynamic import; the bundler splits the set into its own chunk.
//   2. import "@bicharts/chart-host/flags"    - the set, synchronously, for a host that cannot load late (a Power BI
//                                               visual is one file in a sandbox with nothing to load from).
//
// The cache is module-level and shared by both, so a chart drawn after either gets its flags with no more work.
/** Column name -> (cell text -> ISO 3166-1 alpha-2): what shape-core's countryFlagColumns answers. */
export type CountryFlagColumns = Record<string, Record<string, string>>;

let flagSvgs: Readonly<Record<string, string>> | null = null;
let loading: Promise<void> | null = null;

/** Hand over a flag set (code -> SVG text). The static entry calls this; a host may too, with its own copy. */
export function registerFlags(svgs: Readonly<Record<string, string>>): void {
    flagSvgs = svgs;
}

/** True once a flag set is available. */
export function flagsLoaded(): boolean {
    return flagSvgs !== null;
}

/** Load the vendored flag set (once; later calls share the same promise). */
export function loadFlags(): Promise<void> {
    if (flagSvgs) return Promise.resolve();
    if (!loading) {
        loading = import("./flags.generated").then(m => { if (!flagSvgs) registerFlags(m.FLAG_SVGS); },
            err => { loading = null; throw err; });
    }
    return loading;
}

/** A flag as an image from a data address, or null when the set is not loaded or has no flag for that code. */
export function flagDataUri(iso2: string): string | null {
    if (!flagSvgs || typeof iso2 !== "string") return null;
    const svg = flagSvgs[iso2.toUpperCase()];
    return svg ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) : null;
}

/** The option a table helper reads (RenderOptions.countryFlags): column -> (cell text -> picture). Null while the set
 *  is not loaded. A column with a code the set has no flag for keeps its other flags; that cell draws the empty box. */
export function countryFlagsOption(columns: CountryFlagColumns): Record<string, Record<string, string>> | null {
    if (!flagSvgs) return null;
    const out: Record<string, Record<string, string>> = {};
    const uri: Record<string, string | null> = {};
    for (const col of Object.keys(columns)) {
        const byText: Record<string, string> = {};
        for (const [text, a2] of Object.entries(columns[col])) {
            if (!(a2 in uri)) uri[a2] = flagDataUri(a2);
            const u = uri[a2];
            if (u) byText[text] = u;
        }
        out[col] = byText;
    }
    return out;
}
