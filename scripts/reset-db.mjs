import pg from "pg";
import { loadEnv } from "./load-env.mjs";

loadEnv();

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(
    'TRUNCATE TABLE "Announcement", "ChatMessage", "ChatChannelMember", "ChatChannel", "TaskComment", "Task", "User" RESTART IDENTITY CASCADE',
  );
} finally {
  await client.end();
}
