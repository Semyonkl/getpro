import { describe, it, expect } from "vitest";
import {
  LOCALES,
  DEFAULT_LOCALE,
  COUNTRIES,
  DEFAULT_COUNTRY,
  RTL_LOCALES,
  isRtl,
  dir,
  isLocale,
  isCountry,
  fmt,
  CATEGORY_KEYS,
  CITY_KEYS_BY_COUNTRY,
  ALL_CITY_KEYS,
  COUNTRY_CURRENCY,
  NUMBER_LOCALE,
} from "@/lib/i18n/config";

describe("i18n/config — константы", () => {
  it("язык и страна по умолчанию входят в списки поддерживаемых", () => {
    expect(LOCALES).toContain(DEFAULT_LOCALE);
    expect(COUNTRIES).toContain(DEFAULT_COUNTRY);
  });

  it("для каждой страны задана валюта", () => {
    for (const country of COUNTRIES) {
      expect(COUNTRY_CURRENCY[country]).toMatch(/^[A-Z]{3}$/);
    }
  });

  it("для каждого языка задана BCP-47 локаль", () => {
    for (const locale of LOCALES) {
      expect(NUMBER_LOCALE[locale]).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
    }
  });

  it("список городов каждой страны заканчивается ключом other", () => {
    for (const country of COUNTRIES) {
      const cities = CITY_KEYS_BY_COUNTRY[country];
      expect(cities.at(-1)).toBe("other");
    }
  });

  it("ALL_CITY_KEYS — объединение городов всех стран", () => {
    expect(ALL_CITY_KEYS).toEqual([
      ...CITY_KEYS_BY_COUNTRY.US,
      ...CITY_KEYS_BY_COUNTRY.IL,
    ]);
  });

  it("категории уникальны и включают other", () => {
    expect(new Set(CATEGORY_KEYS).size).toBe(CATEGORY_KEYS.length);
    expect(CATEGORY_KEYS).toContain("other");
  });
});

describe("i18n/config — направление письма", () => {
  it("иврит — RTL, остальные — LTR", () => {
    expect(RTL_LOCALES).toEqual(["he"]);
    expect(isRtl("he")).toBe(true);
    expect(isRtl("en")).toBe(false);
    expect(isRtl("ru")).toBe(false);
  });

  it("dir() возвращает rtl/ltr", () => {
    expect(dir("he")).toBe("rtl");
    expect(dir("en")).toBe("ltr");
    expect(dir("ru")).toBe("ltr");
  });
});

describe("i18n/config — type guards", () => {
  it("isLocale принимает только поддерживаемые языки", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("ru")).toBe(true);
    expect(isLocale("he")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale("EN")).toBe(false);
    expect(isLocale("")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
    expect(isLocale(null)).toBe(false);
  });

  it("isCountry принимает только поддерживаемые страны", () => {
    expect(isCountry("US")).toBe(true);
    expect(isCountry("IL")).toBe(true);
    expect(isCountry("us")).toBe(false);
    expect(isCountry("RU")).toBe(false);
    expect(isCountry(undefined)).toBe(false);
    expect(isCountry(null)).toBe(false);
  });
});

describe("i18n/config — fmt (интерполяция шаблонов)", () => {
  it("подставляет значения по имени плейсхолдера", () => {
    expect(fmt("Hello, {name}!", { name: "Ann" })).toBe("Hello, Ann!");
  });

  it("подставляет несколько плейсхолдеров, в т.ч. числа", () => {
    expect(fmt("{from} → {to}", { from: 1, to: 5 })).toBe("1 → 5");
  });

  it("повторяющийся плейсхолдер заменяется везде", () => {
    expect(fmt("{x}{x}{x}", { x: "a" })).toBe("aaa");
  });

  it("неизвестный плейсхолдер остаётся как есть", () => {
    expect(fmt("Hi {name}", {})).toBe("Hi {name}");
  });

  it("строка без плейсхолдеров возвращается без изменений", () => {
    expect(fmt("plain text", { a: 1 })).toBe("plain text");
  });
});
