import { BookOpen, GraduationCap, Languages, Wrench } from "lucide-react";
import { Logo } from "@/components/brand/logo";

/**
 * Learning & Development Centre — real section, courses coming later.
 * No courses are listed as available: categories describe what will live
 * here so each company can add its own courses and track progress later.
 */
const categories = [
  {
    icon: Languages,
    title: "Language learning",
    description:
      "Short, easy lessons to help staff learn the languages they need for work, a little at a time. First language courses are being prepared.",
  },
  {
    icon: Wrench,
    title: "Skills for the job",
    description:
      "Practical skills for everyday work — tools, customer care, safety and more. Courses will be added by your company over time.",
  },
  {
    icon: BookOpen,
    title: "Company know-how",
    description:
      "How your company works: guides, handbooks and onboarding lessons, kept in one place for the whole team.",
  },
];

export default function LearningPage() {
  return (
    <div className="space-y-4 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:p-6 lg:p-8">
      <div className="rounded-3xl bg-ulo-navy-deep p-6 text-white sm:p-8">
        <Logo variant="mark-white" height={44} />
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-ulo-gold">Coming soon</p>
        <h1 className="mt-2 font-heading text-2xl font-semibold sm:text-3xl">Learning &amp; Development Centre</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75">
          A home for growing at work — easy language lessons and practical skills for every member of staff.
          The first courses are being prepared, and this is where they will live.
        </p>
      </div>

      <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
        {categories.map((category) => {
          const Icon = category.icon;
          return (
            <section key={category.title} className="rounded-2xl border border-ulo-line bg-white p-5 shadow-sm">
              <span className="inline-flex rounded-xl bg-ulo-gold-soft p-2.5 text-ulo-navy-deep">
                <Icon size={20} />
              </span>
              <h2 className="mt-3 font-heading text-lg font-semibold">{category.title}</h2>
              <p className="mt-1.5 text-sm leading-6 text-ulo-ink/65">{category.description}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ulo-mist px-2.5 py-0.5 text-xs font-medium text-ulo-muted">
                <GraduationCap size={13} />
                Courses coming soon
              </p>
            </section>
          );
        })}
      </div>

      <p className="text-xs text-ulo-ink/50">
        Later: each company will be able to add its own courses here and see who has completed what.
      </p>
    </div>
  );
}
