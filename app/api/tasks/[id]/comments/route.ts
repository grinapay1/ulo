import { isApiUser, requireApiUser } from "@/lib/api";
import { createId, readDatabase, timestamp, updateDatabase } from "@/lib/store";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { body?: string } | null;
  const text = body?.body?.trim() ?? "";
  if (!text) return Response.json({ error: "Write a comment first." }, { status: 400 });

  const db = await readDatabase();
  if (!db.tasks.some((task) => task.id === id)) {
    return Response.json({ error: "Task not found." }, { status: 404 });
  }

  const comment = {
    id: createId("comment"),
    taskId: id,
    authorId: user.id,
    body: text,
    createdAt: timestamp(),
  };

  await updateDatabase((store) => {
    store.comments.push(comment);
  });

  return Response.json({ comment }, { status: 201 });
}
