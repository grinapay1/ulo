import { expect, test } from "@playwright/test";
import { accounts, resetStore, signIn, signOut } from "./helpers";

test.beforeEach(async ({ page }) => {
  resetStore();
  await signIn(page);
  await page.getByRole("link", { name: "Tasks", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Tasks" })).toBeVisible();
});

test("shows the grid of seeded work and can switch to list", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Grid view" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Prepare weekly staff briefing/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Reconcile field expense claims/ })).toBeVisible();

  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.getByRole("button", { name: "List view" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Prepare weekly staff briefing/ })).toBeVisible();
});

test("searches and filters tasks", async ({ page }) => {
  await page.getByRole("textbox", { name: "Search tasks" }).fill("briefing");
  await expect(page.getByRole("button", { name: /Prepare weekly staff briefing/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Reconcile field expense claims/ })).toHaveCount(0);

  await page.getByRole("textbox", { name: "Search tasks" }).fill("");
  await page.getByRole("combobox", { name: "Task filter" }).selectOption("mine");
  await expect(page.getByRole("button", { name: /Review Q4 operations plan/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Prepare weekly staff briefing/ })).toHaveCount(0);
});

test("creates a task and shows it on the board", async ({ page }) => {
  await page.getByRole("button", { name: "New task" }).click();
  await expect(page.getByRole("heading", { name: "New task" })).toBeVisible();
  await page.getByRole("textbox", { name: "Title" }).fill("Confirm December roster");
  await page.getByRole("textbox", { name: "Description" }).fill("Check coverage for the last two weeks of December.");
  await page.getByRole("button", { name: "Create task" }).click();
  await expect(page.getByRole("button", { name: /Confirm December roster/ })).toBeVisible();
});

test("updates a task status and adds a comment", async ({ page }) => {
  await page.getByRole("button", { name: /Prepare weekly staff briefing/ }).click();
  await expect(page.getByRole("heading", { name: "Task details" })).toBeVisible();
  await page.getByRole("textbox", { name: "Add a comment" }).fill("Draft the Monday notes first.");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Draft the Monday notes first.")).toBeVisible();

  await page.getByRole("combobox", { name: "Status" }).selectOption("in_progress");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Task details" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Prepare weekly staff briefing/ })).toBeVisible();
  await page.getByRole("button", { name: /Prepare weekly staff briefing/ }).click();
  await expect(page.getByRole("combobox", { name: "Status" })).toHaveValue("in_progress");
});

test("lets staff create a task assigned to themselves", async ({ page }) => {
  await signOut(page);
  await signIn(page, accounts.staff.email, accounts.staff.password);
  await page.getByRole("link", { name: "Tasks", exact: true }).click();
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("textbox", { name: "Title" }).fill("Update my field notes");
  await page.getByRole("button", { name: "Create task" }).click();
  await expect(page.getByRole("button", { name: /Update my field notes/ })).toBeVisible();
});

test("hides edit and delete controls on tasks staff cannot manage", async ({ page }) => {
  await signOut(page);
  await signIn(page, accounts.staff.email, accounts.staff.password);
  await page.getByRole("link", { name: "Tasks", exact: true }).click();
  // Assigned to Chidi / created by admin — Amaka should only view.
  await page.getByRole("button", { name: /Reconcile field expense claims/ }).click();
  await expect(page.getByRole("heading", { name: "Task details" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "Status" })).toBeDisabled();
  await page.getByRole("button", { name: "Close", exact: true }).click();
});
