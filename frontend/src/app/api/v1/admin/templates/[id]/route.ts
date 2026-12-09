import { NextRequest, NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionPayload();
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in required.");
  if (session.role !== "admin") {
    return apiError(403, "FORBIDDEN", "Administrator access required.");
  }

  const { id } = await params;
  const db = readDb();
  const tpl = db.templates.find((t) => t.id === id);
  if (!tpl) return apiError(404, "NOT_FOUND", "Template not found.");

  const body = (await req.json().catch(() => ({}))) as { isActive?: boolean };
  tpl.isActive = typeof body.isActive === "boolean" ? body.isActive : !tpl.isActive;
  writeDb(db);

  return NextResponse.json({ template: tpl });
}
