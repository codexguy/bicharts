// THE HOSTED ADMIN-1 LOOKUP: cities and first-level divisions, for province maps and bubble placement.
//
// Every GeoNames city of 20,000+ people and every first-level division, built from GeoNames
// (CC BY 4.0) and served beside the geometry (geo/admin1-lookup.v1.json). It is far too big
// to bundle, so a HOST fetches it once and hands it over with registerAdmin1Lookup(); until then nothing here
// resolves, which is the designed fail-closed state: a province map is simply not offered.
//
// Everything here is synchronous. The host awaits the fetch (bounded) BEFORE profiling, so the profiler and the
// render-data builder can stay sync and read the lookup through this module.
//
// Keys are normalizePlaceName(), the same normal form the lookup was built with.

import { normalizePlaceName, countryIso3, ISO2_TO_ISO3 } from "./geoCountryNames";
import { countryRegion, type GeoRegion } from "./geoExtent";

/** Marks a province name that counts only when the row names its country: Malta's Victoria, a town of 7,000, would
 *  otherwise make Australia's ambiguous. normalizePlaceName never leaves a "~", so no plain value can match a marked key. */
const WITH_COUNTRY = "~";

/** A division drawn as several whole shapes together: its own name and their ids. */
export interface ProvinceGroup { name: string; members: string[] }

/** The hosted document, as served. */
export interface Admin1LookupDoc {
    version: number;
    cities: string;   // "key|cc|admin1|popK|lat|lon|alt;alt|provinceId" per line
    admin1: string;   // "cc.admin1|key|alt;alt" per line; a key written "~key" counts only beside its country
    crosswalk?: string; // "cc.admin1|provinceId" per line: the province most of that code's cities sit in
    isoCodes?: string;  // "ISO 3166-2 code|provinceId" per line, only where the code's own shape has another id; no id = not drawn
    groups?: string;    // "id|name|cc.admin1|ISO code|lon|lat|provinceId;provinceId" per line: a name that means several whole shapes (England)
    centers?: string;   // "provinceId|lon|lat" per line: where a bubble map places a province with no city
}

interface CityRow { cc: string; a1: string; popK: number; lat: number; lon: number; pid: string; primary: boolean; }

interface Parsed {
    version: number;
    cityByKey: Map<string, CityRow[]>;       // primary AND alternate keys -> rows
    admin1ByCode: Map<string, string>;       // "FR.11" -> key
    admin1ByKey: Map<string, string[]>;      // key (primary or alternate) -> codes
    provinceOfCode: Map<string, string>;     // "FR.11" -> the province id it maps to
    provinceIds: Set<string>;                // every province id a city or a code reaches
    // A PROVINCE ID IS ONE ID WHATEVER ITS CASE. ISO ids are written upper-case ("DE-BY"), the fallback ids for provinces
    // with no ISO 3166-2 code as lower-case slugs ("ES-X-cataluna"). Every query goes through this index (upper-cased id ->
    // the id as written), so a lookup in any case finds it and answers in the lookup's own spelling - the one the province
    // geometry's features carry, so a choropleth still joins. Before it, a fallback id's center was stored as written and
    // looked up upper-cased: 258 of 3,699 provinces never placed on a point map.
    idByUpper: Map<string, string>;
    // A CODE IS NOT A SHAPE'S ID, though most are spelled alike. ISO reissues codes (IR-03 was Ardabil, and is East
    // Azerbaijan since 2020) and the shapes keep the ids they were built with, so a code a reader's data carries goes
    // through this table first. An empty id is a code whose area the map doesn't draw: it matches nothing, and never the
    // other province that has the code as its id.
    shapeOfIso: Map<string, string>;
    // A NAME CAN MEAN SEVERAL WHOLE SHAPES: England is nine of them, and has no shape of its own. Its id joins like a province's,
    // and a map draws its members as one area. Only the hosted table makes one; a name that cuts across shapes has no entry.
    groupOf: Map<string, ProvinceGroup>;
    centers: Map<string, [number, number]>;  // province id (as written) -> its center [lon, lat], where a bubble map places it
    cityCount: number;
    admin1Count: number;
}

