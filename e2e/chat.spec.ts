import { expect, test } from "@playwright/test";
import { accounts, resetStore, signIn, signOut } from "./helpers";

test.beforeEach(async ({ page }) => {
  resetStore();
  await signIn(page);
  await page.getByRole("link", { name: "Chat", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Chat" })).toBeVisible();
});

test("lists seeded channels and welcome message", async ({ page }) => {
  await expect(page.getByRole("button", { name: "general" }).or(page.getByRole("combobox", { name: "Conversation" }))).toBeVisible();
  await expect(page.getByText("Welcome to Ulo chat")).toBeVisible();
});

test("sends a message in general", async ({ page }) => {
  const note = `Ops stand-up at noon ${Date.now()}`;
  await page.getByRole("textbox", { name: "Message" }).fill(note);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText(note)).toBeVisible();
});

test("lets another staff member see a new message after refresh", async ({ page }) => {
  const note = `Field check-in ${Date.now()}`;
  await page.getByRole("textbox", { name: "Message" }).fill(note);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText(note)).toBeVisible();

  await signOut(page);
  await signIn(page, accounts.staff.email, accounts.staff.password);
  await page.getByRole("link", { name: "Chat", exact: true }).click();
  await expect(page.getByText(note)).toBeVisible();
});

test("opens a direct message with another staff member", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole("button", { name: "DM" }).click();
  await expect(page.getByRole("heading", { name: "New direct message" })).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: accounts.staff.name }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Open chat" }).click();
  await expect(page.getByRole("heading", { name: "New direct message" })).toBeHidden();
  await expect(page.getByRole("heading", { name: accounts.staff.name })).toBeVisible();
  await expect(page.getByText("Welcome to Ulo chat")).toHaveCount(0);

  const note = `Private note ${Date.now()}`;
  await page.getByRole("textbox", { name: "Message" }).fill(note);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText(note)).toBeVisible();

  await signOut(page);
  await signIn(page, accounts.staff.email, accounts.staff.password);
  await page.getByRole("link", { name: "Chat", exact: true }).click();
  await page.getByRole("navigation", { name: "Conversations" }).getByRole("button", { name: accounts.admin.name }).click();
  await expect(page.getByRole("heading", { name: accounts.admin.name })).toBeVisible();
  await expect(page.getByText("Welcome to Ulo chat")).toHaveCount(0);
  await expect(page.getByText(note)).toBeVisible();
});

test("creates a private room and adds a member", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const roomName = `Field sync ${Date.now()}`;
  await page.getByRole("button", { name: "Room" }).click();
  await expect(page.getByRole("heading", { name: "Create a room" })).toBeVisible();
  await page.getByLabel("Room name").fill(roomName);
  await page.getByRole("dialog").getByText(accounts.staff.name).click();
  await page.getByRole("dialog").getByRole("button", { name: "Create room" }).click();
  await expect(page.getByRole("heading", { name: "Create a room" })).toBeHidden();
  await expect(page.getByRole("heading", { name: roomName })).toBeVisible();

  const note = `Room kickoff ${Date.now()}`;
  await page.getByRole("textbox", { name: "Message" }).fill(note);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText(note)).toBeVisible();

  await signOut(page);
  await signIn(page, accounts.staff.email, accounts.staff.password);
  await page.getByRole("link", { name: "Chat", exact: true }).click();
  await page.getByRole("navigation", { name: "Conversations" }).getByRole("button", { name: roomName }).click();
  await expect(page.getByText(note)).toBeVisible();
});

test("keeps private rooms hidden from non-members", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const roomName = `Hidden room ${Date.now()}`;
  await page.getByRole("button", { name: "Room" }).click();
  await page.getByLabel("Room name").fill(roomName);
  await page.getByRole("dialog").getByText(accounts.staff.name).click();
  await page.getByRole("dialog").getByRole("button", { name: "Create room" }).click();
  await expect(page.getByRole("heading", { name: "Create a room" })).toBeHidden();
  await expect(page.getByRole("heading", { name: roomName })).toBeVisible();

  await signOut(page);
  await signIn(page, accounts.manager.email, accounts.manager.password);
  await page.getByRole("link", { name: "Chat", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Chat" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Conversations" }).getByRole("button", { name: roomName })).toHaveCount(0);
});

test("lets the creator add another member from the members panel", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const roomName = `Expand room ${Date.now()}`;
  await page.getByRole("button", { name: "Room" }).click();
  await page.getByLabel("Room name").fill(roomName);
  await page.getByRole("dialog").getByRole("button", { name: "Create room" }).click();
  await expect(page.getByRole("heading", { name: "Create a room" })).toBeHidden({ timeout: 15_000 });
  await expect(page.getByRole("heading", { name: roomName })).toBeVisible();
  await expect(page.locator("header").getByText("1 member")).toBeVisible();

  await page.getByRole("button", { name: "Members" }).click();
  const membersDialog = page.getByRole("dialog");
  await expect(membersDialog.getByRole("heading", { name: `Members · ${roomName}` })).toBeVisible();
  await membersDialog.getByRole("checkbox", { name: new RegExp(accounts.manager.name) }).check();
  await membersDialog.getByRole("button", { name: "Add to room" }).click();
  await expect(page.getByText("People added.")).toBeVisible();
  await expect(membersDialog.getByText("creator")).toBeVisible();
  await expect(membersDialog.getByText(accounts.manager.name)).toBeVisible();
  await membersDialog.getByRole("button", { name: "Done" }).click();
  await expect(page.locator("header").getByText("2 members")).toBeVisible();

  const note = `Invite follow-up ${Date.now()}`;
  await page.getByRole("textbox", { name: "Message" }).fill(note);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("textbox", { name: "Message" })).toHaveValue("");
  await expect(page.getByText(note)).toBeVisible();

  await signOut(page);
  await signIn(page, accounts.manager.email, accounts.manager.password);
  await page.getByRole("link", { name: "Chat", exact: true }).click();
  await page.getByRole("navigation", { name: "Conversations" }).getByRole("button", { name: roomName }).click();
  await expect(page.getByText(note)).toBeVisible();
});