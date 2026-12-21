import pg from "pg";
import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";
const base = process.env.SITE_URL;
assert.match(base, /^http:\/\/localhost:3200$/);
assert.ok(process.env.DATABASE_URL.endsWith("/six_test"));
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await db.query("update six.rate set expires=now()-interval '1 minute'"); // The dedicated test DB is isolated from preview and production.
const req = (path, v, cookie = "") =>
  fetch(base + "/api/" + path, {
    method: v ? "POST" : "GET",
    headers: { origin: base, "Content-Type": "application/json", cookie },
    body: JSON.stringify(v),
  });
async function ok(path, v, cookie = "") {
  const r = await req(path, v, cookie),
    j = await r.json();
  assert.equal(r.status, 200, j.error);
  return j;
}
const options = { service: 1, barber: 1 };
const getSlots = async () => (await ok("slots", options)).slots;
const slots = (await getSlots()).filter(
  (t) => Date.parse(t) > Date.now() + 2 * 86400000,
);
const start = slots.findIndex(
  (t, i) => Date.parse(slots[i + 9]) - Date.parse(t) === 9 * 1800000,
);
assert.ok(start >= 0);
const [a, b, c, d, e, f, g, h] = slots.slice(start);
const make = (starts) => ({
  ...options,
  key: crypto.randomUUID(),
  name: "Studio Test",
  email: "test@example.test",
  minutes: 60,
  price: 35,
  starts,
});
let admin;
await test("Owner access and origin checks", async () => {
  assert.equal((await req("admin")).status, 401);
  assert.equal((await req("export")).status, 401);
  assert.equal(
    (await fetch(base + "/api/login", { method: "POST", body: "{}" })).status,
    403,
  );
  const r = await req("login", { password: process.env.OWNER_PASSWORD });
  assert.equal(r.status, 200);
  admin = r.headers.get("set-cookie").split(";")[0];
  assert.ok((await ok("admin", undefined, admin)).list);
});
await test("Validation, stale prices and past dates", async () => {
  for (const bad of [
    { name: "" },
    { email: "" },
    { email: "invalid" },
    { price: 1 },
    { starts: "2000-01-01T00:00:00.000Z" },
  ])
    assert.ok(
      [400, 409].includes((await req("book", { ...make(a), ...bad })).status),
    );
});
await test("Competing overlapping writes, duplicate requests and PostgreSQL exclusion", async () => {
  const payloads = [make(a), make(b)];
  const result = await Promise.all(payloads.map((x) => req("book", x)));
  assert.deepEqual(result.map((x) => x.status).sort(), [200, 409]);
  const i = result.findIndex((x) => x.ok),
    { booking, token } = await result[i].json();
  assert.equal((await ok("book", payloads[i])).booking.ref, booking.ref);
  assert.equal((await req("manage", { token: token + "x" })).status, 403);
  await assert.rejects(
    db.query(
      `insert into six.bookings select 'test'||ref,gen_random_uuid(),fingerprint,barber,service,title,price,minutes,starts+interval '15 minutes',ends+interval '15 minutes',name,email,phone,notes,status,version,created from six.bookings where ref=$1`,
      [booking.ref],
    ),
    { code: "23P01" },
  );
  assert.ok(!(await getSlots()).includes(b));
  assert.ok(
    (await ok("admin", undefined, admin)).list.some(
      (x) => x.ref === booking.ref,
    ),
  );
  const moved = await ok("move", { token, version: 1, starts: f });
  assert.equal(moved.booking.starts, f);
  const free = await getSlots();
  assert.ok(free.includes(b) && !free.includes(g));
  assert.equal(
    (await req("status", { token, version: 1, status: "cancelled" })).status,
    409,
  );
  await ok("status", { token, version: 2, status: "cancelled" });
  assert.ok((await getSlots()).includes(f));
});
await test("Partial-day blocks and reopening", async () => {
  const reason = crypto.randomUUID();
  await ok("block", { starts: c, ends: e, reason }, admin);
  const free = await getSlots();
  assert.ok(!free.includes(c) && !free.includes(b) && free.includes(e));
  const block = (await ok("admin", undefined, admin)).blocks.find(
    (x) => x.reason === reason,
  );
  await ok("unblock", { id: block.id }, admin);
  assert.ok((await getSlots()).includes(c));
});
await test("Phone only, email only, 30 minute slot, delivery and reminders via test receivers", async () => {
  const phone = await ok("book", {
    ...make(a),
    phone: "+14165550100",
    email: "",
    service: 3,
    minutes: 30,
    price: 25,
  });
  const mail = await ok("book", make(b));
  const refs = [phone.booking.ref, mail.booking.ref];
  const jobs = async () =>
    (
      await db.query(
        "select channel,kind,sent,error from six.jobs where ref=any($1)",
        [refs],
      )
    ).rows;
  await db.query(
    "update six.jobs set due=now() where ref=any($1) and kind='reminder'",
    [refs],
  );
  await ok("book", make(h)).then((r) =>
    ok("status", { token: r.token, version: 1, status: "cancelled" }),
  );
  for (let i = 0; i < 40 && (await jobs()).some((j) => !j.sent); i++)
    await pause(500);
  const list = await jobs();
  assert.equal(list.length, 6);
  assert.equal(list.filter((j) => !!j.sent).length, 6, JSON.stringify(list));
  for (const r of [phone, mail])
    await ok("status", { token: r.token, version: 1, status: "cancelled" });
});
await test("Only verified visits with consent can be published, no customer contact leaks", async () => {
  const r = await ok("book", make(f));
  const payload = {
    token: r.token,
    consent: true,
    rating: 5,
    nickname: "Test",
    comment: "Integration fixture",
  };
  assert.equal((await req("review", payload)).status, 400);
  await db.query(
    "with oldest as (select least(now(),min(starts)) as t from six.bookings) update six.bookings set starts=t-interval '48 hours',ends=t-interval '47 hours' from oldest where ref=$1",
    [r.booking.ref],
  );
  await ok(
    "status",
    { ref: r.booking.ref, version: 1, status: "completed" },
    admin,
  );
  assert.equal(
    (await req("review", { ...payload, consent: false })).status,
    400,
  );
  await ok("review", payload);
  const item = (await ok("admin", undefined, admin)).reviews[0];
  assert.ok(!item.published);
  await ok("moderate", { id: item.id, published: true }, admin);
  const live = (await ok("studio")).reviews[0];
  assert.ok(live.id === item.id && !live.email && !live.ref);
  await ok("moderate", { id: item.id, published: false }, admin);
});
await test("Owner service and barber updates, breaks, portfolio uploads and removal", async () => {
  await ok("barber", { name: "Test Barber", active: true }, admin);
  const barber = (await ok("studio")).barbers.at(-1);
  await ok(
    "service",
    { name: "Test Cut", minutes: 45, tool: 1, price: 26, active: true },
    admin,
  );
  const service = (await ok("studio")).services.at(-1);
  const query = { barber: barber.id, service: service.id };
  const full = await ok("slots", query);
  assert.ok(full.slots.length > 0);
  await ok(
    "hours",
    {
      day: 2,
      opens: "10:00",
      closes: "18:00",
      pause: "12:00",
      resume: "13:00",
    },
    admin,
  );
  assert.ok((await ok("slots", query)).slots.length < full.slots.length);
  await ok("hours", { day: 2, opens: "10:00", closes: "18:00" }, admin);
  await ok("barber", { ...barber, active: false }, admin);
  await ok("service", { ...service, active: false }, admin);
  const fd = new FormData();
  fd.append("title", "Test fixture");
  const blob = new Blob(
    [await (await fetch(base + "/interior.webp")).arrayBuffer()],
    { type: "image/webp" },
  );
  fd.append("photo", blob, "test.webp");
  fd.append("before", blob, "test.webp");
  const upload = await fetch(base + "/api/upload", {
    method: "POST",
    body: fd,
    headers: { cookie: admin, origin: base },
  });
  assert.equal(upload.status, 200);
  const work = (await ok("studio")).works[0];
  assert.ok(work.compare);
  assert.equal(
    (await req("photo/" + work.id + "/before")).headers.get("content-type"),
    "image/webp",
  );
  await ok("remove", { id: work.id }, admin);
  assert.equal((await req("photo/" + work.id)).status, 404);
});
await db.end();