// ONE REGISTRY PER PAGE, NOT PER COPY OF THIS MODULE. A host that installs chart-host gets a second copy of this package
// inside chart-host's bundle, beside the one it profiles with; a module-level variable would give each copy its own
// registry, so a lookup the loader registered would be invisible to the profiler (or the payload builder) and province
// maps would silently never be offered. The registry lives on globalThis under a registered symbol instead; the key
// carries the parsed format's version, so two copies that parse differently never read each other's state.
const REGISTRY_KEY = Symbol.for("@bicharts/shape-core/admin1-lookup/v1");
const state: { lookup: Parsed | null } = ((g: any) => (g[REGISTRY_KEY] ??= { lookup: null }))(globalThis);

const ISO3_TO_ISO2: Map<string, string> = (() => {
    const m = new Map<string, string>();
    ISO2_TO_ISO3.forEach((a3, a2) => m.set(a3, a2));
    return m;
})();

/** Parse and register the hosted lookup. Idempotent for the same version; returns the row counts. A document that
 *  is not the expected shape registers nothing and throws, so a host's bounded preload logs it as a failed load. */
export function registerAdmin1Lookup(doc: Admin1LookupDoc): { cities: number; admin1: number } {
    if (!doc || typeof doc.cities !== "string" || typeof doc.admin1 !== "string")
        throw new Error("admin1 lookup: not a lookup document");
    if (state.lookup && state.lookup.version === doc.version)
        return { cities: state.lookup.cityCount, admin1: state.lookup.admin1Count };

    const cityByKey = new Map<string, CityRow[]>();
    const add = (key: string, row: CityRow) => {
        if (!key) return;
        const list = cityByKey.get(key);
        if (list) list.push(row); else cityByKey.set(key, [row]);
    };
    let cityCount = 0;
    for (const line of doc.cities.split("\n")) {
        const f = line.split("|");
        if (f.length < 6) continue;
        const base = { cc: f[1], a1: f[2], popK: +f[3] || 0, lat: +f[4], lon: +f[5], pid: f[7] || "" };
        add(f[0], { ...base, primary: true });
        for (const alt of (f[6] || "").split(";")) add(alt, { ...base, primary: false });
        cityCount++;
    }
    const admin1ByCode = new Map<string, string>();
    const admin1ByKey = new Map<string, string[]>();
    const addA = (key: string, code: string) => {
        if (!key) return;
        const list = admin1ByKey.get(key);
        if (!list) admin1ByKey.set(key, [code]); else if (!list.includes(code)) list.push(code);
    };
    let admin1Count = 0;
    for (const line of doc.admin1.split("\n")) {
        const f = line.split("|");
        if (f.length < 2 || !f[0].includes(".")) continue;
        admin1ByCode.set(f[0], f[1].startsWith(WITH_COUNTRY) ? f[1].slice(1) : f[1]);
        addA(f[1], f[0]);
        for (const alt of (f[2] || "").split(";")) addA(alt, f[0]);
        admin1Count++;
    }
    const provinceOfCode = new Map<string, string>();
    const provinceIds = new Set<string>();
    for (const line of (doc.crosswalk || "").split("\n")) {
        const [code, pid] = line.split("|");
        if (code && pid) { provinceOfCode.set(code, pid); provinceIds.add(pid); }
    }
    cityByKey.forEach(rows => rows.forEach(r => { if (r.pid) provinceIds.add(r.pid); }));
    const centers = new Map<string, [number, number]>();
    for (const line of (doc.centers || "").split("\n")) {
        const [pid, lon, lat] = line.split("|");
        if (pid && isFinite(+lon) && isFinite(+lat) && lon !== "" && lat !== "") { centers.set(pid, [+lon, +lat]); provinceIds.add(pid); }
    }
    const idByUpper = new Map<string, string>();
    provinceIds.forEach(pid => { const u = pid.toUpperCase(); if (!idByUpper.has(u)) idByUpper.set(u, pid); });
    const shapeOfIso = new Map<string, string>();
    for (const line of (doc.isoCodes || "").split("\n")) {
        const [code, pid] = line.split("|");
        if (code && pid !== undefined) shapeOfIso.set(code.toUpperCase(), pid);
    }
    const groupOf = new Map<string, ProvinceGroup>();
    for (const line of (doc.groups || "").split("\n")) {
        const [gid, name, code, isoCode, lon, lat, ids] = line.split("|");
        const members = (ids || "").split(";").filter(Boolean);
        if (!gid || members.length < 2) continue;
        groupOf.set(gid, { name, members }); provinceIds.add(gid); idByUpper.set(gid.toUpperCase(), gid);
        if (code) provinceOfCode.set(code, gid);
        if (isoCode) shapeOfIso.set(isoCode.toUpperCase(), gid);
        if (lon && lat && isFinite(+lon) && isFinite(+lat)) centers.set(gid, [+lon, +lat]);
    }
    state.lookup = { version: doc.version, shapeOfIso, groupOf, cityByKey, admin1ByCode, admin1ByKey, provinceOfCode, provinceIds, idByUpper, centers, cityCount, admin1Count };
    return { cities: cityCount, admin1: admin1Count };
}

