import Link from "next/link";
import { Users, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { RatingStars } from "@/components/ui/rating-stars";
import { EmptyState } from "@/components/ui/empty-state";

export default async function SpecialistsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("profiles")
    .select("*")
    .in("role", ["specialist", "both"])
    .order("rating_avg", { ascending: false })
    .order("rating_count", { ascending: false });

  if (category) {
    query = query.contains("professions", [category]);
  }

  const { data } = await query;
  const specialists = (data as Profile[] | null) ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Специалисты</h1>
        <p className="mt-1 text-muted-foreground">
          Проверенные исполнители с рейтингом и отзывами.
        </p>
      </div>

      {specialists.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Специалистов пока нет"
          description="Будьте первым — зарегистрируйтесь как специалист."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {specialists.map((s) => (
            <Link key={s.id} href={`/specialists/${s.id}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={s.full_name} url={s.avatar_url} size={48} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold">
                        {s.full_name}
                      </div>
                      <RatingStars
                        value={s.rating_avg}
                        count={s.rating_count}
                      />
                    </div>
                  </div>
                  {s.city && (
                    <p className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" /> {s.city}
                    </p>
                  )}
                  {s.professions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {s.professions.slice(0, 4).map((p) => (
                        <Badge key={p} tone="muted">
                          {p}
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
