import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "xenosites-ai",
    version: "1.1.0",
    timestamp: new Date().toISOString(),
  });
}
