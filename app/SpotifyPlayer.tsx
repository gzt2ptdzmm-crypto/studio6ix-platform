"use client";

import { useEffect, useRef, useState } from "react";
import { Music2 } from "lucide-react";
import {
  musicStation,
  musicStationNames,
  stationPlaylistId,
  type MusicStation,
} from "./music";

type SpotifyController = {
  play: () => void;
  destroy: () => void;
  addListener: (
    event: string,
    callback: (event?: { data?: { isPaused?: boolean } }) => void,
  ) => void;
};

type SpotifyApi = {
  createController: (
    element: HTMLElement,
    options: { uri: string; width: number; height: number },
    callback: (controller: SpotifyController) => void,
  ) => void;
};

type SpotifyWindow = Window & {
  onSpotifyIframeApiReady?: (api: SpotifyApi) => void;
};
let apiPromise: Promise<SpotifyApi> | undefined;
function loadSpotify() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const w = window as SpotifyWindow;
    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    const clear = window.setTimeout(
      () => reject(new Error("Spotify unavailable")),
      10000,
    );
    w.onSpotifyIframeApiReady = (api) => {
      window.clearTimeout(clear);
      resolve(api);
    };
    script.onerror = () => {
      window.clearTimeout(clear);
      reject(new Error("Spotify unavailable"));
    };
    document.body.appendChild(script);
  });
  return apiPromise;
}

function savedOff() {
  try {
    return localStorage.getItem("studio6ix-music") === "off";
  } catch {
    return false;
  }
}
function savedStation(): MusicStation {
  try {
    return musicStation(localStorage.getItem("studio6ix-music-station"));
  } catch {
    return "punjabi";
  }
}
function rememberStation(station: MusicStation) {
  try {
    localStorage.setItem("studio6ix-music-station", station);
  } catch {}
}
function rememberOff(off: boolean) {
  try {
    localStorage.setItem("studio6ix-music", off ? "off" : "on");
  } catch {}
}

