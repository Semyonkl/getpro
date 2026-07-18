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
import { CATEGORIES } from "@/lib/constants";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  const { user } = await getCurrentUser();
  const primaryHref = user ? "/dashboard" : "/register";

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,var(--color-secondary),transparent)]" />
        <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:py-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-sm text-muted-foreground">
            <Star className="h-4 w-4 fill-warning text-warning" />
            Специалисты соревнуются за вашу задачу
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
            Найдите специалиста для{" "}
            <span className="text-primary">любой работы</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
            Опишите задачу — сантехник, электрик, мастер и другие профессионалы
            пришлют предложения по цене и срокам. Выбирайте лучшего по рейтингу и
            отзывам.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href={primaryHref}>
              <Button size="lg" className="w-full sm:w-auto">
                Оставить заявку <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Стать специалистом
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Как это работает */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">Как это работает</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: ClipboardList,
              title: "1. Оставьте заявку",
              text: "Опишите работу и удобное время. Это бесплатно и занимает минуту.",
            },
            {
              icon: HandCoins,
              title: "2. Получите предложения",
              text: "Специалисты присылают цену и срок действия предложения. Всё видно сразу.",
            },
            {
              icon: CheckCircle2,
              title: "3. Выберите лучшего",
              text: "Сравните цены, рейтинг и отзывы — и оформите заказ в один клик.",
            },
          ].map((s) => (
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
          <h2 className="text-2xl font-bold">Популярные категории</h2>
          <Link
            href="/specialists"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            <Search className="h-4 w-4" /> Все специалисты
          </Link>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {CATEGORIES.filter((c) => c !== "Другое").map((c) => (
            <span
              key={c}
              className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium shadow-sm"
            >
              {c}
            </span>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="overflow-hidden rounded-2xl bg-primary px-6 py-14 text-center text-primary-foreground">
          <h2 className="text-3xl font-bold">Готовы начать?</h2>
          <p className="mx-auto mt-3 max-w-xl opacity-90">
            Разместите заявку бесплатно и получите первые предложения уже сегодня.
          </p>
          <Link href={primaryHref} className="mt-8 inline-block">
            <Button size="lg" variant="secondary">
              Оставить заявку <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
