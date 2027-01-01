import Link from "next/link";
import { ArrowRight, Award, GraduationCap, Sparkles } from "lucide-react";
import {
  countCompleted,
  courseCategory,
  courseDescription,
  courseLevel,
  courseTagline,
  courseTitle,
  courses,
} from "@/lib/learning/courses";
import { fill } from "@/lib/i18n/dictionaries";
import { getI18n } from "@/lib/i18n/server";

/**
 * The Learning section as it appears inside HR (side by side with Leave).
 * Shows the course catalogue with the VIEWER's own progress only — the
 * caller passes the completed-lesson keys for the signed-in user.
 * Course and lesson pages keep their own URLs under /learning/...; this
 * section is the compact embedded index that links into them.
 */
export async function LearningBoard({ completed }: { completed: Set<string> }) {
  const { t, locale } = await getI18n();
  const s = t.learning;
  return (
    <div className="space-y-3 sm:space-y-4">
      {courses.map((course) => {
        const done = countCompleted(course, completed);
        const total = course.lessons.length;
        const percent = total > 0 ? Math.round((done / total) * 100) : 0;
        const finished = done === total && total > 0;
        const level = courseLevel(course, locale);
        return (
          <Link
            key={course.slug}
            href={`/learning/${course.slug}`}
            className="group block cursor-pointer rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm transition hover:border-ulo-gold"
          >
            <div className="flex flex-wrap items-center gap-2">
              {course.bonus ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-ulo-gold px-2.5 py-0.5 text-xs font-bold text-white">
                  <Sparkles size={12} />
                  {s.bonusCourse}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1 rounded-full bg-ulo-mist px-2.5 py-0.5 text-xs font-medium text-ulo-muted">
                <GraduationCap size={13} />
                {courseCategory(course, locale)}
              </span>
              {level ? (
                <span className="inline-flex rounded-full bg-ulo-mist px-2.5 py-0.5 text-xs font-medium text-ulo-muted">
                  {level}
                </span>
              ) : null}
              {finished ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-ulo-gold-soft px-2.5 py-0.5 text-xs font-semibold text-ulo-navy-deep">
                  <Award size={13} />
                  {s.completedBadge}
                </span>
              ) : null}
            </div>
            <h3 className="mt-3 font-heading text-lg font-semibold text-ulo-navy-deep">{courseTitle(course, locale)}</h3>
            <p className="mt-0.5 text-sm font-medium text-ulo-gold">{courseTagline(course, locale)}</p>
            <p className="mt-1.5 text-sm leading-6 text-ulo-ink/65">{courseDescription(course, locale)}</p>
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-medium text-ulo-ink/60">
                <span>{fill(s.lessonsDone, { done, total })}</span>
                <span>{percent}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ulo-line">
                <div className="h-full rounded-full bg-ulo-gold" style={{ width: `${percent}%` }} />
              </div>
            </div>
            <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ulo-navy-deep">
              {done > 0 && !finished ? s.continueCourse : finished ? s.reviewCourse : s.startCourse}
              <ArrowRight size={16} className="text-ulo-gold transition group-hover:translate-x-0.5" />
            </p>
          </Link>
        );
      })}
      <p className="px-1 text-xs text-ulo-ink/50">{s.boardNote}</p>
    </div>
  );
}
