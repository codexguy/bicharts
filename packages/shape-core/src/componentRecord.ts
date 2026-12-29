// A COMPONENT YOU KEEP: a generated chart saved with a name, and applied later to another table with no model
// call when that table has fields that can play the same roles.
//
// THE RECORD has one shape wherever it is kept: the account library on the server, an exported file, or an app's own
// store (an MCP-built app may keep components as files and never touch an account). So it lives here, in the shared
// core, and every host reads and writes the same thing.
//
// RE-BIND IS A RENAME, NEVER A REWRITE. Saved code reads its columns by name (codeColumnReads.ts), or by role or position.
// So the host hands the saved code a table that has EXACTLY the columns it was written for - the same names, in the same
// order - built from the new table's fields. The code itself never changes, and the chart draws as it did.
//
// THE THREE OUTCOMES, never a silent wrong chart:
//   "mapped"  - every role the code needs has one clear field: draw it, and say which field took which role.
//   "choose"  - a needed role has more than one candidate: show one choice per role, the best guess pre-selected.
//   "missing" - a needed role has no field that can play it: name it, and offer the ways on.
// Whether the chart TYPE still fits the new shape is the server's call (its type-fit check, no model call), made after
// this. This module only decides which field plays which role.

import { codeReadsColumn, codeReadsColumnsByRoleOrPosition } from "./codeColumnReads";
import { kindOf, normName, refusedNamesakes, roleRuleContext, rowOf } from "./componentRoleRules";

export { kindOf };

/** The record's own format version. A reader refuses a record whose version it does not know. */
export const COMPONENT_RECORD_VERSION = 1;

/** What a field is, for matching: a number to add up or compare, a date or period, or anything else (a category). */
export type RoleKind = "measure" | "temporal" | "category";

/** One column the saved code was written for. */
export interface ComponentRole {
    /** The column name the code uses: the name the re-bound table will carry. */
    name: string;
    /** "String" | "Integer" | "Decimal" | "DateTime", as the engine types columns. */
    dataType: string;
    kind: RoleKind;
    /** The shape profile's finer nature (a geo role, an identifier...), when known: a tiebreak, never a gate. */
    valueNature?: string;
    /** True when the code needs this column. A role the code never reads may go unfilled. */
    required: boolean;
    /** How many distinct values it had when saved: a tiebreak between candidates. */
    distinctCount?: number;
}

/** A field of the table a component is applied to, as the host measures it (the shape profile's columns). */
export interface FieldInfo {
    name: string;
    dataType?: string;
    isMeasure?: boolean;
    isTemporal?: boolean;
    valueNature?: string;
    distinctCount?: number;
    /** How the host worked the value out over several records ("Sum", "Average"...). Absent: it didn't, or it can't say. */
    hostAggregation?: string;
    /** The most decimals any value has; 0 for whole numbers. Absent when the host doesn't measure it. */
    numericPrecision?: number;
}

/** What the matcher is told about the table as a whole. */
export interface MatchOptions {
    /** Each row holds its own number, never a total over records (Excel, Sheets). */
    rawNumbers?: boolean;
}

/** A saved component. Everything a host needs to draw it again, and nothing about the data it was saved on. */
export interface ComponentRecord {
    v: number;
    /** Set by the store that keeps it (the account library's id, a file's own id). */
    id?: string;
    name: string;
    description?: string;
    version: number;
    note?: string;
    code: string;
    lang: string;
    chartType: string;
    roles: ComponentRole[];
    /** True when the code picks columns by role or position: every role is then required, and order matters. */
    readsByPosition: boolean;
    styleBlock?: string;
    /** The live knobs and view-state defaults, as the host keeps them. */
    settings?: Record<string, unknown>;
    origin?: { llmRequestId?: string; outputHash?: string };
    /** How its picture is made: from made-up rows of the same shape, a captured picture (where the account opted in), or a type icon. */
    picture: "synthetic" | "captured" | "icon";
    savedAt: string;
}

/**
 * The roles a chart's code needs, from the columns it was generated for. A column is required when the code reads it by
 * name; when the code reads columns by role or position, or names none of them, every column is required (the same
 * fail-open rule as the drift warning).
 */
export function captureComponentRoles(code: string, columns: readonly FieldInfo[]): { roles: ComponentRole[]; readsByPosition: boolean } {
    const byPosition = codeReadsColumnsByRoleOrPosition(code);
    const namesAny = columns.some(c => codeReadsColumn(code, c.name));
    const allRequired = byPosition || !namesAny;
    const roles = columns.map((c): ComponentRole => {
        const role: ComponentRole = {
            name: c.name,
            dataType: c.dataType ?? "String",
            kind: kindOf(c),
            required: allRequired || codeReadsColumn(code, c.name),
        };
        if (c.valueNature) role.valueNature = c.valueNature;
        if (typeof c.distinctCount === "number") role.distinctCount = c.distinctCount;
        return role;
    });
    return { roles, readsByPosition: byPosition };
}

