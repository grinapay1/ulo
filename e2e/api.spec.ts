import { expect, test } from "@playwright/test";
import { accounts, resetStore } from "./helpers";

test.beforeEach(() => {
  resetStore();
});

function cookieFrom(response: { headers: () => Record<string, string> }) {
  const raw = response.headers()["set-cookie"] ?? "";
  return raw.split(";")[0] ?? "";
}

test("rejects unauthenticated API reads", async ({ request }) => {
  const me = await request.get("/api/auth/me");
  expect(me.status()).toBe(401);
  const users = await request.get("/api/users");
  expect(users.status()).toBe(401);
  const tasks = await request.get("/api/tasks");
  expect(tasks.status()).toBe(401);
});

test("signs in through the auth API and reads staff data", async ({ request }) => {
  const missing = await request.post("/api/auth/login", { data: { email: accounts.admin.email } });
  expect(missing.status()).toBe(400);

  const invalid = await request.post("/api/auth/login", {
    data: { email: accounts.admin.email, password: "nope" },
  });
  expect(invalid.status()).toBe(401);

  const login = await request.post("/api/auth/login", {
    data: { email: accounts.admin.email, password: accounts.admin.password, remember: true },
  });
  expect(login.status()).toBe(200);
  const cookie = cookieFrom(login);
  expect(cookie).toContain("ulo_session=");

  const me = await request.get("/api/auth/me", { headers: { cookie } });
  expect(me.status()).toBe(200);
  expect(await me.json()).toMatchObject({ user: { email: accounts.admin.email, role: "admin" } });

  const users = await request.get("/api/users", { headers: { cookie } });
  expect(users.status()).toBe(200);
  const userBody = (await users.json()) as { users: { email: string; passwordHash?: string }[] };
  expect(userBody.users.length).toBeGreaterThan(3);
  expect(userBody.users[0]?.passwordHash).toBeUndefined();

  const created = await request.post("/api/users", {
    headers: { cookie },
    data: {
      name: "Tunde Lawal",
      email: "tunde@grina.org",
      password: "HomeStaff123!",
      role: "staff",
      title: "Analyst",
      department: "Finance",
    },
  });
  expect(created.status()).toBe(201);
  expect(await created.json()).toMatchObject({ user: { role: "staff", permissions: [] } });

  const manager = await request.post("/api/users", {
    headers: { cookie },
    data: {
      name: "Sade Bello",
      email: "sade@grina.org",
      password: "HomeStaff123!",
      role: "manager",
      title: "Shift Lead",
      department: "Operations",
      permissions: ["assign_tasks"],
    },
  });
  expect(manager.status()).toBe(201);
  expect(await manager.json()).toMatchObject({ user: { role: "manager", permissions: ["assign_tasks"] } });

  const tasks = await request.get("/api/tasks", { headers: { cookie } });
  expect(tasks.status()).toBe(200);
  const taskBody = (await tasks.json()) as { tasks: { id: string }[] };
  expect(taskBody.tasks.length).toBeGreaterThan(0);

  const newTask = await request.post("/api/tasks", {
    headers: { cookie },
    data: { title: "API created task", assigneeId: "user-amaka" },
  });
  expect(newTask.status()).toBe(201);
  const createdTask = (await newTask.json()) as { task: { id: string } };

  const comment = await request.post(`/api/tasks/${createdTask.task.id}/comments`, {
    headers: { cookie },
    data: { body: "Noted from the API." },
  });
  expect(comment.status()).toBe(201);

  const logout = await request.post("/api/auth/logout", { headers: { cookie } });
  expect(logout.status()).toBe(200);
});

test("blocks staff from creating other staff accounts", async ({ request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: accounts.staff.email, password: accounts.staff.password },
  });
  expect(login.status()).toBe(200);
  const cookie = cookieFrom(login);

  const created = await request.post("/api/users", {
    headers: { cookie },
    data: {
      name: "Blocked User",
      email: "blocked@grina.org",
      password: "HomeStaff123!",
    },
  });
  expect(created.status()).toBe(403);

  const task = await request.post("/api/tasks", {
    headers: { cookie },
    data: { title: "Assign someone else", assigneeId: "user-chidi" },
  });
  expect(task.status()).toBe(403);
});

test("rejects invalid task values and unsafe user edits", async ({ request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: accounts.admin.email, password: accounts.admin.password },
  });
  expect(login.status()).toBe(200);
  const cookie = cookieFrom(login);

  const badTask = await request.post("/api/tasks", {
    headers: { cookie },
    data: { title: "Bad status task", status: "nope", priority: "medium" },
  });
  expect(badTask.status()).toBe(400);

  const selfDisable = await request.patch("/api/users/user-admin", {
    headers: { cookie },
    data: { status: "disabled" },
  });
  expect(selfDisable.status()).toBe(400);

  const badRole = await request.patch("/api/users/user-amaka", {
    headers: { cookie },
    data: { role: "owner" },
  });
  expect(badRole.status()).toBe(400);
});
