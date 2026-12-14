"use client";

import { useMemo, useState, useTransition } from "react";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { format, parseISO } from "date-fns";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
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
  moveTaskAction,
  updateTaskAction,
} from "@/lib/actions/tasks";
import { canAssignTasks, canEditTask } from "@/lib/authz";
import {
  TASK_COLUMNS,
  type PublicUser,
  type SessionUser,
  type TaskComment,
  type TaskPriority,
  type TaskRecord,
  type TaskStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const priorityTone: Record<TaskPriority, "slate" | "green" | "amber" | "red"> = {
  low: "slate",
  medium: "green",
  high: "amber",
  urgent: "red",
};

function TaskCard({
  task,
  people,
  onOpen,
}: {
  task: TaskRecord;
  people: PublicUser[];
  onOpen: (task: TaskRecord) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { status: task.status },
  });
  const assignee = people.find((person) => person.id === task.assigneeId);

  return (
    <button
      type="button"
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "w-full cursor-pointer rounded-xl border border-ulo-line bg-white p-3 text-left shadow-sm",
        isDragging && "opacity-70",
      )}
      onClick={() => onOpen(task)}
      {...attributes}
      {...listeners}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-ulo-ink">{task.title}</p>
        <Badge tone={priorityTone[task.priority]}>{task.priority}</Badge>
      </div>
      <p className="mt-2 line-clamp-2 text-xs text-ulo-ink/60">{task.description || "No description"}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-[11px] text-ulo-ink/50">
          {task.dueDate ? format(parseISO(task.dueDate), "d MMM") : "No date"}
        </span>
        {assignee ? <Avatar name={assignee.name} size="sm" /> : <span className="text-[11px] text-ulo-ink/40">Unassigned</span>}
      </div>
    </button>
  );
}

function Column({
  status,
  label,
  tasks,
  people,
  onOpen,
}: {
  status: TaskStatus;
  label: string;
  tasks: TaskRecord[];
  people: PublicUser[];
  onOpen: (task: TaskRecord) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-[420px] flex-col rounded-2xl border border-ulo-line bg-ulo-mist/70 p-3",
        isOver && "border-ulo-green bg-ulo-light/10",
      )}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="font-heading text-sm font-semibold">{label}</h2>
        <span className="rounded-full bg-white px-2 py-0.5 text-xs text-ulo-ink/60">{tasks.length}</span>
      </div>
      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-2">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} people={people} onOpen={onOpen} />
          ))}
        </div>
      </SortableContext>
    </div>
  );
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

