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

import { nameWords, foldName } from "./nameReader";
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
    "license", "licence", "registration", "passport", "phone", "telephone", "tel", "tlf", "mobile", "mob", "cell", "fax",
    // documents
    "record", "file", "case", "claim", "contract", "order", "po", "invoice", "inv", "bill", "receipt", "ticket", "booking",
    "reservation", "payment", "transaction", "check", "cheque", "document", "doc", "reference", "ref", "confirmation",
]);

/** These are a person's or an account's number with no number word beside them, and also things a measure is split by:
 *  `Sessions Mobile`, `Calls by Phone`. */
const NUMBER_OR_CHANNEL_WORDS: ReadonlySet<string> = new Set(["policy", "phone", "telephone", "mobile", "fax"]);

/** These are a person's or an account's number with no number word beside them. */
const RECORD_NUMBER_WORDS: ReadonlySet<string> = new Set([
    "mrn", "ssn", "nino", "nif", "nie", "dni", "cpf", "cnpj", "pesel", "bsn", "ein", "npi", "iban", "passport", "matricule",
    // one word in Finnish and Hungarian: a customer's, a phone's, an account's and an invoice's number
    "asiakasnumero", "puhelinnumero", "tilinumero", "laskunumero", "ugyfelszam", "telefonszam", "szamlaszam",
    ...NUMBER_OR_CHANNEL_WORDS,
]);

/** Phone in other languages, folded, read as a name's last word (`Kunde Telefon`). */
const PHONE_WORDS: ReadonlySet<string> = new Set([
    "telefon", "telefoon", "telefono", "telefone", "telephone", "telepon", "puhelin", "matkapuhelin", "movil", "celular", "cellulare",
    "handy", "mobil", "mobiel", "mobiltelefon", "komorka", "tlf", "tel", "mob", "cellphone", "whatsapp", "телефон", "мобильныи", "τηλεφωνο", "هاتف", "الهاتف", "טלפון", "फोन", "โทรศัพท์", "전화", "电话", "電話", "手机", "携帯電話",
].map(w => foldName(w)));

/** The ones a language puts first (`Teléfono del cliente`, `Телефон клиента`). A German `Telefon Umsatz` is an amount, and `Tel` is
 *  also the start of a city. */
const PHONE_WORDS_FIRST: ReadonlySet<string> = new Set([
    "telefono", "telefone", "telephone", "telepon", "movil", "celular", "cellulare", "телефон", "τηλεφωνο", "هاتف", "الهاتف", "טלפון",
].map(w => foldName(w)));
const saysPhone = (words: readonly string[]): boolean => PHONE_WORDS.has(words[words.length - 1]) || PHONE_WORDS_FIRST.has(words[0]);

/** `N° client`, `Número de cliente`, `Numero fattura`: the number word first and the owner after it, in one. The owner in the
 *  plural is a count (`Número de clientes`), and vocab/identifierWords.ts reads the languages whose number word is never one. */
const NUMBER_FIRST = new RegExp("^(?:n|no|nº|nr|num|numero) (?:(?:de|du|da|do|del|della|dell|di|d|la|le|l) )*(?:" + [
    "client", "cliente", "compte", "cuenta", "conta", "conto", "patient", "paciente", "paziente", "employe", "empleado", "empregado",
    "dipendente", "facture", "factura", "fatura", "fattura", "commande", "pedido", "ordine", "contrat", "contrato", "contratto",
    "police", "poliza", "apolice", "polizza", "carte", "tarjeta", "cartao", "dossier", "expediente", "telephone", "telefono",
    "telefone",
].join("|") + ")$");

/** A name's words, with the marks folded away: `Téléphone` is `telephone`. `WhatsApp` is one word, not an app. */
const foldedWords = (name: string): string[] => nameWords(foldName(name ?? "").replace(/whatsapp/gi, "whatsapp"));

