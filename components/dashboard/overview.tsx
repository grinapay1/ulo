"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import { CheckInPanel } from "@/components/hr/check-in-panel";
import { WhosInList } from "@/components/hr/whos-in";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { roleLabel } from "@/lib/authz";
import type { WhosInEntry } from "@/lib/types";
import type { CheckInRecord, PublicUser, SessionUser, TaskRecord } from "@/lib/types";

export function DashboardOverview({
  user,
  tasks,
  people,
  whosIn,
  myCheckIn,
}: {
  user: SessionUser;
  tasks: TaskRecord[];
  people: PublicUser[];
  whosIn: WhosInEntry[];
  myCheckIn: CheckInRecord | null;
}) {
  const mine = tasks.filter((task) => task.assigneeId === user.id);
  const open = tasks.filter((task) => task.status !== "done");
  const done = tasks.filter((task) => task.status === "done");
  const dueSoon = open.filter((task) => task.dueDate).slice(0, 5);
  const activePeople = people.filter((person) => person.status !== "disabled");

  const stats = [
    { label: "Open tasks", value: open.length },
    { label: "Assigned to you", value: mine.filter((task) => task.status !== "done").length },
    { label: "Completed", value: done.length },
    { label: "Staffs at home", value: activePeople.length },
  ];

  return (
    <div className="space-y-4 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:p-6 lg:p-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-sm text-ulo-ink/60">Welcome home, {user.name.split(" ")[0]}.</p>
        <h1 className="mt-1 font-heading text-2xl font-semibold sm:text-3xl">Your work home</h1>
        <p className="mt-1 max-w-2xl text-xs text-ulo-ink/65 sm:mt-2 sm:text-sm">
          {roleLabel(user.role)} · {user.title} · {user.department}
        </p>
      </motion.div>

      <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            className="rounded-xl border border-ulo-line bg-ulo-card px-3 py-3 shadow-sm sm:rounded-2xl sm:p-5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <p className="text-[11px] leading-snug text-ulo-ink/60 sm:text-sm">{stat.label}</p>
            <p className="mt-1 font-heading text-2xl font-semibold text-ulo-navy-deep sm:mt-2 sm:text-3xl">
              {stat.value}
            </p>
          </motion.div>
        ))}
      </div>

      <CheckInPanel myCheckIn={myCheckIn} />

      <WhosInList entries={whosIn} />

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-ulo-line bg-ulo-card p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
            <h2 className="font-heading text-lg font-semibold">Your open work</h2>
            <Link href="/tasks" className="cursor-pointer text-sm font-medium text-ulo-gold">
              Open tasks
            </Link>
          </div>
          <div className="space-y-3">
            {mine.filter((task) => task.status !== "done").length === 0 ? (
              <p className="text-sm text-ulo-ink/60">Nothing is assigned to you right now.</p>
            ) : (
              mine
                .filter((task) => task.status !== "done")
                .slice(0, 6)
                .map((task) => (
                  <Link
                    key={task.id}
                    href="/tasks"
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-ulo-line px-3 py-3 hover:bg-ulo-mist"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{task.title}</p>
                      <p className="text-xs text-ulo-ink/55">
                        {task.dueDate ? `Due ${format(parseISO(task.dueDate), "d MMM")}` : "No due date"}
                      </p>
                    </div>
                    <span className="shrink-0">
                      <Badge tone={task.priority === "urgent" || task.priority === "high" ? "amber" : "gold"}>
                        {task.priority}
                      </Badge>
                    </span>
                  </Link>
                ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-ulo-line bg-ulo-card p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
            <h2 className="font-heading text-lg font-semibold">Staffs</h2>
            <Link href="/people" className="cursor-pointer text-sm font-medium text-ulo-gold">
              View directory
            </Link>
          </div>
          <div className="space-y-3">
            {activePeople.slice(0, 6).map((person) => (
              <Link
                key={person.id}
                href={`/people/${person.id}`}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-1 py-1 hover:bg-ulo-mist"
              >
                <Avatar name={person.name} size="sm" />
                <div>
                  <p className="text-sm font-medium">{person.name}</p>
                  <p className="text-xs text-ulo-ink/55">{person.title}</p>
                </div>
              </Link>
            ))}
          </div>
          {dueSoon.length > 0 ? (
            <p className="mt-5 text-xs text-ulo-ink/50">{dueSoon.length} open tasks have due dates coming up.</p>
          ) : null}
        </section>
      </div>
    </div>
  );
}
