import { expect, test } from "@playwright/test";
import { accounts, resetStore, signIn, signOut } from "./helpers";

test.beforeEach(async ({ page }) => {
  resetStore();
  await signIn(page);
  await page.getByRole("link", { name: "Profile" }).click();
  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
});

test("updates profile details", async ({ page }) => {
  await page.getByRole("textbox", { name: "Phone" }).fill("+234 800 000 1888");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile updated.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Phone" })).toHaveValue("+234 800 000 1888");
});

test("rejects a mismatched password confirmation", async ({ page }) => {
  await page.getByRole("textbox", { name: "Current password" }).fill(accounts.admin.password);
  await page.getByRole("textbox", { name: "New password" }).fill("NewHomePass1");
  await page.getByRole("textbox", { name: "Confirm password" }).fill("DifferentPass1");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("The new passwords do not match.")).toBeVisible();
});

test("changes the password and signs in with the new one", async ({ page }) => {
  await page.getByRole("textbox", { name: "Current password" }).fill(accounts.admin.password);
  await page.getByRole("textbox", { name: "New password" }).fill("NewHomePass1");
  await page.getByRole("textbox", { name: "Confirm password" }).fill("NewHomePass1");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Your password has been updated.")).toBeVisible();

  await signOut(page);
  await signIn(page, accounts.admin.email, "NewHomePass1");
  await expect(page.getByText("Welcome home, Adaeze.")).toBeVisible();
});
