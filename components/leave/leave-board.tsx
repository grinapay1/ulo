"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarOff, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import {
  cancelLeaveRequestAction,
  createLeaveRequestAction,
  decideLeaveRequestAction,
} from "@/lib/actions/leave";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/dictionaries";
import { fmtDate } from "@/lib/i18n/format";
import {
  formatLeaveRangeWithDays,
  leaveDayCount,
  type LeaveRangeLabels,
} from "@/lib/leave-utils";
import {
  LEAVE_TYPES,
  type LeaveRequestRecord,
  type LeaveStatus,
  type LeaveType,
  type PublicUser,
  type SessionUser,
} from "@/lib/types";
import { cn } from "@/lib/utils";

function statusTone(status: LeaveStatus): "amber" | "gold" | "red" | "slate" {
  if (status === "pending") return "amber";
  if (status === "approved") return "gold";
  if (status === "declined") return "red";
  return "slate";
}

function StatusBadge({ status }: { status: LeaveStatus }) {
  const { t } = useI18n();
  return <Badge tone={statusTone(status)}>{t.leave.statuses[status]}</Badge>;
}

export function LeaveBoard({
  user,
  myRequests: initialMine,
  approvals: initialApprovals,
  people,
  onLeaveToday = null,
  upcomingLeave = null,
  embedded = false,
}: {
  user: SessionUser;
  myRequests: LeaveRequestRecord[];
  /** null for staff — leaders (HR/management) get the approvals queue, minus their own requests. */
  approvals: LeaveRequestRecord[] | null;
  people: PublicUser[];
  /** Leaders only — approved leave covering today / starting later. null hides the summary. */
  onLeaveToday?: LeaveRequestRecord[] | null;
  upcomingLeave?: LeaveRequestRecord[] | null;
  /** Embedded inside the HR page: no standalone page chrome (the HR page heads the section). */
  embedded?: boolean;
}) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const rangeLabels: LeaveRangeLabels = {
    range: t.leave.range.range,
    rangeWithDays: t.leave.range.rangeWithDays,
    day: t.leave.range.day,
    days: t.leave.range.days,
  };
  const rangeWithDays = (startDate: string, endDate: string) =>
    formatLeaveRangeWithDays(startDate, endDate, locale, rangeLabels);
  const submittedLabel = (iso: string) => fmtDate(iso, "EEE d MMM yyyy", locale);
  const [mine, setMine] = useState(initialMine);
  const [approvals, setApprovals] = useState(initialApprovals);
  const [type, setType] = useState<LeaveType>("annual");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [decidingId, setDecidingId] = useState<string | null>(null);

  useEffect(() => setMine(initialMine), [initialMine]);
  useEffect(() => setApprovals(initialApprovals), [initialApprovals]);

  const peopleById = useMemo(
    () => new Map(people.map((person) => [person.id, person])),
    [people],
  );

  const pickedDays =
    startDate && endDate && endDate >= startDate ? leaveDayCount(startDate, endDate) : 0;
  const rangeError =
    startDate && endDate && endDate < startDate ? t.leave.form.rangeError : null;

  async function submitRequest() {
    if (!startDate || !endDate) {
      toast.error(t.leave.form.pickBothDates);
      return;
    }
    if (rangeError) {
      toast.error(rangeError);
      return;
    }
    setSubmitting(true);
    try {
      const result = await createLeaveRequestAction({
        type,
        startDate,
        endDate,
        reason: reason.trim() || undefined,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setMine((current) => [result.request, ...current]);
      setStartDate("");
      setEndDate("");
      setReason("");
      setType("annual");
      toast.success(t.leave.form.sentToast);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelRequest(request: LeaveRequestRecord) {
    const confirmed = window.confirm(
      fill(t.leave.mine.cancelConfirm, {
        range: rangeWithDays(request.startDate, request.endDate),
      }),
    );
    if (!confirmed) return;
    const result = await cancelLeaveRequestAction({ id: request.id });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setMine((current) =>
      current.map((item) => (item.id === result.request.id ? result.request : item)),
    );
    toast.success(t.leave.mine.cancelledToast);
    router.refresh();
  }

  async function decide(request: LeaveRequestRecord, decision: "approved" | "declined") {
    setDecidingId(request.id);
    try {
      const result = await decideLeaveRequestAction({
        id: request.id,
        decision,
        note: notes[request.id]?.trim() || undefined,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setApprovals((current) => (current ?? []).filter((item) => item.id !== request.id));
      // If a leader decided a request that is also in their own list view it
      // cannot happen (own requests are excluded), but keep mine in sync anyway.
      setMine((current) =>
        current.map((item) => (item.id === result.request.id ? result.request : item)),
      );
      toast.success(
        decision === "approved" ? t.leave.approvals.approvedToast : t.leave.approvals.declinedToast,
      );
      router.refresh();
    } finally {
      setDecidingId(null);
    }
  }

  return (
    <div className={embedded ? "space-y-6" : "mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8"}>
      {embedded ? null : (
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ulo-ink/45">{t.leave.header.eyebrow}</p>
          <h1 className="mt-1 font-heading text-3xl font-semibold text-ulo-ink">{t.leave.header.title}</h1>
          <p className="mt-2 text-sm text-ulo-ink/65">{t.leave.header.subtitle}</p>
        </div>
      )}

      {approvals !== null ? (
        <section className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-semibold">{t.leave.approvals.title}</h2>
            <span className="rounded-full bg-ulo-gold-soft px-2.5 py-0.5 text-xs font-medium text-ulo-navy-deep">
              {fill(t.leave.approvals.waiting, { count: approvals.length })}
            </span>
          </div>
          <p className="mt-1 text-xs text-ulo-ink/55">{t.leave.approvals.description}</p>
          {approvals.length === 0 ? (
            <p className="mt-4 text-sm text-ulo-ink/60">{t.leave.approvals.empty}</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {approvals.map((request) => {
                const person = peopleById.get(request.userId);
                return (
                  <li
                    key={request.id}
                    className="rounded-xl border border-ulo-line bg-ulo-mist/40 p-4"
                  >
                    <div className="flex items-start gap-3">
                      <Avatar name={person?.name ?? t.leave.approvals.staffFallback} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {person?.name ?? t.leave.approvals.staffFallback} · {t.leave.types[request.type]}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-ulo-navy-deep">
                          {rangeWithDays(request.startDate, request.endDate)}
                        </p>
                        {request.reason ? (
                          <p className="mt-1 whitespace-pre-wrap text-sm text-ulo-ink/75">
                            {request.reason}
                          </p>
                        ) : null}
                        <p className="mt-1 text-xs text-ulo-ink/50">
                          {fill(t.leave.approvals.sent, { date: submittedLabel(request.createdAt) })}
                        </p>
                      </div>
                      <StatusBadge status={request.status} />
                    </div>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Input
                        aria-label={t.leave.approvals.noteLabel}
                        placeholder={t.leave.approvals.notePlaceholder}
                        value={notes[request.id] ?? ""}
                        onChange={(event) =>
                          setNotes((current) => ({ ...current, [request.id]: event.target.value }))
                        }
                        maxLength={1000}
                        className="sm:flex-1"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          className="min-h-11 flex-1 sm:flex-none"
                          disabled={decidingId === request.id}
                          onClick={() => void decide(request, "approved")}
                        >
                          <Check size={16} />
                          {t.leave.approvals.approve}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          className="min-h-11 flex-1 sm:flex-none"
                          disabled={decidingId === request.id}
                          onClick={() => void decide(request, "declined")}
                        >
                          <X size={16} />
                          {t.leave.approvals.decline}
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}

      {onLeaveToday !== null || upcomingLeave !== null ? (
        <section className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm">
          <h2 className="font-heading text-lg font-semibold">{t.leave.onLeave.title}</h2>
          <div className="mt-3 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ulo-ink/45">
              {t.leave.onLeave.today}
            </p>
            {(onLeaveToday ?? []).length === 0 ? (
              <p className="text-sm text-ulo-ink/60">{t.leave.onLeave.todayEmpty}</p>
            ) : (
              (onLeaveToday ?? []).map((request) => (
                <div key={request.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    {peopleById.get(request.userId)?.name ?? t.leave.approvals.formerStaff} ·{" "}
                    {t.leave.types[request.type]}
                  </span>
                  <span className="shrink-0 text-ulo-ink/60">
                    {rangeWithDays(request.startDate, request.endDate)}
                  </span>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ulo-ink/45">
              {t.leave.onLeave.upcoming}
            </p>
            {(upcomingLeave ?? []).length === 0 ? (
              <p className="text-sm text-ulo-ink/60">{t.leave.onLeave.upcomingEmpty}</p>
            ) : (
              (upcomingLeave ?? []).map((request) => (
                <div key={request.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    {peopleById.get(request.userId)?.name ?? t.leave.approvals.formerStaff} ·{" "}
                    {t.leave.types[request.type]}
                  </span>
                  <span className="shrink-0 text-ulo-ink/60">
                    {rangeWithDays(request.startDate, request.endDate)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm">
        <h2 className="font-heading text-lg font-semibold">{t.leave.form.title}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="leave-type">{t.leave.form.typeLabel}</Label>
            <Select
              id="leave-type"
              value={type}
              onChange={(event) => setType(event.target.value as LeaveType)}
            >
              {LEAVE_TYPES.map((value) => (
                <option key={value} value={value}>
                  {t.leave.types[value]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="leave-from">{t.leave.form.from}</Label>
            <Input
              id="leave-from"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="leave-to">{t.leave.form.to}</Label>
            <Input
              id="leave-to"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
        </div>
        {pickedDays > 0 ? (
          <p className="mt-3 rounded-lg bg-ulo-gold-soft px-3 py-2 text-sm font-medium text-ulo-navy-deep">
            {rangeWithDays(startDate, endDate)}
          </p>
        ) : null}
        {rangeError ? <p className="mt-3 text-sm font-medium text-red-700">{rangeError}</p> : null}
        <div className="mt-4">
          <Label htmlFor="leave-reason">{t.leave.form.reasonLabel}</Label>
          <Textarea
            id="leave-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t.leave.form.reasonPlaceholder}
            rows={3}
            maxLength={2000}
          />
        </div>
        <Button
          type="button"
          className="mt-4 min-h-11 w-full sm:w-auto"
          disabled={submitting}
          onClick={() => void submitRequest()}
        >
          <CalendarOff size={16} />
          {submitting ? t.leave.form.submitting : t.leave.form.submit}
        </Button>
        <p className="mt-2 text-xs text-ulo-ink/50">
          {fill(t.leave.form.signedInAs, { name: user.name })}
        </p>
      </section>

      <section className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm">
        <h2 className="font-heading text-lg font-semibold">{t.leave.mine.title}</h2>
        {mine.length === 0 ? (
          <p className="mt-3 text-sm text-ulo-ink/60">{t.leave.mine.empty}</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {mine.map((request) => {
              const decider = request.decidedById ? peopleById.get(request.decidedById) : null;
              return (
                <li key={request.id} className="rounded-xl border border-ulo-line p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ulo-navy-deep">
                        {rangeWithDays(request.startDate, request.endDate)}
                      </p>
                      <p className="mt-0.5 text-xs text-ulo-ink/55">
                        {t.leave.types[request.type]} ·{" "}
                        {fill(t.leave.mine.sent, { date: submittedLabel(request.createdAt) })}
                      </p>
                    </div>
                    <StatusBadge status={request.status} />
                  </div>
                  {request.reason ? (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-ulo-ink/75">
                      {request.reason}
                    </p>
                  ) : null}
                  {request.status === "approved" || request.status === "declined" ? (
                    <p className="mt-2 text-xs text-ulo-ink/60">
                      {decider
                        ? fill(t.leave.mine.decidedBy, {
                            status: t.leave.statuses[request.status],
                            name: decider.name,
                          })
                        : t.leave.statuses[request.status]}
                      {request.decidedAt ? ` · ${submittedLabel(request.decidedAt)}` : ""}
                      {request.decisionNote ? (
                        <>
                          {" "}· <span className="text-ulo-ink/80">“{request.decisionNote}”</span>
                        </>
                      ) : null}
                    </p>
                  ) : null}
                  {request.status === "pending" ? (
                    <div className="mt-3">
                      <Button
                        type="button"
                        variant="ghost"
                        className={cn("min-h-11 px-3 text-red-700 hover:bg-red-50")}
                        onClick={() => void cancelRequest(request)}
                      >
                        {t.leave.mine.cancel}
                      </Button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
