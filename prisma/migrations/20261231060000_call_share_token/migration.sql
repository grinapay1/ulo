-- Guest meeting links: each live CallSession carries a share token for
-- its /join/<token> guest link. The token is stored raw in this
-- server-only row (short-lived: it dies with the call, ~2h max) so the
-- link can be re-shown to channel members while the call is live. It is
-- only ever returned to authenticated channel members; guests use it as
-- the URL capability itself. See the README — Team calls.
ALTER TABLE "CallSession" ADD COLUMN "shareToken" TEXT;

CREATE INDEX "CallSession_shareToken_idx" ON "CallSession"("shareToken");
