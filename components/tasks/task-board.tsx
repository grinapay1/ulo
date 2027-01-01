"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { LayoutGrid, List, Paperclip, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import {
  addTaskCommentAction,
  createTaskAction,
  deleteTaskAction,
  updateTaskAction,
} from "@/lib/actions/tasks";
import { canAssignTasks, canEditTask, canManageAllTasks } from "@/lib/authz";
import {
  TASK_COLUMNS,
  type PublicUser,
  type SessionUser,
  type TaskAttachmentRecord,
  type TaskComment,
  type TaskPriority,
  type TaskRecord,
  type TaskStatus,
} from "@/lib/types";
import { fill } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/client";
import { fmtDate } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

type ViewMode = "grid" | "list";

const VIEW_STORAGE_KEY = "ulo-tasks-view";

const priorityTone: Record<TaskPriority, "slate" | "gold" | "amber" | "red"> = {
  low: "slate",
  medium: "gold",
  high: "amber",
  urgent: "red",
};

const statusTone: Record<TaskStatus, "slate" | "gold" | "amber" | "red"> = {
  todo: "slate",
  in_progress: "gold",
  review: "amber",
  done: "slate",
};

type TasksDict = ReturnType<typeof useI18n>["t"]["tasks"];

function statusLabel(t: TasksDict, status: TaskStatus) {
  return t.status[status] ?? status;
}

function TaskGridCard({
  task,
  people,
  onOpen,
}: {
  task: TaskRecord;
  people: PublicUser[];
  onOpen: (task: TaskRecord) => void;
}) {
  const { t, locale } = useI18n();
  const assignee = people.find((person) => person.id === task.assigneeId);

  return (
    <button
      type="button"
      className="flex h-full w-full cursor-pointer flex-col rounded-xl border border-ulo-line bg-ulo-card p-3 text-left shadow-sm transition active:scale-[0.99] hover:border-ulo-gold/40 hover:shadow-md sm:min-h-[10.5rem] sm:p-4"
      onClick={() => onOpen(task)}
    >
      <div className="flex items-start justify-between gap-1.5">
        <p className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-ulo-ink sm:text-sm">
          {task.title}
        </p>
        <Badge tone={priorityTone[task.priority]}>{t.tasks.priority[task.priority]}</Badge>
      </div>
      <p className="mt-1.5 hidden line-clamp-2 flex-1 text-xs leading-relaxed text-ulo-ink/60 sm:mt-2 sm:block">
        {task.description || t.tasks.noDescription}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:mt-3 sm:gap-2">
        <Badge tone={statusTone[task.status]}>{statusLabel(t.tasks, task.status)}</Badge>
        <span className="text-[11px] text-ulo-ink/50">
          {task.dueDate ? fmtDate(task.dueDate, "d MMM", locale) : t.tasks.noDate}
        </span>
      </div>
      {task.attachmentCount ? (
        <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-ulo-ink/50">
          <Paperclip size={11} />{" "}
          {fill(task.attachmentCount === 1 ? t.tasks.files.countOne : t.tasks.files.countMany, {
            count: task.attachmentCount,
          })}
        </p>
      ) : null}
      <div className="mt-2.5 flex min-w-0 items-center gap-2 border-t border-ulo-line/70 pt-2.5 sm:mt-3 sm:pt-3">
        {assignee ? (
          <>
            <Avatar name={assignee.name} size="sm" />
            <span className="truncate text-[11px] text-ulo-ink/65 sm:text-xs">{assignee.name}</span>
          </>
        ) : (
          <span className="text-[11px] text-ulo-ink/40 sm:text-xs">{t.tasks.unassigned}</span>
        )}
      </div>
    </button>
  );
}

