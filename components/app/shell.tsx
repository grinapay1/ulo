"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Users,
  UserRound,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { PreferenceControls } from "@/components/app/preferences";
import { ServiceWorkerRegister } from "@/components/push/sw-register";
import { RealtimeProvider, useRealtime } from "@/components/realtime/provider";
import { Avatar } from "@/components/ui/avatar";
import { logoutAction } from "@/lib/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { fill, type Dict } from "@/lib/i18n/dictionaries";
import type { SessionUser } from "@/lib/types";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  labelKey: keyof Dict["common"]["nav"];
  icon: LucideIcon;
  badgeKey?: "chat" | "announcements";
};

const nav: NavItem[] = [
  { href: "/dashboard", labelKey: "home", icon: LayoutDashboard },
  { href: "/tasks", labelKey: "tasks", icon: CheckSquare },
  { href: "/chat", labelKey: "chat", icon: MessageCircle, badgeKey: "chat" as const },
  { href: "/announcements", labelKey: "announcements", icon: Bell, badgeKey: "announcements" as const },
  { href: "/people", labelKey: "people", icon: Users },
  // HR is for everyone: staff see only the Leave and Learning sections
  // inside it, while leaders also see attendance, presence and login
  // history. The /hr page enforces that split on the server.
  { href: "/hr", labelKey: "hr", icon: ClipboardList },
  { href: "/calendar", labelKey: "calendar", icon: CalendarDays },
  { href: "/profile", labelKey: "profile", icon: UserRound },
];

const soon: { href: string; label: string; icon: LucideIcon }[] = [
  // { href: "/documents", label: "Documents", icon: FileText },
];

function NavBadge({ count }: { count: number }) {
  const { t } = useI18n();
  if (count <= 0) return null;
  return (
    <span
      className="ml-auto rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold leading-none text-ulo-navy-deep"
      aria-label={fill(t.common.unread, { count })}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function ShellChrome({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { announcementUnread, chatUnreadTotal } = useRealtime();
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const badgeFor = (key?: "chat" | "announcements") => {
    if (key === "chat") return chatUnreadTotal;
    if (key === "announcements") return announcementUnread;
    return 0;
  };

  const links = (
    <>
      <div className="space-y-1">
        {nav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          const badge = badgeFor(item.badgeKey);
          return (
            <Link
              key={item.href}
              href={item.href}
              onNavigate={() => setOpen(false)}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-white text-ulo-navy-deep shadow-sm" : "text-white/85 hover:bg-white/10",
              )}
            >
              <Icon size={18} />
              <span className="min-w-0 flex-1 truncate">{t.common.nav[item.labelKey]}</span>
              <NavBadge count={badge} />
            </Link>
          );
        })}
      </div>
      {soon.length > 0 ? (
        <>
          <p className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">
            {t.common.nav.comingSoon}
          </p>
          <div className="mt-2 space-y-1">
            {soon.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onNavigate={() => setOpen(false)}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                    active ? "bg-white text-ulo-navy-deep" : "text-white/75 hover:bg-white/10",
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={18} />
                    {item.label}
                  </span>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] uppercase tracking-wide">
                    {t.common.nav.soon}
                  </span>
                </Link>
              );
            })}
          </div>
        </>
      ) : null}
    </>
  );

  return (
    <div className="h-dvh overflow-x-hidden bg-ulo-mist md:grid md:grid-cols-[240px_minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="ulo-gradient hidden h-dvh flex-col p-5 text-white md:flex">
        <Link href="/dashboard" className="cursor-pointer px-1">
          <Logo variant="horizontal-white" height={32} />
        </Link>
        <nav className="mt-8 flex-1 overflow-y-auto" aria-label={t.common.nav.primary}>
          {links}
        </nav>
        <div className="mb-3">
          <PreferenceControls onDarkSidebar />
        </div>
        <div className="rounded-2xl bg-white/10 p-3">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-white/70">{t.common.roles[user.role]}</p>
            </div>
          </div>
          <form action={logoutAction} className="mt-3">
            <button
              type="submit"
              className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20"
            >
              <LogOut size={16} />
              {t.common.signOut}
            </button>
          </form>
        </div>
      </aside>

      <div className="flex h-dvh min-h-0 min-w-0 flex-col">
        <header className="z-40 flex shrink-0 items-center justify-between border-b border-ulo-line bg-ulo-card/95 px-4 py-2.5 backdrop-blur supports-[backdrop-filter]:bg-ulo-card/85 md:hidden">
          <Logo variant="horizontal" height={28} />
          <button
            type="button"
            className="relative flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-ulo-line"
            onClick={() => setOpen(true)}
            aria-label={t.common.openMenu}
          >
            <Menu size={18} />
            {announcementUnread + chatUnreadTotal > 0 ? (
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden />
            ) : null}
          </button>
        </header>

        {open ? (
          <div className="fixed inset-0 z-50 md:hidden">
            <button
              type="button"
              className="absolute inset-0 cursor-pointer bg-ulo-navy-deep/40"
              aria-label={t.common.dismissMenu}
              onClick={() => setOpen(false)}
            />
            <aside className="ulo-gradient relative z-10 flex h-full w-[min(18rem,86vw)] flex-col p-5 text-white shadow-xl">
              <div className="mb-6 flex shrink-0 items-center justify-between">
                <Logo variant="horizontal-white" height={28} />
                <button
                  type="button"
                  className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg"
                  onClick={() => setOpen(false)}
                  aria-label={t.common.closeMenu}
                >
                  <X size={18} />
                </button>
              </div>
              <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4" aria-label={t.common.nav.primary}>
                {links}
              </nav>
              <div className="shrink-0 border-t border-white/15 pt-4 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
                <div className="mb-3">
                  <PreferenceControls onDarkSidebar />
                </div>
                <div className="mb-3 flex items-center gap-3 rounded-2xl bg-white/10 p-3">
                  <Avatar name={user.name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    <p className="truncate text-xs text-white/70">{t.common.roles[user.role]}</p>
                  </div>
                </div>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm"
                  >
                    <LogOut size={16} />
                    {t.common.signOut}
                  </button>
                </form>
              </div>
            </aside>
          </div>
        ) : null}

        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col overscroll-y-contain",
            pathname.startsWith("/chat") ? "overflow-hidden" : "overflow-y-auto",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  return (
    <RealtimeProvider user={user}>
      <ServiceWorkerRegister />
      <ShellChrome user={user}>{children}</ShellChrome>
    </RealtimeProvider>
  );
}
