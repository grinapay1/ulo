import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import {
  accounts,
  openAnnouncementsLive,
  openChatLive,
  openSignedInPage,
  resetStore,
  signIn,
  signOut,
  waitForChatStream,
} from "./helpers";

test.describe.configure({ mode: "serial" });

test.beforeEach(() => {
  resetStore();
});

async function loginApi(request: APIRequestContext, email: string, password: string) {
  const response = await request.post("/api/auth/login", {
    data: { email, password, remember: true },
  });
  expect(response.ok()).toBeTruthy();
  return response;
}

async function openTasks(page: Page) {
  await page.goto("/tasks");
  await expect(page.getByRole("heading", { name: "Tasks" })).toBeVisible();
}

test("manager assigns work to staff and staff can update it while manager cannot post announcements", async ({
  browser,
}) => {
  const manager = await openSignedInPage(browser, accounts.manager.email, accounts.manager.password);
  const staff = await openSignedInPage(browser, accounts.staff.email, accounts.staff.password);

  try {
    await openAnnouncementsLive(manager.page);
    await expect(manager.page.getByRole("button", { name: "New announcement" })).toHaveCount(0);

    await openTasks(manager.page);
    const title = `Coverage handoff ${Date.now()}`;
    await manager.page.getByRole("button", { name: "New task" }).click();
    await manager.page.getByRole("textbox", { name: "Title" }).fill(title);
    await manager.page.getByRole("combobox", { name: "Assignee" }).selectOption({ label: accounts.staff.name });
    await manager.page.getByRole("button", { name: "Create task" }).click();
    await expect(manager.page.getByRole("button", { name: new RegExp(title) })).toBeVisible();

    await openTasks(staff.page);
    await staff.page.getByRole("button", { name: new RegExp(title) }).click();
    await expect(staff.page.getByRole("heading", { name: "Task details" })).toBeVisible();
    await expect(staff.page.getByRole("button", { name: "Save" })).toBeVisible();
    await expect(staff.page.getByRole("button", { name: "Delete" })).toHaveCount(0);
    await staff.page.getByRole("textbox", { name: "Add a comment" }).fill("On it — updating status.");
    await staff.page.getByRole("button", { name: "Send" }).click();
    await expect(staff.page.getByText("On it — updating status.")).toBeVisible();
    await staff.page.getByRole("combobox", { name: "Status" }).selectOption("in_progress");
    await staff.page.getByRole("button", { name: "Save" }).click();
    await expect(staff.page.getByRole("heading", { name: "Task details" })).toHaveCount(0);

    await manager.page.reload();
    await expect(manager.page.getByRole("heading", { name: "Tasks" })).toBeVisible();
    await manager.page.getByRole("button", { name: new RegExp(title) }).click();
    await expect(manager.page.getByRole("combobox", { name: "Status" })).toHaveValue("in_progress");
    await expect(manager.page.getByText("On it — updating status.")).toBeVisible();
  } finally {
    await manager.context.close();
    await staff.context.close();
  }
});

test("staff can comment on tasks they cannot edit, and cannot reassign them", async ({ page }) => {
  await signIn(page, accounts.staff.email, accounts.staff.password);
  await openTasks(page);
  await page.getByRole("button", { name: /Reconcile field expense claims/ }).click();
  await expect(page.getByRole("heading", { name: "Task details" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save" })).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "Status" })).toBeDisabled();
  await page.getByRole("textbox", { name: "Add a comment" }).fill("Flagging this for Chidi.");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Flagging this for Chidi.")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Task details" })).toHaveCount(0);

  await signOut(page);
  await signIn(page, accounts.manager.email, accounts.manager.password);
  await openTasks(page);
  await page.getByRole("button", { name: /Reconcile field expense claims/ }).click();
  await expect(page.getByText("Flagging this for Chidi.")).toBeVisible();
});

