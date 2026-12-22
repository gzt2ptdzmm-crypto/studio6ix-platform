export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.DATABASE_URL &&
      (process.env.NEXT_PUBLIC_STAGING === "true" || process.env.ALLOW_LOCAL === "true" ||
       (process.env.NATIVE_BOOKINGS_ENABLED === "true" && process.env.NEXT_PUBLIC_NATIVE_BOOKINGS === "true"))) {
    const { deliver } = await import("./lib/delivery");
    setInterval(
      () =>
        deliver().catch(() => console.error("Notification queue unavailable")),
      30000,
    ).unref();
  }
}
