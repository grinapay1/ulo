import { expect, test } from "@playwright/test";
import { accounts, resetStore, signIn, signOut } from "./helpers";

test.beforeEach(() => {
  resetStore();
});

test("shows the staff sign-in screen", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Home for our work." })).toBeVisible();
  await expect(page.getByText("Ulo means “home” in Igbo.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Staff sign in" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Work email" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Password" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await expect(page.getByText("For Grina staff only · ulo.grina.org")).toBeVisible();
});

test("redirects guests away from staff pages", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/tasks");
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/people");
  await expect(page).toHaveURL(/\/login/);
});

test("rejects invalid staff credentials", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Work email" }).fill(accounts.admin.email);
  await page.getByRole("textbox", { name: "Password" }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Those sign-in details do not match a staff account.")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("signs an admin in and out", async ({ page }) => {
  await signIn(page);
  await expect(page.getByText("Welcome home, Adaeze.")).toBeVisible();
  await signOut(page);
  await expect(page.getByRole("heading", { name: "Staff sign in" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("signs manager and staff accounts in", async ({ page }) => {
  await signIn(page, accounts.manager.email, accounts.manager.password);
  await expect(page.getByText("Welcome home, Ifeanyi.")).toBeVisible();
  await signOut(page);

  await signIn(page, accounts.staff.email, accounts.staff.password);
  await expect(page.getByText("Welcome home, Amaka.")).toBeVisible();
});

test("keeps a signed-in user off the login page", async ({ page }) => {
  await signIn(page);
  await page.goto("/login");
  await expect(page).toHaveURL(/\/dashboard/);
});

test("explains how to reset a forgotten password", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password/);
  await page.getByRole("textbox", { name: "Work email" }).fill(accounts.staff.email);
  await page.getByRole("button", { name: "Request reset" }).click();
  await expect(page.getByText(/If that email belongs to a Grina staff account/i)).toBeVisible();
  await page.getByRole("link", { name: "Back to sign in" }).click();
  await expect(page).toHaveURL(/\/login/);
});
