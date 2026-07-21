import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import {
  LOCALE_COOKIE,
  COUNTRY_COOKIE,
  I18N_COOKIE_MAX_AGE,
  isLocale,
  isCountry,
} from "@/lib/i18n/config";
import { detectLocale, detectCountry } from "@/lib/i18n/detect";

export async function proxy(request: NextRequest) {
  const response = await updateSession(request);

  // При первом визите фиксируем язык и страну в cookie (определяем по
  // заголовкам), чтобы дальнейшие рендеры были стабильны.
  const cookieOpts = {
    path: "/",
    maxAge: I18N_COOKIE_MAX_AGE,
    sameSite: "lax" as const,
  };

  if (!isLocale(request.cookies.get(LOCALE_COOKIE)?.value)) {
    const locale = detectLocale(request.headers.get("accept-language"));
    response.cookies.set(LOCALE_COOKIE, locale, cookieOpts);
  }

  if (!isCountry(request.cookies.get(COUNTRY_COOKIE)?.value)) {
    const country = detectCountry(
      request.headers.get("x-vercel-ip-country") ??
        request.headers.get("x-country"),
      request.headers.get("accept-language")
    );
    response.cookies.set(COUNTRY_COOKIE, country, cookieOpts);
  }

  return response;
}

export const config = {
  matcher: [
    // Все пути, кроме статики и картинок.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
