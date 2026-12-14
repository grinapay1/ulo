import "server-only";

import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { publicUsers, readDatabase } from "@/lib/store";
import type { PublicUser, SessionUser, TaskComment, TaskRecord } from "@/lib/types";

export async function requirePageUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function getDirectory(): Promise<PublicUser[]> {
  const db = await readDatabase();
  return publicUsers(db.users).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getTasksBundle(): Promise<{
  tasks: TaskRecord[];
  comments: TaskComment[];
  people: PublicUser[];
}> {
  const db = await readDatabase();
  return {
    tasks: [...db.tasks].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt)),
    comments: db.comments,
    people: publicUsers(db.users),
  };
}