/** Does the column's name say its values are the numbers of particular people, accounts or documents? */
export function namesARecordNumber(name: string): boolean {
    // `Order #` and `Order#` say number with the sign, which the name reader keeps as a letter of the word.
    const words = foldedWords((name ?? "").replace(/#/g, " no "));
    if (words.length === 0) return false;
    const last = words[words.length - 1];
    if (RECORD_NUMBER_WORDS.has(last) || saysPhone(words)) return true;
    if (NUMBER_WORDS.has(last) && words.length > 1 && RECORD_OWNER_WORDS.has(words[words.length - 2])) return true;
    return NUMBER_FIRST.test(words.join(" ").replace(/['\u2019]/g, " "));
}

/** Does the name end in a bare word that is as often a channel or a product as it is a number: `Mobile`, `Sales Phone`,
 *  `Premium Policy`? Its values, its role and the columns beside it then decide (IndexedText.isSomebodysNumber). */
export function namesANumberOrAChannel(name: string): boolean {
    const words = foldedWords(name);
    return words.length > 0 && (NUMBER_OR_CHANNEL_WORDS.has(words[words.length - 1]) || saysPhone(words));
}

// A DATE OF BIRTH IS ONE PERSON'S, as their number is: with a town or a job beside it, it says who they are. The year alone does
// not, and it is what a chart of ages needs, so the year is what leaves. The name decides, and only for a column of dates.
const BIRTH_WORDS: ReadonlySet<string> = new Set([
    "birth", "birthdate", "birthdates", "birthday", "birthdays", "bday", "bdays", "dob", "dobs", "born", "geburtsdatum", "geburtstag", "geburt", "geboren", "naissance", "nacimiento", "nascimento",
    "nascita", "geboortedatum", "geboorte", "verjaardag", "fodelsedatum", "fodelsedag", "fodselsdato", "fodselsdag", "fødselsdato", "fødselsdag",
    "syntymaaika", "syntymapaiva", "urodzenia", "narozeni", "narodenia", "rodenja", "rodjenja", "rođenja", "szuletesi", "szuletesnap", "nasterii", "dogum",
    "lahir", "рождения", "народження", "γεννησης", "לידה", "الميلاد", "जन्म", "जन्मतिथि", "วันเกิด", "生年月日", "誕生日", "出生日期", "生日", "생년월일", "생일",
].map(w => foldName(w).toLowerCase()));

/** `Birthday Campaign Start`, `Birthday Party Booking`: the date of something held for birthdays. The event has to follow the word, and
 *  only `birthday` takes one: `Party Birthday`, `Third Party DOB` and `Booking Passenger Date of Birth` are a person's, and so is a
 *  name that says birth twice (`Birthday Event Attendee Birthday`). */
const BIRTHDAY_EVENT = /(?:birthday|bday)s?[\s_-]*(?:campaign|party|booking|start|tour|event|offer|promotion)s?(?![a-z])/i;

/** Does the name say the column holds dates of birth: `Date of Birth`, `DOB`, `PatientBirthDate`, `Geburtsdatum`? */
export function namesABirthDate(name: string): boolean {
    const said = foldedWords(name).filter(w => BIRTH_WORDS.has(w)).length;
    return said > 1 || (said === 1 && !BIRTHDAY_EVENT.test(name.replace(/([a-z])([A-Z])/g, "$1 $2")));
}

/** Text with a whole date in it: two or more numbers that are not all years (`1984-03-12`, `12 March 84`), or eight digits that are a
 *  day. A year, a month of a year in words, and a range of years (`1980-1989`) are not one person's date. */
export function textHoldsADate(value: string): boolean {
    const numbers = foldNumerals(String(value ?? "")).match(/\d+/g) ?? [];
    return numbers.length > 1 ? numbers.some(n => n.length !== 4) : numbers.length === 1 && isACalendarDay(numbers[0]);
}

/** Channels that are nobody's number: a numeric column named for one says the table is split by channel, so the `Mobile` beside a
 *  `Desktop` is an amount. The words above are left out: `Phone` and `Fax` side by side are a contact list. */
const OTHER_CHANNEL_WORDS: ReadonlySet<string> = new Set([
    "desktop", "web", "website", "online", "app", "email", "chat", "sms", "tv", "radio", "print", "social",
]);
/** Channels that also have a number of their own, as a store in a directory or a laptop in a list of equipment does. */
const NUMBERED_CHANNEL_WORDS: ReadonlySet<string> = new Set(["store", "branch", "kiosk", "tablet", "laptop"]);

/** Does `other` say that `name` is one channel of several? A channel with a number of its own says so only when the two names start
 *  the same way: `Sales Store` beside `Sales Phone`, and not `Store` beside `Phone`. */
export function namesAnotherChannel(other: string, name: string): boolean {
    const a = foldedWords(other), b = foldedWords(name), last = a.pop() ?? "";
    b.pop();
    return OTHER_CHANNEL_WORDS.has(last) || (NUMBERED_CHANNEL_WORDS.has(last) && a.length > 0 && a.join(" ") === b.join(" "));
}

/** An amount for each of something: `Orders per Customer No`. */
export function namesARate(name: string): boolean {
    return nameWords(name ?? "").indexOf("per") > 0;
}

/** An amount split by a channel: `Calls by Phone`. Its values still decide, because `Contact by Phone` can hold the phone number, and
 *  any other `by` says who did it: `Created by Employee No`. */
export function namesASplitByChannel(name: string): boolean {
    const words = nameWords(name ?? ""), n = words.length;
    return n > 2 && words[n - 2] === "by" && NUMBER_OR_CHANNEL_WORDS.has(words[n - 1]);
}

/** One person, said with no number word beside it. A column called `Employee` holds a name, a code or a number, and each is
 *  that person's. One person only: `Employees` and `Staff` are how many. A customer or a client is as often a company, whose
 *  short code names a series in a chart, so those two need a number word beside them. */
const PERSON_WORDS: ReadonlySet<string> = new Set([
    "patient", "employee", "worker", "member", "person", "student", "guest", "tenant", "donor", "applicant",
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

/** Nothing but seven digits or more, a leading plus allowed, and the `.0` that an export adds to a whole number. `1,234,567`,
 *  `$1234567` and `1234567.00` are written as amounts and are not. */
export function isABareLongNumber(value: string): boolean {
    return /^\+?\d{7,}(?:[.,]0)?$/.test(foldNumerals(value.trim()));
}

/** A whole number however it is written: `30147`, `-1`, `30147.0`, `30,147`, `30.147`. */
export function isAWholeNumber(value: string): boolean {
    return /^[-+]?(?:\d+(?:[.,]0)?|\d{1,3}(?:[.,'\u2019\s]\d{3})+)$/.test(foldNumerals(value.trim()));
}

// Nine digits, because most phone numbers with an area code and most tax numbers have at least that many.
const OFFICIAL_NUMBER_DIGITS = 9;

/** Are these a run of official numbers, whatever the column is called and in any language? Whole, nine digits or more, and all
 *  the same length, where amounts of that size differ in length or are round. A 0 or a -1 for an unknown row is passed over. */
export function areOfficialNumbers(values: Iterable<string>): boolean {
    let length = 0, n = 0, round = true;
    for (const raw of values) {
        const v = foldNumerals(String(raw).trim());
        if (/^-?\d$/.test(v)) continue;
        if (!/^\d+$/.test(v) || v.length < OFFICIAL_NUMBER_DIGITS || (length !== 0 && v.length !== length)) return false;
        length = v.length;
        if (!v.endsWith("00")) round = false;
        n++;
    }
    return n >= 2 && !round;
}

/** Does a numbered list's label ("1 - Draft") carry a number that is somebody's? Either the list number itself, which past
 *  three digits is not a place in a list unless it is a year (`30147 - Ada Marlow`), or a long one after it (`1 - (555) 010-1234`).
 *  A day or a school year after it is not one. */
export function aListLabelHoldsANumber(label: string): boolean {
    const m = /^\s*(\p{Nd}+)\s*[.)-]\s*(.*)$/su.exec(label);
    if (!m) return holdsALongNumber(label);
    if (m[1].length > 3 && !/^(?:19|20)\d{2}$/.test(foldNumerals(m[1]))) return true;
    return holdsALongNumber(m[2].replace(/\S+/gu, w => isACalendarDay(w) || isASpanOfYears(w) ? "" : w));
}

/** Are at least half of the values bare long numbers? Half, so that a 0 or a -1 for an unknown row does not decide it. */
export function mostlyLongNumbers(values: Iterable<string>): boolean {
    let n = 0, long = 0;
    for (const v of values) {
        n++;
        if (isABareLongNumber(String(v))) long++;
    }
    return n > 0 && long * 2 >= n;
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
