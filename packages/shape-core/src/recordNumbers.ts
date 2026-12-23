// WHOSE NUMBER IS IT? The names of columns that hold the number of one person, account or document, read for ONE purpose:
// deciding that the column's own values stay with the data.
//
// This is wider than isIdentifierName on purpose, and separate from it. That test also decides how a column is charted, so a
// name it wrongly claims costs the reader a chart. A name wrongly claimed here costs five sample values.
//
// IT REACHES A CATEGORY ONLY. A plain number column called `Customer No` that no host has given a role is inferred to be a
// measure, and a measure's lowest, highest, median and quantiles still ship. The names isIdentifierName knows are never
// inferred to be measures.
//
// The VALUES cannot answer the question. Any five digits read as a ZIP code, any six that start 19 or 20 and end 01 to 12
// read as a year and month, and "one letter plus digits" is a machine or an employee. So a place or a calendar is let
// through because its NAME says so, or because every value is a real day.

import { nameWords } from "./nameReader";
import { ZIP_NAME_TOKENS, COUNTY_NAME_TOKENS } from "./geoDetector";
import { DATE_LEVEL_NAMES } from "./vocab/dateLevels";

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

/** Is EVERY value a real day written as eight digits (20240131)? A column of those is a calendar under any name, and in any
 *  language. Every value is read, and the day has to exist, because one that does not makes it a run of numbers. */
export function everyValueIsADay(values: Iterable<string>): boolean {
    let n = 0;
    for (const raw of values) {
        const m = /^((?:19|20)\d{2})(\d{2})(\d{2})$/.exec(String(raw ?? "").trim());
        if (!m) return false;
        const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
        const day = new Date(Date.UTC(y, mo - 1, d));
        if (day.getUTCMonth() !== mo - 1 || day.getUTCDate() !== d) return false;
        n++;
    }
    return n >= 2;
}
