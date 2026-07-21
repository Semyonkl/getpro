import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { FeedList } from "@/components/feed-list";
import type { Request } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";

export default async function FeedPage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { dict } = await getI18n();

  const { data } = await supabase
    .from("requests")
    .select("*")
    .eq("status", "open")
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
      <FeedList initial={requests} currentUserId={profile.id} />
    </div>
  );
}
