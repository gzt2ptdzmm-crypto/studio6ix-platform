"use client";
import dynamic from "next/dynamic";
import { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Menu,
  X,
  Camera as Instagram,
  Maximize2,
} from "lucide-react";
import SpotifyPlayer from "./SpotifyPlayer";
import { business } from "./business";
import {
  isPreview as isStaging,
  nativeBookingEnabled,
  booksyUrl as studioBooksy,
} from "./booking-mode";
import Booking, { Options } from "./Booking";
import { api, Data, Row, Modal, policy, privacy } from "./shared";
const studioAddress = business.address;
const studioMap = business.maps;
const World = dynamic(() => import("./World"), { ssr: false });
const chapters = [
  "home",
  "studio",
  "services",
  "craft",
  "work",
  "book",
  "contact",
];
const nav = [
  "Home",
  "The Studio",
  "Services",
  "The Craft",
  "Our Work",
  "Booking",
  "Contact",
];
function Portfolio({ works }: { works: Row[] }) {
  const [index, set] = useState(-1),
    [pos, split] = useState(50);
  const item = works[index];
  const move = (i: number) => {
    set((index + works.length + i) % works.length);
    split(50);
  };
  return (
    <>
      <div className="gallery">
        {works.map((w, i) => (
          <button key={w.id} onClick={() => set(i)}>
            <img loading="lazy" src={"/api/photo/" + w.id} alt={w.title} />
            <Maximize2 />
          </button>
        ))}
      </div>
      {item && (
        <Modal wide close={() => set(-1)}>
          <div
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") move(1);
              if (e.key === "ArrowLeft") move(-1);
            }}
          >
            <div className="compare" key={item.id}>
              <img src={"/api/photo/" + item.id} alt={item.title} />
              {item.compare && (
                <img
                  style={{ clipPath: "inset(0 " + (100 - pos) + "% 0 0)" }}
                  src={"/api/photo/" + item.id + "/before"}
                  alt="Before"
                />
              )}
            </div>
            {item.compare && (
              <label>
                Before / After
                <input
                  type="range"
                  aria-label="Before and after"
                  value={pos}
                  onChange={(e) => split(+e.target.value)}
                />
              </label>
            )}
            <div className="row">
              <button
                className="circle"
                aria-label="Previous photo"
                onClick={() => move(-1)}
              >
                <ArrowLeft />
              </button>
              {item.title}
              <button
                className="circle"
                aria-label="Next photo"
                onClick={() => move(1)}
              >
                <ArrowRight />
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
export default function Home() {
  const [data, set] = useState<Data>(),
    [booking, book] = useState<Options>(),
    [menu, toggle] = useState(false),
    [tool, select] = useState(0),
    [active, chapter] = useState(0),
    [webgl, enable] = useState(false),
    [failed, fail] = useState(false);
  const ready = useCallback(() => document.body.classList.add("live"), []);
  const open = (service?: Row) => {
    toggle(false);
    book({ service });
  };
  useEffect(() => {
    const test = document.createElement("canvas");
    if (!matchMedia("(prefers-reduced-motion:reduce)").matches) {
      const available = test.getContext("webgl2");
      if (available) {
        available.getExtension("WEBGL_lose_context")?.loseContext();
        enable(true);
      }
    }
    const refresh = () =>
      api("studio")
        .then((d) => {
          set(d);
          fail(false);
        })
        .catch(() => fail(true));
    refresh();
    const timer = setInterval(refresh, 30000);
    const sync = () => {
      const y = scrollY + innerHeight * 0.48;
      const n = chapters.reduce(
        (a, id, i) =>
          (document.getElementById(id)?.offsetTop ?? Infinity) <= y ? i : a,
        0,
      );
      chapter(n);
    };
    const manage = () => {
      if (nativeBookingEnabled && location.hash.startsWith("#manage="))
        book({ token: location.hash.slice(8) });
      else if (location.pathname === "/book" && nativeBookingEnabled) book({});
    };
    manage();
    sync();
    window.addEventListener("hashchange", manage);
    window.addEventListener("scroll", sync, { passive: true });
    return () => {
      clearInterval(timer);
      window.removeEventListener("hashchange", manage);
      window.removeEventListener("scroll", sync);
      document.body.classList.remove("live");
    };
  }, []);
  const p = data?.profile || {};
  const contactEmail = p.email || business.email;
  const contactPhone = p.phone || business.phone;
  const shopAddress = p.address || studioAddress;
  const shopLocality = p.locality || "Caledon, Ontario";
  const mapLink =
    !p.address || p.address === studioAddress
      ? studioMap
      : "https://www.google.com/maps/dir/?api=1&destination=" +
        encodeURIComponent(shopAddress);
  const social = p.instagram && (
    <a
      className="textlink"
      href={"https://instagram.com/" + p.instagram}
      target="_blank"
      rel="noreferrer"
    >
      <Instagram size={18} /> @{p.instagram} <ArrowUpRight size={16} />
    </a>
  );
  const link = (i: number) => (
    <a
      key={i}
      className={active === i ? "current" : ""}
      onClick={() => toggle(false)}
      href={"#" + chapters[i]}
    >
      {nav[i]}
    </a>
  );
  const cta = nativeBookingEnabled ? (
    <button className="gold" onClick={() => open()}>
      {isStaging ? "Try a test booking" : "Book an appointment"}{" "}
      <ArrowUpRight size={20} />
    </button>
  ) : (
    <a className="gold" href={studioBooksy}>
      Book an appointment <ArrowUpRight size={20} />
    </a>
  );
  return (
    <main className={"scene s" + active}>
      <div aria-hidden className="world">
        <div className="room" />
        <div className="poster" />
        {webgl && (
          <World paused={!!booking || active === 6} ready={ready} tool={tool} />
        )}
      </div>
      <header>
        <a
          href="#home"
          aria-label="Studio 6IX home"
          onClick={() => toggle(false)}
        >
          <img className="mark" src="/mark-ink.svg" alt="Studio 6IX" />
        </a>
        <nav className={menu ? "open" : ""}>{[0, 1, 2, 4, 6].map(link)}</nav>
        {nativeBookingEnabled ? (
          <button className="gold top" onClick={() => open()}>
            {isStaging ? "Test booking" : "Book now"} <ArrowUpRight size={17} />
          </button>
        ) : (
          <a className="gold top" href={studioBooksy}>
            Book now <ArrowUpRight size={17} />
          </a>
        )}
        <button
          aria-label="Menu"
          aria-expanded={menu}
          className="menu"
          onClick={() => toggle(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </header>
      <section id="home">
        <div className="hero">
          <div className="location">
            <span />
            <MapPin strokeWidth={1.7} size={16} /> {shopLocality}
            {isStaging && " · Preview"}
          </div>
          <h1 className="hero-wordmark">
            <img
              src="/mark-ink.svg"
              alt="Studio 6IX"
              width={682}
              height={166}
            />
          </h1>
          <p className="hero-description">
            Find us on Dougall Avenue. See available appointments, services and
            prices on Booksy.
          </p>
          <div className="actions">
            <a className="gold" href={studioBooksy}>
              Book on Booksy <ArrowUpRight size={19} />
            </a>
            <a className="outline" href={mapLink}>
              Get directions <MapPin size={17} />
            </a>
          </div>
        </div>
      </section>
      <section id="studio">
        <div className="content">
          <div className="kicker">The studio</div>
          <h2>
            Take a seat<em>.</em>
          </h2>
          <p>
            Pick a service and a time that suits you. Bring a reference photo if
            you have one, and talk through the cut with your barber before you
            get started.
          </p>
          <a className="textlink" href="#services">
            Explore services <ArrowRight size={18} />
          </a>
        </div>
      </section>
      <section id="services">
        <div className="content">
          <div className="kicker">
            {nativeBookingEnabled && isStaging
              ? "Demo prices · not the shop’s live menu"
              : "Services & pricing · CAD"}
          </div>
          <h2>
            The menu<em>.</em>
          </h2>
          {!nativeBookingEnabled ? (
            <div>
              <div className="menuList" aria-label="Popular Booksy-listed services">
                {business.popular.map(s => (
                  <div key={s.name} className="line public-price">
                    <div>{s.name}<small>{s.duration} min</small></div>
                    <strong>${s.price}</strong>
                    <a className="textlink" href={studioBooksy} aria-label={"Book "+s.name+" on Booksy"}>Book <ArrowUpRight size={16}/></a>
                  </div>
                ))}
              </div>
              <p className="source-note">Popular services listed on Booksy in CAD. Check the live menu for current prices and availability.</p>
              <a className="textlink" href={studioBooksy}>
                View full services & pricing <ArrowUpRight size={18} />
              </a>
              <div className="tool-picker" aria-label="Explore the barber tools">
                {([{value:0,label:"Trimmer"},{value:2,label:"Ustra"},{value:3,label:"Scissors"}]).map(({value,label}) => (
                  <button key={value} type="button" aria-pressed={tool === value} onClick={() => select(value)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {failed && (
                <p>
                  Couldn’t load services.{" "}
                  <button onClick={() => location.reload()}>Retry</button>
                </p>
              )}
              <div className="menuList">
                {data?.services.map((s) => (
                  <div
                    className={"line " + (s.tool === tool ? "chosen" : "")}
                    onMouseEnter={() => select(s.tool)}
                    key={s.id}
                  >
                    <button
                      onFocus={() => select(s.tool)}
                      onClick={() => select(s.tool)}
                    >
                      {s.name}
                      <small>{s.minutes} min</small>
                    </button>
                    <strong>${s.price}</strong>
                    <button
                      aria-label={"Book " + s.name}
                      onClick={() => open(s)}
                    >
                      Book <ArrowUpRight size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
      <section id="craft">
        <div className="content">
          <div className="kicker">The craft</div>
          <h2>
            In the details<em>.</em>
          </h2>
          <p>
            Not sure what to book? Check the service list for the price and
            length of each appointment, then choose what you need.
          </p>
          <a href="#services" className="textlink">
            See services <ArrowRight />
          </a>
        </div>
      </section>
      <section id="work">
        <div className="content">
          <div className="kicker">Portfolio</div>
          <h2>
            Our work<em>.</em>
          </h2>
          {data?.works.length ? (
            <Portfolio works={data.works} />
          ) : (
            <p>
              Looking for a particular cut? Bring a reference photo to your
              appointment and talk through the length, texture and finish with
              your barber.
            </p>
          )}
          {data?.reviews.map((r) => (
            <blockquote key={r.id}>
              <div className="kicker">Verified visit · {r.rating}/5</div>
              <p>
                “{r.comment}” — {r.nickname}
              </p>
            </blockquote>
          ))}
          {social}
          {p.reviews && (
            <a className="textlink" href={p.reviews}>
              Customer reviews on Google <ArrowUpRight />
            </a>
          )}
        </div>
      </section>
      <section id="book">
        <div className="content">
          <div className="kicker">Reserve a time</div>
          <h2>
            Your chair
            <br />
            is waiting<em>.</em>
          </h2>
          <p>
            {nativeBookingEnabled
              ? "Pick a service and an available time. If your plans change, use the private link on your confirmation to reschedule or cancel."
              : "Choose a service, barber and time in the live Studio 6IX Booksy calendar. Booksy handles your confirmation, reminders and any changes to your appointment."}
          </p>
          {cta}
        </div>
      </section>
      <footer id="contact">
        <div>
          <div className="kicker">Contact</div>
          <h2>
            Studio <em>6IX</em>
          </h2>
          <p>{shopAddress}</p>
          <a className="textlink" href={mapLink}>
            View on Google Maps <ArrowUpRight size={16} />
          </a>
          <a className="textlink" href={studioBooksy}>
            Real appointments on Booksy <ArrowUpRight size={16} />
          </a>
          <a className="textlink" href={"tel:" + contactPhone}>
            {p.phone || business.phoneDisplay}
          </a>
          <a className="textlink" href={"mailto:" + contactEmail}>
            {contactEmail}
          </a>
          {social}
          {data?.barbers.map(
            (b) =>
              b.bio && (
                <div key={b.id}>
                  <h4>{b.name}</h4>
                  <p>{b.bio}</p>
                </div>
              ),
          )}
        </div>
        <div>
          <div className="kicker">Frequently asked questions</div>
          {Object.entries(
            nativeBookingEnabled
              ? {
                  "What are the studio hours?":
                    data?.hours
                      .map(
                        (h) =>
                          ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][
                            h.day
                          ] +
                          " " +
                          h.opens.slice(0, 5) +
                          " – " +
                          h.closes.slice(0, 5),
                      )
                      .join(" · ") +
                    " (Toronto time). Check booking for live openings.",
                  "How do I reserve my chair?":
                    "Choose a service and an available time. Enter your name and either your phone or email. Review your details and confirm to get a booking reference.",
                  "How do I change my appointment?": policy,
                  "Booking and cancellation policy": p.policy || policy,
                  "Privacy policy": p.privacy || privacy,
                }
              : {
                  "What are the studio hours?":
                    business.hours.map(h => h.days + ": " + h.hours).join(" · ") +
                    ". Regular hours listed on Booksy (Toronto time). Check live availability and holiday hours on Booksy before visiting.",
                  "How do I reserve my chair?":
                    "Use Book now to choose a service and time in Booksy, enter your contact details and confirm. Booksy manages your booking notifications.",
                  "How do I change my appointment?":
                    "Use Booksy to reschedule or cancel your existing appointment.",
                  "Privacy policy":
                    "Bookings are handled by Booksy. Review their privacy notice before sharing your details.",
                },
          ).map(([q, v]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{v}</p>
            </details>
          ))}
          <a href="#home" className="textlink">
            Back to top ↑
          </a>
        </div>
      </footer>
      <SpotifyPlayer playlist={p.playlist} ready={Boolean(data) || failed} />
      {booking && (
        <Booking
          options={booking}
          close={() => {
            book(undefined);
            if (
              location.hash.startsWith("#manage") ||
              location.pathname === "/book"
            )
              history.replaceState(null, "", "/");
          }}
        />
      )}
    </main>
  );
}
