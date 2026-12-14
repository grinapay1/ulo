import { expect, type Page } from "@playwright/test";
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
