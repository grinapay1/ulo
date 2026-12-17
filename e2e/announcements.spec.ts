import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { accounts, resetStore, signIn, signOut } from "./helpers";

test.beforeEach(() => {
  resetStore();
});

async function signInApi(request: APIRequestContext, email: string, password: string) {
  const login = await request.post("/api/auth/login", { data: { email, password } });
  expect(login.ok()).toBeTruthy();
  return login;
}

async function openAnnouncements(page: Page) {
  await page.goto("/announcements");
  await expect(page.getByRole("heading", { name: "Announcements" })).toBeVisible();
}

test("lets staff read announcements and admins post them", async ({ page, request }) => {
  await signIn(page);
  await openAnnouncements(page);
  await expect(page.getByText("No announcements yet")).toBeVisible();

  const title = `Ops note ${Date.now()}`;
  const body = "Stand-up moves to 10am this week.";
  await page.getByRole("button", { name: "New announcement" }).click();
  await expect(page.getByRole("heading", { name: "New announcement" })).toBeVisible();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Body").fill(body);
  await page.getByRole("button", { name: "Post announcement" }).click();
  await expect(page.getByRole("heading", { name: "New announcement" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByRole("paragraph").filter({ hasText: body })).toBeVisible();

  // Confirm persistence before the staff session reads the feed.
  await signInApi(request, accounts.admin.email, accounts.admin.password);
  const listed = await request.get("/api/announcements");
  expect(listed.ok()).toBeTruthy();
  const list = (await listed.json()) as { announcements: { title: string }[] };
  expect(list.announcements.some((item) => item.title === title)).toBeTruthy();

  await signOut(page);
  await signIn(page, accounts.staff.email, accounts.staff.password);
  await openAnnouncements(page);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByRole("button", { name: "New announcement" })).toHaveCount(0);
});

test("lets admins edit pin and delete announcements", async ({ page }) => {
  await signIn(page);
  await openAnnouncements(page);

  const title = `Pinned note ${Date.now()}`;
  const edited = `${title} (updated)`;
  await page.getByRole("button", { name: "New announcement" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Body").fill("Keep this at the top.");
  await page.getByRole("button", { name: "Post announcement" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await page.getByRole("button", { name: "Edit announcement" }).click();
  await expect(page.getByRole("heading", { name: "Edit announcement" })).toBeVisible();
  await page.getByLabel("Title").fill(edited);
  await page.getByLabel("Body").fill("Updated body for the house.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Edit announcement" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: edited })).toBeVisible();
  await expect(page.getByRole("paragraph").filter({ hasText: "Updated body for the house." })).toBeVisible();

  await page.getByRole("button", { name: "Pin announcement" }).click();
  await expect(page.getByText("Pinned", { exact: true })).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete announcement" }).click();
  await expect(page.getByRole("heading", { name: edited })).toHaveCount(0);
});

test("pushes create update and delete live over SSE", async ({ browser }) => {
  const staffContext = await browser.newContext();
  const adminContext = await browser.newContext();
  const staffPage = await staffContext.newPage();
  const adminPage = await adminContext.newPage();

  try {
    await signIn(staffPage, accounts.staff.email, accounts.staff.password);
    await openAnnouncements(staffPage);
    await expect(staffPage.getByText("No announcements yet")).toBeVisible();

    await signIn(adminPage);
    await openAnnouncements(adminPage);

    const title = `Live note ${Date.now()}`;
    await adminPage.getByRole("button", { name: "New announcement" }).click();
    await adminPage.getByLabel("Title").fill(title);
    await adminPage.getByLabel("Body").fill("Broadcast to every open feed.");
    await adminPage.getByRole("button", { name: "Post announcement" }).click();
    await expect(adminPage.getByRole("heading", { name: title })).toBeVisible();

    await expect(staffPage.getByRole("heading", { name: title })).toBeVisible({ timeout: 15_000 });
    await expect(
      staffPage.getByRole("paragraph").filter({ hasText: "Broadcast to every open feed." }),
    ).toBeVisible();

    const updated = `${title} live edit`;
    await adminPage.getByRole("button", { name: "Edit announcement" }).click();
    await adminPage.getByLabel("Title").fill(updated);
    await adminPage.getByLabel("Body").fill("Edited over the wire.");
    await adminPage.getByRole("button", { name: "Save changes" }).click();
    await expect(adminPage.getByRole("heading", { name: updated })).toBeVisible();

    await expect(staffPage.getByRole("heading", { name: updated })).toBeVisible({ timeout: 15_000 });
    await expect(
      staffPage.getByRole("paragraph").filter({ hasText: "Edited over the wire." }),
    ).toBeVisible();

    adminPage.once("dialog", (dialog) => dialog.accept());
    await adminPage.getByRole("button", { name: "Delete announcement" }).click();
    await expect(adminPage.getByRole("heading", { name: updated })).toHaveCount(0);

    await expect(staffPage.getByRole("heading", { name: updated })).toHaveCount(0, { timeout: 15_000 });
    await expect(staffPage.getByText("No announcements yet")).toBeVisible();
  } finally {
    await staffContext.close();
    await adminContext.close();
  }
});

test("covers announcements API create update delete and auth gates", async ({ request }) => {
  expect((await request.get("/api/announcements")).status()).toBe(401);
  expect((await request.get("/api/announcements/stream")).status()).toBe(401);

  await signInApi(request, accounts.staff.email, accounts.staff.password);

  const denied = await request.post("/api/announcements", {
    data: { title: "Nope", body: "Staff should not post." },
  });
  expect(denied.status()).toBe(403);

  await signInApi(request, accounts.admin.email, accounts.admin.password);

  const created = await request.post("/api/announcements", {
    data: { title: "API note", body: "Posted through the API.", pinned: true },
  });
  expect(created.status()).toBe(201);
  const { announcement } = (await created.json()) as {
    announcement: { id: string; title: string; body: string; pinned: boolean };
  };
  expect(announcement).toMatchObject({
    title: "API note",
    body: "Posted through the API.",
    pinned: true,
  });

  const listed = await request.get("/api/announcements");
  expect(listed.ok()).toBeTruthy();
  const list = (await listed.json()) as { announcements: { id: string; title: string }[] };
  expect(list.announcements.some((item) => item.id === announcement.id)).toBeTruthy();

  const patched = await request.patch(`/api/announcements/${announcement.id}`, {
    data: { title: "API note updated", body: "Patched body.", pinned: false },
  });
  expect(patched.ok()).toBeTruthy();
  expect(await patched.json()).toMatchObject({
    announcement: { title: "API note updated", body: "Patched body.", pinned: false },
  });

  const single = await request.get(`/api/announcements/${announcement.id}`);
  expect(single.ok()).toBeTruthy();
  expect(await single.json()).toMatchObject({
    announcement: { id: announcement.id, title: "API note updated" },
  });

  const removed = await request.delete(`/api/announcements/${announcement.id}`);
  expect(removed.ok()).toBeTruthy();
  expect((await request.get(`/api/announcements/${announcement.id}`)).status()).toBe(404);
});

test("streams announcement events over SSE", async ({ page, request }) => {
  await signIn(page);
  await openAnnouncements(page);

  const title = `SSE stream ${Date.now()}`;
  const events = await page.evaluate(async (payload) => {
    return await new Promise<string[]>((resolve, reject) => {
      const source = new EventSource("/api/announcements/stream");
      const seen: string[] = [];
      const timer = window.setTimeout(() => {
        source.close();
        reject(new Error(`Timed out waiting for SSE events. Seen: ${seen.join(",")}`));
      }, 12_000);

      source.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as { type: string; announcement?: { title: string } };
          seen.push(data.type);
          if (data.type === "ping" && !seen.includes("ready")) {
            seen.push("ready");
            void fetch("/api/announcements", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
              credentials: "same-origin",
            }).then(async (response) => {
              if (!response.ok) {
                window.clearTimeout(timer);
                source.close();
                reject(new Error(`Create failed with ${response.status}`));
              }
            });
          }
          if (data.type === "announcement.created" && data.announcement?.title === payload.title) {
            window.clearTimeout(timer);
            source.close();
            resolve(seen);
          }
        } catch (error) {
          window.clearTimeout(timer);
          source.close();
          reject(error);
        }
      };

      source.onerror = () => {
        // Browser may reconnect; keep waiting until timeout.
      };
    });
  }, { title, body: "Heard on the stream.", pinned: false });

  expect(events).toContain("ping");
  expect(events).toContain("announcement.created");

  await signInApi(request, accounts.admin.email, accounts.admin.password);
  const listed = await request.get("/api/announcements");
  const list = (await listed.json()) as { announcements: { title: string }[] };
  expect(list.announcements.some((item) => item.title === title)).toBeTruthy();
});
