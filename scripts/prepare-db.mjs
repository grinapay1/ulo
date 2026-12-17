import { spawnSync } from "child_process";
import { loadEnv } from "./load-env.mjs";

loadEnv();

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", env: process.env });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const local = process.env.DATABASE_URL.includes("127.0.0.1:5433") || process.env.DATABASE_URL.includes("localhost:5433");
if (local && process.env.ULO_SKIP_DOCKER !== "1") {
  run("docker", ["compose", "up", "-d", "--wait"]);
}

run("npx", ["prisma", "generate"]);
run("npx", ["prisma", "migrate", "deploy"]);
