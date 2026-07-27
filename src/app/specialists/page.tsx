import Link from "next/link";
import { Users, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { PublicProfile } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { RatingStars } from "@/components/ui/rating-stars";
import { EmptyState } from "@/components/ui/empty-state";
import { getI18n } from "@/lib/i18n/server";
import { categoryLabel, cityLabel } from "@/lib/i18n/format";

export default async function SpecialistsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const supabase = await createClient();
  const { dict } = await getI18n();

  // Каталог — только публичные данные: контактов в public_profiles нет вовсе.
  let query = supabase
    .from("public_profiles")
    .select("*")
    .in("role", ["specialist", "both"])
    .order("rating_avg", { ascending: false })
    .order("rating_count", { ascending: false });

  if (category) {
    query = query.contains("professions", [category]);
  }

  const { data } = await query;
  const specialists = (data as PublicProfile[] | null) ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">{dict.specialists.title}</h1>
        <p className="mt-1 text-muted-foreground">{dict.specialists.lead}</p>
      </div>

      {specialists.length === 0 ? (
        <EmptyState
          icon={Users}
          title={dict.specialists.emptyTitle}
          description={dict.specialists.emptyDesc}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {specialists.map((s) => (
            <Link key={s.id} href={`/specialists/${s.id}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={s.display_name} url={s.avatar_url} size={48} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold">
                        {s.display_name}
                      </div>
                      <RatingStars
                        value={s.rating_avg}
                        count={s.rating_count}
                      />
                    </div>
                  </div>
                  {s.city && (
                    <p className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" /> {cityLabel(dict, s.city)}
                    </p>
                  )}
                  {s.professions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {s.professions.slice(0, 4).map((p) => (
                        <Badge key={p} tone="muted">
                          {categoryLabel(dict, p)}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
