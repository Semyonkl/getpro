import { describe, it, expect } from "vitest";
import { getDictionary } from "@/lib/i18n/dictionaries";
import {
  LOCALES,
  CATEGORY_KEYS,
  ALL_CITY_KEYS,
  type Locale,
} from "@/lib/i18n/config";

// Рекурсивно собирает пути всех листовых ключей объекта ("a.b.c").
function leafPaths(obj: unknown, prefix = ""): string[] {
  if (obj === null || typeof obj !== "object") return [prefix];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    leafPaths(v, prefix ? `${prefix}.${k}` : k)
  );
}

const en = getDictionary("en");

describe("i18n/dictionaries — getDictionary", () => {
  it("возвращает словарь для каждого поддерживаемого языка", () => {
    for (const locale of LOCALES) {
      expect(getDictionary(locale)).toBeTypeOf("object");
      expect(getDictionary(locale).common.appName).toBe("GetPro");
    }
  });
});

describe("i18n/dictionaries — соответствие структуры между языками", () => {
  const enPaths = new Set(leafPaths(en));

  for (const locale of LOCALES) {
    it(`словарь «${locale}» имеет ровно те же ключи, что и en`, () => {
      const paths = new Set(leafPaths(getDictionary(locale)));
      const missing = [...enPaths].filter((p) => !paths.has(p));
      const extra = [...paths].filter((p) => !enPaths.has(p));
      expect({ missing, extra }).toEqual({ missing: [], extra: [] });
    });
  }
});

describe("i18n/dictionaries — полнота справочников", () => {
  const locales: Locale[] = [...LOCALES];

  it.each(locales)("«%s»: переведены все категории", (locale) => {
    const dict = getDictionary(locale) as unknown as {
      categories: Record<string, string>;
    };
    for (const key of CATEGORY_KEYS) {
      expect(dict.categories[key]).toBeTruthy();
    }
  });

  it.each(locales)("«%s»: переведены все города", (locale) => {
    const dict = getDictionary(locale) as unknown as {
      cities: Record<string, string>;
    };
    for (const key of ALL_CITY_KEYS) {
      expect(dict.cities[key]).toBeTruthy();
    }
  });

  it.each(locales)("«%s»: указаны названия языков и стран", (locale) => {
    const dict = getDictionary(locale);
    expect(dict.language.en).toBeTruthy();
    expect(dict.language.ru).toBeTruthy();
    expect(dict.language.he).toBeTruthy();
    expect(dict.country.US).toBeTruthy();
    expect(dict.country.IL).toBeTruthy();
  });
});
