// WHAT A PAGE SHOWS WHERE A CHART STOPPED ITSELF. <BicChart> draws it when the page gives no onInvalidSentinel of its own: the chart's code ran
// and said what the data in front of it lacks, so the reader gets that reason in the chart's place, and nothing breaks the page around it.
// A module of its own, loaded when a chart stops, so a page whose charts all draw downloads none of it.

import { catalogSource, hostText } from "./hostText";
import { isRightToLeft } from "./numberCulture";

/** The sentence in each language the package words; English is at the call site. */
export const STOPPED_TEXT: Readonly<Record<string, string>> = {
    ar: "لا يمكن لهذا المخطط رسم البيانات الحالية: {reason}.",
    cs: "Tento graf nedokáže vykreslit aktuální data: {reason}.",
    da: "Dette diagram kan ikke tegne de aktuelle data: {reason}.",
    de: "Dieses Diagramm kann die aktuellen Daten nicht zeichnen: {reason}.",
    el: "Αυτό το γράφημα δεν μπορεί να σχεδιάσει τα τρέχοντα δεδομένα: {reason}.",
    es: "Este gráfico no puede dibujar los datos actuales: {reason}.",
    fi: "Tämä kaavio ei voi piirtää nykyisiä tietoja: {reason}.",
    fr: "Ce graphique ne peut pas dessiner les données actuelles : {reason}.",
    he: "התרשים הזה לא יכול לשרטט את הנתונים הנוכחיים: {reason}.",
    hi: "यह चार्ट मौजूदा डेटा नहीं बना सकता: {reason}।",
    hr: "Ovaj grafikon ne može prikazati trenutačne podatke: {reason}.",
    hu: "Ez a diagram nem tudja megjeleníteni az aktuális adatokat: {reason}.",
    id: "Bagan ini tidak dapat menggambar data saat ini: {reason}.",
    it: "Questo grafico non può disegnare i dati attuali: {reason}.",
    ja: "このグラフでは現在のデータを描画できません: {reason}。",
    ko: "이 차트로는 현재 데이터를 그릴 수 없습니다: {reason}.",
    nb: "Dette diagrammet kan ikke tegne de gjeldende dataene: {reason}.",
    nl: "Deze grafiek kan de huidige gegevens niet tekenen: {reason}.",
    pl: "Ten wykres nie może narysować bieżących danych: {reason}.",
    pt: "Este gráfico não consegue desenhar os dados atuais: {reason}.",
    ro: "Această diagramă nu poate desena datele actuale: {reason}.",
    ru: "Эта диаграмма не может отобразить текущие данные: {reason}.",
    sk: "Tento graf nedokáže vykresliť aktuálne údaje: {reason}.",
    sv: "Det här diagrammet kan inte rita aktuella data: {reason}.",
    th: "แผนภูมินี้วาดข้อมูลปัจจุบันไม่ได้: {reason}",
    tr: "Bu grafik geçerli verileri çizemiyor: {reason}.",
    uk: "Ця діаграма не може відобразити поточні дані: {reason}.",
    vi: "Biểu đồ này không thể vẽ dữ liệu hiện tại: {reason}.",
    zh: "此图表无法绘制当前数据：{reason}。",
};

/** "This chart can't draw the current data: <reason>." in the reader's language. The reason is the chart's own text. */
export function stoppedText(reason: string, cultureCode?: string | null): { text: string; lang: string } {
    const lang = String(cultureCode ?? "").trim().split(/[-_]/)[0].toLowerCase();
    const own = STOPPED_TEXT[lang];
    const src = own ? catalogSource(lang, { "chart.stopped": own }) : null;
    // The sentence ends itself, so a reason that brings its own full stop doesn't make two.
    return {
        text: hostText(src, "chart.stopped", "This chart can't draw the current data: {reason}.", { reason: reason.trim().replace(/[.\u3002\u0964]+$/, "") }),
        lang: own ? lang : "en",
    };
}

/**
 * Puts the sentence where the chart would be, in the page's own font and color. The next draw clears it with the rest. `own` is the page's
 * wording: its language is the page's, so the element names none and the text itself says which way it reads.
 */
export function showStopped(container: HTMLElement, reason: string, cultureCode?: string | null, own?: string | ((reason: string) => string)): void {
    let worded: string | null = null;
    // A page's function that throws costs its own words, not the message.
    try { worded = typeof own === "function" ? own(reason) : typeof own === "string" ? own.split("{reason}").join(reason) : null; } catch { /* the package's sentence */ }
    if (worded !== null && String(worded).trim() === "") return;
    const { text, lang } = worded === null ? stoppedText(reason, cultureCode) : { text: String(worded), lang: "" };
    const el = container.ownerDocument.createElement("div");
    el.setAttribute("role", "status");
    if (lang) el.setAttribute("lang", lang);
    el.dir = !lang ? "auto" : isRightToLeft(lang) ? "rtl" : "ltr";
    el.className = "bic-chart-stopped";
    el.style.cssText = "box-sizing:border-box;width:100%;max-height:100%;overflow:auto;padding:12px;font:inherit;color:inherit;text-align:start;overflow-wrap:anywhere";
    el.textContent = text;
    container.appendChild(el);
}
