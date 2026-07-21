"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { onboardingSchema } from "@/lib/validation";
import { getI18n } from "@/lib/i18n/server";

export type ProfileState = { error?: string; success?: boolean };

export async function saveProfile(
  _prev: ProfileState,
  formData: FormData
): Promise<ProfileState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { dict } = await getI18n();
  const parsed = onboardingSchema(dict.validation).safeParse({
    role: formData.get("role"),
    full_name: formData.get("full_name"),
    city: formData.get("city") || undefined,
    phone: formData.get("phone") || undefined,
    bio: formData.get("bio") || undefined,
    professions: formData.getAll("professions").filter(Boolean),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? dict.validation.checkData };
  }

  const { role, full_name, city, phone, bio, professions } = parsed.data;
  const { error } = await supabase
    .from("profiles")
    .update({
      role,
      full_name,
      city: city ?? null,
      phone: phone ?? null,
      bio: bio ?? null,
      professions: professions ?? [],
    })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

export async function completeOnboarding(
  _prev: ProfileState,
  formData: FormData
): Promise<ProfileState> {
  const result = await saveProfile(_prev, formData);
  if (result.error) return result;
  redirect("/dashboard");
}
