"use client";
import { useEffect, useState, FormEvent } from "react";
import { DateTime } from "luxon";
import Booking, { Options } from "../Booking";
import { api, Data, Row, fmt, zone } from "../shared";
import DeskOverview from "./DeskOverview";
import { nativeBookingEnabled } from "../booking-mode";
import "./desk.css";
const tabs = [
  "Calendar",
  "Appointments",
  "Customers",
  "Availability",
  "Services",
  "Barbers",
  "Portfolio",
  "Studio",
  "Notifications",
  "Reviews",
];
const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
function field(
  name: string,
  label: string,
  row?: Row,
  type = "text",
  required = false,
) {
  return (
    <label>
      {label}
      {type === "textarea" ? (
        <textarea name={name} rows={4} defaultValue={row?.[name]} />
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={row?.[name]}
          required={required}
          accept={type === "file" ? "image/*" : undefined}
          min={type === "number" ? 0 : undefined}
        />
      )}
    </label>
  );
}
function check(name: string, title: string, checked: boolean) {
  return (
    <label>
      <input type="checkbox" name={name} defaultChecked={checked} />
      {title}
    </label>
  );
}
export default function Desk() {
  const [data, set] = useState<Data>(),
    [login, auth] = useState(false),
    [message, note] = useState(""),
    [tab, section] = useState(nativeBookingEnabled ? 0 : 7),
    [booking, book] = useState<Options>(),
    [query, filter] = useState(""),
    [mode, view] = useState<"day" | "week" | "month">("day"),
    [date, choose] = useState(""),
    [status, show] = useState("All"),
    [busy, wait] = useState(false);
  async function load() {
    try {
      set(await api("admin"));
      auth(false);
    } catch (e: any) {
      if (e.status !== 401) note(e.message);
      set(undefined);
      auth(true);
    }
  }
  useEffect(() => {
    choose(DateTime.now().setZone(zone).toISODate()!);
    load();
  }, []);
  useEffect(() => {
    if (!data) return;
    const t = setInterval(load, 25000);
    return () => clearInterval(t);
  }, [!!data]);
  async function send(path: string, v: Row | FormData) {
    wait(true);
    note("");
    try {
      await api(path, v);
      if (path === "logout") {
        set(undefined);
        auth(true);
        return;
      }
      await load();
      if (path !== "login") note("Changes saved.");
    } catch (e: any) {
      note(e.message);
      if (e.status === 401) auth(true);
    } finally {
      wait(false);
    }
  }
  const submit =
    (path: string, extra: Row = {}) =>
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      send(
        path,
        path === "upload" ? fd : { ...Object.fromEntries(fd), ...extra },
      );
    };
  const save = (
    <button className="gold" disabled={busy}>
      Save changes
    </button>
  );
  const msg = message && (
    <div className="notice" role="status">
      {message}
      <button onClick={() => note("")}>Dismiss</button>
    </div>
  );
  if (!data || login)
    return (
      <main className="desk signin">
        <div className="desk-signin-card">
          <img src="/mark-ink.svg" width={84} alt="Studio 6IX" />
          <div className="desk-eyebrow">Studio management</div>
          <h3>Owner sign in</h3>
          <p>Secure access to your studio calendar and settings.</p>
          {msg}
          {login && (
            <form onSubmit={submit("login")}>
              {field("password", "Owner password", undefined, "password", true)}
              <button className="gold" disabled={busy}>
                Sign in
              </button>
            </form>
          )}
          <a className="textlink" href="/">
            Studio home
          </a>
        </div>
      </main>
    );
  const start = DateTime.fromISO(date, { zone }).startOf(mode),
    end = start.plus({ [mode + "s"]: 1 });
  const range = data.list.filter(
    (a) => Date.parse(a.starts) >= +start && Date.parse(a.starts) < +end,
  );
  const weekStart = DateTime.fromISO(date, { zone }).startOf("week");
  const activityDays = Array.from({ length: 7 }, (_, index) => {
    const day = weekStart.plus({ days: index });
    const key = day.toISODate() || "";
    return {
      label: day.toFormat("ccc d"),
      date: key,
      count: data.list.filter(
        (a) =>
          ["confirmed", "accepted", "completed"].includes(a.status) &&
          fmt(a.starts, "key") === key,
      ).length,
    };
  });
  const history = data.list.filter(
    (a) =>
      [a.name, a.email, a.phone, a.ref]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (tab === 2 ||
        status === "All" ||
        (status === "Upcoming"
          ? Date.parse(a.starts) > Date.now() && a.status !== "cancelled"
          : a.status === status)),
  );
  const list = (entries: Row[]) =>
    entries.length ? (
      entries.map((a) => (
        <details className="appointment" key={a.ref}>
          <summary>
            {fmt(a.starts)} · {a.name} · {a.title} <b>{a.status}</b>
          </summary>
          <p>
            {a.ref} · {data.barbers.find((x) => x.id === a.barber)?.name} · $
            {a.price} · {a.minutes} min
            <br />
            {a.email} {a.phone}
            <br />
            {a.notes}
          </p>
          <div className="row">
            <button
              onClick={() => {
                section(2);
                filter(a.email || a.phone);
              }}
            >
              Customer history
            </button>
            {["accepted", "confirmed"].includes(a.status) && (
              <>
                <button onClick={() => book({ booking: a })}>Reschedule</button>
                {["accepted", "cancelled", "completed", "no-show"]
                  .filter(
                    (s) =>
                      s !== a.status &&
                      (!["completed", "no-show"].includes(s) ||
                        Date.parse(a.starts) < Date.now()),
                  )
                  .map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        if (confirm("Mark " + a.ref + " as " + s + "?"))
                          send("status", {
                            ref: a.ref,
                            status: s,
                            version: a.version,
                          });
                      }}
                    >
                      {
                        {
                          accepted: "Accept",
                          cancelled: "Cancel",
                          completed: "Complete",
                          "no-show": "No-show",
                        }[s]
                      }
                    </button>
                  ))}
              </>
            )}
          </div>
        </details>
      ))
    ) : (
      <p>No appointments found.</p>
    );
  return (
    <main className="desk">
      <div className="bar">
        <a href="/" className="desk-brand">
          <img src="/mark-ink.svg" width={68} alt="Studio 6IX" />
        </a>
        <div className="desk-bar-title">
          <span>Studio 6IX</span>
          <strong>Owner dashboard</strong>
        </div>
        {nativeBookingEnabled && (
          <button className="gold" onClick={() => book({})}>
            New appointment
          </button>
        )}
        <button onClick={() => send("logout", {})}>Sign out</button>
      </div>
      {!nativeBookingEnabled && (
        <div className="desk-preview-note" role="note">
          Website management and portfolio settings only · Real appointments and
          revenue are not synchronized from Booksy Biz. Keep Booksy as the only
          booking calendar.
          <br />
          <a href="https://booksy.com/pro" target="_blank" rel="noopener noreferrer" className="textlink">Open live Booksy calendar ↗</a>
        </div>
      )}
      {process.env.NEXT_PUBLIC_STAGING === "true" && (
        <div className="desk-preview-note" role="note">
          Test calendar only · Real appointments remain in Booksy Biz.
        </div>
      )}
      <div className="tabs" aria-label="Dashboard sections">
        {tabs.map((x, i) => nativeBookingEnabled || [6,7,9].includes(i) ? (
          <button
            className={i === tab ? "current" : ""}
            aria-pressed={i === tab}
            key={i}
            onClick={() => {
              section(i);
              note("");
              filter("");
            }}
          >
            {x}
          </button>
        ) : null)}
      </div>
      {msg}
      <h3>{tabs[tab]}</h3>
      {tab === 0 && (
        <>
          <div className="row">
            {(["day", "week", "month"] as const).map((m) => (
              <button
                key={m}
                className={m === mode ? "current" : ""}
                onClick={() => view(m)}
              >
                {m}
              </button>
            ))}
            <button
              onClick={() =>
                choose(start.minus({ [mode + "s"]: 1 }).toISODate()!)
              }
            >
              ←
            </button>
            <input
              type="date"
              aria-label="Calendar date"
              value={date}
              onChange={(e) => e.target.value && choose(e.target.value)}
            />
            <button onClick={() => choose(end.toISODate()!)}>→</button>
          </div>
          <DeskOverview
            count={range.length}
            revenue={range.reduce(
              (sum, a) =>
                sum + (a.status === "completed" ? Number(a.price) || 0 : 0),
              0,
            )}
            cancelled={range.filter((a) => a.status === "cancelled").length}
            noShows={range.filter((a) => a.status === "no-show").length}
            days={activityDays}
            selectedDate={date}
            onDay={(key) => {
              choose(key);
              view("day");
            }}
          />
          {mode !== "day" ? (
            <div className="calendar">
              {days.map((d) => (
                <b key={d}>{d.slice(0, 3)}</b>
              ))}
              {Array.from(
                { length: Math.round(end.diff(start, "days").days) },
                (_, i) => {
                  const day = start.plus({ days: i }),
                    items = range.filter(
                      (a) => fmt(a.starts, "key") === day.toISODate(),
                    );
                  return (
                    <button
                      style={{ gridColumn: day.weekday }}
                      key={i}
                      onClick={() => {
                        choose(day.toISODate()!);
                        view("day");
                      }}
                    >
                      {day.toFormat("d LLL")}
                      <strong>{items.length || "–"}</strong>
                      {items.map((a) => (
                        <small key={a.ref}>
                          {fmt(a.starts, "time")} · {a.name}
                        </small>
                      ))}
                    </button>
                  );
                },
              )}
            </div>
          ) : (
            list([...range].reverse())
          )}
        </>
      )}
      {(tab === 1 || tab === 2) && (
        <>
          <div className="row">
            <input
              placeholder="Name, email, phone or reference"
              aria-label="Find customer"
              value={query}
              onChange={(e) => filter(e.target.value)}
            />
            {tab === 1 && (
              <select
                aria-label="Filter status"
                value={status}
                onChange={(e) => show(e.target.value)}
              >
                {[
                  "All",
                  "Upcoming",
                  "confirmed",
                  "accepted",
                  "cancelled",
                  "completed",
                  "no-show",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            )}
            <a className="textlink" href="/api/export">
              Export CSV
            </a>
          </div>
          {list(history)}
        </>
      )}
      {tab === 3 && (
        <>
          <h4>Holidays and blocks · Toronto time</h4>
          <form className="spread" onSubmit={submit("block")}>
            <label>
              Barber
              <select name="barber">
                <option value="">All barbers</option>
                {data.barbers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            {field("starts", "Start", undefined, "datetime-local", true)}
            {field("ends", "End", undefined, "datetime-local", true)}
            {field("reason", "Reason")}
            <button className="gold">Block</button>
          </form>
          {data.blocks.map((b) => (
            <div className="line" key={b.id}>
              {fmt(b.starts)} – {fmt(b.ends)} · {b.reason} ·{" "}
              {data.barbers.find((a) => a.id === b.barber)?.name || "Everyone"}
              <button onClick={() => send("unblock", { id: b.id })}>
                Reopen
              </button>
            </div>
          ))}
          <h4>Weekly hours</h4>
          {days.map((d, i) => {
            const h = data.hours.find((x) => x.day === i + 1);
            return (
              <form
                key={i}
                className="spread"
                onSubmit={submit("hours", { day: i + 1 })}
              >
                <strong>{d}</strong>
                {check("closed", "Closed", !h)}
                {["opens", "closes", "pause", "resume"].map((f, j) => (
                  <div key={f}>
                    {field(
                      f,
                      ["Open", "Close", "Break", "Resume"][j],
                      h,
                      "time",
                    )}
                  </div>
                ))}
                {save}
              </form>
            );
          })}
        </>
      )}
      {[4, 5].includes(tab) &&
        [...(tab === 4 ? data.services : data.barbers), {} as Row].map((x) => (
          <form
            className="spread"
            key={x.id || "new"}
            onSubmit={submit(tab === 4 ? "service" : "barber", { id: x.id })}
          >
            {field(
              "name",
              x.id ? "Name" : tab === 4 ? "New service" : "New barber",
              x,
              "text",
              true,
            )}
            {tab === 4 ? (
              <>
                {field("price", "CAD", x, "number", true)}
                {field("minutes", "Minutes", x, "number", true)}
                <label>
                  3D tools
                  <select name="tool" defaultValue={x.tool}>
                    {[
                      "Clippers",
                      "Clipper & razor",
                      "Razor",
                      "Scissors & comb",
                    ].map((n, i) => (
                      <option key={n} value={i}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              field("bio", "About the barber", x, "textarea")
            )}
            {check("active", "Available", x.active ?? true)}
            {save}
          </form>
        ))}
      {tab === 6 && (
        <>
          <p>
            Upload genuine work with the customer’s permission. Up to 6 MB per
            photo.
          </p>
          <form className="spread" onSubmit={submit("upload")}>
            {field("title", "Description", undefined, "text", true)}
            {field("photo", "Finished haircut", undefined, "file", true)}
            {field("before", "Before (optional)", undefined, "file")}
            {save}
          </form>
          {data.works.map((w) => (
            <div className="line" key={w.id}>
              <img src={"/api/photo/" + w.id} alt={w.title} width={100} />
              {w.title}
              <button
                onClick={() =>
                  confirm("Remove photo?") && send("remove", { id: w.id })
                }
              >
                Remove
              </button>
            </div>
          ))}
        </>
      )}
      {tab === 7 && (
        <form onSubmit={submit("profile")}>
          {[
            "address",
            "locality",
            "phone",
            "email",
            "instagram",
            "reviews",
            "policy",
            "privacy",
            "playlist",
          ].map((f, i) => (
            <div key={f}>
              {field(
                f,
                [
                  "Street address for directions",
                  "City or locality shown on the website",
                  "Phone",
                  "Email",
                  "Instagram username",
                  "Verified Google reviews URL",
                  "Booking and cancellation policy",
                  "Privacy policy",
                  "Spotify Punjabi playlist URL (optional)",
                ][i],
                data.profile,
                i === 6 || i === 7
                  ? "textarea"
                  : i === 3
                    ? "email"
                    : i === 5 || i === 8
                      ? "url"
                      : "text",
              )}
            </div>
          ))}
          {save}
        </form>
      )}
      {tab === 9 && (
        <>
          {data.reviews.length === 0 && (
            <p>
              Reviews can be submitted through a completed appointment’s private
              link.
            </p>
          )}
          {data.reviews.map((r) => (
            <div key={r.id}>
              <h4>
                {r.nickname} · {r.rating}/5
              </h4>
              <p>{r.comment}</p>
              <button
                className="outline"
                onClick={() =>
                  send("moderate", { id: r.id, published: !r.published })
                }
              >
                {r.published ? "Unpublish" : "Publish"}
              </button>
            </div>
          ))}
        </>
      )}
      {tab === 8 && (
        <>
          {data.failures.length === 0 && <p>No delivery failures.</p>}
          {data.failures.map((f) => (
            <div className="line" key={f.id}>
              {f.ref} · {f.kind} · {f.channel} · {f.error} ({f.attempts})
              <button onClick={() => send("retry", { id: f.id })}>Retry</button>
            </div>
          ))}
        </>
      )}
      {booking && (
        <Booking
          options={booking}
          close={() => {
            book(undefined);
            load();
          }}
        />
      )}
    </main>
  );
}
