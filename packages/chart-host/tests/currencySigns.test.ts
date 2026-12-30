import { describe, expect, it } from "vitest";
import { excelNumberFormat } from "../src/exportTable";
import { formatSourceNumber } from "../src/sourceNumberFormat";

describe("a currency sign a report writes in brackets", () => {
    const net = (n: number, format: string) => formatSourceNumber(n, { format, dialect: "dotnet", culture: "en-US" });
    it("shows on the selection card, on its side and with its space", () => {
        expect(net(1234.5, "#,##0.00\\ [$€-407]")).toBe("1,234.50 €");
        expect(net(1234.5, "[$R$-416] #,##0.00")).toBe("R$ 1,234.50");
        expect(net(1234.5, "[$₹-4009]#,##0.00")).toBe("₹1,234.50");
        expect(net(-1234.5, "#,##0.00 [$kr-41D];(#,##0.00 [$kr-41D])")).toBe("(1,234.50 kr)");
        expect(net(1234, "[$EUR] #,##0")).toBe("EUR 1,234");
    });
    it("any other bracket is still not read", () => {
        for (const f of ["[$-409]#,##0", "[Red]#,##0", "[>5]0", "[$€-407 #,##0"]) expect(net(1234, f), f).toBeNull();
    });
});

describe("the exported table's format", () => {
    const code = (modelFormat: string) => excelNumberFormat({ modelFormat }, [1]);
    it("keeps every currency sign, whole and on its side", () => {
        expect(code("₹#,##0")).toBe('"₹"#,##0');
        expect(code("#,##0 ₽")).toBe('#,##0"₽"');
        expect(code("R$ #,##0")).toBe('"R$"#,##0');
        expect(code("AUD$ #,##0")).toBe('"AUD$"#,##0');
        expect(code('"R$" #,##0')).toBe('"R$"#,##0');
        expect(code("#,##0 [$kr-41D]")).toBe('#,##0"kr"');
        expect(code("$#,##0")).toBe('"$"#,##0');
    });
});
