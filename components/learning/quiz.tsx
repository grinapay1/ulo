"use client";

import { useState } from "react";
import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import type { QuizQuestion } from "@/lib/learning/courses";
import { cn } from "@/lib/utils";

/**
 * Lesson quiz: pick an answer, see straight away whether it is right,
 * and get your score when every question is answered. Nothing is stored —
 * the quiz is for learning; "Mark lesson complete" records the lesson.
 */
export function LessonQuiz({ questions }: { questions: QuizQuestion[] }) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));

  const answeredCount = answers.filter((answer) => answer !== null).length;
  const score = questions.reduce(
    (total, question, index) => total + (answers[index] === question.answer ? 1 : 0),
    0,
  );
  const finished = answeredCount === questions.length;

  function choose(questionIndex: number, optionIndex: number) {
    setAnswers((current) => {
      if (current[questionIndex] !== null) return current;
      const next = [...current];
      next[questionIndex] = optionIndex;
      return next;
    });
  }

  return (
    <section className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 font-heading text-xl font-semibold text-ulo-navy-deep">
        <HelpCircle size={21} className="text-ulo-gold" />
        Quick quiz
      </h2>
      <p className="mt-2 text-sm leading-6 text-ulo-ink/65">
        No pressure — tap an answer and see straight away if it is right.
      </p>

      <div className="mt-5 space-y-6">
        {questions.map((question, questionIndex) => {
          const chosen = answers[questionIndex];
          const isCorrect = chosen !== null && chosen === question.answer;
          return (
            <fieldset key={questionIndex}>
              <legend className="text-sm font-semibold leading-6 text-ulo-navy-deep">
                {questionIndex + 1}. {question.question}
              </legend>
              <div className="mt-2.5 grid gap-2">
                {question.options.map((option, optionIndex) => {
                  const isChosen = chosen === optionIndex;
                  const isAnswer = optionIndex === question.answer;
                  return (
                    <button
                      key={optionIndex}
                      type="button"
                      disabled={chosen !== null}
                      onClick={() => choose(questionIndex, optionIndex)}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition",
                        chosen === null && "border-ulo-line bg-ulo-card hover:border-ulo-gold hover:bg-ulo-gold-soft/40",
                        chosen !== null && isAnswer && "border-ulo-gold bg-ulo-gold-soft font-medium text-ulo-navy-deep",
                        chosen !== null && isChosen && !isAnswer && "border-red-300 bg-red-50 text-red-800",
                        chosen !== null && !isChosen && !isAnswer && "border-ulo-line bg-ulo-card text-ulo-ink/50",
                      )}
                    >
                      <span>{option}</span>
                      {chosen !== null && isAnswer ? <CheckCircle2 size={17} className="shrink-0 text-ulo-gold" /> : null}
                      {chosen !== null && isChosen && !isAnswer ? <XCircle size={17} className="shrink-0 text-red-500" /> : null}
                    </button>
                  );
                })}
              </div>
              {chosen !== null ? (
                <p className={cn("mt-2 text-sm leading-6", isCorrect ? "text-ulo-navy-deep" : "text-red-700")}>
                  {isCorrect ? "Correct. " : `Not quite — the answer is “${question.options[question.answer]}”. `}
                  {question.why ?? ""}
                </p>
              ) : null}
            </fieldset>
          );
        })}
      </div>

      {finished ? (
        <div className="mt-6 rounded-xl bg-ulo-navy-deep p-4 text-center sm:p-5">
          <p className="font-heading text-lg font-semibold text-white">
            You scored {score} of {questions.length}
          </p>
          <p className="mt-1 text-sm text-white/70">
            {score === questions.length
              ? "Perfect — you are ready to mark this lesson complete below."
              : "Good try. Scroll back through the lesson, then mark it complete when you feel ready."}
          </p>
        </div>
      ) : (
        <p className="mt-6 text-xs text-ulo-ink/50">
          Answered {answeredCount} of {questions.length}
        </p>
      )}
    </section>
  );
}
