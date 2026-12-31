-- Server-side settings store (Daily.co API key, one-time setup token hashes).
-- Values are only ever read by server code; no API response returns them.
CREATE TABLE "Setting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Setting_pkey" PRIMARY KEY ("key")
);
