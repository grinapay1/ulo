import { isApiUser, requireApiUser } from "@/lib/api";
import { readTaskAttachment } from "@/lib/attachments";
import { getTaskById } from "@/lib/store";
import { loc } from "@/lib/i18n/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; attachmentId: string }> },
) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id, attachmentId } = await context.params;

  const task = await getTaskById(id);
  if (!task || (user.companyId && task.companyId && task.companyId !== user.companyId)) {
    return Response.json({ error: await loc("Task not found.") }, { status: 404 });
  }

  const found = await readTaskAttachment(attachmentId).catch(() => null);
  if (!found || found.record.taskId !== id) {
    return Response.json({ error: await loc("Attachment not found.") }, { status: 404 });
  }

  return new Response(new Uint8Array(found.bytes), {
    headers: {
      "Content-Type": found.record.contentType,
      "Content-Disposition": `attachment; filename="${found.record.fileName.replace(/"/g, "")}"`,
      "Content-Length": String(found.bytes.length),
    },
  });
}
