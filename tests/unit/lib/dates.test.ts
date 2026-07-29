import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  formatDateTime,
  formatDate,
  formatTime,
  isSameDayISO,
  fromNow,
  isExpired,
  formatTimeWindow,
} from "@/lib/dates";
import { getDictionary } from "@/lib/i18n/dictionaries";

const en = getDictionary("en");

// Дата без таймзоны трактуется как локальное время — HH:mm стабильно
// независимо от TZ окружения, где запускаются тесты.
const LOCAL = "2026-03-15T14:30:00";

describe("dates — formatDateTime", () => {
  it("пустое значение → тире", () => {
    expect(formatDateTime(null, "en")).toBe("—");
    expect(formatDateTime(undefined, "en")).toBe("—");
    expect(formatDateTime("", "en")).toBe("—");
  });

  it("форматирует дату и время (en)", () => {
    expect(formatDateTime(LOCAL, "en")).toBe("15 Mar 2026, 14:30");
  });

  it("использует локаль языка для названия месяца", () => {
    // ru и he дают отличное от en название месяца
    expect(formatDateTime(LOCAL, "ru")).not.toBe(formatDateTime(LOCAL, "en"));
    expect(formatDateTime(LOCAL, "ru")).toContain("2026");
    expect(formatDateTime(LOCAL, "ru")).toContain("14:30");
  });
});

describe("dates — formatDate", () => {
  it("пустое значение → тире", () => {
    expect(formatDate(null, "en")).toBe("—");
  });

  it("форматирует дату без времени (en)", () => {
    expect(formatDate(LOCAL, "en")).toBe("15 Mar 2026");
  });
});

describe("dates — formatTime", () => {
  it("пустое значение → тире", () => {
    expect(formatTime(null, "en")).toBe("—");
    expect(formatTime(undefined, "en")).toBe("—");
    expect(formatTime("", "en")).toBe("—");
  });

  it("только время, 24 часа", () => {
    expect(formatTime(LOCAL, "en")).toBe("14:30");
    expect(formatTime(LOCAL, "he")).toBe("14:30");
  });
});

describe("dates — isSameDayISO", () => {
  it("один день в разное время → true", () => {
    expect(isSameDayISO("2026-03-15T00:30:00", "2026-03-15T23:30:00")).toBe(
      true
    );
  });

  it("соседние дни → false", () => {
    expect(isSameDayISO("2026-03-15T23:59:00", "2026-03-16T00:01:00")).toBe(
      false
    );
  });
});

describe("dates — isExpired", () => {
  it("пустое значение → false", () => {
    expect(isExpired(null)).toBe(false);
    expect(isExpired(undefined)).toBe(false);
    expect(isExpired("")).toBe(false);
  });

  it("прошедшая дата → true", () => {
    expect(isExpired("2000-01-01T00:00:00Z")).toBe(true);
  });

  it("будущая дата → false", () => {
    expect(isExpired("2999-01-01T00:00:00Z")).toBe(false);
  });
});

describe("dates — fromNow", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-15T12:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("прошедшее время получает суффикс «ago» (en)", () => {
    expect(fromNow("2026-03-15T10:00:00Z", "en")).toContain("ago");
  });

  it("будущее время получает префикс «in» (en)", () => {
    expect(fromNow("2026-03-15T14:00:00Z", "en")).toMatch(/^in /);
  });
});

describe("dates — formatTimeWindow", () => {
  const from = "2026-03-15T09:00:00";
  const to = "2026-03-15T18:00:00";

  it("нет границ → «любое время»", () => {
    expect(formatTimeWindow(null, null, "en", en)).toBe(en.dates.anyTime);
  });

  it("обе границы → диапазон через тире", () => {
    const out = formatTimeWindow(from, to, "en", en);
    expect(out).toBe(
      `${formatDateTime(from, "en")} — ${formatDateTime(to, "en")}`
    );
  });

  it("только начало → «from {date}»", () => {
    const out = formatTimeWindow(from, null, "en", en);
    expect(out).toBe(`from ${formatDateTime(from, "en")}`);
  });

  it("только конец → «until {date}»", () => {
    const out = formatTimeWindow(null, to, "en", en);
    expect(out).toBe(`until ${formatDateTime(to, "en")}`);
  });
});
