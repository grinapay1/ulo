import { isApiUser, requireApiUser } from "@/lib/api";
import { createCommentRecord, getTaskById } from "@/lib/store";
import { loc } from "@/lib/i18n/server";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { body?: string } | null;
  const text = body?.body?.trim() ?? "";
  if (!text) return Response.json({ error: await loc("Write a comment first.") }, { status: 400 });

  if (!(await getTaskById(id))) {
    return Response.json({ error: await loc("Task not found.") }, { status: 404 });
  }

  const comment = await createCommentRecord({
    taskId: id,
    authorId: user.id,
    body: text,
  });

  return Response.json({ comment }, { status: 201 });
}
