import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { getI18n } from "@/lib/i18n/server";

async function NotFoundContent() {
  const { t } = await getI18n();
  const s = t.misc.notFound;
  return (
    <>
      <h1 className="mt-6 font-heading text-3xl font-semibold">{s.title}</h1>
      <p className="mt-2 text-sm text-ulo-ink/65">{s.subtitle}</p>
      <Link href="/dashboard" className="mt-6 cursor-pointer rounded-lg bg-ulo-gold px-4 py-2 text-sm font-medium text-white">
        {s.goHome}
      </Link>
    </>
  );
}

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ulo-mist px-4 text-center">
      <Logo variant="stacked" height={88} />
      <Suspense fallback={null}>
        <NotFoundContent />
      </Suspense>
    </main>
  );
}
