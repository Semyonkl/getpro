import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

/** Возвращает текущего пользователя и его профиль (или null). */
export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, profile: null as Profile | null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return { user, profile: (profile as Profile | null) ?? null };
}

/** Требует авторизации. Перенаправляет на /login или /onboarding при необходимости. */
export async function requireProfile(): Promise<Profile> {
  const { user, profile } = await getCurrentUser();
  if (!user) redirect("/login");
  if (!profile || !profile.full_name) redirect("/onboarding");
  return profile;
}
