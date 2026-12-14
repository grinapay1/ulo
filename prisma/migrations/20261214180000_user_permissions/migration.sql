-- AlterTable
ALTER TABLE "User" ADD COLUMN "permissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

UPDATE "User"
SET "permissions" = ARRAY['manage_users', 'manage_tasks', 'assign_tasks']::TEXT[]
WHERE "role" = 'admin';

UPDATE "User"
SET "permissions" = ARRAY['manage_tasks', 'assign_tasks']::TEXT[]
WHERE "role" = 'manager';

UPDATE "User"
SET "permissions" = ARRAY[]::TEXT[]
WHERE "role" = 'staff';
