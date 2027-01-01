"use server";

import { revalidatePath } from "next/cache";
import { getCourse, getLesson } from "@/lib/learning/courses";
import { markLessonComplete } from "@/lib/learning/store";
import { requireSessionUser } from "@/lib/session";
import { loc } from "@/lib/i18n/server";

export type LearningActionResult = { ok: true; message: string } | { ok: false; error: string };

export async function markLessonCompleteAction(
  courseSlug: string,
  lessonSlug: string,
): Promise<LearningActionResult> {
  const session = await requireSessionUser();

  // Slugs are validated against the course catalogue in code, so a client
  // can only ever complete a lesson that really exists.
  const course = getCourse(courseSlug);
  const lesson = course ? getLesson(course, lessonSlug) : undefined;
  if (!course || !lesson) {
    return { ok: false, error: await loc("That lesson was not found.") };
  }

  await markLessonComplete(session.id, courseSlug, lessonSlug);
  // Progress is shown in the Learning section inside HR (/learning itself
  // now redirects there), so refresh HR alongside the course pages.
  revalidatePath("/hr");
  revalidatePath(`/learning/${courseSlug}`);
  revalidatePath(`/learning/${courseSlug}/${lessonSlug}`);
  return { ok: true, message: await loc("Lesson complete. Well done!") };
}
