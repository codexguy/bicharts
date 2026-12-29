// WHICH NUMBER MAY PLAY WHICH ROLE of a kept chart. One rule for the matcher (componentRecord.ts) and for the exact check
// (componentExact.ts); the server's port is held to it by the shared fixture files.
//
// "Measure" is the host's mark, not a property of the values. Excel marks a latitude as a measure, Power BI does not, and the
// values are the same. So a number and its namesake are the same column under either mark. The one real difference is a TOTAL:
// Power BI worked it out over several records, and the sum of a year is no year.
//
// THE ROWS (rowOf): 1 the same kind, as always; 2 a measure role takes its namesake that isn't marked a measure; 3 a number that
// wasn't a measure takes its namesake marked as one, never a total; 5 a latitude takes a latitude under another name, and a
// longitude a longitude. 0 is no. A latitude never takes a number that isn't one.

import { coordinateAxisOfWords } from "./vocab/coordinates";
import { foldName, hasUnsegmentedScript, nameLetterRuns } from "./nameReader";
import type { ComponentRole, FieldInfo, RoleKind } from "./componentRecord";

/** The kind a field plays. Temporal first: a year stored as a number is a date axis, not a measure. */
export function kindOf(f: FieldInfo): RoleKind {
    if (f.isTemporal || f.dataType === "DateTime") return "temporal";
    if (f.isMeasure) return "measure";
    return "category";
}

export const normName = (s: string): string => s.normalize("NFC").trim().toLowerCase();
export const isNumeric = (t?: string): boolean => t === "Integer" || t === "Decimal";

const numberRole = (r: ComponentRole): boolean => r.kind !== "temporal" && isNumeric(r.dataType);
const numberField = (f: FieldInfo): boolean => kindOf(f) !== "temporal" && isNumeric(f.dataType);

/** A value worked out over several records. Where the host's rows hold their own values (Excel, Sheets) no number is one; elsewhere a
 *  measure that doesn't say how it was aggregated may be a model measure, so it counts as one. */
export const isTotal = (f: FieldInfo, rawNumbers: boolean): boolean => !!f.hostAggregation || (f.isMeasure === true && !rawNumbers);

/** Can a field of this kind and type play this role? A number for a number, a date for a date, anything for a category. */
function sameKind(role: ComponentRole, f: FieldInfo): boolean {
    if (role.kind !== kindOf(f)) return false;
    if (role.kind === "measure") return isNumeric(f.dataType ?? "Decimal") || f.isMeasure === true;
    return true;
}

/** A latitude or longitude by its name, and the name around that word: two halves of one place have the same `place`. */
export interface Axis { axis: "lat" | "lon"; place: string }

const wordAxis = (w: string): "lat" | "lon" | null =>
    w === "lat" || w === "latitude" ? "lat" : w === "lon" || w === "lng" || w === "long" || w === "longitude" ? "lon" : coordinateAxisOfWords([w]);

/**
 * The latitudes and longitudes among a table's number columns. "Latitude" and "longitude" say it alone. Every other form is an
 * ordinary word too ("Long term debt"), so it counts only when the table has the other axis, and the word ends the name
 * ("Store Lat") or the other axis has the same name around it ("lat_origin", "long_origin").
 */
export function coordinateAxes(names: readonly string[]): Map<string, Axis> {
    const read = names.map(name => {
        const words = nameLetterRuns(name, { camel: true });
        const digits = (foldName(name).match(/\d+/g) ?? []).join(" ");
        const hits = words.flatMap((w, i) => {
            const axis = wordAxis(w);
            return axis ? [{ axis, plain: w === "latitude" || w === "longitude", last: i === words.length - 1,
                             place: [...words.slice(0, i), ...words.slice(i + 1), digits].join(" ").trim() }] : [];
        });
        // A name with both words is no single coordinate.
        return { name, hits: new Set(hits.map(h => h.axis)).size === 1 ? hits : [] };
    });
    const out = new Map<string, Axis>();
    for (const c of read) {
        const hit = c.hits.find(h => h.plain) ?? c.hits.find(h => read.some(o => o !== c
            && o.hits.some(t => t.axis !== h.axis && (h.last || t.place === h.place))));
        if (hit) out.set(c.name, { axis: hit.axis, place: hit.place });
    }
    return out;
}

export interface RoleRuleContext { rawNumbers: boolean; roleAxes: Map<string, Axis>; fieldAxes: Map<string, Axis> }

export function roleRuleContext(roles: readonly ComponentRole[], fields: readonly FieldInfo[], rawNumbers: boolean): RoleRuleContext {
    return {
        rawNumbers,
        roleAxes: coordinateAxes(roles.filter(numberRole).map(r => r.name)),
        fieldAxes: coordinateAxes(fields.filter(numberField).map(f => f.name)),
    };
}

/** By which row this field may play this role; 0 when it may not. See the head of the file. */
export function rowOf(role: ComponentRole, f: FieldInfo, cx: RoleRuleContext): 0 | 1 | 2 | 3 | 5 {
    const named = normName(f.name) === normName(role.name);
    const kind = sameKind(role, f);
    if (named && kind) return 1;
    const axis = cx.roleAxes.get(role.name)?.axis;
    if (axis && cx.fieldAxes.get(f.name)?.axis !== axis) return 0;
    if (kind) return 1;
    if (!numberRole(role) || !numberField(f)) return 0;
    if (named) return role.kind === "measure" ? 2 : isTotal(f, cx.rawNumbers) ? 0 : 3;
    return axis && !isTotal(f, cx.rawNumbers) ? 5 : 0;
}

const WORD = /[\p{L}\p{M}\p{N}]/u;

/** Does `name` start or end with `part` as whole words? Where a script writes words together, the bare start or end counts. */
export function startsOrEndsWith(name: string, part: string): boolean {
    const n = normName(name), p = normName(part);
    if (!p || n.length < p.length) return false;
    const glued = hasUnsegmentedScript(p);
    if (n.startsWith(p) && (glued || n.length === p.length || !WORD.test(n[p.length]))) return true;
    return n.endsWith(p) && (glued || n.length === p.length || !WORD.test(n[n.length - p.length - 1]));
}

/**
 * The roles whose namesake is on offer only as a total ("Year" beside "Sum of Year"), with that field. Such a role takes nothing
 * else: any other number would stand in for a column that is there. One field speaks for one role, the one with the longest name.
 */
export function refusedNamesakes(roles: readonly ComponentRole[], fields: readonly FieldInfo[], filled: ReadonlySet<string>,
    used: ReadonlySet<string>, cx: RoleRuleContext): Map<string, string> {
    const refused = new Map<string, string>();
    const numbers = roles.filter(numberRole);
    for (const f of fields) {
        if (used.has(f.name) || !numberField(f) || !isTotal(f, cx.rawNumbers)) continue;
        let best: ComponentRole | null = null;
        for (const r of numbers) {
            const hit = normName(r.name) === normName(f.name) || (!!f.hostAggregation && startsOrEndsWith(f.name, r.name));
            if (hit && (!best || normName(r.name).length > normName(best.name).length)) best = r;
        }
        if (best && best.kind !== "measure" && !filled.has(best.name) && !refused.has(best.name)) refused.set(best.name, f.name);
    }
    return refused;
}
