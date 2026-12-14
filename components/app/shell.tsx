"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  CalendarDays,
  CheckSquare,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Users,
  Clock3,
  UserRound,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { logoutAction } from "@/lib/actions/auth";
import { roleLabel } from "@/lib/authz";
import type { SessionUser } from "@/lib/types";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/people", label: "People", icon: Users },
  { href: "/profile", label: "Profile", icon: UserRound },
];

const soon = [
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/announcements", label: "Announcements", icon: Bell },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/leave", label: "Leave", icon: Clock3 },
];

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const links = (
    <>
      <div className="space-y-1">
        {nav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-white text-ulo-deep shadow-sm" : "text-white/85 hover:bg-white/10",
              )}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </div>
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
              onClick={() => setOpen(false)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                active ? "bg-white text-ulo-deep" : "text-white/75 hover:bg-white/10",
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
  );

  return (
    <div className="min-h-screen bg-ulo-mist lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="ulo-gradient hidden min-h-screen flex-col p-5 text-white lg:flex">
        <Link href="/dashboard" className="cursor-pointer px-1">
          <Logo variant="horizontal-white" height={32} />
        </Link>
        <nav className="mt-8 flex-1">{links}</nav>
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
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20"
            >
              <LogOut size={16} />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between border-b border-ulo-line bg-white px-4 py-3 lg:hidden">
          <Logo variant="horizontal" height={28} />
          <button
            type="button"
            className="cursor-pointer rounded-lg border border-ulo-line p-2"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>
        </header>

        {open ? (
          <div
            className="fixed inset-0 z-50 bg-ulo-deep/40 lg:hidden"
            onClick={() => setOpen(false)}
          >
            <aside
              className="ulo-gradient relative z-50 h-full w-72 p-5 text-white"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-6 flex items-center justify-between">
                <Logo variant="horizontal-white" height={28} />
                <button
                  type="button"
                  className="cursor-pointer rounded-lg p-2"
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>
              {links}
              <form action={logoutAction} className="mt-6">
                <button
                  type="submit"
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm"
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              </form>
            </aside>
          </div>
        ) : null}

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
