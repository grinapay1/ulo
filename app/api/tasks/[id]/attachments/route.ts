import { canEditTask } from "@/lib/authz";
import { isApiUser, requireApiUser } from "@/lib/api";
import {
  ALLOWED_ATTACHMENT_TYPES,
  MAX_ATTACHMENT_BYTES,
  listAttachmentsForTask,
  saveTaskAttachment,
} from "@/lib/attachments";
import { getTaskById } from "@/lib/store";
import { loc } from "@/lib/i18n/server";

async function loadTaskForUser(id: string, companyId: string | null) {
  const task = await getTaskById(id);
  if (!task) return null;
  if (companyId && task.companyId && task.companyId !== companyId) return null;
  return task;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const task = await loadTaskForUser(id, user.companyId);
  if (!task) return Response.json({ error: await loc("Task not found.") }, { status: 404 });
  return Response.json({ attachments: await listAttachmentsForTask(id) });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const task = await loadTaskForUser(id, user.companyId);
  if (!task) return Response.json({ error: await loc("Task not found.") }, { status: 404 });
  if (!canEditTask(user, task)) {
    return Response.json(
      { error: await loc("You can attach files to tasks you own or that are assigned to you.") },
      { status: 403 },
    );
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: await loc("Choose a file to attach.") }, { status: 400 });
  }
  if (!ALLOWED_ATTACHMENT_TYPES.has(file.type)) {
    return Response.json(
      { error: await loc("That file type is not allowed. Use PDF, an image, a document, a spreadsheet, text/CSV or ZIP.") },
      { status: 400 },
    );
  }
  if (file.size === 0) return Response.json({ error: await loc("That file is empty.") }, { status: 400 });
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return Response.json({ error: await loc("Files must be 10 MB or smaller.") }, { status: 400 });
  }

  try {
    const attachment = await saveTaskAttachment({
      taskId: id,
      uploadedById: user.id,
      fileName: file.name,
      contentType: file.type,
      bytes: Buffer.from(await file.arrayBuffer()),
    });
    return Response.json({ attachment }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: await loc(error instanceof Error ? error.message : "Could not save that file.") },
      { status: 400 },
    );
  }
}
