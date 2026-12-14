"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { roleLabel } from "@/lib/authz";
import type { PublicUser, SessionUser, TaskRecord } from "@/lib/types";

export function DashboardOverview({
  user,
  tasks,
  people,
}: {
  user: SessionUser;
  tasks: TaskRecord[];
  people: PublicUser[];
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
    { label: "People at home", value: activePeople.length },
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-sm text-ulo-ink/60">Welcome home, {user.name.split(" ")[0]}.</p>
        <h1 className="mt-1 font-heading text-3xl font-semibold">Your work home</h1>
        <p className="mt-2 max-w-2xl text-sm text-ulo-ink/65">
          {roleLabel(user.role)} · {user.title} · {user.department}
        </p>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            className="rounded-2xl border border-ulo-line bg-white p-5 shadow-sm"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <p className="text-sm text-ulo-ink/60">{stat.label}</p>
            <p className="mt-2 font-heading text-3xl font-semibold text-ulo-deep">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-ulo-line bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold">Your open work</h2>
            <Link href="/tasks" className="cursor-pointer text-sm font-medium text-ulo-green">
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
                    <div>
                      <p className="text-sm font-medium">{task.title}</p>
                      <p className="text-xs text-ulo-ink/55">
                        {task.dueDate ? `Due ${format(parseISO(task.dueDate), "d MMM")}` : "No due date"}
                      </p>
                    </div>
                    <Badge tone={task.priority === "urgent" || task.priority === "high" ? "amber" : "green"}>
                      {task.priority}
                    </Badge>
                  </Link>
                ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-ulo-line bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold">People</h2>
            <Link href="/people" className="cursor-pointer text-sm font-medium text-ulo-green">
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
