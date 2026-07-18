"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquare, Clock, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Offer, OfferWithSpecialist, Profile } from "@/lib/types";
import { acceptOffer } from "@/app/requests/actions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { RatingStars } from "@/components/ui/rating-stars";
import { EmptyState } from "@/components/ui/empty-state";
import { OFFER_STATUS_LABELS } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";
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
          const { data: specialist } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", offer.specialist_id)
            .single();
          if (!specialist) return;
          setOffers((prev) =>
            prev.some((o) => o.id === offer.id)
              ? prev
              : [{ ...offer, specialist: specialist as Profile }, ...prev]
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
        title="Предложений пока нет"
        description="Как только специалист откликнется, предложение появится здесь автоматически."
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
                    name={offer.specialist.full_name}
                    url={offer.specialist.avatar_url}
                    size={44}
                  />
                  <div>
                    <div className="font-semibold hover:underline">
                      {offer.specialist.full_name}
                    </div>
                    <RatingStars
                      value={offer.specialist.rating_avg}
                      count={offer.specialist.rating_count}
                    />
                  </div>
                </Link>
                <div className="text-right">
                  <div className="text-2xl font-bold">
                    {formatPrice(offer.price)}
                  </div>
                  <Badge tone={expired ? "muted" : statusTone(offer.status)}>
                    {expired ? "Истекло" : OFFER_STATUS_LABELS[offer.status]}
                  </Badge>
                </div>
              </div>

              {offer.message && (
                <p className="text-sm text-muted-foreground">{offer.message}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" /> действует до{" "}
                  {formatDateTime(offer.valid_until)}
                </span>
                {canAccept && (
                  <form action={acceptOffer}>
                    <input type="hidden" name="offer_id" value={offer.id} />
                    <input
                      type="hidden"
                      name="request_id"
                      value={requestId}
                    />
                    <Button size="sm">
                      <CheckCircle2 className="h-4 w-4" /> Выбрать это
                      предложение
                    </Button>
                  </form>
                )}
                {offer.status === "accepted" && (
                  <Badge tone="success">Вы выбрали этого специалиста</Badge>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
