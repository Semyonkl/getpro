import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Info, Lock, Package, Phone, ShieldCheck } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadThreadContext } from "@/lib/supabase/threads";
import { canWriteInStage, contactsAllowedInStage } from "@/lib/messages";
import type {
  Conversation,
  Message,
  Profile,
  PublicProfile,
} from "@/lib/types";
import { MessageThread } from "@/components/message-thread";
import { MessageForm } from "@/components/message-form";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { formatPrice, categoryLabel } from "@/lib/i18n/format";

export default async function ThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireProfile();
  const { locale, country, dict } = await getI18n();
  const supabase = await createClient();

  // Диалог отдаётся RLS только его сторонам — постороннему прилетит 404.
  const { data: convData } = await supabase
    .from("conversations")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!convData) notFound();
  const conv = convData as Conversation;

  const asClient = conv.client_id === profile.id;
  const peerId = asClient ? conv.specialist_id : conv.client_id;
  const { request, offer, order, stage } = await loadThreadContext(
    supabase,
    conv.request_id,
    conv.specialist_id
  );
  const contactsOpen = contactsAllowedInStage(stage);

  // На стадии заказа контакты уже раскрыты (0004) — можно читать profiles.
  // До этого доступно только public_profiles с маскированным именем.
  let peerName = asClient
    ? dict.messages.peerSpecialist
    : dict.messages.peerClient;
  let peerAvatar: string | null = null;
  let peerPhone: string | null = null;

  if (contactsOpen) {
    const { data } = await supabase
      .from("profiles")
      .select("full_name, avatar_url, phone")
      .eq("id", peerId)
      .maybeSingle();
    const peer = data as Pick<
      Profile,
      "full_name" | "avatar_url" | "phone"
    > | null;
    if (peer) {
      peerName = peer.full_name || peerName;
      peerAvatar = peer.avatar_url;
      peerPhone = peer.phone;
    }
  } else {
    const { data } = await supabase
      .from("public_profiles")
      .select("display_name, avatar_url")
      .eq("id", peerId)
      .maybeSingle();
    const peer = data as Pick<
      PublicProfile,
      "display_name" | "avatar_url"
    > | null;
    if (peer) {
      peerName = peer.display_name || peerName;
      peerAvatar = peer.avatar_url;
    }
  }

  const { data: messagesData } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });
  const messages = (messagesData as Message[] | null) ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        href="/messages"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> {dict.messages.title}
      </Link>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Avatar name={peerName} url={peerAvatar} size={44} />
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{peerName}</div>
            <div className="text-xs text-muted-foreground">
              {asClient
                ? dict.messages.peerSpecialist
                : dict.messages.peerClient}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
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
            {offer && (
              <span className="text-sm font-bold">
                {formatPrice(offer.price, country, locale)}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {request && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <Badge tone="primary">{categoryLabel(dict, request.category)}</Badge>
          <Link
            href={`/requests/${request.id}`}
            className="font-medium hover:underline"
          >
            {fmt(dict.messages.aboutRequest, { title: request.title })}
          </Link>
        </div>
      )}

      {/* Правило приватности зависит от стадии диалога (миграция 0006). */}
      {stage === "pre_order" && (
        <p className="mt-4 flex items-start gap-2 rounded-lg border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          {dict.messages.privacyNotice}
        </p>
      )}

      {stage === "order" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/30 bg-success/10 p-3 text-sm">
          <span className="flex items-start gap-2 text-success">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            {dict.messages.contactsOpenNotice}
          </span>
          <span className="flex items-center gap-3">
            {peerPhone && (
              <a
                href={`tel:${peerPhone}`}
                className="inline-flex items-center gap-1 font-medium hover:underline"
              >
                <Phone className="h-3.5 w-3.5" />
                {peerPhone}
              </a>
            )}
            {order && (
              <Link href="/orders">
                <Button variant="outline" size="sm">
                  <Package className="h-4 w-4" /> {dict.messages.goToOrder}
                </Button>
              </Link>
            )}
          </span>
        </div>
      )}

      {stage === "closed" && (
        <p className="mt-4 flex items-start gap-2 rounded-lg border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          {dict.messages.closedNotice}
        </p>
      )}

      <div className="mt-6">
        <MessageThread
          conversationId={conv.id}
          viewerId={profile.id}
          initial={messages}
        />
      </div>

      {canWriteInStage(stage) && (
        <div className="mt-6">
          <MessageForm
            conversationId={conv.id}
            contactsAllowed={contactsOpen}
          />
        </div>
      )}
    </div>
  );
}
