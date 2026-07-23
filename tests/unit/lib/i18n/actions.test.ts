import { describe, it, expect, vi, beforeEach } from "vitest";

// --- Моки серверных зависимостей Next ---------------------------------------
const cookieStore = { set: vi.fn() };
const cookies = vi.fn(async () => cookieStore);
const revalidatePath = vi.fn();

vi.mock("next/headers", () => ({ cookies: () => cookies() }));
vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => revalidatePath(...a) }));

import { setLocale, setCountry } from "@/lib/i18n/actions";
import { LOCALE_COOKIE, COUNTRY_COOKIE } from "@/lib/i18n/config";

function form(entries: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("i18n/actions — setLocale", () => {
  it("валидный язык → пишет cookie и ревалидирует layout", async () => {
    await setLocale(form({ locale: "ru" }));
    expect(cookieStore.set).toHaveBeenCalledWith(
      LOCALE_COOKIE,
      "ru",
      expect.objectContaining({ path: "/", sameSite: "lax" })
    );
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("неподдерживаемый язык → ничего не делает", async () => {
    await setLocale(form({ locale: "de" }));
    expect(cookieStore.set).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("отсутствующее поле → ничего не делает", async () => {
    await setLocale(form({}));
    expect(cookieStore.set).not.toHaveBeenCalled();
  });
});

describe("i18n/actions — setCountry", () => {
  it("валидная страна → пишет cookie и ревалидирует", async () => {
    await setCountry(form({ country: "IL" }));
    expect(cookieStore.set).toHaveBeenCalledWith(
      COUNTRY_COOKIE,
      "IL",
      expect.objectContaining({ path: "/" })
    );
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("неподдерживаемая страна → ничего не делает", async () => {
    await setCountry(form({ country: "RU" }));
    expect(cookieStore.set).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("отсутствующее поле → ничего не делает", async () => {
    await setCountry(form({}));
    expect(cookieStore.set).not.toHaveBeenCalled();
  });
});