/** How a role found its field: the same name, a latitude for a latitude, or the only field of its kind (or of its nature too). */
export type MatchReason = "name" | "coordinate" | "kind" | "nature";

export type RebindOutcome =
    | { outcome: "mapped"; mapping: Record<string, string>; reasons: Record<string, MatchReason> }
    | { outcome: "choose"; mapping: Record<string, string>; reasons: Record<string, MatchReason>; choices: Record<string, string[]> }
    | { outcome: "missing"; mapping: Record<string, string>; missing: ComponentRole[] };

/** Closest first: the same nature, then the nearest distinct count (on a log scale), then the table's own order. */
function rank(role: ComponentRole, cands: FieldInfo[], order: Map<string, number>): FieldInfo[] {
    const dist = (f: FieldInfo): number =>
        role.distinctCount && f.distinctCount ? Math.abs(Math.log(f.distinctCount) - Math.log(role.distinctCount)) : 0;
    return [...cands].sort((a, b) => {
        const na = role.valueNature && a.valueNature === role.valueNature ? 0 : 1;
        const nb = role.valueNature && b.valueNature === role.valueNature ? 0 : 1;
        if (na !== nb) return na - nb;
        const d = dist(a) - dist(b);
        if (d !== 0) return d;
        return (order.get(a.name) ?? 0) - (order.get(b.name) ?? 0);
    });
}

/**
 * Which field of the new table plays each role. Each field plays at most one role; which field may play which role is
 * componentRoleRules.ts. The same name wins first; then a latitude or longitude, when only one field can be it; then each
 * remaining role, fewest candidates first, takes the only field of its kind - or the only one of its nature among several. A
 * required role left with several candidates makes the outcome "choose"; one with none makes it "missing". An optional role with
 * no clear field is simply left out. A role whose namesake is there only as a total takes nothing in its place.
 */
