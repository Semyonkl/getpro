import type { Metadata } from "next";
import "./globals.css";
import { ThemeScript } from "@/components/theme-toggle";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { I18nProvider } from "@/lib/i18n/provider";
import { getI18n } from "@/lib/i18n/server";
import { dir } from "@/lib/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return {
    title: dict.home.heroTitlePre + " " + dict.home.heroTitleHighlight,
    description: dict.home.lead,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { locale, country, dict } = await getI18n();

  return (
    <html
      lang={locale}
      dir={dir(locale)}
      className="h-full"
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={locale} country={country} dict={dict}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </I18nProvider>
      </body>
    </html>
  );
}
