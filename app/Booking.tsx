"use client";
import { useEffect, useState, useRef } from "react";
import { api, Data, Row, fmt, Modal, policy, privacy } from "./shared";
import { ArrowLeft, ArrowRight, Copy, Check } from "lucide-react";
export type Options = { service?: Row; token?: string; booking?: Row };
export default function Booking({
  options,
  close,
}: {
  options: Options;
  close: () => void;
}) {
  const [data, setData] = useState<Data>(),
    [err, error] = useState(""),
    [busy, loading] = useState(false),
    [s, service] = useState(options.service),
    [barber, choose] = useState<Row>(),
    [day, date] = useState(""),
    [times, slots] = useState<string[]>(),
    [time, select] = useState(""),
    [form, details] = useState<Row>({}),
    [a, appointment] = useState(options.booking),
    [token, setToken] = useState(options.token),
    [step, go] = useState("Loading"),
    [copied, copy] = useState(false),
    [reload, retry] = useState(0);
  const staging = process.env.NEXT_PUBLIC_STAGING === "true";
  const [reviewed, review] = useState(false);
  const id = useRef(""),
    active = useRef(false);
  const identity = token ? { token } : a ? { ref: a.ref } : {};
  function next(to: string) {
    error("");
    go(to);
  }
  useEffect(() => {
    let alive = true;
    api("studio")
      .then(async (d) => {
        if (!alive) return;
        setData(d);
        if (options.token || options.booking) {
          const old =
            options.booking ||
            (await api("manage", { token: options.token })).booking;
          if (alive) {
            appointment(old);
            choose(d.barbers.find((x: Row) => x.id === old.barber));
            next("Appointment");
          }
        } else {
          if (!d.services.length || !d.barbers.length)
            throw Error("No appointments are open right now.");
          const found = d.services.find(
            (x: Row) => x.id === options.service?.id,
          );
          service(found);
          if (d.barbers.length === 1) choose(d.barbers[0]);
          next(!found ? "Service" : d.barbers.length > 1 ? "Barber" : "Date");
        }
      })
      .catch((e) => alive && error(e.message));
    return () => {
      alive = false;
    };
  }, [reload, options]);
  useEffect(() => {
    if (step !== "Date" && step !== "Time") return;
    let alive = true;
    async function load() {
      try {
        const d = await api(
          "slots",
          a ? identity : { service: s?.id, barber: barber?.id },
        );
        if (alive) slots(d.slots);
      } catch (e: any) {
        if (alive) error(e.message);
      }
    }
    load();
    const timer = setInterval(load, 12000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [step, barber, s, a, reload]);
  async function save(cancel = false) {
    if (active.current) return;
    active.current = true;
    loading(true);
    error("");
    try {
      id.current ||= crypto.randomUUID();
      const r = await api(
        cancel ? "status" : a ? "move" : "book",
        a
          ? {
              ...identity,
              version: a.version,
              starts: time,
              status: cancel ? "cancelled" : undefined,
            }
          : {
              ...form,
              service: s!.id,
              price: s!.price,
              minutes: s!.minutes,
              barber: barber!.id,
              starts: time,
              key: id.current,
            },
      );
      appointment(r.booking);
      setToken(r.token);
      if (!options.booking && location.pathname !== "/admin")
        history.replaceState(null, "", "/#manage=" + r.token);
      next(cancel ? "Cancelled" : a ? "Rescheduled" : "Confirmed");
    } catch (e: any) {
      if (e.status === 409) {
        slots(undefined);
        go("Date");
        id.current = "";
      }
      error(e.message || "Cannot verify this booking. Please retry.");
    } finally {
      loading(false);
      active.current = false;
    }
  }
  const link = token ? location.origin + "/#manage=" + token : "";
  const done = [
    "Appointment",
    "Confirmed",
    "Rescheduled",
    "Cancelled",
  ].includes(step);
  const dates = [...new Set(times?.map((t) => fmt(t, "key")))];
  const back: Row = {
    Barber: "Service",
    Date: a
      ? "Appointment"
      : (data?.barbers.length || 0) > 1
        ? "Barber"
        : "Service",
    Time: "Date",
    Details: "Time",
    Review: a ? "Time" : "Details",
    Cancel: "Appointment",
  };
  return (
    <Modal
      close={() => {
        if (!busy) close();
      }}
    >
      <div className="kicker">
        Studio 6IX{data?.profile?.locality && ` / ${data.profile.locality}`}
      </div>
      {staging && (
        <p role="note" className="test-notice">
          Test calendar · Use sample details only. This will not reserve a visit
          at the studio.
        </p>
      )}
      <h3>
        {(
          {
            Service: "Choose a service",
            Barber: "Choose a barber",
            Date: "Choose a date",
            Time: "Choose a time",
            Details: "Your details",
            Review: "Review appointment",
            Confirmed: staging ? "Test booking saved" : "Booking confirmed",
            Cancel: "Cancel appointment?",
            Loading: "Book your chair",
          } as Row
        )[step] || step}
      </h3>
      {err && (
        <p className="alert" role="alert">
          {err}{" "}
          <button
            onClick={() => {
              error("");
              if (step === "Loading") retry(reload + 1);
              else if (step === "Date" || step === "Time")
                (go("Loading"), retry(reload + 1));
              else
                next(
                  a ? "Appointment" : step === "Review" ? "Review" : "Details",
                );
            }}
          >
            Try again
          </button>
        </p>
      )}
      {step === "Loading" && !err && <p>Checking the studio calendar…</p>}
      {step === "Service" &&
        data?.services.map((x) => (
          <button
            className="line"
            key={x.id}
            onClick={() => {
              service(x);
              slots(undefined);
              next(data.barbers.length > 1 ? "Barber" : "Date");
            }}
          >
            {x.name}
            <small>
              {x.minutes} min · ${x.price} CAD
            </small>
            <ArrowRight size={17} />
          </button>
        ))}
      {step === "Barber" &&
        data?.barbers.map((x) => (
          <button
            className="line"
            key={x.id}
            onClick={() => {
              choose(x);
              slots(undefined);
              next("Date");
            }}
          >
            {x.name}
            <ArrowRight size={18} />
          </button>
        ))}
      {step !== "Service" && step !== "Loading" && (
        <p>
          {a?.title || s?.name} · {a?.minutes || s?.minutes} min · $
          {a?.price ?? s?.price} CAD
          <br />
          {barber?.name}
        </p>
      )}
      {step === "Date" && (
        <>
          <p>
            {times
              ? dates.length
                ? "Available dates · Toronto time"
                : "No openings in the next 60 days."
              : "Checking availability…"}
          </p>
          <div className="grid dates">
            {dates.map((d) => (
              <button
                key={d}
                onClick={() => {
                  date(d);
                  next("Time");
                }}
              >
                {fmt(d + "T12:00:00Z", "date")}
              </button>
            ))}
          </div>
        </>
      )}
      {step === "Time" && (
        <>
          <p>{fmt(day + "T12:00:00Z", "date")}</p>
          <div className="grid">
            {times
              ?.filter((t) => fmt(t, "key") === day)
              .map((t) => (
                <button
                  key={t}
                  disabled={t === a?.starts}
                  onClick={() => {
                    select(t);
                    next(a ? "Review" : "Details");
                  }}
                >
                  {fmt(t, "time")}
                </button>
              ))}
          </div>
          {!dates.includes(day) && (
            <p>This day is fully booked. Choose another date.</p>
          )}
        </>
      )}
      {step === "Details" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.phone?.trim() && !form.email?.trim())
              return error("Enter a phone number or email address.");
            next("Review");
          }}
        >
          <p>
            {fmt(time)}
            <br />
            Enter a phone number or email address.
          </p>
          {["name", "phone", "email", "notes"].map((f, i) => (
            <label key={f}>
              {["Full name", "Phone", "Email", "Notes (optional)"][i]}
              <input
                required={!i}
                maxLength={[100, 30, 200, 1000][i]}
                minLength={i === 0 ? 2 : undefined}
                name={f}
                autoComplete={["name", "tel", "email", "off"][i]}
                type={["text", "tel", "email", "text"][i]}
                value={form[f] || ""}
                onChange={(e) => {
                  id.current = "";
                  details({ ...form, [f]: e.target.value });
                }}
              />
            </label>
          ))}
          <button className="gold">
            Review appointment <ArrowRight size={17} />
          </button>
        </form>
      )}
      {step === "Review" && (
        <>
          <h4>{fmt(time)}</h4>
          <p>
            {(a || form).name}
            <br />
            {(a || form).phone} {(a || form).email}
            <br />
            {(a || form).notes}
          </p>
          <details>
            <summary>Booking and privacy policies</summary>
            <p>{data?.profile.policy || policy}</p>
            <p>{data?.profile.privacy || privacy}</p>
          </details>
          <button className="gold" disabled={busy} onClick={() => save()}>
            {busy ? "Saving…" : a ? "Confirm new time" : "Confirm booking"}
          </button>
        </>
      )}
      {a && (
        <>
          {(done || step === "Cancel") && (
            <>
              <h4>{fmt(a.starts)}</h4>
              <p>
                {a.name} · {a.status}
                <br />
                Reference <strong>{a.ref}</strong>
              </p>
            </>
          )}
          {done && ["confirmed", "accepted"].includes(a.status) && (
            <>
              {token && (
                <>
                  <p>Save this private link to manage your appointment.</p>
                  <button
                    className="line"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(link);
                        copy(true);
                      } catch {
                        window.prompt("Copy link", link);
                      }
                    }}
                  >
                    {copied ? <Check /> : <Copy />}
                    {copied ? "Link copied" : "Copy management link"}
                  </button>
                </>
              )}
              <div className="row">
                <button
                  className="gold"
                  onClick={() => {
                    slots(undefined);
                    next("Date");
                  }}
                >
                  Reschedule
                </button>
                <button className="outline" onClick={() => next("Cancel")}>
                  Cancel booking
                </button>
              </div>
            </>
          )}
          {done &&
            token &&
            a.status === "completed" &&
            (reviewed ? (
              <p>Thank you. Your review has been submitted for approval.</p>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  loading(true);
                  try {
                    await api("review", {
                      token,
                      ...Object.fromEntries(new FormData(e.currentTarget)),
                    });
                    review(true);
                  } catch (e: any) {
                    error(e.message);
                  } finally {
                    loading(false);
                  }
                }}
              >
                <h4>Review your visit</h4>
                <label>
                  Public display name
                  <input name="nickname" required maxLength={40} />
                </label>
                <label>
                  Rating
                  <select name="rating">
                    {[5, 4, 3, 2, 1].map((x) => (
                      <option value={x} key={x}>
                        {x}/5
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Review
                  <textarea name="comment" required maxLength={600} />
                </label>
                <label>
                  <input type="checkbox" required name="consent" />I agree to
                  publish my display name, rating and review.
                </label>
                <button className="gold" disabled={busy}>
                  Submit review
                </button>
              </form>
            ))}
          {step === "Cancel" && (
            <button disabled={busy} className="gold" onClick={() => save(true)}>
              Yes, cancel booking
            </button>
          )}
        </>
      )}
      {back[step] && (
        <button
          className="back"
          disabled={busy}
          onClick={() => next(back[step])}
        >
          <ArrowLeft size={15} /> Back
        </button>
      )}
    </Modal>
  );
}
