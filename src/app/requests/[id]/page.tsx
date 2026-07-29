import { notFound } from "next/navigation";
import Link from "next/link";
import {
  MapPin,
  Clock,
  Wallet,
  AlertCircle,
  ArrowLeft,
  MessageSquare,
  Package,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { canServeCategory, isSpecialistRole } from "@/lib/skills";
import type {
  Offer,
  OfferWithSpecialist,
  PublicProfile,
  Request,
} from "@/lib/types";
import { signRequestImages } from "@/lib/supabase/storage";
import { OffersList } from "@/components/offers-list";
import { OfferForm } from "@/components/offer-form";
import { RequestGallery } from "@/components/request-gallery";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { formatPrice, categoryLabel, cityLabel } from "@/lib/i18n/format";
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
  const { locale, country, dict } = await getI18n();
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
  const isSpecialist = isSpecialistRole(profile.role);
  // Откликнуться можно только по своей профессии — то же правило в RLS
  // (can_serve_request, миграция 0004).
  const canOffer =
    isSpecialist && canServeCategory(profile.professions, req.category);

  // Бакет приватный: подписываем ссылки под текущего пользователя.
  // Кому не видна заявка — тому Storage не подпишет и её фотографии (0005).
  const imageUrls = await signRequestImages(supabase, req.images ?? []);

  // Предложения (RLS сам ограничит: владелец видит все, специалист — своё).
  const { data: offersData } = await supabase
    .from("offers")
    .select("*")
    .eq("request_id", id)
    .order("created_at", { ascending: false });

  const offerRows = (offersData as Offer[] | null) ?? [];
  const myOffer = offerRows.find((o) => o.specialist_id === profile.id);

  // Специалистов подтягиваем из публичного представления: до принятия
  // предложения заказчик не должен видеть их контакты и фамилию.
  const specialistIds = [...new Set(offerRows.map((o) => o.specialist_id))];
  const specialists = new Map<string, PublicProfile>();
  if (isOwner && specialistIds.length > 0) {
    const { data: specialistsData } = await supabase
      .from("public_profiles")
      .select("*")
      .in("id", specialistIds);
    for (const s of (specialistsData as PublicProfile[] | null) ?? []) {
      specialists.set(s.id, s);
    }
  }
  const offers: OfferWithSpecialist[] = offerRows.map((o) => ({
    ...o,
    specialist: specialists.get(o.specialist_id) ?? null,
  }));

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
        <ArrowLeft className="h-4 w-4" /> {dict.common.back}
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
              <Badge tone="primary">{categoryLabel(dict, req.category)}</Badge>
              <CardTitle className="mt-2 text-2xl">{req.title}</CardTitle>
            </div>
            <Badge tone={statusTone(req.status)}>
              {dict.statuses.request[req.status]}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="whitespace-pre-line text-sm leading-relaxed">
            {req.description}
          </p>

          {imageUrls.length > 0 && (
            <div>
              <h2 className="mb-2 text-sm font-medium">
                {dict.requests.photosTitle}
              </h2>
              <RequestGallery
                urls={imageUrls}
                altTemplate={dict.requests.photoAlt}
              />
            </div>
          )}

          <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            {req.city && (
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4" /> {cityLabel(dict, req.city)}
                {req.address_hint ? `, ${req.address_hint}` : ""}
              </span>
            )}
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4" />
              {formatTimeWindow(
                req.desired_time_from,
                req.desired_time_to,
                locale,
                dict
              )}
            </span>
            {req.budget_hint != null && (
              <span className="inline-flex items-center gap-2">
                <Wallet className="h-4 w-4" />{" "}
                {fmt(dict.requests.budgetEstimate, {
                  price: formatPrice(req.budget_hint, country, locale),
                })}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {fmt(dict.requests.publishedAgo, {
              ago: fromNow(req.created_at, locale),
            })}
          </p>

          {orderData && (
            <Link href="/orders">
              <Button variant="outline" size="sm">
                <Package className="h-4 w-4" /> {dict.requests.goToOrder}
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>

      {/* Блок для специалиста */}
      {!isOwner && isSpecialist && (
        <div className="mt-8">
          <h2 className="mb-3 text-xl font-bold">{dict.requests.yourOffer}</h2>
          {myOffer ? (
            <Card>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold">
                    {formatPrice(myOffer.price, country, locale)}
                  </span>
                  <Badge tone={statusTone(myOffer.status)}>
                    {dict.statuses.offer[myOffer.status]}
                  </Badge>
                </div>
                {myOffer.message && (
                  <p className="text-sm text-muted-foreground">
                    {myOffer.message}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {fmt(dict.requests.validUntil, {
                    date: formatDateTime(myOffer.valid_until, locale),
                  })}
                </p>
                {/* Уточнить детали можно в переписке; контакты в ней
                    запрещены до принятия предложения (миграция 0006). */}
                <Link href={`/messages/offer/${myOffer.id}`}>
                  <Button variant="outline" size="sm">
                    <MessageSquare className="h-4 w-4" />{" "}
                    {dict.messages.askClient}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : req.status !== "open" ? (
            <p className="text-sm text-muted-foreground">
              {dict.requests.notAcceptingOffers}
            </p>
          ) : canOffer ? (
            <Card>
              <CardContent className="pt-6">
                <OfferForm requestId={req.id} />
              </CardContent>
            </Card>
          ) : (
            <p className="text-sm text-muted-foreground">
              {dict.requests.outsideYourSkills}
            </p>
          )}
        </div>
      )}

      {/* Блок для заказчика: список предложений */}
      {isOwner && (
        <div className="mt-8">
          <h2 className="mb-3 text-xl font-bold">
            {dict.requests.offersTitle}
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
