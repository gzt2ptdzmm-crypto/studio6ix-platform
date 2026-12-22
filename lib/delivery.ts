import { pool, env, zone, linkToken, siteUrl } from "./core";
import nodemailer from "nodemailer";
import { DateTime } from "luxon";
async function send(j: any) {
  const time = DateTime.fromJSDate(j.starts, { zone }).toFormat(
    "ccc, LLL d, yyyy 'at' h:mm a ZZZZ",
  );
  const title = "Studio 6IX · " + j.kind + " · " + j.ref;
  const summary = title + "\n" + j.title + " · " + time + " · CAD $" + j.price;
  const text =
    summary +
    (["cancelled", "no-show"].includes(j.kind)
      ? ""
      : (j.kind === "completed"
          ? "\nLeave a verified review "
          : "\nManage your appointment ") +
        siteUrl +
        "/#manage=" +
        linkToken(j.ref));
  if (j.channel === "email") {
    if (!env.SMTP_URL || !env.MAIL_FROM) throw Error("unconfigured");
    const transport = nodemailer.createTransport(env.SMTP_URL, {});
    await transport.sendMail({
      to: j.email,
      from: env.MAIL_FROM,
      subject: title,
      text,
    });
    return;
  }
  const telegram = j.channel === "telegram";
  if (
    (telegram && (!env.TELEGRAM_TOKEN || !env.TELEGRAM_CHAT_ID)) ||
    (!telegram && !env.SMS_URL)
  )
    throw Error("unconfigured");
  const response = await fetch(
    telegram
      ? "https://api.telegram.org/bot" + env.TELEGRAM_TOKEN + "/sendMessage"
      : env.SMS_URL!,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(!telegram && env.SMS_TOKEN
          ? { Authorization: "Bearer " + env.SMS_TOKEN }
          : {}),
      },
      body: JSON.stringify(
        telegram
          ? {
              chat_id: env.TELEGRAM_CHAT_ID,
              text: summary + "\n" + j.name + " · " + (j.phone || j.email),
            }
          : { to: j.phone, text },
      ),
      signal: AbortSignal.timeout(9000),
    },
  );
  if (!response.ok) throw Error("provider");
}
export async function deliver() {
  for (let n = 0; n < 12; n++) {
    const j = (
      await pool.query(`with candidate as (select j.id from jobs j join bookings b on b.ref=j.ref and b.version=j.version where j.sent is null and j.due<=now() and j.attempts<5 and (j.kind<>'reminder' or b.starts>now()) order by j.due limit 1 for update of j skip locked)
 update jobs j set attempts=attempts+1,due=now()+interval '5 minutes' from candidate c, bookings b where j.id=c.id and j.ref=b.ref returning b.*,j.id,j.channel,j.kind`)
    ).rows[0];
    if (!j) return;
    try {
      await send(j);
      await pool.query("update jobs set sent=now(),error=null where id=$1", [
        j.id,
      ]);
    } catch (e) {
      await pool.query(
        "update jobs set error=$2,due=now()+interval '2 minutes'*attempts where id=$1",
        [
          j.id,
          (e as Error).message === "unconfigured"
            ? "Provider not configured"
            : "Delivery failed",
        ],
      );
    }
  }
}
