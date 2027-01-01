"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem("ulo-theme", dark ? "dark" : "light");
  } catch {
    // private mode — cookie below still persists the choice
  }
  document.cookie = `ulo-theme=${dark ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
}

export function ThemeToggle({ onDarkSidebar = false }: { onDarkSidebar?: boolean }) {
  const { t } = useI18n();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  return (
    <button
      type="button"
      onClick={() => {
        const next = !dark;
        setDark(next);
        applyTheme(next);
      }}
      aria-label={t.common.theme.label}
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition",
        onDarkSidebar
          ? "bg-white/10 text-white hover:bg-white/20"
          : "border border-ulo-line bg-ulo-field text-ulo-ink hover:bg-ulo-mist",
      )}
    >
      {dark ? <Sun size={16} /> : <Moon size={16} />}
      <span>{dark ? t.common.theme.light : t.common.theme.dark}</span>
    </button>
  );
}

export function LanguageSwitcher({ onDarkSidebar = false }: { onDarkSidebar?: boolean }) {
  const { locale, setLocale, t } = useI18n();

  const option = (value: Locale, label: string) => (
    <button
      key={value}
      type="button"
      onClick={() => setLocale(value)}
      aria-pressed={locale === value}
      className={cn(
        "min-h-9 cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition",
        locale === value
          ? "bg-ulo-gold text-ulo-navy-deep"
          : onDarkSidebar
            ? "text-white/75 hover:bg-white/10"
            : "text-ulo-muted hover:bg-ulo-mist",
      )}
    >
      {label}
    </button>
  );

  return (
    <div
      role="group"
      aria-label={t.common.language.label}
      className={cn(
        "flex items-center gap-1 rounded-lg p-1",
        onDarkSidebar ? "bg-white/10" : "border border-ulo-line bg-ulo-field",
      )}
    >
      {option("en", t.common.language.en)}
      {option("fr", t.common.language.fr)}
    </div>
  );
}

/** Theme + language controls in one row (sidebar, drawer, login). */
export function PreferenceControls({ onDarkSidebar = false }: { onDarkSidebar?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <ThemeToggle onDarkSidebar={onDarkSidebar} />
      <LanguageSwitcher onDarkSidebar={onDarkSidebar} />
    </div>
  );
}
