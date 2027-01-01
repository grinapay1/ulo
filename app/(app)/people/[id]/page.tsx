import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { PageSkeleton } from "@/components/page-skeleton";
import { canManageUsers } from "@/lib/authz";
import { getI18n } from "@/lib/i18n/server";
import { getDirectory, getTasksBundle, requirePageUser } from "@/lib/queries";

async function PersonContent({ params }: { params: Promise<{ id: string }> }) {
  const { t } = await getI18n();
  const viewer = await requirePageUser();
  const { id } = await params;
  const [people, { tasks }] = await Promise.all([getDirectory(), getTasksBundle()]);
  // Company check: getDirectory() and getTasksBundle() are scoped to the
  // viewer's company on the server, so a person from another company is
  // simply not in this list and this page 404s for them.
  const person = people.find((item) => item.id === id);
  if (!person) notFound();
  const assigned = tasks.filter((task) => task.assigneeId === person.id);
  const showPermissions = canManageUsers(viewer) || viewer.id === person.id;

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      <Link href="/people" className="cursor-pointer text-sm font-medium text-ulo-gold">
        {t.people.detail.backToStaff}
      </Link>
      <section className="rounded-2xl border border-ulo-line bg-ulo-card p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <Avatar name={person.name} size="lg" />
          <div>
            <h1 className="font-heading text-3xl font-semibold">{person.name}</h1>
            <p className="mt-1 text-sm text-ulo-ink/65">
              {person.title} ·{" "}
              {t.people.departments[person.department.toLowerCase() as keyof typeof t.people.departments] ??
                person.department}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge>{t.common.roles[person.role]}</Badge>
              <Badge tone={person.status === "disabled" ? "red" : "gold"}>{t.people.status[person.status]}</Badge>
              {showPermissions
                ? person.permissions.map((permission) => (
                    <Badge key={permission} tone="blue">
                      {t.people.permissions[permission].label}
                    </Badge>
                  ))
                : null}
            </div>
          </div>
        </div>
        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-ulo-ink/45">{t.people.detail.workEmail}</dt>
            <dd className="text-sm">{person.email}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ulo-ink/45">{t.people.detail.phone}</dt>
            <dd className="text-sm">{person.phone || t.people.noPhone}</dd>
          </div>
        </dl>
      </section>
      <section className="rounded-2xl border border-ulo-line bg-ulo-card p-6 shadow-sm">
        <h2 className="font-heading text-lg font-semibold">{t.people.detail.assignedWork}</h2>
        <div className="mt-3 space-y-2">
          {assigned.length === 0 ? <p className="text-sm text-ulo-ink/60">{t.people.detail.noTasksAssigned}</p> : null}
          {assigned.map((task) => (
            <div key={task.id} className="rounded-xl border border-ulo-line px-3 py-2">
              <p className="text-sm font-medium">{task.title}</p>
              <p className="text-xs text-ulo-ink/55">
                {t.people.detail.taskStatus[task.status]} · {t.people.detail.taskPriority[task.priority]}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PersonContent params={params} />
    </Suspense>
  );
}
