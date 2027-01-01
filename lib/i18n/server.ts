import "server-only";

import { cookies } from "next/headers";
import { actionFr } from "./action-strings";
import {
  dictionaries,
  fill,
  isLocale,
  type Dict,
  type Locale,
} from "./dictionaries";

export const LOCALE_COOKIE = "ulo-lang";
export const THEME_COOKIE = "ulo-theme";

/** Active UI locale for this request, from the ulo-lang cookie (default en). */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : "en";
}

export async function getI18n(): Promise<{ locale: Locale; t: Dict }> {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
}

/**
 * Localize a server-action / API message. The English source string is the
 * lookup key into actionFr; unknown strings pass through in English.
 * Supports {placeholder} interpolation via `vars`.
 */
export async function loc(
  source: string,
  vars?: Record<string, string | number>,
): Promise<string> {
  const locale = await getLocale();
  const text = locale === "fr" ? (actionFr[source] ?? source) : source;
  return vars ? fill(text, vars) : text;
}
