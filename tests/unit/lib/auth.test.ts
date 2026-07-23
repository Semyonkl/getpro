import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Profile } from "@/lib/types";

// --- Мок Supabase-клиента ----------------------------------------------------
// Гибкая заглушка: тест задаёт, что вернут auth.getUser() и запрос профиля.
const state: {
  user: { id: string } | null;
  profile: Profile | null;
} = { user: null, profile: null };

const supabase = {
  auth: {
    getUser: vi.fn(async () => ({ data: { user: state.user } })),
  },
  from: vi.fn(() => ({
    select: () => ({
      eq: () => ({
        single: async () => ({ data: state.profile }),
      }),
    }),
  })),
};

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => supabase),
}));

// redirect() в Next прерывает выполнение выбросом — воспроизводим это в моке.
class RedirectError extends Error {
  constructor(public to: string) {
    super(`REDIRECT:${to}`);
  }
}
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new RedirectError(to);
  },
}));

import { getCurrentUser, requireProfile } from "@/lib/auth";

const profile: Profile = {
  id: "u1",
  role: "client",
  full_name: "Ann",
  avatar_url: null,
  phone: null,
  city: null,
  bio: null,
  professions: [],
  rating_avg: 0,
  rating_count: 0,
  created_at: "2026-01-01T00:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  state.user = null;
  state.profile = null;
});

describe("auth — getCurrentUser", () => {
  it("нет пользователя → { user: null, profile: null }", async () => {
    const res = await getCurrentUser();
    expect(res).toEqual({ user: null, profile: null });
  });

  it("есть пользователь и профиль → возвращает оба", async () => {
    state.user = { id: "u1" };
    state.profile = profile;
    const res = await getCurrentUser();
    expect(res.user).toEqual({ id: "u1" });
    expect(res.profile).toEqual(profile);
  });

  it("пользователь без профиля → profile: null", async () => {
    state.user = { id: "u1" };
    state.profile = null;
    const res = await getCurrentUser();
    expect(res.user).toEqual({ id: "u1" });
    expect(res.profile).toBeNull();
  });
});

describe("auth — requireProfile", () => {
  it("без пользователя → редирект на /login", async () => {
    await expect(requireProfile()).rejects.toThrow("REDIRECT:/login");
  });

  it("пользователь без профиля → редирект на /onboarding", async () => {
    state.user = { id: "u1" };
    state.profile = null;
    await expect(requireProfile()).rejects.toThrow("REDIRECT:/onboarding");
  });

  it("профиль без full_name → редирект на /onboarding", async () => {
    state.user = { id: "u1" };
    state.profile = { ...profile, full_name: "" };
    await expect(requireProfile()).rejects.toThrow("REDIRECT:/onboarding");
  });

  it("полноценный профиль → возвращает профиль без редиректа", async () => {
    state.user = { id: "u1" };
    state.profile = profile;
    await expect(requireProfile()).resolves.toEqual(profile);
  });
});
