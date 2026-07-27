"use client";

import { useEffect, useMemo, useState } from "react";
import { Inbox } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Request } from "@/lib/types";
import { RequestCard } from "@/components/request-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { canServeCategory } from "@/lib/skills";
import { CITY_KEYS_BY_COUNTRY, fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/provider";

/**
 * Лента открытых заявок с фильтрами и realtime-обновлением.
 * `categories` — профессии специалиста: заявки других категорий в ленту
 * не попадают, включая приходящие по realtime.
 */
export function FeedList({
  initial,
  currentUserId,
  categories,
}: {
  initial: Request[];
  currentUserId: string;
  categories: readonly string[];
}) {
  const { country, dict } = useI18n();
  const [requests, setRequests] = useState<Request[]>(initial);
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("open-requests")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "requests" },
        (payload) => {
          const r = payload.new as Request;
          if (
            r.status === "open" &&
            r.client_id !== currentUserId &&
            canServeCategory(categories, r.category)
          ) {
            setRequests((prev) =>
              prev.some((x) => x.id === r.id) ? prev : [r, ...prev]
            );
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "requests" },
        (payload) => {
          const r = payload.new as Request;
          // Заявка ушла из «открытых» — убираем из ленты.
          if (r.status !== "open") {
            setRequests((prev) => prev.filter((x) => x.id !== r.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId, categories]);

  const filtered = useMemo(
    () =>
      requests.filter(
        (r) =>
          (!category || r.category === category) &&
          (!city || r.city === city)
      ),
    [requests, category, city]
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-3">
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-auto"
        >
          <option value="">{dict.feed.allCategories}</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {dict.categories[c as keyof typeof dict.categories]}
            </option>
          ))}
        </Select>
        <Select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="w-auto"
        >
          <option value="">{dict.feed.allCities}</option>
          {CITY_KEYS_BY_COUNTRY[country].map((key) => (
            <option key={key} value={key}>
              {dict.cities[key as keyof typeof dict.cities]}
            </option>
          ))}
        </Select>
        <span className="ms-auto self-center text-sm text-muted-foreground">
          {fmt(dict.feed.found, { count: filtered.length })}
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={dict.feed.emptyTitle}
          description={dict.feed.emptyDesc}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((r) => (
            <RequestCard key={r.id} request={r} showStatus={false} />
          ))}
        </div>
      )}
    </div>
  );
}
