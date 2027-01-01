"use client";

import { Logo } from "@/components/brand/logo";
import { LoginForm } from "@/components/auth/login-form";
import { PreferenceControls } from "@/components/app/preferences";
import { useI18n } from "@/lib/i18n/client";

export function LoginScreen() {
  const { t } = useI18n();
  const s = t.auth.login;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ulo-mist p-4 sm:p-8">
      <div className="mb-3 flex w-full max-w-5xl justify-end">
        <PreferenceControls />
      </div>
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] bg-ulo-card shadow-[0_24px_80px_rgba(7,22,48,0.18)] md:grid-cols-2">
        <section className="ulo-gradient relative flex min-h-[320px] flex-col items-center justify-center px-8 py-12 text-center text-white md:min-h-[640px]">
          <Logo variant="mark-white" height={148} className="mx-auto" />
          <h1 className="mt-10 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            {s.screenTitle}
          </h1>
          <p className="mt-3 text-sm text-white/80 sm:text-base">{s.screenSubtitle}</p>
          <p className="absolute bottom-6 text-xs text-white/70">{s.byGrina}</p>
        </section>
        <section className="ulo-grid flex flex-col justify-center px-6 py-10 sm:px-12">
          <Logo variant="horizontal" height={34} />
          <h2 className="mt-8 font-heading text-3xl font-semibold text-ulo-ink">{s.title}</h2>
          <p className="mt-2 text-sm text-ulo-ink/65">{s.subtitle}</p>
          <div className="mt-8">
            <LoginForm />
          </div>
          <p className="mt-8 text-center text-xs text-ulo-ink/45">{s.footer}</p>
        </section>
      </div>
    </main>
  );
}
