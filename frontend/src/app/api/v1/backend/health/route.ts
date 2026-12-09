import { NextResponse } from "next/server";
import { checkBackendHealth } from "@/lib/backend";

export async function GET() {
  const health = await checkBackendHealth();
  return NextResponse.json(health, { status: health.reachable ? 200 : 503 });
}
