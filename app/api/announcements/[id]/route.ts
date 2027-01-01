import { isApiUser, requireApiUser } from "@/lib/api";
import { publishAnnouncementEvent } from "@/lib/announcement-events";
import {
  deleteAnnouncement,
  getAnnouncementById,
  updateAnnouncement,
} from "@/lib/announcement-store";
import { canManageAnnouncements } from "@/lib/authz";
import { loc } from "@/lib/i18n/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const announcement = await getAnnouncementById(id);
  if (!announcement) return Response.json({ error: await loc("Announcement not found.") }, { status: 404 });
  return Response.json({ announcement });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  if (!canManageAnnouncements(user)) {
    return Response.json({ error: await loc("You do not have permission to edit announcements.") }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    title?: string;
    body?: string;
    pinned?: boolean;
  } | null;

  const patch: { title?: string; body?: string; pinned?: boolean } = {};
  if (body?.title !== undefined) {
    const title = body.title.trim();
    if (!title) return Response.json({ error: await loc("Give the announcement a title.") }, { status: 400 });
    if (title.length > 120) {
      return Response.json({ error: await loc("Keep titles under 120 characters.") }, { status: 400 });
    }
    patch.title = title;
  }
  if (body?.body !== undefined) {
    const text = body.body.trim();
    if (!text) return Response.json({ error: await loc("Write the announcement body.") }, { status: 400 });
    if (text.length > 8000) {
      return Response.json({ error: await loc("Keep announcements under 8000 characters.") }, { status: 400 });
    }
    patch.body = text;
  }
  if (body?.pinned !== undefined) patch.pinned = Boolean(body.pinned);

  const announcement = await updateAnnouncement(id, patch);
  if (!announcement) return Response.json({ error: await loc("Announcement not found.") }, { status: 404 });
  publishAnnouncementEvent({ type: "announcement.updated", announcement });
  return Response.json({ announcement });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  if (!canManageAnnouncements(user)) {
    return Response.json({ error: await loc("You do not have permission to delete announcements.") }, { status: 403 });
  }

  const { id } = await context.params;
  const removed = await deleteAnnouncement(id);
  if (!removed) return Response.json({ error: await loc("Announcement not found.") }, { status: 404 });
  publishAnnouncementEvent({ type: "announcement.deleted", id });
  return Response.json({ ok: true });
}
