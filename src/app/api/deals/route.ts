import { NextResponse } from "next/server";
import { seedState } from "@/lib/seed";

// Demo mode: serves the seeded pipeline. In production mode this route is the
// seam where the same shape is read from PostgreSQL (see db/schema.sql) using
// DATABASE_URL — the response contract does not change.
export function GET() {
  return NextResponse.json({ deals: seedState.deals, count: seedState.deals.length, source: "seed" });
}
