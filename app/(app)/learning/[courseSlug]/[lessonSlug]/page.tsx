import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { LessonSections } from "@/components/learning/lesson-sections";
import { MarkCompleteButton } from "@/components/learning/mark-complete-button";
import { LessonQuiz } from "@/components/learning/quiz";
import { PageSkeleton } from "@/components/page-skeleton";
import { courseTitle, getCourse, getLesson, lessonKey, lessonTitle } from "@/lib/learning/courses";
import { getCompletedLessonKeys } from "@/lib/learning/store";
import { fill } from "@/lib/i18n/dictionaries";
import { getI18n } from "@/lib/i18n/server";
import { requirePageUser } from "@/lib/queries";

async function LessonContent({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonSlug: string }>;
}) {
  const user = await requirePageUser();
  const { t, locale } = await getI18n();
  const s = t.learning;
  const { courseSlug, lessonSlug } = await params;
  const course = getCourse(courseSlug);
  if (!course) notFound();
  const lesson = getLesson(course, lessonSlug);
  if (!lesson) notFound();

  const completed = await getCompletedLessonKeys(user.id);
  const isDone = completed.has(lessonKey(course.slug, lesson.slug));
  const index = course.lessons.findIndex((item) => item.slug === lesson.slug);
  const previous = index > 0 ? course.lessons[index - 1] : null;
  const next = index >= 0 && index < course.lessons.length - 1 ? course.lessons[index + 1] : null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:p-6 lg:p-8">
      <Link
        href={`/learning/${course.slug}`}
        className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-ulo-gold"
      >
        <ArrowLeft size={16} />
        {courseTitle(course, locale)}
      </Link>

      <div className="rounded-3xl bg-ulo-navy-deep p-6 text-white sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ulo-gold">
          {fill(s.lessonOf, { n: index + 1, total: course.lessons.length })}
        </p>
        <h1 className="mt-2 font-heading text-2xl font-semibold sm:text-3xl">{lessonTitle(lesson, locale)}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75">{lesson.intro}</p>
        {isDone ? (
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ulo-gold px-3 py-1 text-xs font-bold text-white">
            <CheckCircle2 size={14} />
            {s.youCompletedLesson}
          </p>
        ) : null}
      </div>

      <LessonSections sections={lesson.sections} />

      {lesson.quiz ? <LessonQuiz questions={lesson.quiz} /> : null}

      <MarkCompleteButton courseSlug={course.slug} lessonSlug={lesson.slug} completed={isDone} />

      <nav className="flex items-center justify-between gap-3 pt-1">
        {previous ? (
          <Link
            href={`/learning/${course.slug}/${previous.slug}`}
            className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-ulo-gold"
          >
            <ArrowLeft size={16} />
            {s.previousLesson}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`/learning/${course.slug}/${next.slug}`}
            className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-ulo-gold"
          >
            {s.nextLesson}
            <ArrowRight size={16} />
          </Link>
        ) : (
          <Link href={`/learning/${course.slug}`} className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-ulo-gold">
            {s.backToCourse}
            <ArrowRight size={16} />
          </Link>
        )}
      </nav>
    </div>
  );
}

export default function LessonPage({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonSlug: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LessonContent params={params} />
    </Suspense>
  );
}
