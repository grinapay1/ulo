import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { ProfilePanel } from "@/components/profile/profile-panel";
import { getDirectory, requirePageUser } from "@/lib/queries";

async function ProfileContent() {
  const user = await requirePageUser();
  const people = await getDirectory();
  const profile = people.find((person) => person.id === user.id);
  if (!profile) return null;
  return <ProfilePanel user={user} profile={profile} />;
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
