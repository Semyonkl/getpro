import Link from "next/link";
import { HandCoins, Clock } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Offer, Request } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { formatPrice } from "@/lib/i18n/format";
import { formatDateTime, isExpired } from "@/lib/dates";

type OfferRow = Offer & { request: Request | null };

export default async function MyOffersPage() {
  const profile = await requireProfile();
  const { locale, country, dict } = await getI18n();
  const supabase = await createClient();

  const { data } = await supabase
    .from("offers")
    .select("*, request:requests(*)")
    .eq("specialist_id", profile.id)
    .order("created_at", { ascending: false });

  const offers = (data as OfferRow[] | null) ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold">{dict.offers.myTitle}</h1>

      {offers.length === 0 ? (
        <EmptyState
          icon={HandCoins}
          title={dict.offers.emptyTitle}
          description={dict.offers.emptyDesc}
          action={
            <Link href="/feed">
              <Button>{dict.offers.emptyAction}</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {offers.map((o) => {
            const expired = o.status === "active" && isExpired(o.valid_until);
            return (
              <Card key={o.id} className="animate-in">
                <CardContent className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    {o.request ? (
                      <Link
                        href={`/requests/${o.request.id}`}
                        className="font-semibold hover:underline"
                      >
                        {o.request.title}
                      </Link>
                    ) : (
                      <span className="font-semibold text-muted-foreground">
                        {dict.offers.requestDeleted}
                      </span>
                    )}
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />{" "}
                      {fmt(dict.offers.validUntilShort, {
                        date: formatDateTime(o.valid_until, locale),
                      })}
                    </p>
                  </div>
                  <div className="text-end">
                    <div className="text-lg font-bold">
                      {formatPrice(o.price, country, locale)}
                    </div>
                    <Badge tone={expired ? "muted" : statusTone(o.status)}>
                      {expired
                        ? dict.statuses.offer.expired
                        : dict.statuses.offer[o.status]}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
