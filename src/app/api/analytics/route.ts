import { NextResponse } from "next/server";
import { seedState } from "@/lib/seed";

export function GET() {
  const deals = seedState.deals;
  const open = deals.filter((d) => !["Won", "Lost"].includes(d.stage));
  const won = deals.filter((d) => d.stage === "Won");
  const lost = deals.filter((d) => d.stage === "Lost");
  const byStage: Record<string, { count: number; valueUsd: number }> = {};
  for (const d of deals) {
    byStage[d.stage] ??= { count: 0, valueUsd: 0 };
    byStage[d.stage].count += 1;
    byStage[d.stage].valueUsd += d.value;
  }
  return NextResponse.json({
    openPipelineUsd: open.reduce((a, d) => a + d.value, 0),
    weightedForecastUsd: Math.round(open.reduce((a, d) => a + (d.value * d.probability) / 100, 0)),
    wonCount: won.length,
    lostCount: lost.length,
    winRatePct: won.length + lost.length ? Math.round((won.length / (won.length + lost.length)) * 100) : 0,
    byStage,
  });
}
