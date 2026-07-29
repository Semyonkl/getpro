"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Message } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate, formatTime, isSameDayISO } from "@/lib/dates";

/**
 * Лента сообщений диалога. Новые приходят по realtime — включая наши
 * собственные, поэтому оптимистичной вставки здесь нет.
 *
 * Отметка о прочтении ставится через RPC `mark_thread_read`: RLS работает
 * по строкам, а не по колонкам, и напрямую править своё поле нельзя (0006).
 */
export function MessageThread({
  conversationId,
  viewerId,
  initial,
}: {
  conversationId: string;
  viewerId: string;
  initial: Message[];
}) {
  const { locale, dict } = useI18n();
  const [messages, setMessages] = useState<Message[]>(initial);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const markRead = () =>
      void supabase.rpc("mark_thread_read", {
        p_conversation_id: conversationId,
      });

    markRead();

    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const message = payload.new as Message;
          setMessages((prev) =>
            prev.some((m) => m.id === message.id) ? prev : [...prev, message]
          );
          // Диалог открыт — входящее сразу считается прочитанным.
          if (message.sender_id !== viewerId) markRead();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, viewerId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  if (messages.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title={dict.messages.noMessagesTitle}
        description={dict.messages.noMessagesDesc}
      />
    );
  }

  return (
    <div className="space-y-3">
      {messages.map((message, i) => {
        const mine = message.sender_id === viewerId;
        const prev = messages[i - 1];
        const newDay =
          !prev || !isSameDayISO(prev.created_at, message.created_at);

        return (
          <div key={message.id}>
            {newDay && (
              <div className="my-4 text-center text-xs text-muted-foreground">
                {formatDate(message.created_at, locale)}
              </div>
            )}
            <div
              className={cn(
                "flex w-full",
                mine ? "justify-end" : "justify-start"
              )}
            >
              <div
                className={cn(
                  "max-w-[80%] rounded-2xl px-4 py-2 text-sm shadow-sm",
                  mine
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                )}
              >
                <p className="whitespace-pre-line break-words leading-relaxed">
                  {message.body}
                </p>
                <span
                  className={cn(
                    "mt-1 block text-[11px]",
                    mine ? "text-primary-foreground/70" : "text-muted-foreground"
                  )}
                >
                  {formatTime(message.created_at, locale)}
                </span>
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
