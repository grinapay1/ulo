import "server-only";

import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { getPrisma } from "@/lib/prisma";
import { createId, ensureSeeded } from "@/lib/store";
import type { TaskAttachmentRecord } from "@/lib/types";

/**
 * Task attachments — this stage only.
 * Bytes are stored on the server's local disk (never in `public/`, so files
 * are only reachable through the authenticated download route). The storage
 * directory is set by the UPLOAD_DIR env var — production points it at
 * /var/lib/ulo/uploads, a directory the service user owns, because the app
 * directory itself is root-owned and the service cannot create folders
 * inside it. When UPLOAD_DIR is unset it falls back to data/uploads under
 * the app directory (local development). Production should eventually move
 * this to object storage (e.g. S3 / R2) and store the object key in
 * `storagePath` instead of a local path.
 */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_ATTACHMENT_TYPES = new Map<string, string>([
  ["application/pdf", ".pdf"],
  ["image/png", ".png"],
  ["image/jpeg", ".jpg"],
  ["image/gif", ".gif"],
  ["image/webp", ".webp"],
  ["text/plain", ".txt"],
  ["text/csv", ".csv"],
  ["application/msword", ".doc"],
  ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"],
  ["application/vnd.ms-excel", ".xls"],
  ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".xlsx"],
  ["application/zip", ".zip"],
]);

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");

function mapAttachment(row: {
  id: string;
  taskId: string;
  uploadedById: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  createdAt: Date;
}): TaskAttachmentRecord {
  return {
    id: row.id,
    taskId: row.taskId,
    uploadedById: row.uploadedById,
    fileName: row.fileName,
    contentType: row.contentType,
    sizeBytes: row.sizeBytes,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listAttachmentsForTask(taskId: string): Promise<TaskAttachmentRecord[]> {
  await ensureSeeded();
  const rows = await getPrisma().taskAttachment.findMany({
    where: { taskId },
    orderBy: { createdAt: "asc" },
  });
  return rows.map(mapAttachment);
}

export async function listAttachmentsForTasks(taskIds: string[]): Promise<TaskAttachmentRecord[]> {
  if (taskIds.length === 0) return [];
  await ensureSeeded();
  const rows = await getPrisma().taskAttachment.findMany({
    where: { taskId: { in: taskIds } },
    orderBy: { createdAt: "asc" },
  });
  return rows.map(mapAttachment);
}

export async function saveTaskAttachment(input: {
  taskId: string;
  uploadedById: string;
  fileName: string;
  contentType: string;
  bytes: Buffer;
}): Promise<TaskAttachmentRecord> {
  await ensureSeeded();
  const extension = ALLOWED_ATTACHMENT_TYPES.get(input.contentType);
  if (!extension) throw new Error("That file type is not allowed.");
  if (input.bytes.length === 0) throw new Error("That file is empty.");
  if (input.bytes.length > MAX_ATTACHMENT_BYTES) throw new Error("Files must be 10 MB or smaller.");

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const storageName = `${randomUUID()}${extension}`;
  const storagePath = path.join(UPLOAD_DIR, storageName);
  await fs.writeFile(storagePath, input.bytes);

  const row = await getPrisma().taskAttachment.create({
    data: {
      id: createId("attachment"),
      taskId: input.taskId,
      uploadedById: input.uploadedById,
      fileName: input.fileName.slice(0, 200) || `file${extension}`,
      contentType: input.contentType,
      sizeBytes: input.bytes.length,
      storagePath: storageName,
      createdAt: new Date(),
    },
  });
  return mapAttachment(row);
}

export async function readTaskAttachment(attachmentId: string): Promise<{
  record: TaskAttachmentRecord;
  bytes: Buffer;
} | null> {
  await ensureSeeded();
  const row = await getPrisma().taskAttachment.findUnique({ where: { id: attachmentId } });
  if (!row) return null;
  // storagePath is a bare file name we generated — never a user-supplied path.
  const bytes = await fs.readFile(path.join(UPLOAD_DIR, path.basename(row.storagePath)));
  return { record: mapAttachment(row), bytes };
}
