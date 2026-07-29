"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { loadThreadContext } from "@/lib/supabase/threads";
import {
  canWriteInStage,
  checkMessageBody,
  contactsAllowedInStage,
} from "@/lib/messages";
import type { Conversation } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";

export type MessageState = {
  error?: string;
  /** Счётчик успешных отправок: по его изменению форма чистит поле. */
  sent?: number;
};

export async function sendMessage(
  prev: MessageState,
  formData: FormData
): Promise<MessageState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { dict } = await getI18n();
  const conversationId = formData.get("conversation_id") as string;

  // RLS отдаёт диалог только его сторонам — отдельная проверка не нужна.
  const { data: convData } = await supabase
    .from("conversations")
    .select("id, request_id, specialist_id, client_id")
    .eq("id", conversationId)
    .maybeSingle();
  const conv = convData as Pick<
    Conversation,
    "id" | "request_id" | "specialist_id" | "client_id"
  > | null;
  if (!conv) return { ...prev, error: dict.validation.checkData };

  const { stage } = await loadThreadContext(
    supabase,
    conv.request_id,
    conv.specialist_id
  );
  if (!canWriteInStage(stage)) {
    return { ...prev, error: dict.validation.messageThreadClosed };
  }

  // Та же проверка, что и в форме; авторитетная — триггер в БД (0006).
  const checked = checkMessageBody(
    formData.get("body") as string,
    dict.validation,
    { contactsAllowed: contactsAllowedInStage(stage) }
  );
  if (!checked.ok) return { ...prev, error: checked.error };

  const { error } = await supabase.from("messages").insert({
    conversation_id: conv.id,
    sender_id: user.id,
    body: checked.body,
  });

  if (error) {
    // Коды поднимает триггер messages_guard (миграция 0006).
    if (error.code === "GP002") {
      return { ...prev, error: dict.validation.messageContacts };
    }
    if (error.code === "GP001") {
      return { ...prev, error: dict.validation.messageThreadClosed };
    }
    return { ...prev, error: error.message };
  }

  revalidatePath(`/messages/${conv.id}`);
  revalidatePath("/messages");
  return { sent: (prev.sent ?? 0) + 1 };
}
