import { describe, it, expect } from "vitest";
import {
  isSpecialistRole,
  isClientRole,
  canServeCategory,
  serviceableCategories,
} from "@/lib/skills";
import { CATEGORY_KEYS } from "@/lib/i18n/config";

describe("skills — isSpecialistRole", () => {
  it("специалист и «оба» могут откликаться", () => {
    expect(isSpecialistRole("specialist")).toBe(true);
    expect(isSpecialistRole("both")).toBe(true);
  });

  it("чистый заказчик — не может", () => {
    expect(isSpecialistRole("client")).toBe(false);
  });

  it("отсутствующая роль — не может", () => {
    expect(isSpecialistRole(null)).toBe(false);
    expect(isSpecialistRole(undefined)).toBe(false);
  });
});

describe("skills — isClientRole", () => {
  it("заказчик и «оба» могут публиковать заявки", () => {
    expect(isClientRole("client")).toBe(true);
    expect(isClientRole("both")).toBe(true);
  });

  it("чистый специалист — не может", () => {
    expect(isClientRole("specialist")).toBe(false);
  });

  it("отсутствующая роль — не может", () => {
    expect(isClientRole(null)).toBe(false);
    expect(isClientRole(undefined)).toBe(false);
  });
});

describe("skills — canServeCategory", () => {
  it("категория входит в профессии → доступна", () => {
    expect(canServeCategory(["plumber", "handyman"], "handyman")).toBe(true);
  });

  it("чужая категория → недоступна (сантехник не видит уборку)", () => {
    expect(canServeCategory(["plumber"], "cleaning")).toBe(false);
  });

  it("пустой список профессий не подходит ни к одной заявке", () => {
    expect(canServeCategory([], "plumber")).toBe(false);
    expect(canServeCategory(null, "plumber")).toBe(false);
    expect(canServeCategory(undefined, "plumber")).toBe(false);
  });

  it("пустая категория → недоступна", () => {
    expect(canServeCategory(["plumber"], null)).toBe(false);
    expect(canServeCategory(["plumber"], undefined)).toBe(false);
    expect(canServeCategory(["plumber"], "")).toBe(false);
  });

  it("сравнение точное, без частичных совпадений", () => {
    expect(canServeCategory(["plumber"], "plumb")).toBe(false);
    expect(canServeCategory(["appliance_repair"], "repair")).toBe(false);
  });
});

describe("skills — serviceableCategories", () => {
  it("возвращает пересечение со справочником", () => {
    expect(serviceableCategories(["cleaning", "plumber"])).toEqual([
      "plumber",
      "cleaning",
    ]);
  });

  it("сохраняет канонический порядок CATEGORY_KEYS, а не порядок профиля", () => {
    const out = serviceableCategories(["other", "electrician", "plumber"]);
    expect(out).toEqual(["plumber", "electrician", "other"]);
  });

  it("отбрасывает неизвестные (устаревшие) значения из профиля", () => {
    expect(serviceableCategories(["Сантехник", "astrologer", "tiler"])).toEqual([
      "tiler",
    ]);
  });

  it("пустой / отсутствующий список → пустой массив", () => {
    expect(serviceableCategories([])).toEqual([]);
    expect(serviceableCategories(null)).toEqual([]);
    expect(serviceableCategories(undefined)).toEqual([]);
  });

  it("все профессии → весь справочник", () => {
    expect(serviceableCategories([...CATEGORY_KEYS])).toEqual([
      ...CATEGORY_KEYS,
    ]);
  });

  it("не пропускает дубликаты сверх одного вхождения на категорию", () => {
    expect(serviceableCategories(["plumber", "plumber"])).toEqual(["plumber"]);
  });
});
