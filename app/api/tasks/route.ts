import { canAssignTasks } from "@/lib/authz";
import { isApiUser, requireApiUser } from "@/lib/api";
import { notifyTaskAssignedPush } from "@/lib/push-notify";
import { createTaskRecord, getUserById, listComments, listTasks } from "@/lib/store";
import { TASK_PRIORITIES, TASK_STATUSES, type TaskPriority, type TaskStatus } from "@/lib/types";
import { loc } from "@/lib/i18n/server";

export async function GET() {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const [tasks, comments] = await Promise.all([listTasks(user.companyId), listComments(user.companyId)]);
  return Response.json({ tasks, comments });
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  const body = (await request.json().catch(() => null)) as
    | {
        title?: string;
        description?: string;
        status?: TaskStatus;
        priority?: TaskPriority;
        assigneeId?: string | null;
        dueDate?: string | null;
        tags?: string[];
      }
    | null;

  if (!body?.title?.trim()) {
    return Response.json({ error: await loc("A task title is required.") }, { status: 400 });
  }

  const status = body.status ?? "todo";
  const priority = body.priority ?? "medium";
  if (!TASK_STATUSES.includes(status)) {
    return Response.json({ error: await loc("Choose a valid status.") }, { status: 400 });
  }
  if (!TASK_PRIORITIES.includes(priority)) {
    return Response.json({ error: await loc("Choose a valid priority.") }, { status: 400 });
  }

  const assigneeId = body.assigneeId ?? user.id;
  if (!canAssignTasks(user) && assigneeId !== user.id) {
    return Response.json({ error: await loc("You can assign tasks to yourself.") }, { status: 403 });
  }
  if (assigneeId) {
    const assignee = await getUserById(assigneeId);
    if (assignee && user.companyId && assignee.companyId && assignee.companyId !== user.companyId) {
      return Response.json({ error: await loc("That person is not in your company.") }, { status: 400 });
    }
    if (!assignee || assignee.status === "disabled") {
      return Response.json({ error: await loc("That person cannot take new work right now.") }, { status: 400 });
    }
  }

  const created = await createTaskRecord({
    title: body.title.trim(),
    description: body.description?.trim() ?? "",
    status,
    priority,
    assigneeId,
    creatorId: user.id,
    companyId: user.companyId,
    dueDate: body.dueDate ?? null,
    tags: body.tags ?? [],
  });

  notifyTaskAssignedPush(created, user.id);
  return Response.json({ task: created }, { status: 201 });
}
