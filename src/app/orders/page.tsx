import Link from "next/link";
import {
  Package,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Phone,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Order, Profile, Request, Review } from "@/lib/types";
import { completeOrder } from "@/app/orders/actions";
import { ReviewForm } from "@/components/review-form";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { RatingStars } from "@/components/ui/rating-stars";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { formatPrice } from "@/lib/i18n/format";
import { formatDate } from "@/lib/dates";

type OrderRow = Order & {
  request: Request | null;
  client: Profile | null;
  specialist: Profile | null;
  review: Review[] | null;
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string }>;
}) {
  const { error, created } = await searchParams;
  const profile = await requireProfile();
  const { locale, country, dict } = await getI18n();
  const supabase = await createClient();

  const { data } = await supabase
    .from("orders")
    .select(
      "*, request:requests(*), client:profiles!orders_client_id_fkey(*), specialist:profiles!orders_specialist_id_fkey(*), review:reviews(*)"
    )
    .or(`client_id.eq.${profile.id},specialist_id.eq.${profile.id}`)
    .order("created_at", { ascending: false });

  const orders = (data as OrderRow[] | null) ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold">{dict.orders.title}</h1>

      {created && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4" /> {dict.orders.created}
        </div>
      )}
      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      {orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title={dict.orders.emptyTitle}
          description={dict.orders.emptyDesc}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const asClient = o.client_id === profile.id;
            const counterparty = asClient ? o.specialist : o.client;
            const hasReview = (o.review?.length ?? 0) > 0;
            return (
              <Card key={o.id} className="animate-in">
                <CardContent className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      {o.request ? (
                        <Link
                          href={`/requests/${o.request.id}`}
                          className="font-semibold hover:underline"
                        >
                          {o.request.title}
                        </Link>
                      ) : (
                        <span className="font-semibold">
                          {dict.orders.orderFallback}
                        </span>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {fmt(dict.orders.createdAt, {
                          date: formatDate(o.created_at, locale),
                        })}
                      </p>
                    </div>
                    <Badge tone={statusTone(o.status)}>
                      {dict.statuses.order[o.status]}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 p-3">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={counterparty?.full_name ?? "?"}
                        url={counterparty?.avatar_url}
                        size={38}
                      />
                      <div>
                        <div className="text-xs text-muted-foreground">
                          {asClient
                            ? dict.orders.counterpartySpecialist
                            : dict.orders.counterpartyClient}
                        </div>
                        <div className="font-medium">
                          {counterparty?.full_name ?? dict.common.dash}
                        </div>
                        {/* Контакты раскрываются только сторонам заказа. */}
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          {counterparty?.phone ? (
                            <a
                              href={`tel:${counterparty.phone}`}
                              className="inline-flex items-center gap-1 hover:text-foreground"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              {counterparty.phone}
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5" />
                              {dict.orders.contactNone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-end">
                      <div className="text-lg font-bold">
                        {formatPrice(o.agreed_price, country, locale)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Переписка продолжается та же, что была до заказа. */}
                    <Link href={`/messages/offer/${o.offer_id}`}>
                      <Button size="sm" variant="outline">
                        <MessageSquare className="h-4 w-4" />{" "}
                        {dict.orders.openChat}
                      </Button>
                    </Link>

                    {/* Действия заказчика */}
                    {asClient && o.status === "in_progress" && (
                      <form action={completeOrder}>
                        <input type="hidden" name="order_id" value={o.id} />
                        <Button size="sm" variant="outline">
                          <CheckCircle2 className="h-4 w-4" />{" "}
                          {dict.orders.markCompleted}
                        </Button>
                      </form>
                    )}
                  </div>

                  {/* Отзыв */}
                  {asClient &&
                    o.status === "completed" &&
                    !hasReview &&
                    o.specialist && (
                      <div className="rounded-lg border border-border p-3">
                        <p className="mb-2 text-sm font-medium">
                          {dict.orders.rateSpecialist}
                        </p>
                        <ReviewForm
                          orderId={o.id}
                          specialistId={o.specialist.id}
                        />
                      </div>
                    )}

                  {hasReview && o.review && (
                    <div className="rounded-lg bg-muted/50 p-3">
                      <RatingStars value={o.review[0].rating} />
                      {o.review[0].comment && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {o.review[0].comment}
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
