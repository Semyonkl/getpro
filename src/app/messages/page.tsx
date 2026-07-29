import Link from "next/link";
import { MessagesSquare } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadThreadStages } from "@/lib/supabase/threads";
import { hasUnread } from "@/lib/messages";
import { isSpecialistRole } from "@/lib/skills";
import type { Conversation, PublicProfile, Request } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { categoryLabel } from "@/lib/i18n/format";
import { fromNow } from "@/lib/dates";

type ConversationRow = Conversation & {
  request: Pick<Request, "id" | "title" | "category" | "status"> | null;
};

export default async function MessagesPage() {
  const profile = await requireProfile();
  const { locale, dict } = await getI18n();
  const supabase = await createClient();

  // RLS сама ограничит выборку сторонами диалога; .or() нужен, чтобы
  // не тянуть чужие строки по индексу.
  const { data } = await supabase
    .from("conversations")
    .select("*, request:requests(id, title, category, status)")
    .or(`client_id.eq.${profile.id},specialist_id.eq.${profile.id}`)
    .order("last_message_at", { ascending: false, nullsFirst: false });

  const conversations = (data as ConversationRow[] | null) ?? [];

  // Собеседник — из public_profiles: до принятия предложения его настоящее
  // имя и телефон недоступны (правило 0004).
  const peerIds = [
    ...new Set(
      conversations.map((c) =>
        c.client_id === profile.id ? c.specialist_id : c.client_id
      )
    ),
  ];
  const peers = new Map<string, PublicProfile>();
  if (peerIds.length > 0) {
    const { data: peersData } = await supabase
      .from("public_profiles")
      .select("*")
      .in("id", peerIds);
    for (const peer of (peersData as PublicProfile[] | null) ?? []) {
      peers.set(peer.id, peer);
    }
  }

  const stages = await loadThreadStages(supabase, conversations);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold">{dict.messages.title}</h1>

      {conversations.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title={dict.messages.emptyTitle}
          description={dict.messages.emptyDesc}
          action={
            isSpecialistRole(profile.role) ? (
              <Link href="/feed">
                <Button>{dict.messages.emptyActionSpecialist}</Button>
              </Link>
            ) : (
              <Link href="/requests">
                <Button>{dict.messages.emptyActionClient}</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {conversations.map((c) => {
            const asClient = c.client_id === profile.id;
            const peer = peers.get(asClient ? c.specialist_id : c.client_id);
            const stage = stages.get(c.id) ?? "closed";
            const unread = hasUnread(c, profile.id);

            return (
              <Link key={c.id} href={`/messages/${c.id}`} className="block">
                <Card className="animate-in transition-colors hover:border-primary/40">
                  <CardContent className="flex items-center gap-3">
                    <Avatar
                      name={peer?.display_name || "?"}
                      url={peer?.avatar_url}
                      size={44}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-semibold">
                          {peer?.display_name ||
                            (asClient
                              ? dict.messages.peerSpecialist
                              : dict.messages.peerClient)}
                        </span>
                        {unread && (
                          <Badge tone="primary">{dict.messages.unread}</Badge>
                        )}
                      </div>
                      <p className="truncate text-sm text-muted-foreground">
                        {c.request
                          ? fmt(dict.messages.aboutRequest, {
                              title: c.request.title,
                            })
                          : dict.messages.requestDeleted}
                      </p>
                      {c.request && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {categoryLabel(dict, c.request.category)}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <Badge
                        tone={
                          stage === "order"
                            ? "success"
                            : stage === "pre_order"
                              ? "primary"
                              : "muted"
                        }
                      >
                        {dict.messages.stage[stage]}
                      </Badge>
                      {c.last_message_at && (
                        <span className="text-xs text-muted-foreground">
                          {fromNow(c.last_message_at, locale)}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
