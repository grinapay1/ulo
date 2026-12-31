import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaSchemaStamp?: string;
};

/** Bump when generated Prisma models change so next dev drops a stale singleton. */
const PRISMA_SCHEMA_STAMP = "redesign-navy-gold-hr-saas-v1";

export function getPrisma() {
  if (globalForPrisma.prismaSchemaStamp !== PRISMA_SCHEMA_STAMP) {
    globalForPrisma.prisma = undefined;
    globalForPrisma.prismaSchemaStamp = PRISMA_SCHEMA_STAMP;
  }

  if (!globalForPrisma.prisma) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set");
    }
    const adapter = new PrismaPg({ connectionString });
    globalForPrisma.prisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.prisma;
}
