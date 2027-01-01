import { Check, Lightbulb, PenLine, X } from "lucide-react";
import type { LessonSection } from "@/lib/learning/courses";
import { getI18n } from "@/lib/i18n/server";

/** Renders URLs inside lesson text as real links. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((part, index) =>
        /^https?:\/\//.test(part) ? (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-ulo-gold underline decoration-ulo-gold/40 underline-offset-2 break-all"
          >
            {part}
          </a>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="font-heading text-xl font-semibold text-ulo-navy-deep">{children}</h2>;
}

/**
 * Lesson BODY content (headings, phrases, dialogues, steps, model posts,
 * explanations) stays in its authored language — only the fixed UI chrome
 * (the "Words we use / avoid" panel labels) is translated.
 */
export async function LessonSections({ sections }: { sections: LessonSection[] }) {
  const { t } = await getI18n();
  return (
    <div className="space-y-4">
      {sections.map((section, index) => {
        switch (section.kind) {
          case "text":
            return (
              <section key={index} className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm sm:p-6">
                <SectionHeading>{section.heading}</SectionHeading>
                {section.paragraphs?.map((paragraph, i) => (
                  <p key={i} className="mt-2 text-sm leading-6 text-ulo-ink/75">
                    <RichText text={paragraph} />
                  </p>
                ))}
                {section.bullets ? (
                  <ul className="mt-3 space-y-2">
                    {section.bullets.map((bullet, i) => (
                      <li key={i} className="flex gap-2.5 text-sm leading-6 text-ulo-ink/75">
                        <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ulo-gold" />
                        <span>
                          <RichText text={bullet} />
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            );
          case "callout":
            return (
              <section
                key={index}
                className="rounded-2xl border border-ulo-gold/50 bg-ulo-gold-soft/60 p-5 shadow-sm sm:p-6"
              >
                <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-ulo-navy-deep">
                  <Lightbulb size={19} className="text-ulo-gold" />
                  {section.heading}
                </h2>
                <p className="mt-2 text-sm leading-6 text-ulo-ink/80">
                  <RichText text={section.text} />
                </p>
              </section>
            );
          case "phrases":
            return (
              <section key={index} className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm sm:p-6">
                <SectionHeading>{section.heading}</SectionHeading>
                {section.intro ? <p className="mt-2 text-sm leading-6 text-ulo-ink/65">{section.intro}</p> : null}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {section.items.map((item) => (
                    <div key={item.term} className="rounded-xl border border-ulo-line bg-ulo-mist/60 p-4">
                      <p className="font-heading text-base font-semibold text-ulo-navy-deep">{item.term}</p>
                      {item.sound ? <p className="mt-0.5 text-xs font-medium text-ulo-gold">{item.sound}</p> : null}
                      <p className="mt-1.5 text-sm text-ulo-ink/75">{item.meaning}</p>
                      {item.note ? <p className="mt-1 text-xs leading-5 text-ulo-ink/55">{item.note}</p> : null}
                    </div>
                  ))}
                </div>
              </section>
            );
          case "dialogue":
            return (
              <section key={index} className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm sm:p-6">
                <SectionHeading>{section.heading}</SectionHeading>
                {section.intro ? <p className="mt-2 text-sm leading-6 text-ulo-ink/65">{section.intro}</p> : null}
                <div className="mt-4 space-y-4">
                  {section.scenes.map((scene, i) => (
                    <div key={i} className="rounded-xl bg-ulo-navy-deep p-4 sm:p-5">
                      {scene.title ? (
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ulo-gold">{scene.title}</p>
                      ) : null}
                      <div className="mt-2 space-y-3">
                        {scene.lines.map((line, j) => (
                          <div key={j}>
                            <p className="text-sm leading-6 text-white">
                              <span className="font-semibold text-ulo-gold-light">{line.speaker}:</span> {line.text}
                            </p>
                            {line.translation ? <p className="text-xs leading-5 text-white/55">{line.translation}</p> : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          case "steps":
            return (
              <section key={index} className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm sm:p-6">
                <SectionHeading>{section.heading}</SectionHeading>
                {section.intro ? <p className="mt-2 text-sm leading-6 text-ulo-ink/65">{section.intro}</p> : null}
                <ol className="mt-4 space-y-3">
                  {section.steps.map((step, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ulo-gold font-heading text-sm font-bold text-white">
                        {i + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-ulo-navy-deep">{step.title}</p>
                        <p className="mt-0.5 text-sm leading-6 text-ulo-ink/70">
                          <RichText text={step.text} />
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            );
          case "words":
            return (
              <section key={index} className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm sm:p-6">
                <SectionHeading>{section.heading}</SectionHeading>
                {section.intro ? <p className="mt-2 text-sm leading-6 text-ulo-ink/65">{section.intro}</p> : null}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-ulo-gold/40 bg-ulo-gold-soft/50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ulo-navy-deep">{t.learning.wordsUse}</p>
                    <ul className="mt-2.5 space-y-1.5">
                      {section.use.map((word) => (
                        <li key={word} className="flex items-center gap-2 text-sm text-ulo-ink/80">
                          <Check size={15} className="shrink-0 text-ulo-gold" />
                          {word}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-red-700">{t.learning.wordsAvoid}</p>
                    <ul className="mt-2.5 space-y-1.5">
                      {section.avoid.map((word) => (
                        <li key={word} className="flex items-center gap-2 text-sm text-ulo-ink/80">
                          <X size={15} className="shrink-0 text-red-500" />
                          {word}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            );
          case "examples":
            return (
              <section key={index} className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm sm:p-6">
                <SectionHeading>{section.heading}</SectionHeading>
                {section.intro ? <p className="mt-2 text-sm leading-6 text-ulo-ink/65">{section.intro}</p> : null}
                <div className="mt-4 space-y-3">
                  {section.posts.map((post) => (
                    <article key={post.label} className="rounded-xl border border-ulo-line bg-ulo-mist/60 p-4">
                      <p className="inline-flex rounded-full bg-ulo-navy-deep px-2.5 py-0.5 text-xs font-semibold text-ulo-gold-light">
                        {post.label}
                      </p>
                      <p className="mt-2.5 text-sm leading-6 text-ulo-ink/80">
                        <RichText text={post.text} />
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            );
          case "practice":
            return (
              <section key={index} className="rounded-2xl border-2 border-dashed border-ulo-gold/60 bg-ulo-card p-5 sm:p-6">
                <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-ulo-navy-deep">
                  <PenLine size={19} className="text-ulo-gold" />
                  {section.heading}
                </h2>
                <p className="mt-2 text-sm leading-6 text-ulo-ink/75">
                  <RichText text={section.text} />
                </p>
              </section>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
