import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, Award, CheckCircle2, GraduationCap, Lock, Sparkles } from "lucide-react";
import { PageSkeleton } from "@/components/page-skeleton";
import { countCompleted, getCourse, lessonKey } from "@/lib/learning/courses";
import { getCompletedLessonKeys } from "@/lib/learning/store";
import { requirePageUser } from "@/lib/queries";

async function CourseContent({ params }: { params: Promise<{ courseSlug: string }> }) {
  const user = await requirePageUser();
  const { courseSlug } = await params;
  const course = getCourse(courseSlug);
  if (!course) notFound();

  const completed = await getCompletedLessonKeys(user.id);
  const done = countCompleted(course, completed);
  const total = course.lessons.length;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:p-6 lg:p-8">
      <Link href="/hr#learning" className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-ulo-gold">
        <ArrowLeft size={16} />
        All courses
      </Link>

      <div className="rounded-3xl bg-ulo-navy-deep p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          {course.bonus ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-ulo-gold px-2.5 py-0.5 text-xs font-bold text-white">
              <Sparkles size={12} />
              BONUS COURSE
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white/80">
            <GraduationCap size={13} />
            {course.category}
          </span>
          {course.level ? (
            <span className="inline-flex rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white/80">
              {course.level}
            </span>
          ) : null}
        </div>
        <h1 className="mt-3 font-heading text-2xl font-semibold sm:text-3xl">{course.title}</h1>
        <p className="mt-1 text-sm font-medium text-ulo-gold-light">{course.tagline}</p>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/75">{course.description}</p>
        <div className="mt-5 max-w-md">
          <div className="flex items-center justify-between text-xs font-medium text-white/70">
            <span>
              {done} of {total} lessons done
            </span>
            <span>{percent}%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-ulo-gold" style={{ width: `${percent}%` }} />
          </div>
        </div>
        {done === total && total > 0 ? (
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ulo-gold px-3 py-1 text-xs font-bold text-white">
            <Award size={14} />
            Course completed — well done!
          </p>
        ) : null}
      </div>

      <div className="space-y-3">
        {course.lessons.map((lesson, index) => {
          const isDone = completed.has(lessonKey(course.slug, lesson.slug));
          return (
            <Link
              key={lesson.slug}
              href={`/learning/${course.slug}/${lesson.slug}`}
              className="group flex cursor-pointer items-center gap-4 rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm transition hover:border-ulo-gold"
            >
              <span
                className={
                  isDone
                    ? "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ulo-gold text-white"
                    : "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ulo-navy-deep font-heading text-base font-bold text-ulo-gold-light"
                }
              >
                {isDone ? <CheckCircle2 size={20} /> : index + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-heading text-base font-semibold text-ulo-navy-deep sm:text-lg">
                  Lesson {index + 1} — {lesson.title}
                </span>
                <span className="mt-0.5 block text-sm leading-6 text-ulo-ink/60">{lesson.intro}</span>
                <span className="mt-1 block text-xs font-medium text-ulo-ink/50">
                  {isDone ? "Completed" : lesson.quiz ? "Lesson + quiz" : "Lesson"}
                </span>
              </span>
              <ArrowRight size={18} className="shrink-0 text-ulo-gold transition group-hover:translate-x-0.5" />
            </Link>
          );
        })}

        {course.upcomingLessons.map((upcoming) => (
          <div
            key={upcoming.title}
            className="flex items-center gap-4 rounded-2xl border border-dashed border-ulo-line bg-ulo-mist/50 p-5"
            aria-disabled="true"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ulo-line/70 text-ulo-muted">
              <Lock size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-heading text-base font-semibold text-ulo-ink/50">{upcoming.title}</span>
              {upcoming.note ? <span className="mt-0.5 block text-xs font-medium text-ulo-ink/45">{upcoming.note}</span> : null}
            </span>
            <span className="shrink-0 rounded-full bg-ulo-line/70 px-2.5 py-0.5 text-xs font-medium text-ulo-muted">
              Coming next
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CoursePage({ params }: { params: Promise<{ courseSlug: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CourseContent params={params} />
    </Suspense>
  );
}
