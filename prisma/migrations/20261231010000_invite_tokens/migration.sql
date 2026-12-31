-- Invite / password-set tokens: only the SHA-256 hash is stored.
ALTER TABLE "User" ADD COLUMN "inviteTokenHash" TEXT;
ALTER TABLE "User" ADD COLUMN "inviteTokenExpiresAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "inviteTokenUsedAt" TIMESTAMP(3);
CREATE INDEX "User_inviteTokenHash_idx" ON "User"("inviteTokenHash");