/** True once a host has registered the lookup. Province signals are emitted only then. */
export function admin1LookupRegistered(): boolean {
    return state.lookup !== null;
}

/** Forget the registered lookup. Tests only. */
export function clearAdmin1LookupForTests(): void {
    state.lookup = null;
}

/** A country value (name, ISO-2 or ISO-3, any language the country matcher reads) as ISO-2, or null. */
export function countryIso2(value: string | null | undefined): string | null {
    const a3 = countryIso3(value);
    return a3 ? ISO3_TO_ISO2.get(a3) ?? null : null;
}

/** A city resolves only when it is unique inside the narrowed scope, or when the largest candidate holds at least
 *  this many times the population of the next. A named constant, to be re-measured. */
export const CITY_TIE_RATIO = 10;

export type CityAdmin1Result =
    | { status: "resolved"; cc: string; admin1: string; code: string; provinceId: string | null; lat: number; lon: number; popK: number }
    | { status: "ambiguous"; candidates: number }
    | { status: "unmatched" };

/**
 * Which first-level division a city name sits in, narrowed by the row's country (any form the country matcher
 * reads) and, when there is none, by the continent the map shows. A primary-name match outranks an alternate-name
 * match. The tie-break: unique inside the scope, or the most populous at CITY_TIE_RATIO x the next; anything else
 * is "ambiguous", counted by the caller and never guessed.
 */
export function resolveCityAdmin1(
    city: string | null | undefined,
    opts: { country?: string | null; region?: GeoRegion | null } = {},
): CityAdmin1Result {
    if (!state.lookup || !city) return { status: "unmatched" };
    const key = normalizePlaceName(String(city));
    let rows = state.lookup.cityByKey.get(key);
    if (!rows || rows.length === 0) return { status: "unmatched" };

    const cc = opts.country ? countryIso2(opts.country) : null;
    if (opts.country && cc) rows = rows.filter(r => r.cc === cc);
    else if (opts.region) rows = rows.filter(r => countryRegion(r.cc) === opts.region);
    if (rows.length === 0) return { status: "unmatched" };

    const primaries = rows.filter(r => r.primary);
    const pool = primaries.length > 0 ? primaries : rows;
    // The same place reached twice (a primary and an alternate key of one city) is one candidate.
    const distinct = new Map<string, CityRow>();
    for (const r of pool) {
        const id = `${r.cc}|${r.a1}|${r.lat}|${r.lon}`;
        if (!distinct.has(id)) distinct.set(id, r);
    }
    const cands = [...distinct.values()].sort((a, b) => b.popK - a.popK);
    const top = cands[0];
    if (cands.length === 1 || top.popK >= CITY_TIE_RATIO * Math.max(cands[1].popK, 1)) {
        if (!top.a1 && !top.pid) return { status: "unmatched" };
        return { status: "resolved", cc: top.cc, admin1: top.a1, code: `${top.cc}.${top.a1}`, provinceId: top.pid || null, lat: top.lat, lon: top.lon, popK: top.popK };
    }
    return { status: "ambiguous", candidates: cands.length };
}

