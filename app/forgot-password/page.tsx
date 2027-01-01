import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ForgotForm } from "@/components/auth/forgot-form";
import { getSessionUser } from "@/lib/session";

async function ForgotPasswordGate() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");
  return <ForgotForm />;
}

function ForgotFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4">
      <div className="h-80 w-full max-w-md animate-pulse rounded-2xl bg-ulo-card/80" />
    </main>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<ForgotFallback />}>
      <ForgotPasswordGate />
    </Suspense>
  );
}
