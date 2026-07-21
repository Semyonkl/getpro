"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/provider";

/** Навигация в шапке. Ссылки зависят от роли пользователя. */
export function HeaderNav({
  isClient,
  isSpecialist,
}: {
  isClient: boolean;
  isSpecialist: boolean;
}) {
  const pathname = usePathname();
  const { dict } = useI18n();

  const links: { href: string; label: string }[] = [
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
              "rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
