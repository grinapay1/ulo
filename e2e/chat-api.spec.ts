import { expect, test } from "@playwright/test";
import { accounts, resetStore } from "./helpers";

test.beforeEach(() => {
  resetStore();
});

function cookieFrom(response: { headers: () => Record<string, string> }) {
  const raw = response.headers()["set-cookie"] ?? "";
  return raw.split(";")[0] ?? "";
}

async function loginAs(
  request: import("@playwright/test").APIRequestContext,
  email: string,
  password: string,
) {
  const login = await request.post("/api/auth/login", {
    data: { email, password, remember: true },
  });
  expect(login.status()).toBe(200);
  return cookieFrom(login);
}

test("lists public channels and rejects anonymous chat access", async ({ request }) => {
  const anonymous = await request.get("/api/chat/channels");
  expect(anonymous.status()).toBe(401);

  const cookie = await loginAs(request, accounts.admin.email, accounts.admin.password);
  const channels = await request.get("/api/chat/channels", { headers: { cookie } });
  expect(channels.status()).toBe(200);
  const body = (await channels.json()) as {
    channels: { slug: string; kind: string; id: string }[];
  };
  expect(body.channels.some((channel) => channel.slug === "general" && channel.kind === "public")).toBe(
    true,
  );

  const general = body.channels.find((channel) => channel.slug === "general");
  expect(general).toBeTruthy();

  const messages = await request.get(`/api/chat/channels/${general!.id}/messages`, {
    headers: { cookie },
  });
  expect(messages.status()).toBe(200);
  const messageBody = (await messages.json()) as { messages: { body: string }[] };
  expect(messageBody.messages.some((message) => message.body.includes("Welcome to Ulo chat"))).toBe(
    true,
  );
});

test("creates rooms and enforces membership on messages", async ({ request }) => {
  const adminCookie = await loginAs(request, accounts.admin.email, accounts.admin.password);
  const staffCookie = await loginAs(request, accounts.staff.email, accounts.staff.password);
  const managerCookie = await loginAs(request, accounts.manager.email, accounts.manager.password);

  const created = await request.post("/api/chat/rooms", {
    headers: { cookie: adminCookie },
    data: {
      name: "Ops private",
      description: "Members only",
      memberIds: ["user-amaka"],
    },
  });
  expect(created.status()).toBe(201);
  const createdBody = (await created.json()) as {
    channel: { id: string; kind: string; memberIds: string[]; displayName: string };
  };
  expect(createdBody.channel.kind).toBe("room");
  expect(createdBody.channel.memberIds).toEqual(
    expect.arrayContaining(["user-admin", "user-amaka"]),
  );

  const roomId = createdBody.channel.id;
  const note = `Room API note ${Date.now()}`;
  const posted = await request.post(`/api/chat/channels/${roomId}/messages`, {
    headers: { cookie: adminCookie },
    data: { body: note },
  });
  expect(posted.status()).toBe(201);

  const staffMessages = await request.get(`/api/chat/channels/${roomId}/messages`, {
    headers: { cookie: staffCookie },
  });
  expect(staffMessages.status()).toBe(200);
  expect(((await staffMessages.json()) as { messages: { body: string }[] }).messages.some((m) => m.body === note)).toBe(
    true,
  );

  const outsider = await request.get(`/api/chat/channels/${roomId}/messages`, {
    headers: { cookie: managerCookie },
  });
  expect(outsider.status()).toBe(404);

  const outsiderPost = await request.post(`/api/chat/channels/${roomId}/messages`, {
    headers: { cookie: managerCookie },
    data: { body: "Should fail" },
  });
  expect(outsiderPost.status()).toBe(404);

  const staffChannels = await request.get("/api/chat/channels", { headers: { cookie: staffCookie } });
  const staffList = (await staffChannels.json()) as { channels: { id: string }[] };
  expect(staffList.channels.some((channel) => channel.id === roomId)).toBe(true);

  const managerChannels = await request.get("/api/chat/channels", {
    headers: { cookie: managerCookie },
  });
  const managerList = (await managerChannels.json()) as { channels: { id: string }[] };
  expect(managerList.channels.some((channel) => channel.id === roomId)).toBe(false);
});