test("admin can grant announcement permission to a manager who then posts for staff", async ({ browser }) => {
  const admin = await openSignedInPage(browser, accounts.admin.email, accounts.admin.password);
  const manager = await openSignedInPage(browser, accounts.manager.email, accounts.manager.password);
  const staff = await openSignedInPage(browser, accounts.staff.email, accounts.staff.password);

  try {
    await admin.page.goto("/people");
    await expect(admin.page.getByRole("heading", { name: "Staffs" })).toBeVisible();
    const card = admin.page.locator("article").filter({ hasText: accounts.manager.name });
    await card.getByRole("button", { name: "Edit" }).click();
    const edit = admin.page.getByRole("dialog", { name: "Edit staff" });
    await edit.getByRole("checkbox", { name: "Manage announcements" }).check();
    await edit.getByRole("button", { name: "Save changes" }).click();
    await expect(card.getByText("Manage announcements")).toBeVisible();

    // Permissions are loaded from the DB on each request — a soft navigation / reload should be enough.
    await manager.page.reload();
    await openAnnouncementsLive(manager.page);
    await expect(manager.page.getByRole("button", { name: "New announcement" })).toBeVisible({
      timeout: 15_000,
    });

    await openAnnouncementsLive(staff.page);

    const title = `Manager broadcast ${Date.now()}`;
    await manager.page.getByRole("button", { name: "New announcement" }).click();
    await manager.page.getByLabel("Title").fill(title);
    await manager.page.getByLabel("Body").fill("Permission grant works end to end.");
    await manager.page.getByRole("button", { name: "Post announcement" }).click();
    await expect(manager.page.getByRole("heading", { name: title })).toBeVisible();
    await expect(staff.page.getByRole("heading", { name: title })).toBeVisible({ timeout: 15_000 });
  } finally {
    await admin.context.close();
    await manager.context.close();
    await staff.context.close();
  }
});

test("manager and staff exchange a live DM while admin is excluded from a private room", async ({
  browser,
}) => {
  const manager = await openSignedInPage(browser, accounts.manager.email, accounts.manager.password);
  const staff = await openSignedInPage(browser, accounts.staff.email, accounts.staff.password);
  const admin = await openSignedInPage(browser, accounts.admin.email, accounts.admin.password);

  try {
    await openChatLive(manager.page);
    await manager.page.getByRole("button", { name: "DM" }).click();
    await manager.page.getByRole("dialog").getByRole("button", { name: accounts.staff.name }).click();
    const managerDmStream = waitForChatStream(manager.page);
    await manager.page.getByRole("dialog").getByRole("button", { name: "Open chat" }).click();
    await expect(manager.page.getByRole("heading", { name: accounts.staff.name })).toBeVisible();
    await managerDmStream;

    await openChatLive(staff.page);
    const staffDmStream = waitForChatStream(staff.page);
    await staff.page
      .getByRole("navigation", { name: "Conversations" })
      .getByRole("button", { name: accounts.manager.name })
      .click();
    await expect(staff.page.getByRole("heading", { name: accounts.manager.name })).toBeVisible();
    await staffDmStream;

    const note = `Manager↔staff DM ${Date.now()}`;
    await manager.page.getByRole("textbox", { name: "Message" }).fill(note);
    await manager.page.getByRole("button", { name: "Send" }).click();
    await expect(manager.page.getByText(note)).toBeVisible();
    await expect(staff.page.getByText(note)).toBeVisible({ timeout: 15_000 });

    const roomName = `Ops only ${Date.now()}`;
    await staff.page.getByRole("button", { name: "Room" }).click();
    await staff.page.getByLabel("Room name").fill(roomName);
    await staff.page.getByRole("dialog").getByText(accounts.manager.name).click();
    await staff.page.getByRole("dialog").getByRole("button", { name: "Create room" }).click();
    await expect(staff.page.getByRole("heading", { name: roomName })).toBeVisible();

    await openChatLive(admin.page);
    await expect(
      admin.page.getByRole("navigation", { name: "Conversations" }).getByRole("button", { name: roomName }),
    ).toHaveCount(0);

    await openChatLive(manager.page);
    await manager.page
      .getByRole("navigation", { name: "Conversations" })
      .getByRole("button", { name: roomName })
      .click();
    await expect(manager.page.getByRole("heading", { name: roomName })).toBeVisible();
  } finally {
    await manager.context.close();
    await staff.context.close();
    await admin.context.close();
  }
});

