// WHOSE NUMBER IS IT? The names of columns that hold the number of one person, account or document, read for ONE purpose:
// deciding that the column's own values stay with the data.
//
// This is wider than isIdentifierName on purpose, and separate from it. That test also decides how a column is charted, so a
// name it wrongly claims costs the reader a chart. A name wrongly claimed here costs five sample values.
//
// A CATEGORY AND A MEASURE ALIKE. A customer number is as much somebody's when a host binds it as a value, sums it over one
// row each, or gives it no role and it is inferred to be a measure. A COUNT of them is not one: `Count of Customer No`.
//
// The VALUES cannot answer the question. Any five digits read as a ZIP code, any six that start 19 or 20 and end 01 to 12
// read as a year and month, and "one letter plus digits" is a machine or an employee. So a place or a calendar is let
// through because its NAME says so, or because every value is a real day.

import { nameWords } from "./nameReader";
import { ZIP_NAME_TOKENS, COUNTY_NAME_TOKENS } from "./geoDetector";
import { DATE_LEVEL_NAMES } from "./vocab/dateLevels";
import { foldNumerals } from "./numberText";

const NUMBER_WORDS: ReadonlySet<string> = new Set(["number", "no", "nr", "num", "nbr", "nº", "n°"]);

/** Said before a number word, these make it one person's, account's or document's: `Customer No`, `Invoice Number`. */
const RECORD_OWNER_WORDS: ReadonlySet<string> = new Set([
    // people
    "customer", "cust", "client", "patient", "employee", "emp", "staff", "worker", "personnel", "payroll", "member",
    "person", "student", "user", "guest", "tenant", "donor", "applicant", "candidate", "participant", "subject", "driver",
    "subscriber", "beneficiary", "supplier", "vendor", "badge",
    // accounts and official numbers
    "account", "acct", "card", "bank", "loan", "policy", "insurance", "tax", "vat", "nhs", "social", "security", "national",
    "license", "licence", "registration", "passport", "phone", "telephone", "tel", "mobile", "cell", "fax",
    // documents
    "record", "file", "case", "claim", "contract", "order", "po", "invoice", "inv", "bill", "receipt", "ticket", "booking",
    "reservation", "payment", "transaction", "check", "cheque", "document", "doc", "reference", "ref", "confirmation",
]);

/** These are a person's or an account's number with no number word beside them. */
const RECORD_NUMBER_WORDS: ReadonlySet<string> = new Set([
    "mrn", "ssn", "nino", "nif", "nie", "dni", "cpf", "cnpj", "pesel", "bsn", "ein", "npi", "iban", "passport", "matricule",
    "policy", "phone", "telephone", "mobile", "fax",
]);

