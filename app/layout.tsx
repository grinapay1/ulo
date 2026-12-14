import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import { Providers } from "@/components/providers";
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} ${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-ulo-mist text-ulo-ink">
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){function flush(){try{if(window.$RV&&window.$RB&&window.$RB.length>=2)window.$RV(window.$RB)}catch(e){}}setInterval(flush,200);document.addEventListener('DOMContentLoaded',flush);window.addEventListener('load',flush);})();",
          }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
