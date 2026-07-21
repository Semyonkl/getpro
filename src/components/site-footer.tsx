import Link from "next/link";
import { Hammer } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";

export async function SiteFooter() {
  const { dict } = await getI18n();
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Hammer className="h-4 w-4" />
          </span>
          <span className="font-semibold text-foreground">{dict.common.appName}</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/specialists" className="hover:text-foreground">
            {dict.footer.specialists}
          </Link>
          <Link href="/register" className="hover:text-foreground">
            {dict.footer.becomeSpecialist}
          </Link>
        </div>
      </div>
    </footer>
  );
}