/** Does the column's name say its values are the numbers of particular people, accounts or documents? */
export function namesARecordNumber(name: string): boolean {
    // `Order #` and `Order#` say number with the sign, which the name reader keeps as a letter of the word.
    const words = nameWords((name ?? "").replace(/#/g, " no "));
    if (words.length === 0) return false;
    const last = words[words.length - 1];
    if (RECORD_NUMBER_WORDS.has(last)) return true;
    return NUMBER_WORDS.has(last) && words.length > 1 && RECORD_OWNER_WORDS.has(words[words.length - 2]);
}

/** One person, said with no number word beside it. A column called `Employee` holds a name, a code or a number, and each is
 *  that person's. One person only: `Employees` is how many. A customer or a client is as often a company, whose short code
 *  names a series in a chart, so those two need a number word beside them. */
const PERSON_WORDS: ReadonlySet<string> = new Set([
    "patient", "employee", "staff", "worker", "member", "person", "student", "guest", "tenant", "donor", "applicant",
    "candidate", "participant", "beneficiary",
]);

/** Does the column's name end in the word for one person: `Employee`, `Assigned Patient`? */
export function namesAPerson(name: string): boolean {
    const words = nameWords(name ?? "");
    return words.length > 0 && PERSON_WORDS.has(words[words.length - 1]);
}

/** Words that say "this column is a code" and not a code OF what. A ZIP word is left out: it is the what. */
const CODE_WORDS: ReadonlySet<string> = new Set([...NUMBER_WORDS, "id", "ids", "key", "code", "codes"]);

/** What the code is OF: the last word that is not itself a code word. `Customer ZIP Code` is a ZIP; `Parish Member ID` is a
 *  member and not a parish, which is why any place word anywhere in the name is not enough. */
function codedThing(name: string): string | null {
    const words = nameWords(name ?? "");
    let i = words.length - 1;
    while (i >= 0 && CODE_WORDS.has(words[i])) i--;
    return i >= 0 ? words[i] : null;
}

const CALENDAR_WORDS: ReadonlySet<string> = new Set([
    "date", "datetime", "time", "hour", "day", "weekday", "week", "wk", "month", "quarter", "qtr", "semester", "period",
    "year", "yr", "fy", "yearmonth", "monthyear", "yyyymm", "yyyymmdd",
]);

/** `DateKey`, `Period Code`, `Week ID`, `Código Mes`: a code of the calendar. */
export function namesACalendarCode(name: string): boolean {
    const thing = codedThing(name);
    return thing !== null && (CALENDAR_WORDS.has(thing) || Object.prototype.hasOwnProperty.call(DATE_LEVEL_NAMES, thing));
}

/** `ZipCode`, `Postal Code`, `County FIPS`: a place's own code. */
export function namesAPlaceCode(name: string): boolean {
    const thing = codedThing(name);
    return thing !== null && (ZIP_NAME_TOKENS.has(thing) || COUNTY_NAME_TOKENS.has(thing) || thing === "postalcode");
}

/** Does this day exist, in a year from 1900 to 2099? */
function isARealDay(y: number, mo: number, d: number): boolean {
    if (y < 1900 || y > 2099) return false;
    const day = new Date(Date.UTC(y, mo - 1, d));
    return day.getUTCMonth() === mo - 1 && day.getUTCDate() === d;
}

/** Is EVERY value a real day written as eight digits (20240131)? A column of those is a calendar under any name, and in any
 *  language. Every value is read, and the day has to exist, because one that does not makes it a run of numbers. */
export function everyValueIsADay(values: Iterable<string>): boolean {
    let n = 0;
    for (const raw of values) {
        const m = /^((?:19|20)\d{2})(\d{2})(\d{2})$/.exec(String(raw ?? "").trim());
        if (!m) return false;
        if (!isARealDay(Number(m[1]), Number(m[2]), Number(m[3]))) return false;
        n++;
    }
    return n >= 2;
}

// A LONG NUMBER IS SOMEBODY'S, WHATEVER THE COLUMN IS CALLED. A local phone number has seven digits; account, customer and
// tax numbers have more. A machine, a week, a size or a five-digit ZIP code has fewer.
const LONG_NUMBER_DIGITS = 7;

/** Seven digits or more anywhere in the value, with or without marks between them: `5550101234`, `555-0101`, `10001-1234`. */
export function holdsALongNumber(value: string): boolean {
    return (value.match(/\p{Nd}/gu) ?? []).length >= LONG_NUMBER_DIGITS;
}

/** Nothing but seven digits or more, a leading plus allowed. `1,234,567` and `$1234567` are written as amounts and are not. */
export function isABareLongNumber(value: string): boolean {
    return /^\+?\d{7,}$/.test(foldNumerals(value.trim()));
}

/** Seven digits or more with nothing but spaces between them: `555 010 1234`. In a language that groups thousands with a space
 *  this is also how an amount is written, so it is asked only where the answer costs a range. */
export function isASpacedLongNumber(value: string): boolean {
    return /^\+?\d[\d\s]*$/.test(foldNumerals(value.trim())) && holdsALongNumber(value);
}

/** The lowest rounded down and the highest rounded up to one leading digit (30147, 48211 -> 30000, 50000). A range that says
 *  how many digits the numbers have and is nobody's number. The lowest keeps its count of digits. */
export function boundsToOneDigit(low: number, high: number): [number, number] {
    const toward = (v: number, up: boolean): number => {
        if (v === 0 || !Number.isFinite(v)) return v;
        const size = Math.abs(v);
        let unit = Math.pow(10, Math.floor(Math.log10(size)));
        if (unit > size) unit /= 10;                       // a logarithm that landed one power high
        else if (unit * 10 <= size) unit *= 10;            // or one low
        const lead = size / unit;
        // Up for a positive highest and a negative lowest, which are the ends away from zero.
        const digits = up === v > 0 ? Math.ceil(lead) : Math.floor(lead);
        return Math.sign(v) * Number((digits * unit).toPrecision(2));
    };
    return [toward(low, false), toward(high, true)];
}

/** Four numbers with dots between them, or the `::` of a shortened IPv6 address (`2001::1`). Tested apart from the digit
 *  count, because `10.0.0.10` has only six. */
export function holdsAnIpAddress(value: string): boolean {
    return value.includes("::") || /(?:^|[^\d.])\d{1,3}(?:\.\d{1,3}){3}(?![\d.])/.test(foldNumerals(value));
}

const YEAR_FIRST_DAY = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/;
const YEAR_LAST_DAY = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4})$/;

/** Is the value one real day from 1900 to 2099, written with digits: `20240131`, `2024-01-31`, `31.01.2024`, `1/31/2024`? With
 *  the year last, either order of day and month is accepted. */
export function isACalendarDay(value: string): boolean {
    const s = foldNumerals(value.trim());
    const compact = /^(\d{4})(\d{2})(\d{2})$/.exec(s);
    if (compact) return isARealDay(Number(compact[1]), Number(compact[2]), Number(compact[3]));
    const first = YEAR_FIRST_DAY.exec(s);
    if (first) return isARealDay(Number(first[1]), Number(first[3]), Number(first[4]));
    const last = YEAR_LAST_DAY.exec(s);
    if (!last) return false;
    const [a, b, y] = [Number(last[1]), Number(last[3]), Number(last[4])];
    return isARealDay(y, a, b) || isARealDay(y, b, a);
}

/** Two years from 1900 to 2099, the second later than the first: a school or fiscal year (`2024/2025`), a decade
 *  (`1990-1999`). It has eight digits and is a span of time. */
export function isASpanOfYears(value: string): boolean {
    const m = /^((?:19|20)\d{2})[-/\u2013]((?:19|20)\d{2})$/.exec(foldNumerals(value.trim()));
    return m !== null && Number(m[2]) > Number(m[1]);
}
