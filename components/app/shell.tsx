"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  CalendarDays,
  CalendarOff,
  CheckSquare,
  ClipboardList,
  GraduationCap,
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
import { ServiceWorkerRegister } from "@/components/push/sw-register";
import { RealtimeProvider, useRealtime } from "@/components/realtime/provider";
import { Avatar } from "@/components/ui/avatar";
import { logoutAction } from "@/lib/actions/auth";
import { roleLabel } from "@/lib/authz";
import type { SessionUser } from "@/lib/types";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon; badgeKey?: "chat" | "announcements" };

const nav: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/chat", label: "Chat", icon: MessageCircle, badgeKey: "chat" as const },
  { href: "/announcements", label: "Announcements", icon: Bell, badgeKey: "announcements" as const },
  { href: "/people", label: "Staffs", icon: Users },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/leave", label: "Leave", icon: CalendarOff },
  { href: "/learning", label: "Learning", icon: GraduationCap },
  { href: "/profile", label: "Profile", icon: UserRound },
];

// Leaders only — the /hr page itself also checks this on the server.
const leaderNav: NavItem[] = [{ href: "/hr", label: "HR — Who's in", icon: ClipboardList }];

const soon: { href: string; label: string; icon: LucideIcon }[] = [
  // { href: "/documents", label: "Documents", icon: FileText },
];

function NavBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      className="ml-auto rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold leading-none text-ulo-navy-deep"
      aria-label={`${count} unread`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function ShellChrome({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { announcementUnread, chatUnreadTotal } = useRealtime();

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
        {(user.role === "admin" || user.role === "manager" ? [...nav.slice(0, 5), ...leaderNav, ...nav.slice(5)] : nav).map((item) => {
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
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              <NavBadge count={badge} />
            </Link>
          );
        })}
      </div>
      {soon.length > 0 ? (
        <>
          <p className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">
            Coming soon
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
                    Soon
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
        <nav className="mt-8 flex-1 overflow-y-auto" aria-label="Primary">
          {links}
        </nav>
        <div className="rounded-2xl bg-white/10 p-3">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-white/70">{roleLabel(user.role)}</p>
            </div>
          </div>
          <form action={logoutAction} className="mt-3">
            <button
              type="submit"
              className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20"
            >
              <LogOut size={16} />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex h-dvh min-h-0 min-w-0 flex-col">
        <header className="z-40 flex shrink-0 items-center justify-between border-b border-ulo-line bg-white/95 px-4 py-2.5 backdrop-blur supports-[backdrop-filter]:bg-white/85 md:hidden">
          <Logo variant="horizontal" height={28} />
          <button
            type="button"
            className="relative flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-ulo-line"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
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
              aria-label="Dismiss menu"
              onClick={() => setOpen(false)}
            />
            <aside className="ulo-gradient relative z-10 flex h-full w-[min(18rem,86vw)] flex-col p-5 text-white shadow-xl">
              <div className="mb-6 flex shrink-0 items-center justify-between">
                <Logo variant="horizontal-white" height={28} />
                <button
                  type="button"
                  className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg"
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>
              <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4" aria-label="Primary">
                {links}
              </nav>
              <div className="shrink-0 border-t border-white/15 pt-4 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
                <div className="mb-3 flex items-center gap-3 rounded-2xl bg-white/10 p-3">
                  <Avatar name={user.name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    <p className="truncate text-xs text-white/70">{roleLabel(user.role)}</p>
                  </div>
                </div>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm"
                  >
                    <LogOut size={16} />
                    Sign out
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
