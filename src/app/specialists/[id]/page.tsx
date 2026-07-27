import { notFound } from "next/navigation";
import Link from "next/link";
import { MapPin, ArrowLeft, MessageSquare, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { PublicProfile, Review } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { RatingStars } from "@/components/ui/rating-stars";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate } from "@/lib/dates";
import { getI18n } from "@/lib/i18n/server";
import { categoryLabel, cityLabel } from "@/lib/i18n/format";

export default async function SpecialistProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { locale, dict } = await getI18n();

  // Публичное портфолио: только представление public_profiles — телефона и
  // полной фамилии в нём нет, имя маскировано («Иван П.»).
  const { data } = await supabase
    .from("public_profiles")
    .select("*")
    .eq("id", id)
    .single();

  if (!data) notFound();
  const specialist = data as PublicProfile;

  const { data: reviewsData } = await supabase
    .from("reviews")
    .select("*")
    .eq("target_specialist_id", id)
    .order("created_at", { ascending: false });

  const reviews = (reviewsData as Review[] | null) ?? [];

  // Авторов отзывов тоже показываем публично — отдельным запросом к
  // представлению, а не join'ом к profiles (он раскрыл бы контакты заказчиков).
  const authorIds = [...new Set(reviews.map((r) => r.author_id))];
  const authors = new Map<string, PublicProfile>();
  if (authorIds.length > 0) {
    const { data: authorsData } = await supabase
      .from("public_profiles")
      .select("*")
      .in("id", authorIds);
    for (const a of (authorsData as PublicProfile[] | null) ?? []) {
      authors.set(a.id, a);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        href="/specialists"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> {dict.specialists.backAll}
      </Link>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <Avatar
              name={specialist.display_name}
              url={specialist.avatar_url}
              size={80}
            />
            <div>
              <h1 className="text-2xl font-bold">{specialist.display_name}</h1>
              <RatingStars
                value={specialist.rating_avg}
                count={specialist.rating_count}
                size={18}
                className="mt-1 justify-center sm:justify-start"
              />
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground sm:justify-start">
                {specialist.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" />{" "}
                    {cityLabel(dict, specialist.city)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {specialist.bio && (
            <p className="mt-5 whitespace-pre-line text-sm leading-relaxed">
              {specialist.bio}
            </p>
          )}

          {specialist.professions.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {specialist.professions.map((p) => (
                <Badge key={p} tone="primary">
                  {categoryLabel(dict, p)}
                </Badge>
              ))}
            </div>
          )}

          <p className="mt-5 inline-flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            {dict.specialists.contactPrivate}
          </p>
        </CardContent>
      </Card>

      <div className="mt-8">
        <h2 className="mb-3 text-xl font-bold">
          {dict.specialists.reviewsTitle}{" "}
          {reviews.length > 0 && `(${reviews.length})`}
        </h2>
        {reviews.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title={dict.specialists.reviewsEmptyTitle}
            description={dict.specialists.reviewsEmptyDesc}
          />
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => {
              const author = authors.get(r.author_id);
              return (
                <Card key={r.id}>
                  <CardContent className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Avatar
                          name={author?.display_name || "?"}
                          url={author?.avatar_url}
                          size={32}
                        />
                        <span className="text-sm font-medium">
                          {author?.display_name ||
                            dict.specialists.reviewAuthorFallback}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(r.created_at, locale)}
                      </span>
                    </div>
                    <RatingStars value={r.rating} />
                    {r.comment && (
                      <p className="text-sm text-muted-foreground">
                        {r.comment}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