function TaskListRow({
  task,
  people,
  onOpen,
}: {
  task: TaskRecord;
  people: PublicUser[];
  onOpen: (task: TaskRecord) => void;
}) {
  const { t, locale } = useI18n();
  const assignee = people.find((person) => person.id === task.assigneeId);

  return (
    <button
      type="button"
      className="w-full cursor-pointer rounded-xl border border-ulo-line bg-ulo-card px-3 py-2.5 text-left transition active:scale-[0.995] hover:border-ulo-gold/40 hover:bg-ulo-card sm:grid sm:grid-cols-[minmax(0,1.8fr)_7.5rem_6.5rem_8rem_5.5rem] sm:items-center sm:gap-3 sm:px-4 sm:py-3"
      onClick={() => onOpen(task)}
    >
      {/* Mobile compact row */}
      <div className="flex items-center gap-3 sm:hidden">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ulo-ink">{task.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge tone={statusTone[task.status]}>{statusLabel(t.tasks, task.status)}</Badge>
            <Badge tone={priorityTone[task.priority]}>{t.tasks.priority[task.priority]}</Badge>
            <span className="text-[11px] text-ulo-ink/50">
              {task.dueDate ? fmtDate(task.dueDate, "d MMM", locale) : t.tasks.noDate}
            </span>
          </div>
        </div>
        {assignee ? <Avatar name={assignee.name} size="sm" /> : null}
      </div>

      {/* Desktop columns */}
      <div className="hidden min-w-0 sm:block">
        <p className="truncate text-sm font-medium text-ulo-ink">{task.title}</p>
        <p className="mt-0.5 line-clamp-1 text-xs text-ulo-ink/55">{task.description || t.tasks.noDescription}</p>
      </div>
      <span className="hidden sm:inline-flex">
        <Badge tone={statusTone[task.status]}>{statusLabel(t.tasks, task.status)}</Badge>
      </span>
      <span className="hidden sm:inline-flex">
        <Badge tone={priorityTone[task.priority]}>{t.tasks.priority[task.priority]}</Badge>
      </span>
      <div className="hidden min-w-0 items-center gap-2 sm:flex">
        {assignee ? (
          <>
            <Avatar name={assignee.name} size="sm" />
            <span className="truncate text-xs text-ulo-ink/65">{assignee.name}</span>
          </>
        ) : (
          <span className="text-xs text-ulo-ink/40">{t.tasks.unassigned}</span>
        )}
      </div>
      <span className="hidden text-xs text-ulo-ink/55 sm:block sm:text-right">
        {task.dueDate ? fmtDate(task.dueDate, "d MMM", locale) : t.tasks.noDate}
      </span>
    </button>
  );
}

/** Client-side mirror of the server rules in lib/attachments.ts (the server
 * still validates every upload — this only gives instant feedback). */
const MAX_CREATE_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const CREATE_FILE_ACCEPT =
  ".pdf,.png,.jpg,.jpeg,.gif,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx,.zip";
const CREATE_FILE_EXTENSIONS = new Set(CREATE_FILE_ACCEPT.split(","));

