"use client";

import { motion } from "framer-motion";
import { Logo } from "@/components/brand/logo";
import { useI18n } from "@/lib/i18n/client";

export function ComingSoon({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-6">
      <motion.div
        className="w-full max-w-lg rounded-3xl border border-ulo-line bg-ulo-card p-8 text-center shadow-sm"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Logo variant="stacked" height={88} className="mx-auto" />
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-ulo-gold">{t.misc.comingSoon.label}</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold text-ulo-ink">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-ulo-ink/65">{description}</p>
      </motion.div>
    </div>
  );
}
