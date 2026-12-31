import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Award, BookOpen, CheckCircle2, GraduationCap, Languages, Sparkles, Wrench } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { PageSkeleton } from "@/components/page-skeleton";
import { countCompleted, courses } from "@/lib/learning/courses";
import { getCompletedLessonKeys } from "@/lib/learning/store";
import { requirePageUser } from "@/lib/queries";

const categories = [
  {
    icon: Languages,
    title: "Language learning",
    description: "Short, easy lessons to learn the languages you need for work, a little at a time.",
  },
  {
    icon: Wrench,
    title: "Skills for the job",
    description: "Practical skills for everyday work — tools, customer care, safety and more, added over time.",
  },
  {
    icon: BookOpen,
    title: "Company know-how",
    description: "How your company works: guides, handbooks and onboarding lessons, in one place for the whole team.",
  },
];

async function LearningContent() {
  const user = await requirePageUser();
  const completed = await getCompletedLessonKeys(user.id);

  return (
    <div className="space-y-4 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:p-6 lg:p-8">
      <div className="rounded-3xl bg-ulo-navy-deep p-6 text-white sm:p-8">
        <Logo variant="mark-white" height={44} />
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-ulo-gold">Learning &amp; Development Centre</p>
        <h1 className="mt-2 font-heading text-2xl font-semibold sm:text-3xl">Grow a little, every week</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75">
          Short lessons made for our team — languages, skills, and the Grina story. Learn at your own pace;
          your progress is saved as you go.
        </p>
      </div>

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        {courses.map((course) => {
          const done = countCompleted(course, completed);
          const total = course.lessons.length;
          const percent = total > 0 ? Math.round((done / total) * 100) : 0;
          const finished = done === total && total > 0;
          return (
            <Link
              key={course.slug}
              href={`/learning/${course.slug}`}
              className="group cursor-pointer rounded-2xl border border-ulo-line bg-white p-5 shadow-sm transition hover:border-ulo-gold sm:p-6"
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
              <h2 className="mt-3 font-heading text-xl font-semibold text-ulo-navy-deep">{course.title}</h2>
              <p className="mt-1 text-sm font-medium text-ulo-gold">{course.tagline}</p>
              <p className="mt-2 text-sm leading-6 text-ulo-ink/65">{course.description}</p>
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
      </div>

      <div>
        <h2 className="px-1 font-heading text-lg font-semibold text-ulo-navy-deep">What lives here</h2>
        <div className="mt-3 grid gap-3 sm:gap-4 md:grid-cols-3">
          {categories.map((category) => {
            const Icon = category.icon;
            return (
              <section key={category.title} className="rounded-2xl border border-ulo-line bg-white p-5 shadow-sm">
                <span className="inline-flex rounded-xl bg-ulo-gold-soft p-2.5 text-ulo-navy-deep">
                  <Icon size={20} />
                </span>
                <h3 className="mt-3 font-heading text-base font-semibold">{category.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-ulo-ink/65">{category.description}</p>
              </section>
            );
          })}
        </div>
        <p className="mt-3 flex items-center gap-1.5 px-1 text-xs text-ulo-ink/50">
          <CheckCircle2 size={13} className="text-ulo-gold" />
          More courses will be added over time — including more French lessons.
        </p>
      </div>
    </div>
  );
}

export default function LearningPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LearningContent />
    </Suspense>
  );
}
