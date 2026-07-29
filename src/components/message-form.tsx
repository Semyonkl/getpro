"use client";

import { useActionState, useState } from "react";
import { AlertCircle, Info, Send } from "lucide-react";
import { sendMessage, type MessageState } from "@/app/messages/actions";
import {
  MAX_MESSAGE_LENGTH,
  checkMessageBody,
  mentionsContactIntent,
} from "@/lib/messages";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

/**
 * Отправка сообщения. Проверка контактов идёт тем же кодом, что и в server
 * action (и, авторитетно, в триггере БД) — здесь она нужна только для того,
 * чтобы ошибка появилась до отправки.
 */
export function MessageForm({
  conversationId,
  contactsAllowed,
}: {
  conversationId: string;
  contactsAllowed: boolean;
}) {
  const { dict } = useI18n();
  const [state, formAction, pending] = useActionState<MessageState, FormData>(
    sendMessage,
    {}
  );
  // Черновик помнит, при каком счётчике отправок он набран. Успешная отправка
  // двигает счётчик вперёд — черновик становится устаревшим, и поле
  // показывается пустым. Так обходимся без эффекта, чистящего состояние.
  const sentCount = state.sent ?? 0;
  const [draft, setDraft] = useState({ text: "", sent: 0 });
  const text = draft.sent === sentCount ? draft.text : "";

  const trimmed = text.trim();
  const local = trimmed
    ? checkMessageBody(text, dict.validation, { contactsAllowed })
    : null;
  const localError = local && !local.ok ? local.error : undefined;
  const showIntentHint =
    !contactsAllowed && !localError && mentionsContactIntent(text);
  const remaining = MAX_MESSAGE_LENGTH - text.length;

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="conversation_id" value={conversationId} />
      <Textarea
        name="body"
        value={text}
        onChange={(e) => setDraft({ text: e.target.value, sent: sentCount })}
        placeholder={dict.messages.placeholder}
        rows={3}
        aria-invalid={!!localError}
      />

      {(localError || state.error) && (
        <p className="flex items-start gap-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {localError ?? state.error}
        </p>
      )}

      {showIntentHint && (
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          {dict.messages.intentHint}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {remaining < MAX_MESSAGE_LENGTH / 5
            ? fmt(dict.messages.charsLeft, { n: remaining })
            : ""}
        </span>
        <Button type="submit" disabled={pending || !trimmed || !!localError}>
          <Send className="h-4 w-4" />
          {pending ? dict.messages.sending : dict.messages.send}
        </Button>
      </div>
    </form>
  );
}
