import "server-only";

import { getPrisma } from "@/lib/prisma";
import { createId } from "@/lib/store";
import { lessonKey } from "@/lib/learning/courses";

/**
 * Lesson progress: the only Learning data stored in the database.
 * Course and lesson content itself lives in lib/learning/courses.ts.
 */
export async function getCompletedLessonKeys(userId: string): Promise<Set<string>> {
  const rows = await getPrisma().lessonProgress.findMany({
    where: { userId },
    select: { courseSlug: true, lessonSlug: true },
  });
  return new Set(rows.map((row) => lessonKey(row.courseSlug, row.lessonSlug)));
}

export async function markLessonComplete(
  userId: string,
  courseSlug: string,
  lessonSlug: string,
): Promise<void> {
  const now = new Date();
  await getPrisma().lessonProgress.upsert({
    where: {
      userId_courseSlug_lessonSlug: { userId, courseSlug, lessonSlug },
    },
    create: {
      id: createId("lessonprogress"),
      userId,
      courseSlug,
      lessonSlug,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    update: { updatedAt: now },
  });
}
