import { expect, test } from "@playwright/test";
import {
  accounts,
  openAnnouncementsLive,
  openChatLive,
  openSignedInPage,
  resetStore,
  waitForChatStream,
} from "./helpers";

test.describe.configure({ mode: "serial" });

test.beforeEach(() => {
  resetStore();
});

test("two users see announcement create edit and delete live over SSE", async ({ browser }) => {
  const admin = await openSignedInPage(browser, accounts.admin.email, accounts.admin.password);
  const staff = await openSignedInPage(browser, accounts.staff.email, accounts.staff.password);

  try {
    await openAnnouncementsLive(staff.page);
    await expect(staff.page.getByText("No announcements yet")).toBeVisible();

    await openAnnouncementsLive(admin.page);

    const title = `House note ${Date.now()}`;
    await admin.page.getByRole("button", { name: "New announcement" }).click();
    await admin.page.getByLabel("Title").fill(title);
    await admin.page.getByLabel("Body").fill("Visible to every open feed.");
    await admin.page.getByRole("button", { name: "Post announcement" }).click();
    await expect(admin.page.getByRole("heading", { name: title })).toBeVisible();

    await expect(staff.page.getByRole("heading", { name: title })).toBeVisible({ timeout: 15_000 });
    await expect(
      staff.page.getByRole("paragraph").filter({ hasText: "Visible to every open feed." }),
    ).toBeVisible();
    await expect(staff.page.getByRole("button", { name: "New announcement" })).toHaveCount(0);

    const updated = `${title} (revised)`;
    await admin.page.getByRole("button", { name: "Edit announcement" }).click();
    await admin.page.getByLabel("Title").fill(updated);
    await admin.page.getByLabel("Body").fill("Revised live for the house.");
    await admin.page.getByRole("button", { name: "Save changes" }).click();
    await expect(admin.page.getByRole("heading", { name: updated })).toBeVisible();
    await expect(staff.page.getByRole("heading", { name: updated })).toBeVisible({ timeout: 15_000 });
    await expect(
      staff.page.getByRole("paragraph").filter({ hasText: "Revised live for the house." }),
    ).toBeVisible();

    admin.page.once("dialog", (dialog) => dialog.accept());
    await admin.page.getByRole("button", { name: "Delete announcement" }).click();
    await expect(admin.page.getByRole("heading", { name: updated })).toHaveCount(0);
    await expect(staff.page.getByRole("heading", { name: updated })).toHaveCount(0, {
      timeout: 15_000,
    });
    await expect(staff.page.getByText("No announcements yet")).toBeVisible();
  } finally {
    await admin.context.close();
    await staff.context.close();
  }
});

test("two users exchange live messages in the general channel", async ({ browser }) => {
  const admin = await openSignedInPage(browser, accounts.admin.email, accounts.admin.password);
  const staff = await openSignedInPage(browser, accounts.staff.email, accounts.staff.password);

  try {
    await openChatLive(admin.page);
    await openChatLive(staff.page);

    await expect(admin.page.getByRole("textbox", { name: "Message" })).toBeVisible();
    await expect(staff.page.getByRole("textbox", { name: "Message" })).toBeVisible();
    await expect(admin.page.getByRole("heading", { name: "general" })).toBeVisible();
    await expect(staff.page.getByRole("heading", { name: "general" })).toBeVisible();

    const fromAdmin = `Admin ping ${Date.now()}`;
    await admin.page.getByRole("textbox", { name: "Message" }).fill(fromAdmin);
    await admin.page.getByRole("button", { name: "Send" }).click();
    await expect(admin.page.getByText(fromAdmin)).toBeVisible();
    await expect(staff.page.getByText(fromAdmin)).toBeVisible({ timeout: 15_000 });

    const fromStaff = `Staff reply ${Date.now()}`;
    await staff.page.getByRole("textbox", { name: "Message" }).fill(fromStaff);
    await staff.page.getByRole("button", { name: "Send" }).click();
    await expect(staff.page.getByText(fromStaff)).toBeVisible();
    await expect(admin.page.getByText(fromStaff)).toBeVisible({ timeout: 15_000 });
  } finally {
    await admin.context.close();
    await staff.context.close();
  }
});

