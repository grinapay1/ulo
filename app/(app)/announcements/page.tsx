import { Suspense } from "react";
import { connection } from "next/server";
import { AnnouncementsFeed } from "@/components/announcements/feed";
import { PageSkeleton } from "@/components/page-skeleton";
import { getAnnouncementsBundle, requirePageUser } from "@/lib/queries";

async function AnnouncementsContent() {
  await connection();
  const user = await requirePageUser();
  const { announcements, people } = await getAnnouncementsBundle();
  return <AnnouncementsFeed user={user} announcements={announcements} people={people} />;
}

export default function AnnouncementsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnnouncementsContent />
    </Suspense>
  );
}