export default function SpotifyPlayer({
  playlist,
  ready,
}: {
  playlist?: string;
  ready: boolean;
}) {
  const [station, setStation] = useState<MusicStation>("punjabi");
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState<
    "loading" | "ready" | "playing" | "paused" | "fallback"
  >("loading");
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<SpotifyController | null>(null);
  const id = stationPlaylistId(station, playlist);
  const name = musicStationNames[station];

  useEffect(() => {
    if (!ready) return;
    setStation(savedStation());
    if (!savedOff()) setLoaded(true);
  }, [ready]);
  useEffect(() => {
    if (!loaded || !host.current) return;
    let cancelled = false;
    let current: SpotifyController | undefined;
    let playbackStarted = false;
    let playerReady = false;
    let abandoned = false;
    setStatus("loading");
    const target = document.createElement("div");
    host.current.replaceChildren(target);
    const element = host.current;
    const tryAfterGesture = (event: MouseEvent) => {
      if (!current || !playerReady || playbackStarted || cancelled || abandoned)
        return;
      const node = event.target;
      if (
        node instanceof Element &&
        node.closest(".music-dock, dialog, form, input, textarea, select")
      )
        return;
      document.removeEventListener("click", tryAfterGesture, true);
      try {
        current.play();
      } catch {}
    };
    document.addEventListener("click", tryAfterGesture, true);
    const timer = window.setTimeout(() => {
      if (!cancelled && !playerReady) {
        abandoned = true;
        try {
          current?.destroy();
        } catch {}
        current = undefined;
        controller.current = null;
        setStatus("fallback");
      }
    }, 12000);
    loadSpotify()
      .then((api) => {
        if (cancelled || abandoned) return;
        api.createController(
          target,
          {
            uri: `spotify:playlist:${id}`,
            width: Math.min(336, Math.max(200, window.innerWidth - 72)),
            height: 352,
          },
          (instance) => {
            if (cancelled || abandoned) {
              instance.destroy();
              return;
            }
            current = instance;
            controller.current = instance;
            instance.addListener("ready", () => {
              if (cancelled || abandoned) return;
              window.clearTimeout(timer);
              playerReady = true;
              element
                .querySelector("iframe")
                ?.setAttribute("title", `${name} playlist on Spotify`);
              setStatus("ready");
              // Spotify and the browser may reject sound until the visitor taps Play.
              try {
                instance.play();
              } catch {}
            });
            instance.addListener("playback_started", () => {
              if (cancelled || abandoned) return;
              playbackStarted = true;
              setStatus("playing");
            });
            instance.addListener("playback_update", (event) => {
              if (cancelled || abandoned) return;
              if (event?.data?.isPaused === false) {
                playbackStarted = true;
                setStatus("playing");
              } else if (event?.data?.isPaused && playbackStarted) {
                setStatus("paused");
              }
            });
          },
        );
      })
      .catch(() => {
        if (!cancelled) {
          window.clearTimeout(timer);
          setStatus("fallback");
        }
      });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener("click", tryAfterGesture, true);
      try {
        current?.destroy();
      } catch {}
      controller.current = null;
      element.replaceChildren();
    };
  }, [loaded, id, name]);

  const start = () => {
    rememberOff(false);
    if (!loaded) {
      setLoaded(true);
      setExpanded(true);
      return;
    }
    try {
      controller.current?.play();
    } catch {}
    // Keep the native player visible if a phone still needs a direct touch.
    setExpanded(true);
  };
  const chooseStation = (next: MusicStation) => {
    rememberStation(next);
    rememberOff(false);
    if (next !== station) {
      setStatus("loading");
      setStation(next);
    } else {
      try {
        controller.current?.play();
      } catch {}
    }
    setLoaded(true);
    setExpanded(true);
  };
  const stop = () => {
    rememberOff(true);
    setLoaded(false);
    setExpanded(false);
    setStatus("loading");
  };
  return (
    <aside className="music-dock" aria-label="Music">
      <button
        className="sound"
        type="button"
        onClick={status === "playing" ? () => setExpanded((v) => !v) : start}
        aria-expanded={expanded}
        aria-controls="studio-player"
      >
        <Music2 size={19} aria-hidden="true" />{" "}
        {status === "playing" ? `${name} · Playing` : `Play music · ${name}`}
      </button>
      {loaded && (
        <>
          <button className="music-stop" type="button" onClick={stop}>
            Stop music
          </button>
          <div id="studio-player" className="music-player" hidden={!expanded}>
            <div className="music-player-heading">
              <strong>Studio 6IX radio</strong>
              <button type="button" onClick={() => setExpanded(false)}>
                Minimize
              </button>
            </div>
            <div
              className="music-stations"
              role="group"
              aria-label="Choose music playlist"
            >
              <button
                type="button"
                aria-pressed={station === "punjabi"}
                onClick={() => chooseStation("punjabi")}
              >
                Punjabi
              </button>
              <button
                type="button"
                aria-pressed={station === "hindi"}
                onClick={() => chooseStation("hindi")}
              >
                Old Hindi classics
              </button>
            </div>
            <p className="music-station-description">
              {station === "punjabi"
                ? "Punjab's energy, fresh cuts and good vibes."
                : "Kishore, Rafi, Mukesh and Lata — the old neighbourhood barbershop sound."}
            </p>
            <div ref={host} hidden={status === "fallback"} />
            {status === "fallback" && (
              <iframe
                title={`${name} playlist on Spotify`}
                src={`https://open.spotify.com/embed/playlist/${id}`}
                allow="autoplay; encrypted-media; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
                width="100%"
                height="352"
              />
            )}
            {status !== "playing" && (
              <p>
                Some phones require a tap on Spotify’s Play button. No need to
                select a different song.
              </p>
            )}
            <a
              className="textlink"
              target="_blank"
              rel="noopener noreferrer"
              href={`https://open.spotify.com/playlist/${id}`}
            >
              Open full playlist in Spotify
            </a>
          </div>
        </>
      )}
    </aside>
  );
}
