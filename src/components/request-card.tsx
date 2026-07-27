"use client";

import Link from "next/link";
import { MapPin, Clock, Wallet, MessageSquare, ImageIcon } from "lucide-react";
import type { Request } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { fmt } from "@/lib/i18n/config";
import { categoryLabel, cityLabel, formatPrice } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { formatTimeWindow, fromNow } from "@/lib/dates";

export function RequestCard({
  request,
  offersCount,
  showStatus = true,
}: {
  request: Request;
  offersCount?: number;
  showStatus?: boolean;
}) {
  const { locale, country, dict } = useI18n();
  // Сами снимки в карточке не показываем: ссылки на приватный бакет надо
  // подписывать, а карточки приходят и по realtime. Здесь — только счётчик.
  const photosCount = request.images?.length ?? 0;

  return (
    <Link href={`/requests/${request.id}`}>
      <Card className="animate-in transition-shadow hover:shadow-md">
        <CardContent className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Badge tone="primary">{categoryLabel(dict, request.category)}</Badge>
              <h3 className="mt-2 font-semibold leading-tight">
                {request.title}
              </h3>
            </div>
            {showStatus && (
              <Badge tone={statusTone(request.status)}>
                {dict.statuses.request[request.status]}
              </Badge>
            )}
          </div>

          <p className="line-clamp-2 text-sm text-muted-foreground">
            {request.description}
          </p>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {request.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {cityLabel(dict, request.city)}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {formatTimeWindow(
                request.desired_time_from,
                request.desired_time_to,
                locale,
                dict
              )}
            </span>
            {request.budget_hint != null && (
              <span className="inline-flex items-center gap-1">
                <Wallet className="h-4 w-4" />{" "}
                {fmt(dict.requests.budgetUpTo, {
                  price: formatPrice(request.budget_hint, country, locale),
                })}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
            <span>{fromNow(request.created_at, locale)}</span>
            <span className="flex items-center gap-3">
              {photosCount > 0 && (
                <span
                  className="inline-flex items-center gap-1"
                  title={fmt(dict.requests.photosCount, { count: photosCount })}
                >
                  <ImageIcon className="h-3.5 w-3.5" /> {photosCount}
                </span>
              )}
              {typeof offersCount === "number" && (
                <span className="inline-flex items-center gap-1 font-medium text-foreground">
                  <MessageSquare className="h-3.5 w-3.5" />{" "}
                  {fmt(dict.requests.offersCount, { count: offersCount })}
                </span>
              )}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
