import Link from "next/link";
import { Hammer, LogOut } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { signOut } from "@/app/(auth)/actions";
import { ThemeToggle } from "@/components/theme-toggle";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { HeaderNav } from "@/components/header-nav";

export async function SiteHeader() {
  const { user, profile } = await getCurrentUser();
  const { dict } = await getI18n();
  const role = profile?.role ?? "client";
  const isSpecialist = role === "specialist" || role === "both";
  const isClient = role === "client" || role === "both";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Hammer className="h-5 w-5" />
          </span>
          GetPro
        </Link>

        {user && profile && (
          <HeaderNav isClient={isClient} isSpecialist={isSpecialist} />
        )}

        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          <ThemeToggle />
          {user && profile ? (
            <>
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-full ps-1 pe-3 py-1 transition-colors hover:bg-accent"
              >
                <Avatar
                  name={profile.full_name}
                  url={profile.avatar_url}
                  size={30}
                />
                <span className="hidden text-sm font-medium sm:inline">
                  {profile.full_name.split(" ")[0]}
                </span>
              </Link>
              <form action={signOut}>
                <Button variant="ghost" size="icon" aria-label={dict.header.logout}>
                  <LogOut className="h-5 w-5" />
                </Button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  {dict.header.login}
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">{dict.header.register}</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
