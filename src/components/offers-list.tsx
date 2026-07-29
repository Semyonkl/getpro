"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquare, Clock, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Offer, OfferWithSpecialist, PublicProfile } from "@/lib/types";
import { acceptOffer } from "@/app/requests/actions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { RatingStars } from "@/components/ui/rating-stars";
import { EmptyState } from "@/components/ui/empty-state";
import { formatPrice } from "@/lib/i18n/format";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/provider";
import { formatDateTime, isExpired } from "@/lib/dates";

/**
 * Список предложений на заявку (вид заказчика).
 * Новые предложения появляются в реальном времени.
 */
export function OffersList({
  requestId,
  requestOpen,
  initial,
}: {
  requestId: string;
  requestOpen: boolean;
  initial: OfferWithSpecialist[];
}) {
  const { locale, country, dict } = useI18n();
  const [offers, setOffers] = useState<OfferWithSpecialist[]>(initial);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`offers-${requestId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "offers",
          filter: `request_id=eq.${requestId}`,
        },
        async (payload) => {
          const offer = payload.new as Offer;
          // Только публичные данные: контакты специалиста заказчик получит
          // после принятия предложения (см. миграцию 0004).
          const { data: specialist } = await supabase
            .from("public_profiles")
            .select("*")
            .eq("id", offer.specialist_id)
            .single();
          setOffers((prev) =>
            prev.some((o) => o.id === offer.id)
              ? prev
              : [
                  {
                    ...offer,
                    specialist: (specialist as PublicProfile | null) ?? null,
                  },
                  ...prev,
                ]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "offers",
          filter: `request_id=eq.${requestId}`,
        },
        (payload) => {
          const offer = payload.new as Offer;
          setOffers((prev) =>
            prev.map((o) => (o.id === offer.id ? { ...o, ...offer } : o))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [requestId]);

  // Активные предложения — вперёд, дешевле — выше.
  const sorted = [...offers].sort((a, b) => {
    if (a.status !== b.status) return a.status === "active" ? -1 : 1;
    return a.price - b.price;
  });

  if (offers.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title={dict.offersList.emptyTitle}
        description={dict.offersList.emptyDesc}
      />
    );
  }

  return (
    <div className="space-y-3">
      {sorted.map((offer) => {
        const expired = offer.status === "active" && isExpired(offer.valid_until);
        const canAccept = requestOpen && offer.status === "active" && !expired;
        return (
          <Card key={offer.id} className="animate-in">
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <Link
                  href={`/specialists/${offer.specialist_id}`}
                  className="flex items-center gap-3"
                >
                  <Avatar
                    name={offer.specialist?.display_name || "?"}
                    url={offer.specialist?.avatar_url}
                    size={44}
                  />
                  <div>
                    <div className="font-semibold hover:underline">
                      {offer.specialist?.display_name || dict.common.dash}
                    </div>
                    <RatingStars
                      value={offer.specialist?.rating_avg ?? 0}
                      count={offer.specialist?.rating_count ?? 0}
                    />
                  </div>
                </Link>
                <div className="text-end">
                  <div className="text-2xl font-bold">
                    {formatPrice(offer.price, country, locale)}
                  </div>
                  <Badge tone={expired ? "muted" : statusTone(offer.status)}>
                    {expired
                      ? dict.statuses.offer.expired
                      : dict.statuses.offer[offer.status]}
                  </Badge>
                </div>
              </div>

              {offer.message && (
                <p className="text-sm text-muted-foreground">{offer.message}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />{" "}
                  {fmt(dict.offersList.validUntil, {
                    date: formatDateTime(offer.valid_until, locale),
                  })}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {/* Переписка есть у любого предложения; контакты в ней
                      запрещены до принятия (миграция 0006). */}
                  <Link href={`/messages/offer/${offer.id}`}>
                    <Button variant="outline" size="sm">
                      <MessageSquare className="h-4 w-4" />{" "}
                      {dict.messages.openChat}
                    </Button>
                  </Link>
                  {canAccept && (
                    <form action={acceptOffer}>
                      <input type="hidden" name="offer_id" value={offer.id} />
                      <input
                        type="hidden"
                        name="request_id"
                        value={requestId}
                      />
                      <Button size="sm">
                        <CheckCircle2 className="h-4 w-4" />{" "}
                        {dict.offersList.accept}
                      </Button>
                    </form>
                  )}
                  {offer.status === "accepted" && (
                    <Badge tone="success">{dict.offersList.chosen}</Badge>
                  )}
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
