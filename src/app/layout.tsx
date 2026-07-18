import type { Metadata } from "next";
import "./globals.css";
import { ThemeScript } from "@/components/theme-toggle";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "GetPro — найдите специалиста для любой работы",
  description:
    "Оставьте заявку — сантехник, электрик, мастер и другие специалисты предложат цену. Выбирайте по рейтингу и отзывам.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" className="h-full" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