test("opens DMs, reuses the same thread, and blocks outsiders", async ({ request }) => {
  const adminCookie = await loginAs(request, accounts.admin.email, accounts.admin.password);
  const staffCookie = await loginAs(request, accounts.staff.email, accounts.staff.password);
  const managerCookie = await loginAs(request, accounts.manager.email, accounts.manager.password);

  const first = await request.post("/api/chat/dms", {
    headers: { cookie: adminCookie },
    data: { userId: "user-amaka" },
  });
  expect(first.status()).toBe(201);
  const firstBody = (await first.json()) as {
    channel: { id: string; kind: string; displayName: string; memberIds: string[] };
  };
  expect(firstBody.channel.kind).toBe("dm");
  expect(firstBody.channel.displayName).toBe(accounts.staff.name);
  expect(firstBody.channel.memberIds).toEqual(expect.arrayContaining(["user-admin", "user-amaka"]));

  const again = await request.post("/api/chat/dms", {
    headers: { cookie: staffCookie },
    data: { userId: "user-admin" },
  });
  expect(again.status()).toBe(201);
  const againBody = (await again.json()) as { channel: { id: string; displayName: string } };
  expect(againBody.channel.id).toBe(firstBody.channel.id);
  expect(againBody.channel.displayName).toBe(accounts.admin.name);

  const note = `DM API note ${Date.now()}`;
  const posted = await request.post(`/api/chat/channels/${firstBody.channel.id}/messages`, {
    headers: { cookie: adminCookie },
    data: { body: note },
  });
  expect(posted.status()).toBe(201);

  const staffMessages = await request.get(`/api/chat/channels/${firstBody.channel.id}/messages`, {
    headers: { cookie: staffCookie },
  });
  expect(staffMessages.status()).toBe(200);
  expect(
    ((await staffMessages.json()) as { messages: { body: string }[] }).messages.some((m) => m.body === note),
  ).toBe(true);

  const outsider = await request.get(`/api/chat/channels/${firstBody.channel.id}/messages`, {
    headers: { cookie: managerCookie },
  });
  expect(outsider.status()).toBe(404);

  const selfDm = await request.post("/api/chat/dms", {
    headers: { cookie: adminCookie },
    data: { userId: "user-admin" },
  });
  expect(selfDm.status()).toBe(400);
});

test("adds and removes room members through the API", async ({ request }) => {
  const adminCookie = await loginAs(request, accounts.admin.email, accounts.admin.password);
  const managerCookie = await loginAs(request, accounts.manager.email, accounts.manager.password);

  const created = await request.post("/api/chat/rooms", {
    headers: { cookie: adminCookie },
    data: { name: "Add later", memberIds: [] },
  });
  expect(created.status()).toBe(201);
  const roomId = ((await created.json()) as { channel: { id: string } }).channel.id;

  const before = await request.get(`/api/chat/channels/${roomId}/messages`, {
    headers: { cookie: managerCookie },
  });
  expect(before.status()).toBe(404);

  const added = await request.post(`/api/chat/channels/${roomId}/members`, {
    headers: { cookie: adminCookie },
    data: { memberIds: ["user-manager"] },
  });
  expect(added.status()).toBe(200);
  expect(
    ((await added.json()) as { channel: { memberIds: string[] } }).channel.memberIds,
  ).toEqual(expect.arrayContaining(["user-admin", "user-manager"]));

  const after = await request.get(`/api/chat/channels/${roomId}/messages`, {
    headers: { cookie: managerCookie },
  });
  expect(after.status()).toBe(200);

  const removed = await request.delete(`/api/chat/channels/${roomId}/members?userId=user-manager`, {
    headers: { cookie: adminCookie },
  });
  expect(removed.status()).toBe(200);

  const blockedAgain = await request.get(`/api/chat/channels/${roomId}/messages`, {
    headers: { cookie: managerCookie },
  });
  expect(blockedAgain.status()).toBe(404);
});
