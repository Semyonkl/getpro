"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requestSchema } from "@/lib/validation";
import { getI18n } from "@/lib/i18n/server";

export type RequestState = { error?: string };

export async function createRequest(
  _prev: RequestState,
  formData: FormData
): Promise<RequestState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { dict } = await getI18n();
  const parsed = requestSchema(dict.validation).safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    category: formData.get("category"),
    city: formData.get("city") || undefined,
    address_hint: formData.get("address_hint") || undefined,
    desired_time_from: formData.get("desired_time_from") || undefined,
    desired_time_to: formData.get("desired_time_to") || undefined,
    budget_hint: formData.get("budget_hint") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? dict.validation.checkData };
  }

  const d = parsed.data;
  const { data, error } = await supabase
    .from("requests")
    .insert({
      client_id: user.id,
      title: d.title,
      description: d.description,
      category: d.category,
      city: d.city ?? null,
      address_hint: d.address_hint ?? null,
      desired_time_from: d.desired_time_from || null,
      desired_time_to: d.desired_time_to || null,
      budget_hint: d.budget_hint ?? null,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/requests");
  revalidatePath("/feed");
  redirect(`/requests/${data.id}`);
}

export async function cancelRequest(formData: FormData) {
  const id = formData.get("id") as string;
  const supabase = await createClient();
  await supabase
    .from("requests")
    .update({ status: "cancelled" })
    .eq("id", id)
    .eq("status", "open");
  revalidatePath("/requests");
  revalidatePath(`/requests/${id}`);
}

/** Атомарное принятие предложения через RPC. */
export async function acceptOffer(formData: FormData) {
  const offerId = formData.get("offer_id") as string;
  const requestId = formData.get("request_id") as string;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_offer", {
    p_offer_id: offerId,
  });
  if (error) {
    redirect(`/requests/${requestId}?error=${encodeURIComponent(error.message)}`);
  }
  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/orders");
  redirect(`/orders?created=${data}`);
}
