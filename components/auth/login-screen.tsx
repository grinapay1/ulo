"use client";

import { motion } from "framer-motion";
import { Logo } from "@/components/brand/logo";
import { LoginForm } from "@/components/auth/login-form";

export function LoginScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#eef3ef] p-4 sm:p-8">
      <motion.div
        className="grid w-full max-w-5xl overflow-hidden rounded-[28px] bg-white shadow-[0_24px_80px_rgba(10,74,38,0.12)] md:grid-cols-2"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <section className="ulo-gradient relative flex min-h-[320px] flex-col items-center justify-center px-8 py-12 text-center text-white md:min-h-[640px]">
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Logo variant="mark-white" height={148} className="mx-auto" />
          </motion.div>
          <h1 className="mt-10 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            Home for our work.
          </h1>
          <p className="mt-3 text-sm text-white/80 sm:text-base">Ulo means “home” in Igbo.</p>
          <p className="absolute bottom-6 text-xs text-white/70">Ulo by Grina</p>
        </section>
        <section className="ulo-grid flex flex-col justify-center px-6 py-10 sm:px-12">
          <Logo variant="horizontal" height={34} />
          <h2 className="mt-8 font-heading text-3xl font-semibold text-ulo-ink">Staff sign in</h2>
          <p className="mt-2 text-sm text-ulo-ink/65">Welcome home. Sign in to get to work.</p>
          <div className="mt-8">
            <LoginForm />
          </div>
          <div className="mt-6 rounded-xl border border-ulo-line bg-white/80 p-3 text-xs text-ulo-ink/70">
            <p className="font-medium text-ulo-ink">Demo staff accounts</p>
            <p className="mt-1">Admin: admin@grina.org · HomeAdmin123!</p>
            <p>Manager: manager@grina.org · HomeManager123!</p>
            <p>Staff: amaka@grina.org · HomeStaff123!</p>
          </div>
          <p className="mt-8 text-center text-xs text-ulo-ink/45">For Grina staff only · ulo.grina.org</p>
        </section>
      </motion.div>
    </main>
  );
}