export function matchComponentRoles(roles: readonly ComponentRole[], fields: readonly FieldInfo[], opts: MatchOptions = {}): RebindOutcome {
    const order = new Map(fields.map((f, i) => [f.name, i] as [string, number]));
    const cx = roleRuleContext(roles, fields, opts.rawNumbers === true);
    const used = new Set<string>();
    const mapping: Record<string, string> = {};
    const reasons: Record<string, MatchReason> = {};
    const settle = (role: ComponentRole, field: string, why: MatchReason) => { mapping[role.name] = field; reasons[role.name] = why; used.add(field); };

    for (const role of roles) {
        const named = fields.filter(f => !used.has(f.name) && normName(f.name) === normName(role.name));
        const same = named.find(f => rowOf(role, f, cx) === 1) ?? named.find(f => rowOf(role, f, cx) > 0);
        if (same) settle(role, same.name, "name");
    }

    const open = () => roles.filter(r => !(r.name in mapping));
    const candidates = (r: ComponentRole) => fields.filter(f => !used.has(f.name) && rowOf(r, f, cx) > 0);
    const ambiguous: Record<string, string[]> = {};
    const missing: ComponentRole[] = [];

    const refused = refusedNamesakes(roles, fields, new Set(Object.keys(mapping)), used, cx);
    const totals = new Set(refused.values());
    for (const role of roles) if (refused.has(role.name)) { if (role.required) missing.push(role); else ambiguous[role.name] = []; }
    // A refused total goes to another role only by the reader's own choice, so it stands last in one.
    const several = (role: ComponentRole, cands: FieldInfo[]) => {
        const list = role.required ? rank(role, cands, order).map(f => f.name) : [];
        ambiguous[role.name] = [...list.filter(n => !totals.has(n)), ...list.filter(n => totals.has(n))];
    };

    // Coordinates: clear when one role and one field are left for that axis, and the two halves of a place stay one place.
    const axisRoles = open().filter(r => cx.roleAxes.has(r.name) && !refused.has(r.name) && candidates(r).length > 0);
    const only = new Map<string, string>();
    for (const role of axisRoles) {
        const cands = candidates(role);
        const rivals = axisRoles.filter(r => cx.roleAxes.get(r.name)!.axis === cx.roleAxes.get(role.name)!.axis);
        if (cands.length === 1 && rivals.length === 1 && !totals.has(cands[0].name)) only.set(role.name, cands[0].name);
    }
    const onePlace = (role: ComponentRole): boolean => {
        const mine = cx.roleAxes.get(role.name)!;
        const half = roles.find(r => { const a = cx.roleAxes.get(r.name); return !!a && a.axis !== mine.axis && a.place === mine.place; });
        if (!half) return true;
        const other = cx.fieldAxes.get(mapping[half.name] ?? only.get(half.name) ?? "");
        return !!other && other.place === cx.fieldAxes.get(only.get(role.name)!)!.place;
    };
    const clear = axisRoles.filter(r => only.has(r.name) && onePlace(r));
    for (const role of axisRoles) if (!clear.includes(role)) several(role, candidates(role));
    for (const role of clear) settle(role, only.get(role.name)!, "coordinate");

    // Settle the clearest roles first, so a role with one candidate isn't robbed by one with several.
    for (let guard = roles.length; guard > 0 && open().length; guard--) {
        const pending = open().filter(r => !(r.name in ambiguous) && !missing.includes(r));
        if (!pending.length) break;
        pending.sort((a, b) => candidates(a).length - candidates(b).length);
        const role = pending[0];
        const cands = candidates(role);
        if (!cands.length) { if (role.required) missing.push(role); else ambiguous[role.name] = []; continue; }
        if (cands.length === 1 && !totals.has(cands[0].name)) { settle(role, cands[0].name, "kind"); continue; }
        const ofNature = role.valueNature ? cands.filter(f => f.valueNature === role.valueNature) : [];
        if (ofNature.length === 1 && !totals.has(ofNature[0].name)) { settle(role, ofNature[0].name, "nature"); continue; }
        // Several could play it: an optional role is left out; a required one becomes a choice, best guess first.
        several(role, cands);
    }

    if (missing.length) return { outcome: "missing", mapping, missing };

    const choices: Record<string, string[]> = {};
    for (const [name, list] of Object.entries(ambiguous)) {
        if (!list.length) continue;   // an optional role with no clear field: left out
        // The best guess is the first candidate no settled role has taken.
        const free = list.filter(n => !used.has(n));
        if (!free.length) {
            const role = roles.find(r => r.name === name)!;
            return { outcome: "missing", mapping, missing: [role] };
        }
        choices[name] = free;
        mapping[name] = free[0];
        used.add(free[0]);
    }
    return Object.keys(choices).length ? { outcome: "choose", mapping, reasons, choices } : { outcome: "mapped", mapping, reasons };
}

/**
 * The table the saved code is handed: the roles' own names in the saved order, each column's values taken from the field
 * mapped to it. An unmapped (optional) role is left out, unless the code reads by position, where every role is mapped
 * before this is called. `fieldNames` are the new table's column names in the order its rows hold them.
 */
export function rebindComponentRows(roles: readonly ComponentRole[], mapping: Readonly<Record<string, string>>,
    fieldNames: readonly string[], rows: readonly (readonly unknown[])[]): { columns: string[]; rows: unknown[][] } {
    const at = new Map(fieldNames.map((n, i) => [n, i] as [string, number]));
    const kept = roles.filter(r => mapping[r.name] !== undefined && at.has(mapping[r.name]));
    const idx = kept.map(r => at.get(mapping[r.name])!);
    return { columns: kept.map(r => r.name), rows: rows.map(row => idx.map(i => row[i])) };
}

/** A record read from a file or a store: its shape checked, never trusted. Null when it isn't a component this code can read. */
export function readComponentRecord(raw: unknown): ComponentRecord | null {
    if (!raw || typeof raw !== "object") return null;
    const r = raw as Record<string, unknown>;
    if (r.v !== COMPONENT_RECORD_VERSION) return null;
    if (typeof r.name !== "string" || !r.name.trim()) return null;
    if (typeof r.code !== "string" || !r.code) return null;
    if (typeof r.lang !== "string" || typeof r.chartType !== "string") return null;
    if (typeof r.version !== "number" || !Number.isInteger(r.version) || r.version < 1) return null;
    if (!Array.isArray(r.roles) || !r.roles.length) return null;
    for (const role of r.roles as unknown[]) {
        const o = role as Record<string, unknown>;
        if (!o || typeof o.name !== "string" || typeof o.dataType !== "string" || typeof o.required !== "boolean") return null;
        if (o.kind !== "measure" && o.kind !== "temporal" && o.kind !== "category") return null;
    }
    if (r.picture !== "synthetic" && r.picture !== "captured" && r.picture !== "icon") return null;
    if (typeof r.readsByPosition !== "boolean" || typeof r.savedAt !== "string") return null;
    return r as unknown as ComponentRecord;
}
