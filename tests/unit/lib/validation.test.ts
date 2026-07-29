import { describe, it, expect } from "vitest";
import {
  loginSchema,
  registerSchema,
  onboardingSchema,
  requestSchema,
  offerSchema,
  reviewSchema,
} from "@/lib/validation";
import { V } from "../../helpers/validation-dict";

// Достаёт первое сообщение об ошибке по конкретному полю.
function errorFor(
  result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } },
  field: string
): string | undefined {
  if (result.success) return undefined;
  return result.error?.issues.find((i) => i.path[0] === field)?.message;
}

describe("validation — loginSchema", () => {
  const schema = loginSchema(V);

  it("принимает валидные данные", () => {
    expect(schema.safeParse({ email: "a@b.com", password: "secret" }).success).toBe(true);
  });

  it("отклоняет некорректный email с сообщением из словаря", () => {
    const r = schema.safeParse({ email: "not-an-email", password: "secret" });
    expect(errorFor(r, "email")).toBe(V.invalidEmail);
  });

  it("отклоняет короткий пароль (< 6)", () => {
    const r = schema.safeParse({ email: "a@b.com", password: "123" });
    expect(errorFor(r, "password")).toBe(V.minPassword);
  });

  it("пароль ровно из 6 символов допустим (граница)", () => {
    expect(schema.safeParse({ email: "a@b.com", password: "123456" }).success).toBe(true);
  });
});

describe("validation — registerSchema", () => {
  const schema = registerSchema(V);

  it("наследует правила login и требует имя", () => {
    const r = schema.safeParse({ email: "a@b.com", password: "secret", full_name: "A" });
    expect(errorFor(r, "full_name")).toBe(V.enterName);
  });

  it("принимает полностью валидные данные", () => {
    const r = schema.safeParse({ email: "a@b.com", password: "secret", full_name: "Ann" });
    expect(r.success).toBe(true);
  });
});

describe("validation — onboardingSchema", () => {
  const schema = onboardingSchema(V);

  it("минимально валидный ввод: роль + имя", () => {
    expect(schema.safeParse({ role: "client", full_name: "Ann" }).success).toBe(true);
  });

  it("отклоняет неизвестную роль", () => {
    expect(schema.safeParse({ role: "admin", full_name: "Ann" }).success).toBe(false);
  });

  it("принимает известные ключи профессий", () => {
    const r = schema.safeParse({
      role: "specialist",
      full_name: "Ann",
      professions: ["plumber", "electrician"],
    });
    expect(r.success).toBe(true);
  });

  it("отклоняет неизвестный ключ профессии", () => {
    const r = schema.safeParse({
      role: "specialist",
      full_name: "Ann",
      professions: ["astrologer"],
    });
    expect(r.success).toBe(false);
  });
});

describe("validation — requestSchema", () => {
  const schema = requestSchema(V);
  const base = {
    title: "Fix the sink",
    description: "The kitchen sink is leaking badly",
    category: "plumber",
  };

  it("принимает валидную заявку", () => {
    expect(schema.safeParse(base).success).toBe(true);
  });

  it("короткий заголовок (< 4) отклоняется", () => {
    const r = schema.safeParse({ ...base, title: "Fix" });
    expect(errorFor(r, "title")).toBe(V.titleMin);
  });

  it("короткое описание (< 10) отклоняется", () => {
    const r = schema.safeParse({ ...base, description: "short" });
    expect(errorFor(r, "description")).toBe(V.descriptionMin);
  });

  it("неизвестная категория отклоняется", () => {
    expect(schema.safeParse({ ...base, category: "astrologer" }).success).toBe(false);
  });

  it("budget_hint приводится из строки к числу", () => {
    const r = schema.safeParse({ ...base, budget_hint: "500" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.budget_hint).toBe(500);
  });

  it("отрицательный бюджет отклоняется", () => {
    expect(schema.safeParse({ ...base, budget_hint: "-1" }).success).toBe(false);
  });

  // Заявку видит каждый подходящий специалист: контакты в тексте сделали бы
  // запрет в переписке бессмысленным (миграция 0006).
  it("телефон в описании отклоняется", () => {
    const r = schema.safeParse({
      ...base,
      description: "Течёт кран, звоните 050-123-4567",
    });
    expect(errorFor(r, "description")).toBe(V.contactsInText);
  });

  it("мессенджер в заголовке отклоняется", () => {
    const r = schema.safeParse({ ...base, title: "Кран, пишите в вотсап" });
    expect(errorFor(r, "title")).toBe(V.contactsInText);
  });

  it("адрес с номером дома остаётся допустимым", () => {
    const r = schema.safeParse({
      ...base,
      address_hint: "Ротшильд 15, кв. 4",
    });
    expect(r.success).toBe(true);
  });
});

describe("validation — offerSchema", () => {
  const schema = offerSchema(V);

  it("принимает валидное предложение", () => {
    const r = schema.safeParse({ price: "1000", valid_until: "2026-03-20" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.price).toBe(1000);
  });

  it("отрицательная цена → сообщение из словаря", () => {
    const r = schema.safeParse({ price: "-5", valid_until: "2026-03-20" });
    expect(errorFor(r, "price")).toBe(V.priceNegative);
  });

  it("пустой срок действия → сообщение из словаря", () => {
    const r = schema.safeParse({ price: "100", valid_until: "" });
    expect(errorFor(r, "valid_until")).toBe(V.validUntilRequired);
  });

  it("слишком длинное сообщение (> 1000) отклоняется", () => {
    const r = schema.safeParse({
      price: "100",
      valid_until: "2026-03-20",
      message: "x".repeat(1001),
    });
    expect(r.success).toBe(false);
  });

  it("контакты в комментарии к предложению отклоняются", () => {
    const r = schema.safeParse({
      price: "100",
      valid_until: "2026-03-20",
      message: "Пишите на ivan@example.com",
    });
    expect(errorFor(r, "message")).toBe(V.contactsInText);
  });

  it("обычный комментарий проходит", () => {
    const r = schema.safeParse({
      price: "100",
      valid_until: "2026-03-20",
      message: "Могу начать завтра утром, материалы мои",
    });
    expect(r.success).toBe(true);
  });
});

describe("validation — reviewSchema", () => {
  const schema = reviewSchema();

  it("принимает рейтинг в диапазоне 1..5", () => {
    expect(schema.safeParse({ rating: "5" }).success).toBe(true);
    expect(schema.safeParse({ rating: 1 }).success).toBe(true);
  });

  it("отклоняет рейтинг вне диапазона", () => {
    expect(schema.safeParse({ rating: 0 }).success).toBe(false);
    expect(schema.safeParse({ rating: 6 }).success).toBe(false);
  });

  it("приводит строковый рейтинг к числу", () => {
    const r = schema.safeParse({ rating: "4" });
    if (r.success) expect(r.data.rating).toBe(4);
  });
});
