export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.DATABASE_URL) {
    const { deliver } = await import("./lib/delivery");
    setInterval(
      () =>
        deliver().catch(() => console.error("Notification queue unavailable")),
      30000,
    ).unref();
  }
}
