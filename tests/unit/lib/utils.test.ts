import { describe, it, expect } from "vitest";
import { cn } from "@/lib/utils";

describe("utils — cn (объединение классов)", () => {
  it("склеивает строки классов", () => {
    expect(cn("a", "b")).toBe("a b");
  });

  it("отбрасывает falsy-значения", () => {
    expect(cn("a", false, null, undefined, "", "b")).toBe("a b");
  });

  it("поддерживает условные объекты и массивы (clsx)", () => {
    expect(cn("a", { b: true, c: false }, ["d", "e"])).toBe("a b d e");
  });

  it("разрешает конфликт Tailwind-классов — побеждает последний", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-sm", "text-lg")).toBe("text-lg");
  });

  it("не трогает неконфликтующие классы разных групп", () => {
    expect(cn("px-2", "py-4")).toBe("px-2 py-4");
  });

  it("без аргументов возвращает пустую строку", () => {
    expect(cn()).toBe("");
  });
});
