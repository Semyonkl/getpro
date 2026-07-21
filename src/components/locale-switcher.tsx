"use client";

import { Globe, MapPin } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { setLocale, setCountry } from "@/lib/i18n/actions";
import { LOCALES, COUNTRIES } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const selectCls =
  "h-9 rounded-md border border-input bg-card ps-8 pe-2 text-sm shadow-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring appearance-none cursor-pointer";

/** Переключатели языка интерфейса и страны (влияет на города и валюту). */
export function LocaleSwitcher() {
  const { locale, country, dict } = useI18n();

  return (
    <div className="flex items-center gap-1.5">
      {/* Язык */}
      <form action={setLocale} className="relative flex items-center">
        <Globe className="pointer-events-none absolute start-2 h-4 w-4 text-muted-foreground" />
        <select
          name="locale"
          defaultValue={locale}
          aria-label={dict.language.label}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className={cn(selectCls, "w-[4.5rem]")}
        >
          {LOCALES.map((l) => (
            <option key={l} value={l}>
              {dict.language[l]}
            </option>
          ))}
        </select>
      </form>

      {/* Страна */}
      <form action={setCountry} className="relative flex items-center">
        <MapPin className="pointer-events-none absolute start-2 h-4 w-4 text-muted-foreground" />
        <select
          name="country"
          defaultValue={country}
          aria-label={dict.country.label}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className={cn(selectCls, "w-[4.5rem]")}
        >
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </form>
    </div>
  );
}
