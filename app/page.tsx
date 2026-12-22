"use client";
import dynamic from "next/dynamic";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  MapPin,
  Menu,
  X,
  Camera as Instagram,
  Maximize2,
  Mouse,
} from "lucide-react";
import Booking, { Options } from "./Booking";
import { api, Data, Row, Modal, policy, privacy } from "./shared";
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
function Sound() {
  const ctx = useRef<AudioContext | null>(null),
    [on, set] = useState(false);
  useEffect(
    () => () => {
      ctx.current?.close();
    },
    [],
  );
  function toggle() {
    if (!ctx.current) {
      const c = (ctx.current = new AudioContext());
      const master = c.createGain();
      master.gain.value = 0.034;
      master.connect(c.destination);
      for (const [i, hz] of [
        55, 82.41, 110, 164.81, 220.5, 246.94, 329.63,
      ].entries()) {
        const tone = c.createOscillator(),
          gain = c.createGain(),
          lfo = c.createOscillator(),
          depth = c.createGain();
        tone.frequency.value = hz;
        gain.gain.value = 0.48;
        depth.gain.value = 0.44;
        lfo.frequency.value = 0.041 + i * 0.018;
        lfo.connect(depth).connect(gain.gain);
        tone.connect(gain).connect(master);
        tone.start();
        lfo.start();
      }
    }
    if (on) ctx.current.suspend();
    else ctx.current.resume();
    set(!on);
  }
  return (
    <button
      className={"sound " + (on ? "playing" : "")}
      onClick={toggle}
      aria-pressed={on}
    >
      <span>
        {[6, 14, 22, 10, 17, 8, 4].map((h, i) => (
          <i key={i} style={{ height: h, animationDelay: i * 0.13 + "s" }} />
        ))}
      </span>
      Sound {on ? "on" : "off"}
    </button>
  );
}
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
      if (location.hash.startsWith("#manage="))
        book({ token: location.hash.slice(8) });
      else if (location.pathname === "/book") book({});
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
  const cta = (
    <button className="gold" onClick={() => open()}>
      Book your chair <ArrowUpRight size={20} />
    </button>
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
        <button className="gold top" onClick={() => open()}>
          Book now <ArrowUpRight size={17} />
        </button>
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
            {p.locality ? (
              <>
                {" "}
                <MapPin strokeWidth={1.7} size={16} /> {p.locality}
              </>
            ) : (
              "Barbershop"
            )}
            {process.env.NEXT_PUBLIC_STAGING === "true" && " · Preview"}
          </div>
          <h1>
            STUDIO <em>6IX</em>
          </h1>
          <div className="tag">
            Barbering <b>·</b> Style <b>·</b> Precision
          </div>
          <div className="actions">
            {cta}
            <a className="outline" href="#studio">
              Explore the studio <ChevronDown size={17} />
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
            From the first consultation to the final line-up, your time in the
            chair is yours. Choose a cut, shape your beard or bring the kids
            along.
          </p>
          <a className="textlink" href="#services">
            Explore services <ArrowRight size={18} />
          </a>
        </div>
      </section>
      <section id="services">
        <div className="content">
          <div className="kicker">Services & pricing · CAD</div>
          <h2>
            The menu<em>.</em>
          </h2>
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
                <button aria-label={"Book " + s.name} onClick={() => open(s)}>
                  Book <ArrowUpRight size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section id="craft">
        <div className="content">
          <div className="kicker">The craft</div>
          <h2>
            In the details<em>.</em>
          </h2>
          <p>
            A seamless fade. A clean neckline. A precise beard contour. Explore
            the tools behind the finish.
          </p>
          <a href="#work" className="textlink">
            Our work <ArrowRight />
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
          {cta}
        </div>
      </section>
      <footer id="contact">
        <div>
          <div className="kicker">Contact</div>
          <h2>
            Studio <em>6IX</em>
          </h2>
          {(p.address || p.locality) && <p>{p.address || p.locality}</p>}
          {p.address && (
            <a
              className="textlink"
              href={
                "https://www.google.com/maps/dir/?api=1&destination=" +
                encodeURIComponent(p.address)
              }
            >
              Get directions <ArrowUpRight size={16} />
            </a>
          )}
          {p.phone && (
            <a className="textlink" href={"tel:" + p.phone}>
              {p.phone}
            </a>
          )}
          {p.email && (
            <a className="textlink" href={"mailto:" + p.email}>
              {p.email}
            </a>
          )}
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
          {Object.entries({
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
          }).map(([q, v]) => (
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
      {active < 6 && (
        <aside>
          <Sound />
          <a className="scroll" href={"#" + chapters[active + 1]}>
            <Mouse size={21} strokeWidth={1.35} />
            Scroll to explore
          </a>
          <div className="steps">
            <span>
              0{active + 1} <i /> <small>06</small>
            </span>
            <a
              className="circle"
              href={"#" + chapters[(active + 5) % 6]}
              aria-label="Previous scene"
            >
              <ArrowLeft size={18} />
            </a>
            <a
              className="circle"
              href={"#" + chapters[(active + 1) % 6]}
              aria-label="Next scene"
            >
              <ArrowRight size={18} />
            </a>
          </div>
        </aside>
      )}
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
