import { RequestBoundaryError, nativeOnlyPaths, checkDeclaredLength, boundedBody } from "../../../lib/request-boundary";
import { spotifyPlaylistId } from "../../music";
import { NextRequest, NextResponse, after } from "next/server";
import sharp from "sharp";
import { DateTime } from "luxon";
import {
  pool,
  sign,
  same,
  validSession,
  Problem,
  env,
  siteUrl,
  zone,
  check,
  clean,
  transaction,
  catalog,
  appointment,
  schedule,
  handleBooking,
} from "../../../lib/core";
import { deliver } from "../../../lib/delivery";
const json = (data: any, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const nativeEnabled = () =>
  env.NEXT_PUBLIC_STAGING === "true" ||
  env.ALLOW_LOCAL === "true" ||
  (env.NATIVE_BOOKINGS_ENABLED === "true" &&
    env.NEXT_PUBLIC_NATIVE_BOOKINGS === "true");
const isOwner = (req: NextRequest) =>
  validSession(req.cookies.get("six_session")?.value);
function fail(e: any) {
  if (e instanceof Problem || e instanceof RequestBoundaryError) return json({ error: e.message }, e.status);
  if (e.code === "23P01")
    return json({ error: "This time was just booked." }, 409);
  if (/^22|^23/.test(e.code))
    return json({ error: "Check the values and try again." }, 400);
  console.error("Studio API failed", e.code || e.name);
  return json({ error: "Studio unavailable. Please try again shortly." }, 503);
}
export async function GET(req: NextRequest) {
  try {
    const [, , path, id, side] = req.nextUrl.pathname.split("/");
    if (path === "photo") {
      const photo = (
        await pool.query(
          "select " +
            (side === "before" ? "before" : "photo") +
            " as data from works where id=$1",
          [id],
        )
      ).rows[0]?.data;
      check(photo, "Image unavailable", 404);
      return new Response(new Uint8Array(photo), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private,max-age=300",
        },
      });
    }
    if (path === "slots") {
      check(
        nativeEnabled(),
        "Booksy is the live calendar. Book through Booksy.",
        409,
      );
      const params = req.nextUrl.searchParams;
      const ids = (
        await pool.query(
          "select s.minutes,b.id from services s cross join barbers b where s.active and b.active and ($1::int is null or s.id=$1) and ($2::int is null or b.id=$2) order by s.id,b.id limit 1",
          [params.get("service"), params.get("barber")],
        )
      ).rows[0];
      if (!ids) return json({ success: true, slots: [] });
      const slots = await schedule(pool, ids.id, ids.minutes);
      const date =
        params.get("date") || DateTime.now().setZone(zone).toISODate();
      return json({
        success: true,
        slots: slots
          .map((t) => DateTime.fromISO(t, { zone }))
          .filter((d) => d.toISODate() === date)
          .map((d) => d.toFormat("HH:mm")),
      });
    }
    if (path === "studio") {
      const data = await catalog(pool);
      return json(nativeEnabled() ? data : {...data,services:[],barbers:[],hours:[]});
    }
    check(isOwner(req), "Sign in required.", 401);
    if (nativeOnlyPaths.has(path)) check(nativeEnabled(), "Booksy is the live calendar. Book through Booksy.",409);
    const list = nativeEnabled() ? (
      await pool.query(
        "select ref,barber,service,title,price,minutes,starts,ends,name,email,phone,notes,status,version from bookings order by starts desc",
      )
    ).rows : [];
    if (path === "export") {
      const fields = [
        "ref",
        "barber",
        "title",
        "price",
        "minutes",
        "starts",
        "ends",
        "name",
        "email",
        "phone",
        "notes",
        "status",
      ];
      const csv = [
        fields.join(","),
        ...list.map((row) =>
          fields
            .map((f) => {
              const v =
                row[f] instanceof Date
                  ? row[f].toISOString()
                  : String(row[f] ?? "");
              return (
                '"' +
                (/^[\s]*[=+@-]/.test(v) ? "'" : "") +
                v.replaceAll('"', '""') +
                '"'
              );
            })
            .join(","),
        ),
      ].join("\r\n");
      return new Response(csv, {
        headers: {
          "Content-Type": "text/csv;charset=utf-8",
          "Cache-Control": "no-store",
          "Content-Disposition": 'attachment; filename="six-appointments.csv"',
        },
      });
    }
    check(path === "admin", "Not found.", 404);
    return json({
      ...(await catalog(pool, true)),
      list,
      blocks: nativeEnabled() ? (await pool.query("select * from blocks order by starts")).rows : [],
      failures: nativeEnabled() ? (
        await pool.query(
          "select j.* from jobs j join bookings b on b.ref=j.ref and b.version=j.version where error is not null and sent is null order by id desc",
        )
      ).rows : [],
    });
  } catch (e) {
    return fail(e);
  }
}
async function photo(file: File) {
  check(file?.size > 0 && file.size < 6000000, "Choose an image under 6 MB.");
  try {
    return await sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 32000000,
    })
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 88 })
      .toBuffer();
  } catch {
    throw new Problem("Please use a supported photo format.");
  }
}
export async function POST(req: NextRequest) {
  try {
    const path = req.nextUrl.pathname.split("/")[2],
      owner = isOwner(req),
      origin = req.headers.get("origin");
    check(
      origin &&
        (origin === siteUrl ||
          (env.ALLOW_LOCAL === "true" &&
            /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin))),
      "Unrecognized origin.",
      403,
    );
    if (nativeOnlyPaths.has(path))
      check(
        nativeEnabled(),
        "Booksy is the live calendar. Book through Booksy.",
        409,
      );
    const bodyLimit = owner && path === "upload" ? 12_500_000 : 16_000;
    checkDeclaredLength(req,bodyLimit);
    const ip =
      req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
    const type = path === "login" ? "login" : path === "book" ? "book" : "api";
    const limit = (
      await pool.query(
        `insert into rate values($1,1,now()+interval '5 minutes') on conflict(key) do update set hits=case when rate.expires<now() then 1 else rate.hits+1 end,expires=case when rate.expires<now() then excluded.expires else rate.expires end returning hits`,
        [sign(type + ip)],
      )
    ).rows[0];
    check(
      limit.hits <=
        (type === "login" ? 8 : type === "book" && !owner ? 18 : 350),
      "Too many requests. Try again in five minutes.",
      429,
    );
    if (type === "login") {
      // Defense-in-depth: a global budget prevents spoofed proxy IP headers
      // from bypassing the per-client password-attempt limit.
      const aggregate = (await pool.query(
        `insert into rate values($1,1,now()+interval '5 minutes') on conflict(key) do update set hits=case when rate.expires<now() then 1 else rate.hits+1 end,expires=case when rate.expires<now() then excluded.expires else rate.expires end returning hits`,
        [sign("studio-owner-login-global")],
      )).rows[0];
      check(aggregate.hits <= 40, "Too many sign-in attempts. Try again in five minutes.", 429);
    }
    const contentType = req.headers.get("content-type") || "";
    const bytes = await boundedBody(req,bodyLimit);
    if (owner && path === "upload") {
      check(/^multipart\/form-data(?:\s*;|$)/i.test(contentType), "Choose a supported photo.");
      let data: FormData;
      try { data = await new Response(bytes,{headers:{"Content-Type":contentType}}).formData(); }
      catch { throw new Problem("Malformed photo upload."); }
      const before = data.get("before") as File;
      await pool.query(
        "insert into works(title,photo,before) values($1,$2,$3)",
        [
          clean(data.get("title"), 100, true),
          await photo(data.get("photo") as File),
          before?.size ? await photo(before) : null,
        ],
      );
      return json({ ok: true });
    }
    check(/^application\/json(?:\s*;|$)/i.test(contentType));
    let b: any;
    try { b=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)); }
    catch { throw new Problem("Malformed JSON."); }
    check(b && typeof b === "object");
    if (["login", "logout"].includes(path)) {
      const login = path === "login";
      if (login)
        check(
          env.OWNER_PASSWORD &&
            env.OWNER_PASSWORD.length >= 16 &&
            same(clean(b.password, 300), env.OWNER_PASSWORD),
          "Incorrect password.",
          401,
        );
      const r = json({ ok: true }),
        until = Date.now() + 8 * 3600000;
      r.cookies.set(
        "six_session",
        login
          ? until + "." + sign("owner/" + until + "/" + env.OWNER_PASSWORD)
          : "",
        {
          httpOnly: true,
          path: "/",
          sameSite: "strict",
          secure: origin.startsWith("https"),
          maxAge: login ? 28800 : 0,
        },
      );
      return r;
    }
    if (path === "review") {
      const a = await appointment(pool, b, false);
      check(
        a.status === "completed" &&
          b.consent &&
          Number.isInteger(Number(b.rating)) &&
          Number(b.rating) >= 1 &&
          Number(b.rating) <= 5,
        "A completed visit and permission to publish are required.",
      );
      await pool.query(
        "insert into reviews(ref,nickname,rating,comment) values($1,$2,$3,$4) on conflict(ref) do update set nickname=excluded.nickname,rating=excluded.rating,comment=excluded.comment,published=false,submitted=now()",
        [
          a.ref,
          clean(b.nickname, 40, true),
          Number(b.rating),
          clean(b.comment, 600, true),
        ],
      );
      return json({ ok: true });
    }
    if (path === "manage") {
      const a = await appointment(pool, b, owner);
      const { fingerprint, request_id, ...booking } = a;
      return json({ booking });
    }
    if (path === "slots") {
      check(
        nativeEnabled(),
        "Booksy is the live calendar. Book through Booksy.",
        409,
      );
      if (b.token || b.ref) {
        const a = await appointment(pool, b, owner);
        return json({
          slots: await schedule(pool, a.barber, a.minutes, a.ref),
        });
      }
      const s = (
        await pool.query(
          "select minutes from services where id=$1 and active",
          [b.service],
        )
      ).rows[0];
      check(
        s &&
          (
            await pool.query("select 1 from barbers where id=$1 and active", [
              b.barber,
            ])
          ).rowCount,
        "Select an available service and barber.",
      );
      return json({ slots: await schedule(pool, b.barber, s.minutes) });
    }
    if (["book", "move", "status"].includes(path)) {
      if (path !== "status")
        check(
          nativeEnabled(),
          "Booksy is the live calendar. Book through Booksy.",
          409,
        );
      const result = await handleBooking(path, b, owner);
      after(() => deliver().catch(() => console.error("Queue unavailable")));
      const { fingerprint, request_id, ...booking } = result.booking;
      return json({ booking, token: result.token });
    }
    check(owner, "Sign in required.", 401);
    await transaction(async (c) => {
      switch (path) {
        case "moderate":
          await c.query("update reviews set published=$1 where id=$2", [
            b.published === true,
            b.id,
          ]);
          break;
        case "hours": {
          check(Number.isInteger(b.day) && b.day >= 1 && b.day <= 7);
          await c.query("delete from hours where day=$1", [b.day]);
          if (!b.closed) {
            check(
              b.opens < b.closes &&
                ((!b.pause && !b.resume) ||
                  (b.pause >= b.opens &&
                    b.pause < b.resume &&
                    b.resume <= b.closes)),
              "Check opening and break times.",
            );
            await c.query("insert into hours values($1,$2,$3,$4,$5)", [
              b.day,
              b.opens,
              b.closes,
              b.pause || null,
              b.resume || null,
            ]);
          }
          break;
        }
        case "block": {
          const start = DateTime.fromISO(b.starts, { zone }),
            end = DateTime.fromISO(b.ends, { zone });
          check(
            start.isValid && end.isValid && end > start,
            "Enter a valid time range.",
          );
          check(
            !(
              await c.query(
                "select 1 from bookings where ($1::int is null or barber=$1) and starts<$3 and ends>$2 and status in ('confirmed','accepted')",
                [b.barber || null, start.toJSDate(), end.toJSDate()],
              )
            ).rowCount,
            "An appointment overlaps this block. Move it first.",
          );
          await c.query(
            "insert into blocks(barber,starts,ends,reason) values($1,$2,$3,$4)",
            [
              b.barber || null,
              start.toJSDate(),
              end.toJSDate(),
              clean(b.reason),
            ],
          );
          break;
        }
        case "unblock":
          await c.query("delete from blocks where id=$1", [b.id]);
          break;
        case "service": {
          const v = [
            clean(b.name, 70, true),
            Number(b.price),
            Number(b.minutes),
            Number(b.tool),
            !!b.active,
          ];
          check([0, 1, 2, 3].includes(Number(b.tool)));
          await c.query(
            b.id
              ? "update services set name=$1,price=$2,minutes=$3,tool=$4,active=$5 where id=$6"
              : "insert into services(name,price,minutes,tool,active) values($1,$2,$3,$4,$5)",
            b.id ? [...v, b.id] : v,
          );
          break;
        }
        case "barber": {
          const v = [clean(b.name, 70, true), clean(b.bio, 700), !!b.active];
          await c.query(
            b.id
              ? "update barbers set name=$1,bio=$2,active=$3 where id=$4"
              : "insert into barbers(name,bio,active)values($1,$2,$3)",
            b.id ? [...v, b.id] : v,
          );
          break;
        }
        case "profile": {
          const data = Object.fromEntries(
            [
              "phone",
              "email",
              "instagram",
              "address",
              "locality",
              "reviews",
              "policy",
              "privacy",
              "playlist",
            ].map((key) => [key, clean(b[key], 2000)]),
          );
          check(
            !data.instagram || /^[\w.]+$/.test(data.instagram),
            "Use your Instagram username without @.",
          );
          check(
            !data.reviews ||
              /^https:\/\/(?:www\.google\.com|maps\.app\.goo\.gl|g\.page|maps\.google\.com)\//.test(
                data.reviews,
              ),
            "Enter a Google review link.",
          );
          check(
            !data.playlist || !!spotifyPlaylistId(data.playlist),
            "Enter a public Spotify playlist URL.",
          );
          await c.query("update config set profile=$1", [data]);
          break;
        }
        case "remove":
          await c.query("delete from works where id=$1", [b.id]);
          break;
        case "retry":
          await c.query(
            "update jobs set due=now(),attempts=0,error=null where id=$1 and sent is null",
            [b.id],
          );
          break;
        default:
          throw new Problem("Not found.", 404);
      }
    });
    return json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
