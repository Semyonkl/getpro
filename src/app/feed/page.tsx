import Link from "next/link";
import { UserCog } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { FeedList } from "@/components/feed-list";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { serviceableCategories } from "@/lib/skills";
import type { Request } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";

export default async function FeedPage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { dict } = await getI18n();

  // Матчинг по профессиям: специалист видит только заявки своих категорий.
  // То же правило закреплено в RLS (can_serve_category, миграция 0004) —
  // фильтр здесь нужен для корректных пустых состояний и счётчиков.
  const categories = serviceableCategories(profile.professions);

  if (categories.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">{dict.feed.title}</h1>
          <p className="mt-1 text-muted-foreground">{dict.feed.lead}</p>
        </div>
        <EmptyState
          icon={UserCog}
          title={dict.feed.noSkillsTitle}
          description={dict.feed.noSkillsDesc}
          action={
            <Link href="/profile">
              <Button>{dict.feed.noSkillsAction}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const { data } = await supabase
    .from("requests")
    .select("*")
    .eq("status", "open")
    .in("category", categories)
    .neq("client_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(100);

  const requests = (data as Request[] | null) ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">{dict.feed.title}</h1>
        <p className="mt-1 text-muted-foreground">{dict.feed.lead}</p>
      </div>
      <FeedList
        initial={requests}
        currentUserId={profile.id}
        categories={categories}
      />
    </div>
  );
}
