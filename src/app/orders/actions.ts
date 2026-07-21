"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { reviewSchema } from "@/lib/validation";
import { getI18n } from "@/lib/i18n/server";

export type ReviewState = { error?: string; success?: boolean };

/** Завершение заказа заказчиком (RPC complete_order). */
export async function completeOrder(formData: FormData) {
  const orderId = formData.get("order_id") as string;
  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_order", {
    p_order_id: orderId,
  });
  if (error) {
    redirect(`/orders?error=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/orders");
  redirect("/orders");
}

/** Оставить отзыв о специалисте по завершённому заказу. */
export async function createReview(
  _prev: ReviewState,
  formData: FormData
): Promise<ReviewState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { dict } = await getI18n();
  const orderId = formData.get("order_id") as string;
  const specialistId = formData.get("specialist_id") as string;

  const parsed = reviewSchema().safeParse({
    rating: formData.get("rating"),
    comment: formData.get("comment") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? dict.validation.checkData };
  }

  const { error } = await supabase.from("reviews").insert({
    order_id: orderId,
    author_id: user.id,
    target_specialist_id: specialistId,
    rating: parsed.data.rating,
    comment: parsed.data.comment ?? "",
  });

  if (error) {
    if (error.code === "23505") {
      return { error: dict.validation.reviewDuplicate };
    }
    return { error: error.message };
  }

  revalidatePath("/orders");
  return { success: true };
}
