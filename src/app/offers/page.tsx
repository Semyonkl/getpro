import Link from "next/link";
import { HandCoins, Clock } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Offer, Request } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { OFFER_STATUS_LABELS } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";
import { formatDateTime, isExpired } from "@/lib/dates";

type OfferRow = Offer & { request: Request | null };

export default async function MyOffersPage() {
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data } = await supabase
    .from("offers")
    .select("*, request:requests(*)")
    .eq("specialist_id", profile.id)
    .order("created_at", { ascending: false });

  const offers = (data as OfferRow[] | null) ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold">Мои предложения</h1>

      {offers.length === 0 ? (
        <EmptyState
          icon={HandCoins}
          title="Вы ещё не отправляли предложений"
          description="Загляните в ленту заявок и предложите свою цену."
          action={
            <Link href="/feed">
              <Button>Открыть ленту заявок</Button>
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
                        Заявка удалена
                      </span>
                    )}
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" /> до{" "}
                      {formatDateTime(o.valid_until)}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">
                      {formatPrice(o.price)}
                    </div>
                    <Badge tone={expired ? "muted" : statusTone(o.status)}>
                      {expired ? "Истекло" : OFFER_STATUS_LABELS[o.status]}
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
