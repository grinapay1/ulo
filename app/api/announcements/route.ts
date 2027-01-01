import { isApiUser, requireApiUser } from "@/lib/api";
import { publishAnnouncementEvent } from "@/lib/announcement-events";
import { createAnnouncement, listAnnouncements } from "@/lib/announcement-store";
import { canManageAnnouncements } from "@/lib/authz";
import { notifyAnnouncementPush } from "@/lib/push-notify";
import { loc } from "@/lib/i18n/server";

export async function GET() {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const announcements = await listAnnouncements(user.companyId);
  return Response.json({ announcements });
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  if (!canManageAnnouncements(user)) {
    return Response.json({ error: await loc("You do not have permission to post announcements.") }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    title?: string;
    body?: string;
    pinned?: boolean;
  } | null;

  const title = body?.title?.trim() ?? "";
  const text = body?.body?.trim() ?? "";
  if (!title) return Response.json({ error: await loc("Give the announcement a title.") }, { status: 400 });
  if (title.length > 120) {
    return Response.json({ error: await loc("Keep titles under 120 characters.") }, { status: 400 });
  }
  if (!text) return Response.json({ error: await loc("Write the announcement body.") }, { status: 400 });
  if (text.length > 8000) {
    return Response.json({ error: await loc("Keep announcements under 8000 characters.") }, { status: 400 });
  }

  const announcement = await createAnnouncement({
    title,
    body: text,
    pinned: Boolean(body?.pinned),
    authorId: user.id,
    companyId: user.companyId,
  });
  publishAnnouncementEvent({ type: "announcement.created", announcement });
  void notifyAnnouncementPush(announcement, user.id).catch(() => undefined);
  return Response.json({ announcement }, { status: 201 });
}
