import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { PageSkeleton } from "@/components/page-skeleton";
import { Providers } from "@/components/providers";
import { isLocale, type Locale } from "@/lib/i18n/dictionaries";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ulo · Staff home",
  description: "Ulo is Grina's in-house staff management home.",
  applicationName: "Ulo",
};

/**
 * Pre-paint bootstrap: applies the saved theme (localStorage first, then
 * the ulo-theme cookie) and the saved language to <html> before first
 * paint, so pages never flash the wrong theme. The root layout itself
 * stays static (Cache Components): the locale cookie is read server-side
 * by <LocaleGate> inside a Suspense boundary below.
 */
const bootstrapScript = `(function(){try{var t=null;try{t=localStorage.getItem("ulo-theme");}catch(e){}if(t!=="dark"&&t!=="light"){var m=document.cookie.match(/(?:^|; )ulo-theme=(dark|light)/);t=m?m[1]:null;}if(t==="dark"){document.documentElement.classList.add("dark");document.cookie="ulo-theme=dark; path=/; max-age=31536000; samesite=lax";}var l=document.cookie.match(/(?:^|; )ulo-lang=(fr|en)/);if(l){document.documentElement.lang=l[1];}}catch(e){}})();`;

/** Reads the ulo-lang cookie and provides it to the client tree. */
async function LocaleGate({ children }: { children: React.ReactNode }) {
  const store = await cookies();
  const value = store.get("ulo-lang")?.value;
  const locale: Locale = isLocale(value) ? value : "en";
  return <Providers initialLocale={locale}>{children}</Providers>;
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootstrapScript }} />
      </head>
      <body className="min-h-full bg-ulo-mist text-ulo-ink">
        <Suspense
          fallback={
            <Providers initialLocale="en">
              <PageSkeleton />
            </Providers>
          }
        >
          <LocaleGate>{children}</LocaleGate>
        </Suspense>
      </body>
    </html>
  );
}
