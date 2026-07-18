import { notFound } from "next/navigation";
import Link from "next/link";
import {
  MapPin,
  Clock,
  Wallet,
  AlertCircle,
  ArrowLeft,
  Package,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Offer, OfferWithSpecialist, Request } from "@/lib/types";
import { OffersList } from "@/components/offers-list";
import { OfferForm } from "@/components/offer-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { REQUEST_STATUS_LABELS, OFFER_STATUS_LABELS } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";
import { formatTimeWindow, formatDateTime, fromNow } from "@/lib/dates";

export default async function RequestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: request } = await supabase
    .from("requests")
    .select("*")
    .eq("id", id)
    .single();

  if (!request) notFound();
  const req = request as Request;

  const isOwner = req.client_id === profile.id;
  const isSpecialist = profile.role === "specialist" || profile.role === "both";

  // Предложения (RLS сам ограничит: владелец видит все, специалист — своё).
  const { data: offersData } = await supabase
    .from("offers")
    .select("*, specialist:profiles(*)")
    .eq("request_id", id)
    .order("created_at", { ascending: false });

  const offers = (offersData as OfferWithSpecialist[] | null) ?? [];
  const myOffer = offers.find((o) => o.specialist_id === profile.id) as
    | Offer
    | undefined;

  // Заказ по заявке (если создан).
  const { data: orderData } = await supabase
    .from("orders")
    .select("id")
    .eq("request_id", id)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        href={isOwner ? "/requests" : "/feed"}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Назад
      </Link>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      {/* Заявка */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <Badge tone="primary">{req.category}</Badge>
              <CardTitle className="mt-2 text-2xl">{req.title}</CardTitle>
            </div>
            <Badge tone={statusTone(req.status)}>
              {REQUEST_STATUS_LABELS[req.status]}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="whitespace-pre-line text-sm leading-relaxed">
            {req.description}
          </p>
          <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            {req.city && (
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4" /> {req.city}
                {req.address_hint ? `, ${req.address_hint}` : ""}
              </span>
            )}
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4" />
              {formatTimeWindow(req.desired_time_from, req.desired_time_to)}
            </span>
            {req.budget_hint != null && (
              <span className="inline-flex items-center gap-2">
                <Wallet className="h-4 w-4" /> Ориентир:{" "}
                {formatPrice(req.budget_hint)}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Опубликовано {fromNow(req.created_at)}
          </p>

          {orderData && (
            <Link href="/orders">
              <Button variant="outline" size="sm">
                <Package className="h-4 w-4" /> Перейти к заказу
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>

      {/* Блок для специалиста */}
      {!isOwner && isSpecialist && (
        <div className="mt-8">
          <h2 className="mb-3 text-xl font-bold">Ваше предложение</h2>
          {myOffer ? (
            <Card>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold">
                    {formatPrice(myOffer.price)}
                  </span>
                  <Badge tone={statusTone(myOffer.status)}>
                    {OFFER_STATUS_LABELS[myOffer.status]}
                  </Badge>
                </div>
                {myOffer.message && (
                  <p className="text-sm text-muted-foreground">
                    {myOffer.message}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Действует до {formatDateTime(myOffer.valid_until)}
                </p>
              </CardContent>
            </Card>
          ) : req.status === "open" ? (
            <Card>
              <CardContent className="pt-6">
                <OfferForm requestId={req.id} />
              </CardContent>
            </Card>
          ) : (
            <p className="text-sm text-muted-foreground">
              Заявка больше не принимает предложения.
            </p>
          )}
        </div>
      )}

      {/* Блок для заказчика: список предложений */}
      {isOwner && (
        <div className="mt-8">
          <h2 className="mb-3 text-xl font-bold">
            Предложения специалистов
          </h2>
          <OffersList
            requestId={req.id}
            requestOpen={req.status === "open"}
            initial={offers}
          />
        </div>
      )}
    </div>
  );
}