/** The GeoNames first-level codes ("FR.11") a province NAME can mean, narrowed by country when given. */
export function admin1CodesForName(name: string | null | undefined, country?: string | null): string[] {
    if (!state.lookup || !name) return [];
    const key = normalizePlaceName(String(name));
    const codes = state.lookup.admin1ByKey.get(key) ?? [];
    const cc = country ? countryIso2(country) : null;
    if (!cc) return [...codes];
    return [...codes, ...(state.lookup.admin1ByKey.get(WITH_COUNTRY + key) ?? [])].filter(c => c.startsWith(cc + "."));
}

/** The province id (the drawn polygon's id) a GeoNames first-level code maps to, or null when its cities spread over
 *  several provinces (a merged country's nation, such as England) or none were placed. */
export function provinceIdForAdmin1Code(code: string | null | undefined): string | null {
    if (!state.lookup || !code) return null;
    return state.lookup.provinceOfCode.get(code) ?? null;
}

// Belgium is drawn by its three regions, so its provinces have no shape, and two of them share a name with a place that has one: Limburg (also
// Dutch) and Luxembourg (also the country). The names only Belgium has tell which is meant.
const BELGIAN_ONLY = new Set(("antwerp;antwerpen;anvers;amberes;antwerpia;east flanders;oost vlaanderen;flandre orientale;ostflandern;flandes oriental;fiandre orientali;"
    + "west flanders;west vlaanderen;flandre occidentale;westflandern;flandes occidental;fiandre occidentali;flemish brabant;vlaams brabant;brabant flamand;flamisch brabant;"
    + "brabante flamenco;brabante fiammingo;walloon brabant;waals brabant;brabant wallon;wallonisch brabant;brabante valon;brabante vallone;hainaut;henegouwen;hennegau;henao;"
    + "liege;luik;luttich;lieja;liegi;namur;namen").split(";"));
const BELGIAN_SHARED = new Set("limburg;limbourg;limburgo;luxembourg;luxemburg;luxemburgo;lussemburgo".split(";"));
/** A name without its "Province of", "Provincie", "Province de". */
const bareProvince = (name: string) => normalizePlaceName(name).replace(/^(province|provincie|provincia|provinz)( (of|de|du|d|di|del))? /, "");
/** Its three regions, which the map does draw. They back up a province's name; alone they say nothing, since Luxembourg beside them may be the country. */
const BELGIAN_REGION = new Map<string, string>([["brussels", "BRU"], ["bruxelles", "BRU"], ["brussel", "BRU"], ["brussels capital region", "BRU"], ["brussels capital", "BRU"],
    ["bruxelles capitale", "BRU"], ["region de bruxelles capitale", "BRU"], ["brussels hoofdstedelijk gewest", "BRU"], ["brussel hoofdstad", "BRU"], ["brussel hoofdstedelijk gewest", "BRU"],
    ["flanders", "VLG"], ["vlaanderen", "VLG"], ["flandre", "VLG"], ["flandern", "VLG"], ["vlaams gewest", "VLG"], ["flemish region", "VLG"], ["region flamande", "VLG"],
    ["wallonia", "WAL"], ["wallonie", "WAL"], ["wallonien", "WAL"], ["waals gewest", "WAL"], ["walloon region", "WAL"], ["region wallonne", "WAL"]]);
/** This many Belgian names in a column, a province's among them, and a shared name beside them is not guessed. */
const BELGIAN_MIN_NAMES = 2;

/**
 * Which names of ONE COLUMN of provinces are left unmatched although the map has a place of that name: Limburg and Luxembourg beside Belgian
 * provinces, which it doesn't draw. A row that names its country is read there, as ever. Says no to every name once the lookup has them.
 */
