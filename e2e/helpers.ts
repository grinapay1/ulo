import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { execFileSync } from "child_process";

export const accounts = {
  admin: { email: "admin@grina.org", password: "HomeAdmin123!", name: "Adaeze Okonkwo" },
  manager: { email: "manager@grina.org", password: "HomeManager123!", name: "Ifeanyi Nwosu" },
  staff: { email: "amaka@grina.org", password: "HomeStaff123!", name: "Amaka Eze" },
};

export function resetStore() {
  execFileSync("node", ["scripts/reset-db.mjs"], { stdio: "inherit" });
}

export async function signIn(
  page: Page,
  email = accounts.admin.email,
  password = accounts.admin.password,
) {
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Work email" }).fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: "Your work home" })).toBeVisible();
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
}

export async function openSignedInPage(
  browser: Browser,
  email: string,
  password: string,
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await signIn(page, email, password);
  return { context, page };
}

/** Wait until the announcements SSE stream is connected. */
export async function waitForAnnouncementsStream(page: Page) {
  await Promise.race([
    page.waitForFunction(
      () => Boolean((window as Window & { __uloRealtime?: { announcements?: boolean } }).__uloRealtime?.announcements),
      null,
      { timeout: 15_000 },
    ),
    page.waitForResponse(
      (response) => response.url().includes("/api/announcements/stream") && response.ok(),
      { timeout: 15_000 },
    ),
  ]);
}

/** Wait until the user chat inbox SSE stream is connected. */
export async function waitForChatStream(page: Page) {
  await Promise.race([
    page.waitForFunction(
      () => Boolean((window as Window & { __uloRealtime?: { inbox?: boolean } }).__uloRealtime?.inbox),
      null,
      { timeout: 15_000 },
    ),
    page.waitForResponse(
      (response) => response.url().includes("/api/chat/inbox/stream") && response.ok(),
      { timeout: 15_000 },
    ),
  ]);
}

/** Wait until shell realtime streams are up (announcements + chat inbox). */
export async function waitForShellRealtime(page: Page) {
  await Promise.all([waitForAnnouncementsStream(page), waitForChatStream(page)]);
}

export async function openAnnouncementsLive(page: Page) {
  const stream = waitForAnnouncementsStream(page);
  await page.goto("/announcements");
  await expect(page.getByRole("heading", { name: "Announcements" })).toBeVisible();
  await stream;
}

export async function openChatLive(page: Page) {
  const stream = waitForChatStream(page);
  await page.goto("/chat");
  await expect(page.getByRole("heading", { name: "Chat" })).toBeVisible();
  await stream;
}

export async function openDashboardLive(page: Page) {
  const streams = waitForShellRealtime(page);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Your work home" })).toBeVisible();
  await streams;
}
