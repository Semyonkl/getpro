"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/provider";

/** Навигация в шапке. Ссылки зависят от роли пользователя. */
export function HeaderNav({
  isClient,
  isSpecialist,
  unreadMessages = 0,
}: {
  isClient: boolean;
  isSpecialist: boolean;
  unreadMessages?: number;
}) {
  const pathname = usePathname();
  const { dict } = useI18n();

  const links: { href: string; label: string; badge?: number }[] = [
    { href: "/dashboard", label: dict.nav.dashboard },
  ];
  if (isClient) {
    links.push({ href: "/requests", label: dict.nav.myRequests });
  }
  if (isSpecialist) {
    links.push({ href: "/feed", label: dict.nav.feed });
    links.push({ href: "/offers", label: dict.nav.offers });
  }
  links.push({ href: "/orders", label: dict.nav.orders });
  links.push({
    href: "/messages",
    label: dict.nav.messages,
    badge: unreadMessages,
  });
  links.push({ href: "/specialists", label: dict.nav.specialists });

  return (
    <nav className="hidden items-center gap-1 md:flex">
      {links.map((l) => {
        const active =
          pathname === l.href || pathname.startsWith(l.href + "/");
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            {l.label}
            {!!l.badge && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
                {l.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
