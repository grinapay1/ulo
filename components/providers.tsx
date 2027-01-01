"use client";

import { Toaster } from "sonner";
import { LocaleProvider } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/dictionaries";

export function Providers({
  initialLocale = "en",
  children,
}: {
  initialLocale?: Locale;
  children: React.ReactNode;
}) {
  return (
    <LocaleProvider initialLocale={initialLocale}>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          className: "font-sans",
          style: {
            background: "var(--ulo-surface)",
            borderColor: "var(--ulo-line)",
            color: "var(--ulo-ink)",
          },
        }}
      />
    </LocaleProvider>
  );
}