test("two users exchange live direct messages while both have the DM open", async ({ browser }) => {
  const admin = await openSignedInPage(browser, accounts.admin.email, accounts.admin.password);
  const staff = await openSignedInPage(browser, accounts.staff.email, accounts.staff.password);

  try {
    await openChatLive(admin.page);

    await admin.page.getByRole("button", { name: "DM" }).click();
    await expect(admin.page.getByRole("heading", { name: "New direct message" })).toBeVisible();
    await admin.page.getByRole("dialog").getByRole("button", { name: accounts.staff.name }).click();
    const adminDmStream = waitForChatStream(admin.page);
    await admin.page.getByRole("dialog").getByRole("button", { name: "Open chat" }).click();
    await expect(admin.page.getByRole("heading", { name: accounts.staff.name })).toBeVisible();
    await adminDmStream;

    await openChatLive(staff.page);
    const staffDmStream = waitForChatStream(staff.page);
    await staff.page
      .getByRole("navigation", { name: "Conversations" })
      .getByRole("button", { name: accounts.admin.name })
      .click();
    await expect(staff.page.getByRole("heading", { name: accounts.admin.name })).toBeVisible();
    await staffDmStream;

    const fromAdmin = `DM from admin ${Date.now()}`;
    await admin.page.getByRole("textbox", { name: "Message" }).fill(fromAdmin);
    await admin.page.getByRole("button", { name: "Send" }).click();
    await expect(admin.page.getByText(fromAdmin)).toBeVisible();
    await expect(staff.page.getByText(fromAdmin)).toBeVisible({ timeout: 15_000 });

    const fromStaff = `DM from staff ${Date.now()}`;
    await staff.page.getByRole("textbox", { name: "Message" }).fill(fromStaff);
    await staff.page.getByRole("button", { name: "Send" }).click();
    await expect(staff.page.getByText(fromStaff)).toBeVisible();
    await expect(admin.page.getByText(fromStaff)).toBeVisible({ timeout: 15_000 });
  } finally {
    await admin.context.close();
    await staff.context.close();
  }
});

test("staff receives a DM after opening the conversation that was started while they were elsewhere", async ({
  browser,
}) => {
  const admin = await openSignedInPage(browser, accounts.admin.email, accounts.admin.password);
  const staff = await openSignedInPage(browser, accounts.staff.email, accounts.staff.password);

  try {
    // Staff stays on announcements (not listening to the DM channel yet).
    await openAnnouncementsLive(staff.page);

    await openChatLive(admin.page);
    await admin.page.getByRole("button", { name: "DM" }).click();
    await admin.page.getByRole("dialog").getByRole("button", { name: accounts.staff.name }).click();
    await admin.page.getByRole("dialog").getByRole("button", { name: "Open chat" }).click();
    await expect(admin.page.getByRole("heading", { name: accounts.staff.name })).toBeVisible();

    const note = `Offline catch-up ${Date.now()}`;
    await admin.page.getByRole("textbox", { name: "Message" }).fill(note);
    await admin.page.getByRole("button", { name: "Send" }).click();
    await expect(admin.page.getByText(note)).toBeVisible();

    // Staff opens chat and the DM — history must include the message even without live SSE.
    await openChatLive(staff.page);
    await staff.page
      .getByRole("navigation", { name: "Conversations" })
      .getByRole("button", { name: accounts.admin.name })
      .click();
    await expect(staff.page.getByRole("heading", { name: accounts.admin.name })).toBeVisible();
    await expect(staff.page.getByText(note)).toBeVisible({ timeout: 15_000 });
  } finally {
    await admin.context.close();
    await staff.context.close();
  }
});
