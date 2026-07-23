import { describe, it, expect } from "vitest";
import { detectLocale, detectCountry } from "@/lib/i18n/detect";

describe("i18n/detect — detectLocale", () => {
  it("возвращает язык по умолчанию (en) при пустом заголовке", () => {
    expect(detectLocale(null)).toBe("en");
    expect(detectLocale(undefined)).toBe("en");
    expect(detectLocale("")).toBe("en");
  });

  it("выбирает первый поддерживаемый язык", () => {
    expect(detectLocale("ru-RU,ru;q=0.9")).toBe("ru");
    expect(detectLocale("he-IL")).toBe("he");
    expect(detectLocale("en-US,en;q=0.8")).toBe("en");
  });

  it("учитывает вес q при выборе языка", () => {
    // en имеет более высокий приоритет, хотя идёт вторым
    expect(detectLocale("fr;q=0.2,en;q=0.9")).toBe("en");
    // ru перевешивает he
    expect(detectLocale("he;q=0.3,ru;q=0.7")).toBe("ru");
  });

  it("пропускает неподдерживаемые языки и берёт следующий подходящий", () => {
    expect(detectLocale("de,fr,ru")).toBe("ru");
  });

  it("возвращает en, если ни один язык не поддерживается", () => {
    expect(detectLocale("de-DE,fr-FR")).toBe("en");
  });

  it("нечувствителен к регистру и извлекает базовый код языка", () => {
    expect(detectLocale("RU-ru")).toBe("ru");
    expect(detectLocale("HE")).toBe("he");
  });
});

describe("i18n/detect — detectCountry", () => {
  it("geo-заголовок имеет приоритет над Accept-Language", () => {
    expect(detectCountry("IL", "en-US")).toBe("IL");
    expect(detectCountry("US", "he-IL")).toBe("US");
  });

  it("geo-заголовок нечувствителен к регистру", () => {
    expect(detectCountry("il", null)).toBe("IL");
    expect(detectCountry("us", null)).toBe("US");
  });

  it("неподдерживаемый geo игнорируется — фолбэк на Accept-Language", () => {
    expect(detectCountry("DE", "he-IL")).toBe("IL");
  });

  it("определяет страну по региону из Accept-Language", () => {
    expect(detectCountry(null, "en-US")).toBe("US");
    expect(detectCountry(null, "ru-IL")).toBe("IL");
  });

  it("иврит без региона → Израиль", () => {
    expect(detectCountry(null, "he")).toBe("IL");
    expect(detectCountry(null, "he;q=0.9")).toBe("IL");
  });

  it("возвращает страну по умолчанию (US), когда ничего не подошло", () => {
    expect(detectCountry(null, null)).toBe("US");
    expect(detectCountry(undefined, undefined)).toBe("US");
    expect(detectCountry("DE", "fr-FR")).toBe("US");
  });

  it("первый поддерживаемый регион в списке побеждает", () => {
    expect(detectCountry(null, "fr-FR,en-US,he-IL")).toBe("US");
  });
});
