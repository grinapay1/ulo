import { expect, test } from "@playwright/test";
import { resetStore, signIn } from "./helpers";

test.beforeEach(async ({ page }) => {
  resetStore();
  await signIn(page);
});

test("shows home stats, assigned work, and people", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Your work home" })).toBeVisible();
  await expect(page.getByRole("paragraph").filter({ hasText: /^Open tasks$/ })).toBeVisible();
  await expect(page.getByText("Assigned to you", { exact: true })).toBeVisible();
  await expect(page.getByText("Staffs at home", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Review Q4 operations plan/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Amaka Eze/ })).toBeVisible();
});

test("navigates from home into tasks and people", async ({ page }) => {
  await page.getByRole("link", { name: "Open tasks" }).click();
  await expect(page).toHaveURL(/\/tasks/);
  await expect(page.getByRole("heading", { name: "Tasks" })).toBeVisible();

  await page.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.getByRole("link", { name: "View directory" }).click();
  await expect(page).toHaveURL(/\/people/);
  await expect(page.getByRole("heading", { name: "Staffs" })).toBeVisible();
});
