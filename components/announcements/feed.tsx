"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Bell, Pencil, Pin, PinOff, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useRealtime } from "@/components/realtime/provider";
import {
  createAnnouncementAction,
  deleteAnnouncementAction,
  togglePinAnnouncementAction,
  updateAnnouncementAction,
} from "@/lib/actions/announcements";
import { canManageAnnouncements } from "@/lib/authz";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/dictionaries";
import { fmtDate } from "@/lib/i18n/format";
import type { AnnouncementRecord, PublicUser, SessionUser } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";

function sortFeed(items: AnnouncementRecord[]) {
  return [...items].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function AnnouncementsFeed({
  user,
  announcements: initialAnnouncements,
  people,
}: {
  user: SessionUser;
  announcements: AnnouncementRecord[];
  people: PublicUser[];
}) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { subscribe, markAnnouncementsSeen } = useRealtime();
  const canManage = canManageAnnouncements(user);
  const [announcements, setAnnouncements] = useState(() => sortFeed(initialAnnouncements));
  const [composerOpen, setComposerOpen] = useState(false);
  const [editing, setEditing] = useState<AnnouncementRecord | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  const peopleById = useMemo(() => new Map(people.map((person) => [person.id, person])), [people]);

  useEffect(() => {
    setAnnouncements(sortFeed(initialAnnouncements));
  }, [initialAnnouncements]);

  useEffect(() => {
    markAnnouncementsSeen();
  }, [markAnnouncementsSeen]);

  useEffect(() => {
    return subscribe({
      onAnnouncement: (payload) => {
        if (payload.type === "announcement.created") {
          setAnnouncements((current) => {
            if (current.some((item) => item.id === payload.announcement.id)) return current;
            return sortFeed([...current, payload.announcement]);
          });
          return;
        }
        if (payload.type === "announcement.updated") {
          setAnnouncements((current) =>
            sortFeed(
              current.map((item) =>
                item.id === payload.announcement.id ? payload.announcement : item,
              ),
            ),
          );
          return;
        }
        if (payload.type === "announcement.deleted") {
          setAnnouncements((current) => current.filter((item) => item.id !== payload.id));
        }
      },
    });
  }, [subscribe]);

  function openCreate() {
    setEditing(null);
    setTitle("");
    setBody("");
    setPinned(false);
    setComposerOpen(true);
  }

  function openEdit(item: AnnouncementRecord) {
    setEditing(item);
    setTitle(item.title);
    setBody(item.body);
    setPinned(item.pinned);
    setComposerOpen(true);
  }

  async function saveAnnouncement() {
    setSaving(true);
    try {
      if (editing) {
        const result = await updateAnnouncementAction({
          id: editing.id,
          title,
          body,
          pinned,
        });
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        setAnnouncements((current) =>
          sortFeed(current.map((item) => (item.id === result.announcement.id ? result.announcement : item))),
        );
        toast.success(t.announcements.toasts.updated);
      } else {
        const result = await createAnnouncementAction({ title, body, pinned });
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        setAnnouncements((current) => {
          if (current.some((item) => item.id === result.announcement.id)) {
            return sortFeed(current);
          }
          return sortFeed([...current, result.announcement]);
        });
        toast.success(t.announcements.toasts.posted);
      }
      setComposerOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function togglePin(item: AnnouncementRecord) {
    const result = await togglePinAnnouncementAction({ id: item.id });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setAnnouncements((current) =>
      sortFeed(current.map((entry) => (entry.id === result.announcement.id ? result.announcement : entry))),
    );
    router.refresh();
  }

  async function removeAnnouncement(item: AnnouncementRecord) {
    const confirmed = window.confirm(fill(t.announcements.deleteConfirm, { title: item.title }));
    if (!confirmed) return;
    const result = await deleteAnnouncementAction({ id: item.id });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setAnnouncements((current) => current.filter((entry) => entry.id !== item.id));
    toast.success(t.announcements.toasts.deleted);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ulo-ink/45">{t.announcements.eyebrow}</p>
          <h1 className="mt-1 font-heading text-3xl font-semibold text-ulo-ink">{t.announcements.title}</h1>
          <p className="mt-2 text-sm text-ulo-ink/65">{t.announcements.subtitle}</p>
        </div>
        {canManage ? (
          <Button type="button" onClick={openCreate}>
            <Plus size={16} />
            {t.announcements.newAnnouncement}
          </Button>
        ) : null}
      </div>

      {announcements.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ulo-line bg-ulo-card px-6 py-16 text-center">
          <Bell className="mx-auto text-ulo-ink/35" size={28} />
          <p className="mt-4 font-heading text-xl font-semibold text-ulo-ink">{t.announcements.emptyTitle}</p>
          <p className="mt-2 text-sm text-ulo-ink/60">
            {canManage ? t.announcements.emptyBodyManager : t.announcements.emptyBodyStaff}
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {announcements.map((item, index) => {
            const author = peopleById.get(item.authorId);
            return (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.2) }}
                className={cn(
                  "rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm",
                  item.pinned && "border-ulo-gold/40 bg-ulo-gold-soft/40",
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.pinned ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-ulo-gold/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ulo-navy-deep">
                            <Pin size={12} />
                            {t.announcements.pinned}
                          </span>
                        ) : null}
                        <h2 className="font-heading text-xl font-semibold text-ulo-ink">{item.title}</h2>
                      </div>
                    </div>
                    {canManage ? (
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg text-ulo-ink/55 hover:bg-ulo-mist hover:text-ulo-ink"
                          aria-label={item.pinned ? t.announcements.unpin : t.announcements.pin}
                          onClick={() => void togglePin(item)}
                        >
                          {item.pinned ? <PinOff size={16} /> : <Pin size={16} />}
                        </button>
                        <button
                          type="button"
                          className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg text-ulo-ink/55 hover:bg-ulo-mist hover:text-ulo-ink"
                          aria-label={t.announcements.editLabel}
                          onClick={() => openEdit(item)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg text-ulo-ink/55 hover:bg-red-50 hover:text-red-700"
                          aria-label={t.announcements.deleteLabel}
                          onClick={() => void removeAnnouncement(item)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ) : null}
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ulo-ink/80">{item.body}</p>
                  <div className="flex min-w-0 items-center gap-2 text-xs text-ulo-ink/55">
                    <Avatar name={author?.name ?? t.announcements.authorFallback} size="sm" />
                    <span className="truncate">{author?.name ?? t.announcements.authorFallback}</span>
                    <span aria-hidden>·</span>
                    <time className="shrink-0" dateTime={item.createdAt}>
                      {fmtDate(item.createdAt, "MMM d, yyyy · h:mm a", locale)}
                    </time>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}

      <Modal
        open={composerOpen}
        title={editing ? t.announcements.editAnnouncement : t.announcements.newAnnouncement}
        onClose={() => setComposerOpen(false)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => setComposerOpen(false)}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              className="min-h-11 w-full sm:w-auto"
              disabled={saving}
              onClick={() => void saveAnnouncement()}
            >
              {editing ? t.announcements.form.saveChanges : t.announcements.form.post}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="announcement-title">{t.announcements.form.title}</Label>
            <Input
              id="announcement-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t.announcements.form.titlePlaceholder}
              maxLength={120}
            />
          </div>
          <div>
            <Label htmlFor="announcement-body">{t.announcements.form.body}</Label>
            <Textarea
              id="announcement-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder={t.announcements.form.bodyPlaceholder}
              rows={6}
              maxLength={8000}
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ulo-ink">
            <input
              type="checkbox"
              className="cursor-pointer"
              checked={pinned}
              onChange={(event) => setPinned(event.target.checked)}
            />
            {t.announcements.form.pinToTop}
          </label>
        </div>
      </Modal>
    </div>
  );
}
