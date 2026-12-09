import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store";

export async function GET(req: NextRequest) {
  const db = readDb();
  const category = req.nextUrl.searchParams.get("category");
  const templates = db.templates.filter(
    (t) => t.isActive && (!category || t.category === category)
  );
  return NextResponse.json({ templates });
}
