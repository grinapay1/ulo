import "server-only";

import type { AnnouncementRecord } from "@/lib/types";

export type AnnouncementSseEvent =
  | { type: "announcement.created"; announcement: AnnouncementRecord }
  | { type: "announcement.updated"; announcement: AnnouncementRecord }
  | { type: "announcement.deleted"; id: string }
  | { type: "ping" };

type Listener = (event: AnnouncementSseEvent) => void;

const globalForAnnouncements = globalThis as typeof globalThis & {
  __uloAnnouncementListeners?: Set<Listener>;
};

const listeners =
  globalForAnnouncements.__uloAnnouncementListeners ??
  (globalForAnnouncements.__uloAnnouncementListeners = new Set<Listener>());

export function subscribeAnnouncements(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publishAnnouncementEvent(event: Exclude<AnnouncementSseEvent, { type: "ping" }>) {
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      // Drop broken listeners; unsubscribe handles cleanup on disconnect.
    }
  }
}