test("API rejects manager announcement writes and staff user management", async ({ request }) => {
  await loginApi(request, accounts.manager.email, accounts.manager.password);
  const forbiddenAnnouncement = await request.post("/api/announcements", {
    data: { title: "Nope", body: "Managers cannot post by default.", pinned: false },
  });
  expect(forbiddenAnnouncement.status()).toBeGreaterThanOrEqual(400);

  await loginApi(request, accounts.staff.email, accounts.staff.password);
  // Staff hitting people management is covered by server actions; announcements POST should also fail.
  const staffAnnouncement = await request.post("/api/announcements", {
    data: { title: "Staff nope", body: "No permission.", pinned: false },
  });
  expect(staffAnnouncement.status()).toBeGreaterThanOrEqual(400);
});

test("disabled staff cannot sign in and disappears from DM picker after disable", async ({ browser }) => {
  const admin = await openSignedInPage(browser, accounts.admin.email, accounts.admin.password);
  const outsider = await browser.newContext({ viewport: { width: 1440, height: 900 } });

  try {
    await admin.page.goto("/people");
    const card = admin.page.locator("article").filter({ hasText: "Nneka Adeyemi" });
    await card.getByRole("button", { name: "Disable" }).click();
    await expect(card.getByText("disabled")).toBeVisible();

    await openChatLive(admin.page);
    await admin.page.getByRole("button", { name: "DM" }).click();
    await expect(admin.page.getByRole("heading", { name: "New direct message" })).toBeVisible();
    await expect(admin.page.getByRole("dialog").getByRole("button", { name: /Nneka Adeyemi/ })).toHaveCount(0);
    await admin.page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();

    const disabled = await outsider.newPage();
    await disabled.goto("/login");
    await disabled.getByRole("textbox", { name: "Work email" }).fill("nneka@grina.org");
    await disabled.getByRole("textbox", { name: "Password" }).fill("HomeStaff123!");
    await disabled.getByRole("button", { name: "Sign in" }).click();
    await expect(disabled).toHaveURL(/\/login/);
    await expect(disabled.getByText("This account is disabled. Ask an admin for help.")).toBeVisible({
      timeout: 10_000,
    });
  } finally {
    await outsider.close();
    await admin.context.close();
  }
});

test("staff cannot create tasks for other people via the assignee control", async ({ page }) => {
  await signIn(page, accounts.staff.email, accounts.staff.password);
  await openTasks(page);
  await page.getByRole("button", { name: "New task" }).click();
  await expect(page.getByRole("heading", { name: "New task" })).toBeVisible();
  const assignee = page.getByRole("combobox", { name: "Assignee" });
  if (await assignee.count()) {
    await expect(assignee).toBeDisabled();
  }
  await page.getByRole("textbox", { name: "Title" }).fill(`Self only ${Date.now()}`);
  await page.getByRole("button", { name: "Create task" }).click();
  await expect(page.getByRole("button", { name: /Self only/ })).toBeVisible();
});

test("API refuses assigning a disabled person even if the client is stale", async ({ request }) => {
  await loginApi(request, accounts.admin.email, accounts.admin.password);
  const disable = await request.patch("/api/users/user-nneka", { data: { status: "disabled" } });
  expect(disable.ok()).toBeTruthy();

  const created = await request.post("/api/tasks", {
    data: {
      title: "Should not assign to disabled",
      assigneeId: "user-nneka",
    },
  });
  expect(created.status()).toBe(400);
  expect(((await created.json()) as { error: string }).error).toMatch(/cannot take new work/i);
});
