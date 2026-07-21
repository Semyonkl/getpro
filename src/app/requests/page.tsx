import Link from "next/link";
import { Plus, ClipboardList } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RequestCard } from "@/components/request-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";
import type { Request } from "@/lib/types";

type RequestRow = Request & { offers: { count: number }[] };

export default async function MyRequestsPage() {
  const { dict } = await getI18n();
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data } = await supabase
    .from("requests")
    .select("*, offers(count)")
    .eq("client_id", profile.id)
    .order("created_at", { ascending: false });

  const requests = (data as RequestRow[] | null) ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">{dict.requests.myTitle}</h1>
        <Link href="/requests/new">
          <Button>
            <Plus className="h-4 w-4" /> {dict.requests.newRequest}
          </Button>
        </Link>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={dict.requests.emptyTitle}
          description={dict.requests.emptyDesc}
          action={
            <Link href="/requests/new">
              <Button>
                <Plus className="h-4 w-4" /> {dict.requests.createRequest}
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {requests.map((r) => (
            <RequestCard
              key={r.id}
              request={r}
              offersCount={r.offers?.[0]?.count ?? 0}
            />
          ))}
        </div>
      )}
    </div>
  );
}
