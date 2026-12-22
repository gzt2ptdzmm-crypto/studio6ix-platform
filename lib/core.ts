import { Pool, PoolClient } from "pg";
import { databaseConfig } from "../scripts/db-config.mjs";
import { DateTime } from "luxon";
import { createHmac, timingSafeEqual } from "node:crypto";
export const env = process.env,
  zone = "America/Toronto";
export const siteUrl = (env.SITE_URL || env.RENDER_EXTERNAL_URL || "").replace(
  /\/$/,
  "",
);
const shared = globalThis as typeof globalThis & { sixPool?: Pool };
export const pool = (shared.sixPool ??= new Pool({
  ...databaseConfig(env),
  options: "-c search_path=six,public",
  max: 8,
  connectionTimeoutMillis: 5000,
}));
pool.on("error", () => console.error("Idle database connection closed"));
export class Problem extends Error {
  constructor(
    msg: string,
    public status = 400,
  ) {
    super(msg);
  }
}
export function check(
  ok: unknown,
  msg = "Please check your details.",
  status = 400,
): asserts ok {
  if (!ok) throw new Problem(msg, status);
}
export function sign(value: string) {
  check(
    (env.SIGNING_KEY?.length || 0) >= 32,
    "Security configuration missing.",
    503,
  );
  return createHmac("sha256", env.SIGNING_KEY!).update(value).digest("hex");
}
export function same(a: string, b: string) {
  return timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)));
}
export function clean(v: unknown, max = 100, required = false) {
  check(!v || typeof v === "string");
  const t = String(v || "").trim();
  check(t.length <= max && (!required || t.length > 0) && !t.includes("\0"));
  return t;
}
export const linkToken = (ref: string) => ref + "." + sign("manage/" + ref);
export function validSession(value = "") {
  const [until, sig] = value.split(".");
  return (
    Number(until) > Date.now() &&
    same(sig || "", sign("owner/" + until + "/" + env.OWNER_PASSWORD))
  );
}
export async function transaction<T>(fn: (c: PoolClient) => Promise<T>) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("SELECT pg_advisory_xact_lock(661134)");
    const data = await fn(c);
    await c.query("COMMIT");
    return data;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
