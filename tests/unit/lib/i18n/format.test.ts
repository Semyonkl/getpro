import { describe, it, expect } from "vitest";
import {
  formatPrice,
  currencySymbol,
  cityLabel,
  categoryLabel,
} from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/dictionaries";

const en = getDictionary("en");

describe("i18n/format — formatPrice", () => {
  it("null / undefined → тире", () => {
    expect(formatPrice(null, "US", "en")).toBe("—");
    expect(formatPrice(undefined, "IL", "he")).toBe("—");
  });

  it("0 форматируется как валюта, а не как тире", () => {
    const out = formatPrice(0, "US", "en");
    expect(out).not.toBe("—");
    expect(out).toContain("0");
  });

  it("USD в en-US содержит символ $ и разделители тысяч", () => {
    const out = formatPrice(1500, "US", "en");
    expect(out).toContain("$");
    expect(out).toContain("1,500");
  });

  it("округляет дробную часть (maximumFractionDigits: 0)", () => {
    // 1999.99 не должно показывать копейки
    expect(formatPrice(1999.99, "US", "en")).not.toMatch(/[.,]\d{2}\b/);
  });

  it("ILS содержит символ шекеля", () => {
    const out = formatPrice(1000, "IL", "en");
    expect(out).toContain("₪");
  });
});

describe("i18n/format — currencySymbol", () => {
  it("США → $", () => {
    expect(currencySymbol("US", "en")).toBe("$");
  });

  it("Израиль → ₪", () => {
    expect(currencySymbol("IL", "en")).toBe("₪");
  });
});

describe("i18n/format — cityLabel", () => {
  it("пустое значение → «не указано»", () => {
    expect(cityLabel(en, null)).toBe(en.common.notSpecified);
    expect(cityLabel(en, undefined)).toBe(en.common.notSpecified);
    expect(cityLabel(en, "")).toBe(en.common.notSpecified);
  });

  it("известный ключ → перевод из словаря", () => {
    expect(cityLabel(en, "tel_aviv")).toBe(en.cities.tel_aviv);
    expect(cityLabel(en, "new_york")).toBe(en.cities.new_york);
  });

  it("неизвестный ключ (устаревшее свободное значение) → исходная строка", () => {
    expect(cityLabel(en, "Атлантида")).toBe("Атлантида");
  });
});

describe("i18n/format — categoryLabel", () => {
  it("пустое значение → пустая строка", () => {
    expect(categoryLabel(en, null)).toBe("");
    expect(categoryLabel(en, undefined)).toBe("");
    expect(categoryLabel(en, "")).toBe("");
  });

  it("известный ключ → перевод из словаря", () => {
    expect(categoryLabel(en, "plumber")).toBe(en.categories.plumber);
  });

  it("неизвестный ключ → исходная строка", () => {
    expect(categoryLabel(en, "astrologer")).toBe("astrologer");
  });
});
