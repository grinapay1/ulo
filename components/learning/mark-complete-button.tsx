"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { markLessonCompleteAction } from "@/lib/actions/learning";
import { useI18n } from "@/lib/i18n/client";

export function MarkCompleteButton({
  courseSlug,
  lessonSlug,
  completed,
}: {
  courseSlug: string;
  lessonSlug: string;
  completed: boolean;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const [pending, setPending] = useState(false);

  if (completed) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-ulo-gold/50 bg-ulo-gold-soft/60 px-4 py-4 text-sm font-semibold text-ulo-navy-deep">
        <CheckCircle2 size={19} className="text-ulo-gold" />
        {t.learning.lessonCompletedBanner}
      </div>
    );
  }

  async function markComplete() {
    setPending(true);
    try {
      const result = await markLessonCompleteAction(courseSlug, lessonSlug);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <Button type="button" className="min-h-12 w-full text-base" disabled={pending} onClick={() => void markComplete()}>
      <CheckCircle2 size={19} />
      {pending ? t.learning.saving : t.learning.markComplete}
    </Button>
  );
}
