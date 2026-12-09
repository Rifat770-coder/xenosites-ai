import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";

export async function GET() {
  try {
    const db = readDb();
    return NextResponse.json({
      status: "ready",
      templatesLoaded: db.templates.length,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ status: "not_ready" }, { status: 503 });
  }
}