export function unsureProvinceNames(names: Iterable<string>): (name: string, country?: string | null) => boolean {
    const own = new Set<string>(), regions = new Set<string>(), shared = new Set<string>();
    if (state.lookup && !provinceIdForIsoCode("BE-VAN")) for (const name of names) {
        const bare = bareProvince(name), region = BELGIAN_REGION.get(bare);
        if (BELGIAN_ONLY.has(bare)) own.add(bare);
        else if (region) regions.add(region);
        else if (BELGIAN_SHARED.has(bare)) shared.add(bare.startsWith("lim") ? "limburg" : "luxembourg");
    }
    // Both shared names beside a Belgian province are two more of its ten.
    const belgian = own.size > 0 && (own.size + regions.size >= BELGIAN_MIN_NAMES || shared.size === 2);
    return !belgian ? () => false : (name, country) => !(country && countryIso2(country)) && BELGIAN_SHARED.has(bareProvince(name));
}

/** The provinces a NAME can mean on the map, narrowed by country when given. */
export function provinceIdsForName(name: string | null | undefined, country?: string | null): Set<string> {
    return new Set(admin1CodesForName(name, country).map(provinceIdForAdmin1Code).filter((x): x is string => !!x));
}

/** So many different names have to be clear before they speak for a table: two can share a country by chance. */
const CLEAR_NAMES_MIN = 3;

/**
 * The country the province names of ONE COLUMN share, for the names in it that fit several (Amazonas lies in Brazil, Colombia, Peru and
 * Venezuela), or null. Every name that means one province has to be in it, at least three do, and they outnumber the open ones. An open name
 * that isn't in that country says the column holds another one too, so nothing is settled then. Nor is it where the map doesn't know as many
 * names as it is sure of.
 */
export function countryOfProvinceNames(names: Iterable<{ name: string; country?: string | null }>): string | null {
    if (!state.lookup) return null;
    // Each different one once: a table names the same province on many rows.
    const seen = new Map<string, { name: string; country?: string | null }>();
    for (const n of names) seen.set(n.name + "\u0001" + (n.country ?? ""), n);
    const all = [...seen.values()], unsure = unsureProvinceNames(all.map(n => n.name)), unknown = new Set<string>();
    const clear = new Set<string>(), open = new Map<string, Set<string>>();
    let cc: string | null = null;
    for (const { name, country } of all) {
        if (unsure(name, country)) continue;
        const pids = provinceIdsForName(name, country), key = normalizePlaceName(name);
        if (pids.size > 1) open.set(key, pids);
        if (pids.size === 0) unknown.add(key);
        if (pids.size !== 1) continue;
        const own = [...pids][0].split("-")[0];
        if (cc !== null && cc !== own) return null;
        cc = own;
        clear.add(key);
    }
    if (cc === null || clear.size < CLEAR_NAMES_MIN || clear.size <= open.size || clear.size <= unknown.size) return null;
    for (const pids of open.values()) if (![...pids].some(p => p.split("-")[0] === cc)) return null;
    return cc;
}

/** Shapes since split, whose own name is no division today. A row under that name is the WHOLE beside its parts. Listed, because the name
 *  alone can't say: Congo's Équateur and Ghana's Volta also share a shape with newer divisions, and are themselves still one of them. */
export const SPLIT_SHAPES = new Set(["AO-CCU", "CD-BN", "CD-KA", "CD-KW", "CD-OR", "ET-SN", "GH-BA", "GU-X-guam", "KE-200", "KE-300", "KE-400", "KE-500",
    "KE-600", "KE-700", "KE-800", "MG-X-vatovavy-fitovinany", "MO-M", "MR-NKC", "US-PR"]);

