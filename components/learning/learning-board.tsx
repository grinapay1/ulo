import Link from "next/link";
import { ArrowRight, Award, GraduationCap, Sparkles } from "lucide-react";
import { countCompleted, courses } from "@/lib/learning/courses";

/**
 * The Learning section as it appears inside HR (side by side with Leave).
 * Shows the course catalogue with the VIEWER's own progress only — the
 * caller passes the completed-lesson keys for the signed-in user.
 * Course and lesson pages keep their own URLs under /learning/...; this
 * section is the compact embedded index that links into them.
 */
export function LearningBoard({ completed }: { completed: Set<string> }) {
  return (
    <div className="space-y-3 sm:space-y-4">
      {courses.map((course) => {
        const done = countCompleted(course, completed);
        const total = course.lessons.length;
        const percent = total > 0 ? Math.round((done / total) * 100) : 0;
        const finished = done === total && total > 0;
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
                  BONUS COURSE
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1 rounded-full bg-ulo-mist px-2.5 py-0.5 text-xs font-medium text-ulo-muted">
                <GraduationCap size={13} />
                {course.category}
              </span>
              {course.level ? (
                <span className="inline-flex rounded-full bg-ulo-mist px-2.5 py-0.5 text-xs font-medium text-ulo-muted">
                  {course.level}
                </span>
              ) : null}
              {finished ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-ulo-gold-soft px-2.5 py-0.5 text-xs font-semibold text-ulo-navy-deep">
                  <Award size={13} />
                  Completed
                </span>
              ) : null}
            </div>
            <h3 className="mt-3 font-heading text-lg font-semibold text-ulo-navy-deep">{course.title}</h3>
            <p className="mt-0.5 text-sm font-medium text-ulo-gold">{course.tagline}</p>
            <p className="mt-1.5 text-sm leading-6 text-ulo-ink/65">{course.description}</p>
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-medium text-ulo-ink/60">
                <span>
                  {done} of {total} lessons done
                </span>
                <span>{percent}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ulo-line">
                <div className="h-full rounded-full bg-ulo-gold" style={{ width: `${percent}%` }} />
              </div>
            </div>
            <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ulo-navy-deep">
              {done > 0 && !finished ? "Continue the course" : finished ? "Review the course" : "Start the course"}
              <ArrowRight size={16} className="text-ulo-gold transition group-hover:translate-x-0.5" />
            </p>
          </Link>
        );
      })}
      <p className="px-1 text-xs text-ulo-ink/50">
        Short lessons made for our team — languages, skills, and the Grina story. Your progress is saved as you go;
        more courses are added over time.
      </p>
    </div>
  );
}
