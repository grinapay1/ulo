import "server-only";

import { getPrisma } from "@/lib/prisma";

/**
 * Server-side settings store (the `Setting` table).
 *
 * This holds secrets and one-time token hashes that must never reach a
 * client: the Daily.co API key and the Daily setup token. There is no API
 * route that reads these back out — server code reads them, nothing renders
 * or returns them.
 */
export async function getSetting(key: string): Promise<string | null> {
  const row = await getPrisma().setting.findUnique({ where: { key } });
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const now = new Date();
  await getPrisma().setting.upsert({
    where: { key },
    create: { key, value, updatedAt: now },
    update: { value, updatedAt: now },
  });
}

export async function deleteSetting(key: string): Promise<void> {
  await getPrisma().setting.deleteMany({ where: { key } });
}