/** True when a place's code ("CD.~KA", the map's own name for a shape) or its ISO 3166-2 code ("CD-KA") means the whole of a shape since split. */
export function isWholeOfSplitShape(code: string | null | undefined, provinceId: string): boolean {
    if (!code || !SPLIT_SHAPES.has(provinceId)) return false;
    return isShapeNameCode(code) || normalizePlaceName(code) === normalizePlaceName(provinceId);
}

/** True for a code that stands for the map's own name of a shape, rather than for a division of today. */
export function isShapeNameCode(code: string): boolean { return /^[A-Z]{2}\.~/.test(code); }

/** How many of today's divisions lie on a shape. */
export function divisionCountOfShape(provinceId: string): number {
    let n = 0;
    state.lookup?.provinceOfCode.forEach((pid, code) => { if (pid === provinceId && !isShapeNameCode(code)) n++; });
    return n;
}

/** The shape a CODE in the data means, in any case: an ISO 3166-2 code as ISO assigns it today, or a province id. Null for
 *  a code the lookup doesn't know, and for one whose area the map doesn't draw. */
export function provinceIdForIsoCode(value: string | null | undefined): string | null {
    if (!state.lookup || !value) return null;
    const pid = state.lookup.shapeOfIso?.get(String(value).trim().toUpperCase());
    return pid !== undefined ? pid || null : knownId(value);
}

/** The name and shapes behind a province id that stands for several whole ones drawn as one area (England), else null. */
export function provinceGroup(provinceId: string | null | undefined): ProvinceGroup | null {
    if (!state.lookup || !provinceId) return null;
    return state.lookup.groupOf?.get(provinceId) ?? null;
}

/** True when a value is a code the map can draw (an ISO 3166-2 code such as "FR-IDF", or a fallback id). */
export function isKnownProvinceId(value: string | null | undefined): boolean {
    return provinceIdForIsoCode(value) !== null;
}

/** The lookup's own spelling of a province id given in any case, or null when it knows no such id. */
function knownId(value: string | null | undefined): string | null {
    if (!state.lookup || !value) return null;
    return state.lookup.idByUpper.get(String(value).trim().toUpperCase()) ?? null;
}

/** A province's center [lon, lat] - population-weighted over its cities, else its largest part's center - where a
 *  bubble map places a row that names the province and no city. Null when the lookup carries none. */
export function provinceCenter(provinceId: string | null | undefined): [number, number] | null {
    if (!state.lookup || !provinceId) return null;
    const id = knownId(provinceId);
    return id ? state.lookup.centers?.get(id) ?? null : null;
}

export type ProvinceValueResult =
    | { status: "resolved"; provinceId: string }
    | { status: "ambiguous"; candidates: number }
    | { status: "unmatched" };

/**
 * One province VALUE - an ISO 3166-2 code, a GeoNames first-level code ("FR.11") or a name in any language the lookup
 * carries - to the province it names. Narrowed first by the row's country, then by the continent the map shows; a
 * name still naming several provinces is "ambiguous" (Punjab, Limburg, Georgia), counted by the caller, never guessed.
 */
export function resolveProvinceValue(value: string | null | undefined, opts: { country?: string | null; region?: GeoRegion | null } = {}): ProvinceValueResult {
    if (!state.lookup || !value) return { status: "unmatched" };
    const raw = String(value).trim();
    if (!raw) return { status: "unmatched" };
    const asId = provinceIdForIsoCode(raw);
    if (asId) return { status: "resolved", provinceId: asId };
    const byCode = state.lookup.provinceOfCode.get(raw.toUpperCase());
    if (byCode) return { status: "resolved", provinceId: byCode };
    let pids = [...new Set(admin1CodesForName(raw, opts.country ?? null).map(provinceIdForAdmin1Code).filter((x): x is string => !!x))];
    if (pids.length > 1 && opts.region) {
        const inRegion = pids.filter(pid => countryRegion(pid.split("-")[0]) === opts.region);
        if (inRegion.length) pids = inRegion;
    }
    if (pids.length === 1) return { status: "resolved", provinceId: pids[0] };
    return pids.length ? { status: "ambiguous", candidates: pids.length } : { status: "unmatched" };
}

