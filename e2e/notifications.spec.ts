import { expect, test } from "@playwright/test";
import {
  accounts,
  openChatLive,
  openDashboardLive,
  openSignedInPage,
  resetStore,
  waitForChatStream,
} from "./helpers";

test.describe.configure({ mode: "serial" });

test.beforeEach(() => {
  resetStore();
});

test("staff off announcements still gets a toast and nav badge for a new post", async ({ browser }) => {
  const admin = await openSignedInPage(browser, accounts.admin.email, accounts.admin.password);
  const staff = await openSignedInPage(browser, accounts.staff.email, accounts.staff.password);

  try {
    await openDashboardLive(staff.page);

    await admin.page.goto("/announcements");
    await expect(admin.page.getByRole("heading", { name: "Announcements" })).toBeVisible();
    const title = `Notify house ${Date.now()}`;
    await admin.page.getByRole("button", { name: "New announcement" }).click();
    await admin.page.getByLabel("Title").fill(title);
    await admin.page.getByLabel("Body").fill("You should hear about this without opening the page.");
    await admin.page.getByRole("button", { name: "Post announcement" }).click();
    await expect(admin.page.getByRole("heading", { name: title })).toBeVisible();

    await expect(staff.page.getByText(title).first()).toBeVisible({ timeout: 15_000 });
    await expect(staff.page.getByText("New announcement").first()).toBeVisible();
    await expect(
      staff.page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /Announcements/ }),
    ).toContainText("1");

    await staff.page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /Announcements/ }).click();
    await expect(staff.page.getByRole("heading", { name: title })).toBeVisible();
    await expect(
      staff.page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /Announcements/ }),
    ).not.toContainText(/\d/);
  } finally {
    await admin.context.close();
    await staff.context.close();
  }
});

test("staff receives live chat without refresh and badges inactive channels", async ({ browser }) => {
  const admin = await openSignedInPage(browser, accounts.admin.email, accounts.admin.password);
  const staff = await openSignedInPage(browser, accounts.staff.email, accounts.staff.password);

  try {
    await openChatLive(staff.page);
    await expect(staff.page.getByRole("heading", { name: "general" })).toBeVisible();

    await openChatLive(admin.page);
    await admin.page.getByRole("navigation", { name: "Conversations" }).getByRole("button", { name: "operations" }).click();
    await expect(admin.page.getByRole("heading", { name: "operations" })).toBeVisible();

    const note = `Live ops ping ${Date.now()}`;
    await admin.page.getByRole("textbox", { name: "Message" }).fill(note);
    await admin.page.getByRole("button", { name: "Send" }).click();
    await expect(admin.page.getByText(note)).toBeVisible();

    // Staff is still on general — should get a toast / badge without switching.
    await expect(staff.page.getByText("New message").first()).toBeVisible({ timeout: 15_000 });
    await expect(
      staff.page.getByRole("navigation", { name: "Conversations" }).getByRole("button", { name: "operations" }),
    ).toContainText("1");

    await staff.page.getByRole("navigation", { name: "Conversations" }).getByRole("button", { name: "operations" }).click();
    await expect(staff.page.getByRole("heading", { name: "operations" })).toBeVisible();
    await expect(staff.page.getByText(note)).toBeVisible();
  } finally {
    await admin.context.close();
    await staff.context.close();
  }
});

test("staff on dashboard gets a toast when a DM arrives, then sees it live in chat", async ({ browser }) => {
  const admin = await openSignedInPage(browser, accounts.admin.email, accounts.admin.password);
  const staff = await openSignedInPage(browser, accounts.staff.email, accounts.staff.password);

  try {
    await openDashboardLive(staff.page);

    await openChatLive(admin.page);
    await admin.page.getByRole("button", { name: "DM" }).click();
    await admin.page.getByRole("dialog").getByRole("button", { name: accounts.staff.name }).click();
    const adminDmStream = waitForChatStream(admin.page);
    await admin.page.getByRole("dialog").getByRole("button", { name: "Open chat" }).click();
    await expect(admin.page.getByRole("heading", { name: accounts.staff.name })).toBeVisible();
    await adminDmStream;

    const note = `Off-page DM ${Date.now()}`;
    await admin.page.getByRole("textbox", { name: "Message" }).fill(note);
    await admin.page.getByRole("button", { name: "Send" }).click();
    await expect(admin.page.getByText(note)).toBeVisible();

    await expect(staff.page.getByText("New message").first()).toBeVisible({ timeout: 15_000 });
    await expect(
      staff.page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /Chat/ }),
    ).toContainText(/\d/);

    await staff.page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /Chat/ }).click();
    await expect(staff.page.getByRole("heading", { name: "Chat" })).toBeVisible();
    await staff.page
      .getByRole("navigation", { name: "Conversations" })
      .getByRole("button", { name: accounts.admin.name })
      .click();
    await expect(staff.page.getByText(note)).toBeVisible({ timeout: 15_000 });
  } finally {
    await admin.context.close();
    await staff.context.close();
  }
});

test("new DM thread appears in the other user's sidebar without refresh", async ({ browser }) => {
  const admin = await openSignedInPage(browser, accounts.admin.email, accounts.admin.password);
  const staff = await openSignedInPage(browser, accounts.staff.email, accounts.staff.password);

  try {
    await openChatLive(staff.page);
    await expect(
      staff.page.getByRole("navigation", { name: "Conversations" }).getByRole("button", { name: accounts.admin.name }),
    ).toHaveCount(0);

    await openChatLive(admin.page);
    await admin.page.getByRole("button", { name: "DM" }).click();
    await admin.page.getByRole("dialog").getByRole("button", { name: accounts.staff.name }).click();
    await admin.page.getByRole("dialog").getByRole("button", { name: "Open chat" }).click();
    await expect(admin.page.getByRole("heading", { name: accounts.staff.name })).toBeVisible();

    await expect(
      staff.page.getByRole("navigation", { name: "Conversations" }).getByRole("button", { name: accounts.admin.name }),
    ).toBeVisible({ timeout: 15_000 });
  } finally {
    await admin.context.close();
    await staff.context.close();
  }
});
