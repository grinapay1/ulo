import { expect, test } from "@playwright/test";
import { accounts, resetStore, signIn, signOut } from "./helpers";

test.beforeEach(async ({ page }) => {
  resetStore();
  await signIn(page);
  await page.getByRole("link", { name: "Staffs", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Staffs" })).toBeVisible();
});

test("lists staff and opens a person profile", async ({ page }) => {
  await expect(page.getByRole("link", { name: "Adaeze Okonkwo" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Amaka Eze" })).toBeVisible();
  await page.getByRole("textbox", { name: "Search staffs" }).fill("Amaka");
  await expect(page.getByRole("link", { name: "Amaka Eze" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Chidi Balogun" })).toHaveCount(0);

  await page.getByRole("link", { name: "Amaka Eze" }).click();
  await expect(page).toHaveURL(/\/people\/user-amaka/);
  await expect(page.getByRole("heading", { name: "Amaka Eze" })).toBeVisible();
  await expect(page.getByText("Prepare weekly staff briefing")).toBeVisible();
});

test("filters people by department", async ({ page }) => {
  await page.getByRole("combobox", { name: "Department" }).selectOption("Finance");
  await expect(page.getByRole("link", { name: "Nneka Adeyemi" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Amaka Eze" })).toHaveCount(0);
});

test("lets an admin add, edit, and disable staff", async ({ page }) => {
  await page.getByRole("button", { name: "Add staff" }).click();
  await expect(page.getByRole("heading", { name: "Add staff" })).toBeVisible();
  await page.getByRole("textbox", { name: "Full name" }).fill("Kemi Okafor");
  await page.getByRole("textbox", { name: "Work email" }).fill("kemi@grina.org");
  await page.getByRole("textbox", { name: "Job title" }).fill("Product Analyst");
  await page.getByRole("textbox", { name: "Phone" }).fill("+234 800 000 1099");
  await page.getByRole("textbox", { name: "Temporary password" }).fill("HomeStaff123!");
  await page.getByRole("dialog", { name: "Add staff" }).getByRole("combobox", { name: "Department" }).selectOption("Product");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("link", { name: "Kemi Okafor" })).toBeVisible();

  const card = page.locator("article").filter({ hasText: "Kemi Okafor" });
  await card.getByRole("button", { name: "Edit" }).click();
  await page.getByRole("textbox", { name: "Job title" }).fill("Product Lead");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Product Lead")).toBeVisible();

  await page.locator("article").filter({ hasText: "Kemi Okafor" }).getByRole("button", { name: "Disable" }).click();
  await expect(page.locator("article").filter({ hasText: "Kemi Okafor" }).getByText("disabled")).toBeVisible();
});

test("lets an admin add a user with a role and permissions", async ({ page }) => {
  await page.getByRole("button", { name: "Add staff" }).click();
  const dialog = page.getByRole("dialog", { name: "Add staff" });
  await dialog.getByRole("textbox", { name: "Full name" }).fill("Bola Ade");
  await dialog.getByRole("textbox", { name: "Work email" }).fill("bola@grina.org");
  await dialog.getByRole("textbox", { name: "Job title" }).fill("Team Lead");
  await dialog.getByRole("textbox", { name: "Temporary password" }).fill("HomeStaff123!");
  await dialog.getByRole("combobox", { name: "Role" }).selectOption("manager");
  await expect(dialog.getByRole("checkbox", { name: "Manage all tasks" })).toBeChecked();
  await expect(dialog.getByRole("checkbox", { name: "Assign tasks" })).toBeChecked();
  await dialog.getByRole("checkbox", { name: "Manage staff" }).check();
  await dialog.getByRole("button", { name: "Create account" }).click();

  const card = page.locator("article").filter({ hasText: "Bola Ade" });
  await expect(card.getByRole("link", { name: "Bola Ade" })).toBeVisible();
  await expect(card.getByText("Manager")).toBeVisible();
  await expect(card.getByText("Manage staff")).toBeVisible();
  await expect(card.getByText("Assign tasks")).toBeVisible();

  await card.getByRole("button", { name: "Edit" }).click();
  const edit = page.getByRole("dialog", { name: "Edit staff" });
  await edit.getByRole("checkbox", { name: "Manage staff" }).uncheck();
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator("article").filter({ hasText: "Bola Ade" }).getByText("Manage staff")).toHaveCount(0);

  await signOut(page);
  await signIn(page, "bola@grina.org", "HomeStaff123!");
  await page.getByRole("link", { name: "Tasks", exact: true }).click();
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("textbox", { name: "Title" }).fill("Assign coverage notes");
  await page.getByRole("combobox", { name: "Assignee" }).selectOption("user-chidi");
  await page.getByRole("button", { name: "Create task" }).click();
  await expect(page.getByRole("button", { name: /Assign coverage notes/ })).toBeVisible();
});

test("hides staff management controls from non-admins", async ({ page }) => {
  await signOut(page);
  await signIn(page, accounts.staff.email, accounts.staff.password);
  await page.getByRole("link", { name: "Staffs", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Staffs" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add staff" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Edit" })).toHaveCount(0);

  await page.goto("/people/user-admin");
  await expect(page.getByRole("heading", { name: "Adaeze Okonkwo" })).toBeVisible();
  await expect(page.getByText("Manage staff")).toHaveCount(0);
  await expect(page.getByText("Manage announcements")).toHaveCount(0);
});

test("hides staff management controls from managers", async ({ page }) => {
  await signOut(page);
  await signIn(page, accounts.manager.email, accounts.manager.password);
  await page.getByRole("link", { name: "Staffs", exact: true }).click();
  await expect(page.getByRole("button", { name: "Add staff" })).toHaveCount(0);
});
