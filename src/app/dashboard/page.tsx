import Link from "next/link";
import {
  ClipboardList,
  Inbox,
  HandCoins,
  Package,
  Plus,
  ArrowRight,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isClientRole, isSpecialistRole, serviceableCategories } from "@/lib/skills";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";

export default async function DashboardPage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { dict } = await getI18n();
  const isClient = isClientRole(profile.role);
  const isSpecialist = isSpecialistRole(profile.role);
  // Лента специалиста ограничена его профессиями — счётчик должен совпадать.
  const categories = serviceableCategories(profile.professions);

  // Счётчики для карточек.
  const [myRequests, openFeed, myOffers, myOrders] = await Promise.all([
    supabase
      .from("requests")
      .select("id", { count: "exact", head: true })
      .eq("client_id", profile.id),
    supabase
      .from("requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "open")
      .in("category", categories)
      .neq("client_id", profile.id),
    supabase
      .from("offers")
      .select("id", { count: "exact", head: true })
      .eq("specialist_id", profile.id),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .or(`client_id.eq.${profile.id},specialist_id.eq.${profile.id}`),
  ]);

  const cards: {
    show: boolean;
    href: string;
    label: string;
    count: number | null;
    icon: typeof Inbox;
  }[] = [
    {
      show: isClient,
      href: "/requests",
      label: dict.dashboard.cardMyRequests,
      count: myRequests.count ?? 0,
      icon: ClipboardList,
    },
    {
      show: isSpecialist,
      href: "/feed",
      label: dict.dashboard.cardOpenFeed,
      count: openFeed.count ?? 0,
      icon: Inbox,
    },
    {
      show: isSpecialist,
      href: "/offers",
      label: dict.dashboard.cardMyOffers,
      count: myOffers.count ?? 0,
      icon: HandCoins,
    },
    {
      show: true,
      href: "/orders",
      label: dict.dashboard.cardOrders,
      count: myOrders.count ?? 0,
      icon: Package,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">
            {fmt(dict.dashboard.greeting, {
              name: profile.full_name.split(" ")[0],
            })}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {dict.roles[profile.role]}
          </p>
        </div>
        {isClient && (
          <Link href="/requests/new">
            <Button>
              <Plus className="h-4 w-4" /> {dict.dashboard.newRequest}
            </Button>
          </Link>
        )}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards
          .filter((c) => c.show)
          .map((c) => (
            <Link key={c.href} href={c.href}>
              <Card className="transition-shadow hover:shadow-md">
                <CardContent className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                    <c.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{c.count}</div>
                    <div className="text-sm text-muted-foreground">
                      {c.label}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {isClient && (
          <Card>
            <CardContent className="pt-6">
              <h3 className="text-lg font-semibold">
                {dict.dashboard.clientCardTitle}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {dict.dashboard.clientCardText}
              </p>
              <Link href="/requests/new" className="mt-4 inline-block">
                <Button>
                  {dict.dashboard.clientCardButton}{" "}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
        {isSpecialist && (
          <Card>
            <CardContent className="pt-6">
              <h3 className="text-lg font-semibold">
                {dict.dashboard.specialistCardTitle}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {dict.dashboard.specialistCardText}
              </p>
              <Link href="/feed" className="mt-4 inline-block">
                <Button variant="outline">
                  {dict.dashboard.specialistCardButton}{" "}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
