"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  LOCALE_COOKIE,
  COUNTRY_COOKIE,
  I18N_COOKIE_MAX_AGE,
  isLocale,
  isCountry,
} from "./config";

const COOKIE_OPTS = {
  path: "/",
  maxAge: I18N_COOKIE_MAX_AGE,
  sameSite: "lax" as const,
};

/** Смена языка интерфейса (en / ru / he). */
export async function setLocale(formData: FormData) {
  const value = formData.get("locale");
  if (!isLocale(typeof value === "string" ? value : undefined)) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, value as string, COOKIE_OPTS);
  revalidatePath("/", "layout");
}

/** Смена страны (US / IL) — влияет на города и валюту. */
export async function setCountry(formData: FormData) {
  const value = formData.get("country");
  if (!isCountry(typeof value === "string" ? value : undefined)) return;
  const store = await cookies();
  store.set(COUNTRY_COOKIE, value as string, COOKIE_OPTS);
  revalidatePath("/", "layout");
}
