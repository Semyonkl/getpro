import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Conversation, Offer } from "@/lib/types";

/**
 * Переход в переписку по предложению. Диалог 1:1 с предложением (обе таблицы
 * уникальны по паре «заявка + специалист»), поэтому ссылку можно построить,
 * зная только id предложения — в том числе из карточек, приходящих по realtime,
 * где id диалога неизвестен.
 *
 * Обе выборки закрыты RLS: чужое предложение и чужой диалог дадут 404.
 */
export default async function ThreadByOfferPage({
  params,
}: {
  params: Promise<{ offerId: string }>;
}) {
  const { offerId } = await params;
  const supabase = await createClient();

  const { data: offerData } = await supabase
    .from("offers")
    .select("request_id, specialist_id")
    .eq("id", offerId)
    .maybeSingle();
  const offer = offerData as Pick<
    Offer,
    "request_id" | "specialist_id"
  > | null;
  if (!offer) notFound();

  const { data: convData } = await supabase
    .from("conversations")
    .select("id")
    .eq("request_id", offer.request_id)
    .eq("specialist_id", offer.specialist_id)
    .maybeSingle();
  const conversation = convData as Pick<Conversation, "id"> | null;
  if (!conversation) notFound();

  redirect(`/messages/${conversation.id}`);
}
