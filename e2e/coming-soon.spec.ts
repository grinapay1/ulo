import { expect, test } from "@playwright/test";
import { resetStore, signIn } from "./helpers";

const rooms = [
  { link: "Chat Soon", heading: "Chat", copy: "Staff conversations will live here" },
  { link: "Calendar Soon", heading: "Calendar", copy: "Shared calendars" },
  { link: "Announcements Soon", heading: "Announcements", copy: "Company notes" },
  { link: "Documents Soon", heading: "Documents", copy: "Policies, templates" },
  { link: "Leave Soon", heading: "Leave", copy: "Time off requests" },
];

test.beforeEach(async ({ page }) => {
  resetStore();
  await signIn(page);
});

for (const room of rooms) {
  test(`shows the ${room.heading} room as coming soon`, async ({ page }) => {
    await page.getByRole("link", { name: room.link }).click();
    await expect(page.getByText("Coming soon", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: room.heading })).toBeVisible();
    await expect(page.getByText(room.copy)).toBeVisible();
  });
}
