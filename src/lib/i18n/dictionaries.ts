import type { Locale } from "./config";
import en, { type Dictionary } from "./dictionaries/en";
import ru from "./dictionaries/ru";
import he from "./dictionaries/he";

export type { Dictionary };

// Словари невелики и статичны — импортируем синхронно (в т.ч. для клиента).
const dictionaries: Record<Locale, Dictionary> = { en, ru, he };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
