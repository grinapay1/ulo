import { Suspense } from "react";
import { AppShell } from "@/components/app/shell";
import { PageSkeleton } from "@/components/page-skeleton";
import { requirePageUser } from "@/lib/queries";

export const instant = false;

async function AuthenticatedFrame({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  return <AppShell user={user}>{children}</AppShell>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AuthenticatedFrame>{children}</AuthenticatedFrame>
    </Suspense>
  );
}
