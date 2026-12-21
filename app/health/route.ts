import { pool } from "../../lib/core";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await pool.query("SELECT 1 FROM bookings LIMIT 1");
    return Response.json({ status: "ok", app: "Studio 6IX" });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