function createFileError(
  file: File,
  messages: TasksDict["files"]["errors"],
): string | null {
  const extension = file.name.includes(".")
    ? `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`
    : "";
  if (!CREATE_FILE_EXTENSIONS.has(extension)) {
    return fill(messages.notAllowed, { name: file.name });
  }
  if (file.size === 0) return fill(messages.empty, { name: file.name });
  if (file.size > MAX_CREATE_FILE_BYTES)
    return fill(messages.tooLarge, { name: file.name });
  return null;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const emptyForm = {
  title: "",
  description: "",
  status: "todo" as TaskStatus,
  priority: "medium" as TaskPriority,
  assigneeId: "",
  dueDate: "",
  tags: "",
};

function readStoredView(): ViewMode {
  if (typeof window === "undefined") return "grid";
  const stored = window.localStorage.getItem(VIEW_STORAGE_KEY);
  return stored === "list" ? "list" : "grid";
}

export function TaskBoard({
  user,
  initialTasks,
  people,
  comments,
  attachments,
}: {
  user: SessionUser;
  initialTasks: TaskRecord[];
  people: PublicUser[];
  comments: TaskComment[];
  attachments: TaskAttachmentRecord[];
}) {
  const router = useRouter();
  const { t } = useI18n();
  const [tasks, setTasks] = useState(initialTasks);
  const [view, setView] = useState<ViewMode>("grid");
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<TaskRecord | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [createFiles, setCreateFiles] = useState<File[]>([]);

  useEffect(() => {
    setView(readStoredView());
  }, []);

  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);

  function changeView(next: ViewMode) {
    setView(next);
    window.localStorage.setItem(VIEW_STORAGE_KEY, next);
  }

  const visible = useMemo(() => {
    return tasks
      .filter((task) => {
        const matchesFilter = filter === "all" || task.assigneeId === user.id;
        const matchesQuery = task.title.toLowerCase().includes(query.toLowerCase());
        return matchesFilter && matchesQuery;
      })
      .sort((a, b) => {
        const statusRank =
          TASK_COLUMNS.findIndex((column) => column.id === a.status) -
          TASK_COLUMNS.findIndex((column) => column.id === b.status);
        if (statusRank !== 0) return statusRank;
        return a.order - b.order;
      });
  }, [tasks, filter, query, user.id]);

  function openCreate() {
    setForm({ ...emptyForm, assigneeId: user.id });
    setCreateFiles([]);
    setCreateOpen(true);
  }

  function queueCreateFiles(picked: FileList | null) {
    if (!picked || picked.length === 0) return;
    const valid: File[] = [];
    for (const file of Array.from(picked)) {
      const error = createFileError(file, t.tasks.files.errors);
      if (error) {
        toast.error(error);
      } else {
        valid.push(file);
      }
    }
    if (valid.length > 0) setCreateFiles((current) => [...current, ...valid]);
  }

  function removeCreateFile(index: number) {
    setCreateFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  function openTask(task: TaskRecord) {
    setSelected(task);
    setForm({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assigneeId: task.assigneeId ?? "",
      dueDate: task.dueDate ?? "",
      tags: task.tags.join(", "),
    });
    setComment("");
  }

  async function saveCreate() {
    setPending(true);
    try {
      const result = await createTaskAction({
        title: form.title,
        description: form.description,
        status: form.status,
        priority: form.priority,
        assigneeId: form.assigneeId || null,
        dueDate: form.dueDate || null,
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const taskId = result.id;
      const failedFiles: string[] = [];
      if (taskId && createFiles.length > 0) {
        for (const file of createFiles) {
          const uploadError = await uploadFileToTask(taskId, file);
          if (uploadError) failedFiles.push(file.name);
        }
      }
      setCreateOpen(false);
      if (failedFiles.length > 0) {
        toast.error(
          fill(
            failedFiles.length === 1
              ? t.tasks.files.createdAttachFailedOne
              : t.tasks.files.createdAttachFailedMany,
            { files: failedFiles.map((name) => `"${name}"`).join(", ") },
          ),
        );
      } else {
        toast.success(result.message);
      }
      setCreateFiles([]);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  /** Uploads one file through the same route the Task details modal uses. */
  async function uploadFileToTask(taskId: string, file: File): Promise<string | null> {
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch(`/api/tasks/${taskId}/attachments`, {
        method: "POST",
        body: form,
        credentials: "same-origin",
      });
      if (response.ok) return null;
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      return data?.error ?? t.tasks.files.attachFailed;
    } catch {
      return t.tasks.files.attachFailed;
    }
  }

  async function saveSelected() {
    if (!selected) return;
    const result = await updateTaskAction({
      id: selected.id,
      title: form.title,
      description: form.description,
      status: form.status,
      priority: form.priority,
      assigneeId: form.assigneeId || null,
      dueDate: form.dueDate || null,
      tags: form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
    setSelected(null);
    router.refresh();
  }

  async function removeSelected() {
    if (!selected) return;
    const result = await deleteTaskAction(selected.id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
    setSelected(null);
    router.refresh();
  }

  async function submitComment() {
    if (!selected) return;
    const result = await addTaskCommentAction(selected.id, comment);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
    setComment("");
    router.refresh();
  }

  async function uploadAttachment(file: File | null) {
    if (!selected || !file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch(`/api/tasks/${selected.id}/attachments`, {
        method: "POST",
        body: form,
        credentials: "same-origin",
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        toast.error(data?.error ?? t.tasks.files.attachFailed);
        return;
      }
      toast.success(t.tasks.files.attached);
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  const selectedComments = comments.filter((item) => item.taskId === selected?.id);
  const selectedAttachments = attachments.filter((item) => item.taskId === selected?.id);
  const canEditSelected = selected ? canEditTask(user, selected) : false;
  const canDeleteSelected = selected
    ? canManageAllTasks(user) || selected.creatorId === user.id
    : false;
  const assignable = canAssignTasks(user)
    ? people.filter((person) => person.status !== "disabled")
    : people.filter((person) => person.id === user.id);

  function renderFields(disabled: boolean) {
    return (
      <div className="space-y-3">
        <div>
          <Label htmlFor="task-title">{t.tasks.fields.title}</Label>
          <Input
            id="task-title"
            value={form.title}
            disabled={disabled}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="task-description">{t.tasks.fields.description}</Label>
          <Textarea
            id="task-description"
            rows={3}
            value={form.description}
            disabled={disabled}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="task-status">{t.tasks.fields.status}</Label>
            <Select
              id="task-status"
              value={form.status}
              disabled={disabled}
              onChange={(event) => setForm({ ...form, status: event.target.value as TaskStatus })}
            >
              {TASK_COLUMNS.map((column) => (
                <option key={column.id} value={column.id}>
                  {t.tasks.status[column.id]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="task-priority">{t.tasks.fields.priority}</Label>
            <Select
              id="task-priority"
              value={form.priority}
              disabled={disabled}
              onChange={(event) => setForm({ ...form, priority: event.target.value as TaskPriority })}
            >
              <option value="low">{t.tasks.priority.low}</option>
              <option value="medium">{t.tasks.priority.medium}</option>
              <option value="high">{t.tasks.priority.high}</option>
              <option value="urgent">{t.tasks.priority.urgent}</option>
            </Select>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="task-assignee">{t.tasks.fields.assignee}</Label>
            <Select
              id="task-assignee"
              value={form.assigneeId}
              disabled={disabled || !canAssignTasks(user)}
              onChange={(event) => setForm({ ...form, assigneeId: event.target.value })}
            >
              <option value="">{t.tasks.unassigned}</option>
              {assignable.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="task-due">{t.tasks.fields.dueDate}</Label>
            <Input
              id="task-due"
              type="date"
              value={form.dueDate}
              disabled={disabled}
              onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
            />
          </div>
        </div>
        <div>
          <Label htmlFor="task-tags">{t.tasks.fields.tags}</Label>
          <Input
            id="task-tags"
            value={form.tags}
            placeholder={t.tasks.fields.tagsPlaceholder}
            disabled={disabled}
            onChange={(event) => setForm({ ...form, tags: event.target.value })}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-5 sm:p-6 lg:p-8">
      <motion.div
        className="space-y-3"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <h1 className="font-heading text-2xl font-semibold sm:text-3xl">{t.tasks.title}</h1>
          <p className="mt-1 hidden text-sm text-ulo-ink/65 sm:block">
            {t.tasks.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex shrink-0 rounded-lg border border-ulo-line bg-ulo-card p-1"
            role="group"
            aria-label={t.tasks.layoutLabel}
          >
            <Button
              type="button"
              variant="ghost"
              aria-pressed={view === "grid"}
              aria-label={t.tasks.gridView}
              className={cn(
                "min-h-11 min-w-11 gap-1.5 px-0 sm:min-w-0 sm:px-3",
                view === "grid" && "bg-ulo-mist text-ulo-navy-deep",
              )}
              onClick={() => changeView("grid")}
            >
              <LayoutGrid size={16} />
              <span className="hidden sm:inline">{t.tasks.grid}</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              aria-pressed={view === "list"}
              aria-label={t.tasks.listView}
              className={cn(
                "min-h-11 min-w-11 gap-1.5 px-0 sm:min-w-0 sm:px-3",
                view === "list" && "bg-ulo-mist text-ulo-navy-deep",
              )}
              onClick={() => changeView("list")}
            >
              <List size={16} />
              <span className="hidden sm:inline">{t.tasks.list}</span>
            </Button>
          </div>
          <Button type="button" className="min-h-11 flex-1 sm:ml-auto sm:flex-none" onClick={openCreate}>
            <Plus size={16} />
            {t.tasks.newTask}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_11rem]">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.tasks.searchPlaceholder}
            aria-label={t.tasks.searchLabel}
            className="min-h-11"
          />
          <Select
            aria-label={t.tasks.filterLabel}
            value={filter}
            onChange={(event) => setFilter(event.target.value as "all" | "mine")}
            className="min-h-11"
          >
            <option value="all">{t.tasks.filterAll}</option>
            <option value="mine">{t.tasks.filterMine}</option>
          </Select>
        </div>
      </motion.div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ulo-line bg-ulo-card px-4 py-10 text-center text-sm text-ulo-ink/55">
          {t.tasks.empty}
        </p>
      ) : view === "grid" ? (
        <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3">
          {visible.map((task) => (
            <TaskGridCard key={task.id} task={task} people={people} onOpen={openTask} />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="hidden px-4 text-[11px] font-medium uppercase tracking-wide text-ulo-ink/45 sm:grid sm:grid-cols-[minmax(0,1.8fr)_7.5rem_6.5rem_8rem_5.5rem] sm:gap-3">
            <span>{t.tasks.columns.task}</span>
            <span>{t.tasks.columns.status}</span>
            <span>{t.tasks.columns.priority}</span>
            <span>{t.tasks.columns.assignee}</span>
            <span className="text-right">{t.tasks.columns.due}</span>
          </div>
          {visible.map((task) => (
            <TaskListRow key={task.id} task={task} people={people} onOpen={openTask} />
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        title={t.tasks.newTask}
        onClose={() => setCreateOpen(false)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" className="min-h-11 w-full sm:w-auto" onClick={() => setCreateOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="button" className="min-h-11 w-full sm:w-auto" onClick={() => void saveCreate()} disabled={pending}>
              {t.tasks.create}
            </Button>
          </div>
        }
      >
        {renderFields(false)}
        <div className="mt-5 border-t border-ulo-line pt-4">
          <h3 className="font-heading text-sm font-semibold">{t.tasks.files.heading}</h3>
          <div className="mt-2 space-y-2">
            {createFiles.length === 0 ? (
              <p className="text-xs text-ulo-ink/55">{t.tasks.files.none}</p>
            ) : (
              createFiles.map((file, index) => (
                <div
                  key={`${file.name}-${file.size}-${index}`}
                  className="flex items-center gap-2 rounded-lg bg-ulo-mist px-3 py-2 text-sm"
                >
                  <Paperclip size={14} className="shrink-0 text-ulo-navy" />
                  <span className="min-w-0 flex-1 truncate">{file.name}</span>
                  <span className="shrink-0 text-xs text-ulo-ink/50">{formatFileSize(file.size)}</span>
                  <button
                    type="button"
                    aria-label={fill(t.tasks.files.remove, { name: file.name })}
                    className="shrink-0 cursor-pointer rounded p-0.5 text-ulo-ink/50 hover:text-ulo-ink"
                    onClick={() => removeCreateFile(index)}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
          <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-ulo-line bg-ulo-card px-3 py-2 text-sm font-medium hover:bg-ulo-mist">
            <Paperclip size={15} />
            {t.tasks.files.attach}
            <input
              type="file"
              multiple
              className="hidden"
              accept={CREATE_FILE_ACCEPT}
              disabled={pending}
              onChange={(event) => {
                queueCreateFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </label>
          <p className="mt-1.5 text-[11px] text-ulo-ink/45">{t.tasks.files.helper}</p>
        </div>
      </Modal>

      <Modal
        open={Boolean(selected)}
        title={t.tasks.detailsTitle}
        onClose={() => setSelected(null)}
        footer={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {canDeleteSelected ? (
              <Button type="button" variant="danger" className="min-h-11 w-full sm:w-auto" onClick={removeSelected}>
                {t.common.delete}
              </Button>
            ) : (
              <span />
            )}
            <div className={cn("gap-2", canEditSelected ? "grid grid-cols-2 sm:flex" : "flex")}>
              <Button type="button" variant="secondary" className="min-h-11 w-full sm:w-auto" onClick={() => setSelected(null)}>
                {t.common.close}
              </Button>
              {canEditSelected ? (
                <Button type="button" className="min-h-11 w-full sm:w-auto" onClick={saveSelected}>
                  {t.common.save}
                </Button>
              ) : null}
            </div>
          </div>
        }
      >
        {renderFields(!canEditSelected)}
        <div className="mt-5 border-t border-ulo-line pt-4">
          <h3 className="font-heading text-sm font-semibold">{t.tasks.files.heading}</h3>
          <div className="mt-2 space-y-2">
            {selectedAttachments.length === 0 ? (
              <p className="text-xs text-ulo-ink/55">{t.tasks.files.none}</p>
            ) : (
              selectedAttachments.map((item) => {
                const uploader = people.find((person) => person.id === item.uploadedById);
                return (
                  <a
                    key={item.id}
                    href={`/api/tasks/${item.taskId}/attachments/${item.id}`}
                    className="flex cursor-pointer items-center gap-2 rounded-lg bg-ulo-mist px-3 py-2 text-sm hover:bg-ulo-gold-soft"
                  >
                    <Paperclip size={14} className="shrink-0 text-ulo-navy" />
                    <span className="min-w-0 flex-1 truncate">{item.fileName}</span>
                    <span className="shrink-0 text-xs text-ulo-ink/50">
                      {Math.max(1, Math.round(item.sizeBytes / 1024))} KB{uploader ? ` · ${uploader.name.split(" ")[0]}` : ""}
                    </span>
                  </a>
                );
              })
            )}
          </div>
          {canEditSelected ? (
            <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-ulo-line bg-ulo-card px-3 py-2 text-sm font-medium hover:bg-ulo-mist">
              <Paperclip size={15} />
              {uploading ? t.tasks.files.attaching : t.tasks.files.attach}
              <input
                type="file"
                className="hidden"
                accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx,.zip"
                disabled={uploading}
                onChange={(event) => {
                  void uploadAttachment(event.target.files?.[0] ?? null);
                  event.target.value = "";
                }}
              />
            </label>
          ) : null}
          <p className="mt-1.5 text-[11px] text-ulo-ink/45">{t.tasks.files.helper}</p>
        </div>
        <div className="mt-5 border-t border-ulo-line pt-4">
          <h3 className="font-heading text-sm font-semibold">{t.tasks.comments.heading}</h3>
          <div className="mt-2 space-y-2">
            {selectedComments.length === 0 ? <p className="text-xs text-ulo-ink/55">{t.tasks.comments.none}</p> : null}
            {selectedComments.map((item) => {
              const author = people.find((person) => person.id === item.authorId);
              return (
                <div key={item.id} className="rounded-lg bg-ulo-mist px-3 py-2">
                  <p className="text-xs font-medium">{author?.name ?? t.tasks.comments.unknownAuthor}</p>
                  <p className="text-sm text-ulo-ink/75">{item.body}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Input
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder={t.tasks.comments.placeholder}
              aria-label={t.tasks.comments.placeholder}
              className="min-w-0 flex-1"
            />
            <Button type="button" variant="secondary" className="min-h-11 w-full sm:w-auto" onClick={submitComment}>
              {t.tasks.comments.send}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
