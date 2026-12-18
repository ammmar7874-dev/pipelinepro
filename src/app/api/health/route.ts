import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    ok: true,
    service: "pipelinepro",
    mode: process.env.DATABASE_URL ? "production (PostgreSQL configured)" : "demo (seeded, zero keys)",
    time: new Date().toISOString(),
  });
}
