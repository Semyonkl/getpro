"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { offerSchema } from "@/lib/validation";
import { canServeCategory, isSpecialistRole } from "@/lib/skills";
import type { Profile } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";

export type OfferState = { error?: string; success?: boolean };

export async function createOffer(
  _prev: OfferState,
  formData: FormData
): Promise<OfferState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { dict } = await getI18n();
  const requestId = formData.get("request_id") as string;
  const parsed = offerSchema(dict.validation).safeParse({
    price: formData.get("price"),
    message: formData.get("message") || undefined,
    valid_until: formData.get("valid_until"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? dict.validation.checkData };
  }

  // Откликаться можно только по своей профессии. RLS не пустит и так
  // (can_serve_request), но сообщение об ошибке должно быть человеческим.
  const [{ data: profileData }, { data: requestData }] = await Promise.all([
    supabase.from("profiles").select("role, professions").eq("id", user.id).single(),
    supabase.from("requests").select("category").eq("id", requestId).single(),
  ]);
  const me = profileData as Pick<Profile, "role" | "professions"> | null;
  const category = (requestData as { category: string } | null)?.category;

  if (!isSpecialistRole(me?.role)) {
    return { error: dict.validation.notSpecialist };
  }
  if (!canServeCategory(me?.professions, category)) {
    return { error: dict.validation.categoryNotServed };
  }

  const { error } = await supabase.from("offers").insert({
    request_id: requestId,
    specialist_id: user.id,
    price: parsed.data.price,
    message: parsed.data.message ?? "",
    valid_until: parsed.data.valid_until,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: dict.validation.offerDuplicate };
    }
    return { error: error.message };
  }

  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/offers");
  return { success: true };
}