export async function catalog(c: Pool | PoolClient, owner = false) {
  const read = async (sql: string) => (await c.query(sql)).rows;
  return {
    reviews: await read(
      "select id,nickname,rating,comment,published from reviews " +
        (owner ? "" : "where published") +
        " order by submitted desc",
    ),
    services: await read(
      "select * from services " +
        (owner ? "" : "where active") +
        " order by id",
    ),
    barbers: await read(
      "select * from barbers " + (owner ? "" : "where active") + " order by id",
    ),
    hours: await read("select * from hours order by day"),
    works: await read(
      "select id,title,before is not null as compare from works order by id desc",
    ),
    profile: (await read("select profile from config"))[0].profile,
  };
}
export async function schedule(
  c: Pool | PoolClient,
  barber: number,
  minutes: number,
  omit = "",
) {
  const today = DateTime.now().setZone(zone).startOf("day");
  const hours = (await c.query("select * from hours")).rows;
  const busy = (
    await c.query(
      `select starts,ends from bookings where barber=$1 and ref<>$2 and status<>'cancelled' and ends>now()
 union all select starts,ends from blocks where (barber=$1 or barber is null) and ends>now()`,
      [barber, omit],
    )
  ).rows;
  const slots: string[] = [];
  for (let i = 0; i < 60; i++) {
    const day = today.plus({ days: i }),
      h = hours.find((h) => h.day === day.weekday);
    if (!h) continue;
    const at = (time: string) =>
      DateTime.fromISO(day.toISODate() + "T" + time, { zone }).toMillis();
    const close = at(h.closes),
      pause = h.pause ? at(h.pause) : 0,
      resume = h.resume ? at(h.resume) : 0;
    for (
      let start = at(h.opens);
      start + minutes * 60000 <= close;
      start += 1800000
    ) {
      const end = start + minutes * 60000;
      if (
        start <= Date.now() ||
        (start < resume && end > pause) ||
        busy.some((b) => start < b.ends && end > b.starts)
      )
        continue;
      slots.push(new Date(start).toISOString());
    }
  }
  return slots;
}
type Input = Record<string, any>;
export async function appointment(
  c: Pool | PoolClient,
  b: Input,
  owner: boolean,
) {
  const ref = clean(b.token?.split?.(".")[0] || b.ref, 30, true);
  check(
    owner || same(linkToken(ref), clean(b.token, 110)),
    "Invalid management link.",
    403,
  );
  const a = (await c.query("select * from bookings where ref=$1", [ref]))
    .rows[0];
  check(a, "Appointment not found.", 404);
  return a;
}
async function queue(c: PoolClient, a: Input, kind: string) {
  for (const channel of [
    "telegram",
    ...(a.email ? ["email"] : []),
    ...(a.phone && env.SMS_URL ? ["sms"] : []),
  ]) {
    await c.query(
      "insert into jobs(ref,version,kind,channel) values($1,$2,$3,$4)",
      [a.ref, a.version, kind, channel],
    );
    if (
      channel !== "telegram" &&
      ["confirmed", "rescheduled"].includes(kind) &&
      +a.starts > Date.now() + 86400000
    )
      await c.query(
        "insert into jobs(ref,version,kind,channel,due) values($1,$2,'reminder',$3,$4)",
        [a.ref, a.version, channel, new Date(+a.starts - 86400000)],
      );
  }
}
export async function handleBooking(action: string, b: Input, owner: boolean) {
  return transaction(async (c) => {
    if (action === "book") {
      const name = clean(b.name, 100, true),
        phone = clean(b.phone, 30),
        email = clean(b.email, 200),
        notes = clean(b.notes, 1000);
      check(
        name.length >= 2 && (email || phone),
        "Enter your full name and a phone number or email.",
      );
      check(
        !email || /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email),
        "Check your email address.",
      );
      check(
        !phone ||
          (/^\+?[\d ().-]+$/.test(phone) &&
            /^\d{7,15}$/.test(phone.replace(/\D/g, ""))),
        "Check your phone number.",
      );
      check(
        /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(b.key),
        "Invalid request ID.",
      );
      const hash = sign(
        JSON.stringify([
          name,
          phone,
          email,
          notes,
          b.service,
          b.barber,
          b.starts,
          b.minutes,
          b.price,
        ]),
      );
      const old = (
        await c.query("select * from bookings where request_id=$1", [b.key])
      ).rows[0];
      if (old) {
        check(
          old.fingerprint === hash,
          "Request already used. Please reopen booking.",
          409,
        );
        return { booking: old, token: linkToken(old.ref) };
      }
      const s = (
        await c.query("select * from services where id=$1 and active", [
          b.service,
        ])
      ).rows[0];
      check(
        s &&
          s.minutes === b.minutes &&
          s.price === b.price &&
          (
            await c.query("select 1 from barbers where id=$1 and active", [
              b.barber,
            ])
          ).rowCount,
        "Options changed. Please reopen booking.",
        409,
      );
      check(
        (await schedule(c, b.barber, s.minutes)).includes(b.starts),
        "This time is unavailable. Choose another time.",
        409,
      );
      const ref = "6X-" + crypto.randomUUID().slice(0, 8).toUpperCase();
      const a = (
        await c.query(
          `insert into bookings(ref,request_id,fingerprint,barber,service,title,price,minutes,starts,ends,name,email,phone,notes) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) returning *`,
          [
            ref,
            b.key,
            hash,
            b.barber,
            s.id,
            s.name,
            s.price,
            s.minutes,
            b.starts,
            new Date(Date.parse(b.starts) + s.minutes * 60000),
            name,
            email,
            phone,
            notes,
          ],
        )
      ).rows[0];
      await queue(c, a, "confirmed");
      return { booking: a, token: linkToken(ref) };
    }
    const a = await appointment(c, b, owner);
    check(
      ["confirmed", "accepted"].includes(a.status) && a.version === b.version,
      "Appointment changed. Refresh to continue.",
      409,
    );
    check(
      owner || +a.starts > Date.now(),
      "This appointment has already started.",
    );
    let next;
    if (action === "move") {
      check(
        (await schedule(c, a.barber, a.minutes, a.ref)).includes(b.starts),
        "This time is unavailable. Choose another time.",
        409,
      );
      next = (
        await c.query(
          "update bookings set starts=$1,ends=$2,version=version+1 where ref=$3 returning *",
          [b.starts, new Date(Date.parse(b.starts) + a.minutes * 60000), a.ref],
        )
      ).rows[0];
    } else {
      check(
        b.status === "cancelled" ||
          (owner && ["accepted", "completed", "no-show"].includes(b.status)),
        "Access denied.",
        403,
      );
      check(
        !["completed", "no-show"].includes(b.status) || +a.starts <= Date.now(),
        "Appointment has not started yet.",
      );
      next = (
        await c.query(
          "update bookings set status=$1,version=version+1 where ref=$2 returning *",
          [b.status, a.ref],
        )
      ).rows[0];
    }
    if (next.status === "accepted")
      await c.query(
        "update jobs set version=$2 where ref=$1 and kind='reminder' and sent is null",
        [a.ref, next.version],
      );
    if (next.status !== "no-show")
      await queue(c, next, action === "move" ? "rescheduled" : next.status);
    return { booking: next, token: linkToken(a.ref) };
  });
}