export function TaskBoard({
  user,
  initialTasks,
  people,
  comments,
}: {
  user: SessionUser;
  initialTasks: TaskRecord[];
  people: PublicUser[];
  comments: TaskComment[];
}) {
  const [tasks, setTasks] = useState(initialTasks);
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<TaskRecord | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [comment, setComment] = useState("");
  const [pending, startTransition] = useTransition();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const visible = useMemo(() => {
    return tasks.filter((task) => {
      const matchesFilter = filter === "all" || task.assigneeId === user.id;
      const matchesQuery = task.title.toLowerCase().includes(query.toLowerCase());
      return matchesFilter && matchesQuery;
    });
  }, [tasks, filter, query, user.id]);

  function columnTasks(status: TaskStatus) {
    return visible.filter((task) => task.status === status).sort((a, b) => a.order - b.order);
  }

  function openCreate() {
    setForm({ ...emptyForm, assigneeId: user.id });
    setCreateOpen(true);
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

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;
    const activeTask = tasks.find((task) => task.id === active.id);
    if (!activeTask || !canEditTask(user, activeTask)) {
      toast.error("You can move tasks you own or that are assigned to you.");
      return;
    }

    const overTask = tasks.find((task) => task.id === over.id);
    const nextStatus = (overTask?.status ?? over.id) as TaskStatus;
    if (!TASK_COLUMNS.some((column) => column.id === nextStatus)) return;

    const source = columnTasks(activeTask.status);
    const destination = nextStatus === activeTask.status ? source : columnTasks(nextStatus);
    const oldIndex = source.findIndex((task) => task.id === active.id);
    const newIndex = overTask ? destination.findIndex((task) => task.id === over.id) : destination.length;

    let nextTasks = tasks.map((task) => (task.id === activeTask.id ? { ...task, status: nextStatus } : task));
    const ordered =
      nextStatus === activeTask.status
        ? arrayMove(source, oldIndex, Math.max(newIndex, 0)).map((task) => task.id)
        : [...destination.map((task) => task.id).filter((id) => id !== activeTask.id), activeTask.id];

    if (nextStatus !== activeTask.status && overTask) {
      const ids = destination.map((task) => task.id).filter((id) => id !== activeTask.id);
      ids.splice(Math.max(newIndex, 0), 0, activeTask.id);
      ordered.splice(0, ordered.length, ...ids);
    }

    nextTasks = nextTasks.map((task) => {
      const order = ordered.indexOf(task.id);
      return order >= 0 ? { ...task, order, status: nextStatus } : task;
    });
    setTasks(nextTasks);

    startTransition(async () => {
      const result = await moveTaskAction(activeTask.id, nextStatus, ordered);
      if (!result.ok) toast.error(result.error);
    });
  }

  async function saveCreate() {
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
    toast.success(result.message);
    setCreateOpen(false);
    window.location.reload();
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
    window.location.reload();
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
    window.location.reload();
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
    window.location.reload();
  }

  const selectedComments = comments.filter((item) => item.taskId === selected?.id);
  const assignable = canAssignTasks(user)
    ? people.filter((person) => person.status !== "disabled")
    : people.filter((person) => person.id === user.id);

  const fields = (
    <div className="space-y-3">
      <div>
        <Label htmlFor="task-title">Title</Label>
        <Input id="task-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
      </div>
      <div>
        <Label htmlFor="task-description">Description</Label>
        <Textarea
          id="task-description"
          rows={4}
          value={form.description}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="task-status">Status</Label>
          <Select
            id="task-status"
            value={form.status}
            onChange={(event) => setForm({ ...form, status: event.target.value as TaskStatus })}
          >
            {TASK_COLUMNS.map((column) => (
              <option key={column.id} value={column.id}>
                {column.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="task-priority">Priority</Label>
          <Select
            id="task-priority"
            value={form.priority}
            onChange={(event) => setForm({ ...form, priority: event.target.value as TaskPriority })}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </Select>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="task-assignee">Assignee</Label>
          <Select
            id="task-assignee"
            value={form.assigneeId}
            onChange={(event) => setForm({ ...form, assigneeId: event.target.value })}
          >
            <option value="">Unassigned</option>
            {assignable.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="task-due">Due date</Label>
          <Input
            id="task-due"
            type="date"
            value={form.dueDate}
            onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="task-tags">Tags</Label>
        <Input
          id="task-tags"
          value={form.tags}
          placeholder="operations, weekly"
          onChange={(event) => setForm({ ...form, tags: event.target.value })}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      <motion.div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div>
          <h1 className="font-heading text-3xl font-semibold">Tasks</h1>
          <p className="mt-1 text-sm text-ulo-ink/65">Plan, assign, and move work across the house.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks" className="sm:w-52" />
          <Select
            aria-label="Task filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value as "all" | "mine")}
            className="sm:w-40"
          >
            <option value="all">All tasks</option>
            <option value="mine">Assigned to me</option>
          </Select>
          <Button type="button" onClick={openCreate}>
            <Plus size={16} />
            New task
          </Button>
        </div>
      </motion.div>

      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
        <div className="grid gap-3 xl:grid-cols-4">
          {TASK_COLUMNS.map((column) => (
            <Column
              key={column.id}
              status={column.id}
              label={column.label}
              tasks={columnTasks(column.id)}
              people={people}
              onOpen={openTask}
            />
          ))}
        </div>
      </DndContext>

      <Modal open={createOpen} title="New task" onClose={() => setCreateOpen(false)}>
        {fields}
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={saveCreate} disabled={pending}>
            Create task
          </Button>
        </div>
      </Modal>

      <Modal open={Boolean(selected)} title="Task details" onClose={() => setSelected(null)}>
        {fields}
        <div className="mt-5 border-t border-ulo-line pt-4">
          <h3 className="font-heading text-sm font-semibold">Comments</h3>
          <div className="mt-2 space-y-2">
            {selectedComments.length === 0 ? <p className="text-xs text-ulo-ink/55">No comments yet.</p> : null}
            {selectedComments.map((item) => {
              const author = people.find((person) => person.id === item.authorId);
              return (
                <div key={item.id} className="rounded-lg bg-ulo-mist px-3 py-2">
                  <p className="text-xs font-medium">{author?.name ?? "Staff"}</p>
                  <p className="text-sm text-ulo-ink/75">{item.body}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex gap-2">
            <Input value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Add a comment" />
            <Button type="button" variant="secondary" onClick={submitComment}>
              Send
            </Button>
          </div>
        </div>
        <div className="mt-4 flex justify-between gap-2">
          <Button type="button" variant="danger" onClick={removeSelected}>
            Delete
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setSelected(null)}>
              Close
            </Button>
            <Button type="button" onClick={saveSelected}>
              Save
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
