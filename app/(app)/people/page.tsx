import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { PeopleDirectory } from "@/components/people/directory";
import { getDirectory, requirePageUser } from "@/lib/queries";

async function PeopleContent() {
  const user = await requirePageUser();
  const people = await getDirectory();
  return <PeopleDirectory user={user} people={people} />;
}

export default function PeoplePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PeopleContent />
    </Suspense>
  );
}
