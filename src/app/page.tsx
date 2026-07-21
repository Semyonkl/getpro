import Link from "next/link";
import {
  ClipboardList,
  HandCoins,
  CheckCircle2,
  Star,
  Search,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { CATEGORY_KEYS } from "@/lib/i18n/config";
import { categoryLabel } from "@/lib/i18n/format";

export default async function HomePage() {
  const { user } = await getCurrentUser();
  const { dict } = await getI18n();
  const primaryHref = user ? "/dashboard" : "/register";

  const steps = [
    {
      icon: ClipboardList,
      title: dict.home.step1Title,
      text: dict.home.step1Text,
    },
    {
      icon: HandCoins,
      title: dict.home.step2Title,
      text: dict.home.step2Text,
    },
    {
      icon: CheckCircle2,
      title: dict.home.step3Title,
      text: dict.home.step3Text,
    },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,var(--color-secondary),transparent)]" />
        <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:py-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-sm text-muted-foreground">
            <Star className="h-4 w-4 fill-warning text-warning" />
            {dict.home.badge}
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
            {dict.home.heroTitlePre}{" "}
            <span className="text-primary">{dict.home.heroTitleHighlight}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
            {dict.home.lead}
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href={primaryHref}>
              <Button size="lg" className="w-full sm:w-auto">
                {dict.home.ctaRequest} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                {dict.home.ctaSpecialist}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Как это работает */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">{dict.home.howItWorks}</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <Card key={s.title} className="animate-in">
              <CardContent className="pt-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <s.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Категории */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold">{dict.home.popularCategories}</h2>
          <Link
            href="/specialists"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            <Search className="h-4 w-4" /> {dict.home.allSpecialists}
          </Link>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {CATEGORY_KEYS.filter((c) => c !== "other").map((c) => (
            <span
              key={c}
              className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium shadow-sm"
            >
              {categoryLabel(dict, c)}
            </span>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="overflow-hidden rounded-2xl bg-primary px-6 py-14 text-center text-primary-foreground">
          <h2 className="text-3xl font-bold">{dict.home.readyTitle}</h2>
          <p className="mx-auto mt-3 max-w-xl opacity-90">
            {dict.home.readyLead}
          </p>
          <Link href={primaryHref} className="mt-8 inline-block">
            <Button size="lg" variant="secondary">
              {dict.home.ctaRequest} <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
