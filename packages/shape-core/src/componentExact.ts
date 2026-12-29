// CAN THE SAVED CODE DRAW THIS TABLE UNCHANGED? Exact means the table is the kept chart's own shape under any names, so the code
// needs no adapting. The server decides, on what it stored; a host asks this only to preview the price, from less (it may hold no
// signature), and every gap reads as "adapt".
//
// A role taken across the measure mark (rows 2, 3 and 5 of componentRoleRules.ts) is exact only when both sides are single
// values, not totals, and the code can't see the mark: it reads its columns by name, or the host hands each column over with the
// kind the role was saved with.

import { codeReadsColumn, codeReadsColumnsByRoleOrPosition, helpersReached } from "./codeColumnReads";
import { stripJsComments } from "./codeComments";
import { separateInjectedHelpers } from "./injectedHelpers";
import type { ComponentRole, FieldInfo } from "./componentRecord";
import { isNumeric, isTotal, roleRuleContext, rowOf } from "./componentRoleRules";

/** What the exact check knows of the kept version. */
export interface ExactSaved {
    roles: readonly ComponentRole[];
    code?: string | null;
    lang?: string | null;
    /** As stored. It can only make the check stricter: the code itself is read too. */
    readsByPosition?: boolean;
    /** The version was kept from a table whose rows hold their own numbers (Excel, Sheets). Absent when not known. */
    savedRawNumbers?: boolean | null;
}

export interface ExactOptions {
    /** The table's rows hold their own numbers (Excel, Sheets). */
    rawNumbers?: boolean;
    /** The host hands the code each column with the kind its role was saved with. */
    keepsRoleKinds?: boolean;
}

/** What a column carries only because it is, or is not, marked as a measure. Code that adds up or averages by one of these draws
 *  other figures when the mark changes, though it finds the column by name. componentExactMarks.test.ts measures the list. */
export const MARKS_THAT_GO_WITH_IT: readonly string[] = [
    "additivity", "partOfWholeDim", "discourageAggregationAcrossGroups", "valueNature", "hostAggregation", "isGrouping",
    "isTemporal", "temporalCadence", "relativeDispersion", "nonBlankGroups", "groupDiscrimination", "spreadDiscrimination",
    "maxAbsMeasureCorrelation", "correlatedWithMeasures", "collinearWithMeasures", "scoreSeparation", "modalShare",
    "minGroupCount", "topCategoryValues", "categoricalPairStats", "primaryParentColumn", "nestingRatio",
    "geoKind", "geoMatchPct", "pointRoleMatchPct", "twoSetPairing", "lowValue",
    "highValue", "avgValue", "medianValue", "quantiles", "boundsRounded",
];
const READS_SUCH_A_MARK = new RegExp("\\b(?:" + MARKS_THAT_GO_WITH_IT.join("|") + ")\\b");

/** Does this code find its columns by name alone, the marks on them unread, in its own code and in the helpers it calls? */
export function codeReadsByNameOnly(code: string | null | undefined, roleNames: readonly string[]): boolean {
    if (!code || codeReadsColumnsByRoleOrPosition(code)) return false;
    const { own, helpers } = separateInjectedHelpers(code);
    if (READS_SUCH_A_MARK.test(code)) {
        if (READS_SUCH_A_MARK.test(own)) return false;
        const reached = helpersReached(stripJsComments(own), helpers);
        if (!reached || [...reached].some(h => READS_SUCH_A_MARK.test(helpers.get(h)!))) return false;
    }
    return !/\.\s*measures\b/.test(own) && roleNames.some(n => codeReadsColumn(own, n));
}

const D3 = /^d3$/i;

/** Null when the saved code can draw these fields as it is; else what differs first. `mapping` is role -> field. */
export function componentExactDifference(saved: ExactSaved, fields: readonly FieldInfo[], mapping: Readonly<Record<string, string>>,
    opts: ExactOptions = {}): string | null {
    const cols = fields.filter(f => f && typeof f.name === "string" && f.name);
    const { roles } = saved;
    if (!roles.length) return "no-roles";
    if (cols.length !== roles.length || Object.keys(mapping).length !== roles.length) return "column-count";
    const raw = opts.rawNumbers === true;
    const cx = roleRuleContext(roles, cols, raw);
    const used = new Set<string>();
    let byName: boolean | undefined;
    for (const role of roles) {
        const f = cols.find(c => c.name === mapping[role.name]);
        if (!f || used.has(f.name)) return "missing:" + role.name;
        used.add(f.name);
        const row = rowOf(role, f, cx);
        if (row === 0) return "role:" + role.name;
        if (!sameType(role, f, saved.lang)) return "type:" + role.name;
        if (row === 1) {
            if ((f.isMeasure === true) !== (role.kind === "measure")) return "kind:" + role.name;
            if ((f.isTemporal === true) !== (role.kind === "temporal")) return "temporal:" + role.name;
            if (role.valueNature && role.valueNature.toLowerCase() !== (f.valueNature ?? "").toLowerCase()) return "nature:" + role.name;
            continue;
        }
        // Kept on a total, or nobody knows: the code may add up what is already a sum, or the reverse.
        if (saved.savedRawNumbers == null || (role.kind === "measure" && !saved.savedRawNumbers)) return "saved-total:" + role.name;
        if (isTotal(f, raw)) return "total:" + role.name;
        if (opts.keepsRoleKinds === true) continue;
        byName ??= saved.readsByPosition !== true && codeReadsByNameOnly(saved.code, roles.map(r => r.name));
        if (!byName) return "code:" + role.name;
    }
    return null;
}

/** A whole number is a decimal; a decimal is a whole number only when no value has a fraction. JavaScript charts only: Python prints
 *  a year that arrives as a decimal as 2024.0. */
function sameType(role: ComponentRole, f: FieldInfo, lang?: string | null): boolean {
    const type = f.dataType ?? "";
    if (type.toLowerCase() === role.dataType.toLowerCase()) return true;
    if (!D3.test(lang ?? "") || !isNumeric(type) || !isNumeric(role.dataType)) return false;
    return role.dataType === "Decimal" || f.numericPrecision === 0;
}
