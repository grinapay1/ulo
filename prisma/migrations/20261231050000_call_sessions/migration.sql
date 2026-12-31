-- Shared team calls: one live CallSession per chat channel. The session
-- points at the single Daily room everyone in the channel joins, so a
-- second person pressing "Start call" joins the same room instead of
-- creating a new empty one.
CREATE TABLE "CallSession" (
    "id" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "companyId" TEXT,
    "roomName" TEXT NOT NULL,
    "roomUrl" TEXT NOT NULL,
    "startedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CallSession_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CallSession_channelId_key" ON "CallSession"("channelId");
CREATE UNIQUE INDEX "CallSession_roomName_key" ON "CallSession"("roomName");
CREATE INDEX "CallSession_companyId_idx" ON "CallSession"("companyId");
CREATE INDEX "CallSession_expiresAt_idx" ON "CallSession"("expiresAt");

ALTER TABLE "CallSession" ADD CONSTRAINT "CallSession_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "ChatChannel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CallSession" ADD CONSTRAINT "CallSession_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CallSession" ADD CONSTRAINT "CallSession_startedById_fkey" FOREIGN KEY ("startedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
