import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/auth/login-screen";
import { getSessionUser } from "@/lib/session";

async function LoginGate() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");
  return <LoginScreen />;
}

function LoginFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4 sm:p-8">
      <div className="h-[min(640px,80vh)] w-full max-w-5xl animate-pulse rounded-[28px] bg-ulo-card/80 shadow-[0_24px_80px_rgba(10,74,38,0.12)]" />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginGate />
    </Suspense>
  );
}
