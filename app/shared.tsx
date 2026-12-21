"use client";
import { useRef, useEffect } from "react";
import { X } from "lucide-react";
export type Row = Record<string, any>;
export type Data = {
  reviews: Row[];
  services: Row[];
  barbers: Row[];
  works: Row[];
  hours: Row[];
  profile: Row;
  list: Row[];
  blocks: Row[];
  failures: Row[];
};
export async function api(path: string, payload?: Row | FormData) {
  const file = payload instanceof FormData;
  const res = await fetch("/api/" + path, {
    cache: "no-store",
    ...(payload
      ? {
          method: "POST",
          headers: file ? undefined : { "Content-Type": "application/json" },
          body: file ? payload : JSON.stringify(payload),
        }
      : {}),
  });
  const data = await res.json();
  if (!res.ok)
    throw Object.assign(
      Error(data.error || "Unable to complete the request."),
      { status: res.status },
    );
  return data;
}
export const zone = "America/Toronto";
export function fmt(value: string, kind = "full") {
  const date = new Date(value);
  if (kind === "key")
    return date.toLocaleDateString("sv-SE", { timeZone: zone });
  return date.toLocaleString("en-CA", {
    timeZone: zone,
    ...(kind !== "time"
      ? { weekday: "short", month: "short", day: "numeric" }
      : {}),
    ...(kind !== "date"
      ? { hour: "numeric", minute: "2-digit", timeZoneName: "short" }
      : {}),
  });
}
export function Modal({
  children,
  close,
  wide = false,
}: {
  children: React.ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={wide ? "Portfolio" : "Studio 6IX"}
      onCancel={close}
      className={wide ? "wide" : ""}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <button aria-label="Close" className="circle close" onClick={close}>
          <X size={18} />
        </button>
        {children}
      </article>
    </dialog>
  );
}
export const policy =
  "Save your private management link. You can use it to cancel or move your booking before your appointment starts, subject to availability.";
export const privacy =
  "We use your name, contact details and appointment notes to manage visits and send appointment updates. Studio staff can access your booking history. Delivery providers receive the details needed for messages. Keep your management link private.";
